import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, Dumbbell } from 'lucide-react';
import { api, operationRuntime, operationsEnabled } from '../services/api';
import { useToast } from '../components/ui/Toast';
import DraftBoundary from '../components/layout/DraftBoundary';
import { useAuth } from '../context/AuthContext';
import { pendingSave as queuedSave } from '../services/offlineSync';
import { conflictResolutionEnabled, indexedStorageEnabled } from '../storage/runtime';
import { mexicoCityDateStr } from '../utils/dates';
import ExerciseHeader from '../features/workouts/ExerciseHeader';
import ExerciseStatus from '../features/workouts/ExerciseStatus';
import { findTodayLog, makeEmptySet, rowsFromLog, rowsFromOperation, sessionVolumeFromSets, setsToSave, estimate1RM } from '../features/workouts/form';
import HistorySheet from '../features/workouts/HistorySheet';
import LoadStepDialog from '../features/workouts/LoadStepDialog';
import { loadWorkoutDay } from '../features/workouts/loadWorkoutDay';
import PrescriptionCard from '../features/workouts/PrescriptionCard';
import RestTimerPill from '../features/workouts/RestTimerPill';
import RirDialog from '../features/workouts/RirDialog';
import SessionSummary from '../features/workouts/SessionSummary';
import SetCard from '../features/workouts/SetCard';
import { buildSessionSummary } from '../features/workouts/summary';
import { useExerciseHistory } from '../features/workouts/useExerciseHistory';
import { useGoalChip, useGoals } from '../features/workouts/useGoals';
import { useLoadConfig } from '../features/workouts/useLoadConfig';
import { usePendingSync } from '../features/workouts/usePendingSync';
import { useRemoteCommitRefresh } from '../features/workouts/useRemoteCommitRefresh';
import { useRestOnSetCompletion } from '../features/workouts/useRestOnSetCompletion';
import { useRestTimer } from '../features/workouts/useRestTimer';
import { useSetEditing } from '../features/workouts/useSetEditing';
import { useSetSuggestions } from '../features/workouts/useSetSuggestions';
import { useWorkoutPersistence } from '../features/workouts/useWorkoutPersistence';
import WorkoutActions from '../features/workouts/WorkoutActions';
import WorkoutSkeleton from '../features/workouts/WorkoutSkeleton';
import WorkoutTopBar from '../features/workouts/WorkoutTopBar';

// ==================== COMPONENTE PRINCIPAL ====================

export default function Workout() {
    const { dayId } = useParams();
    const { user } = useAuth();
    return <DraftBoundary key={`${user?.id}:${dayId}`} kind="workout" resourceId={dayId} ownerId={user?.id}><WorkoutPage /></DraftBoundary>;
}

function WorkoutPage() {
    const { dayId } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const { user } = useAuth();

    // Estados
    const [workoutState, setWorkoutState] = useState({
        exercises: [],
        currentIndex: 0,
        dayName: '',
        phase: null, // fase del bloque activo de la rutina: 'accumulation'|'intensification'|'deload'|'custom'|null
        loading: true
    });

    const [uiState, setUIState] = useState({
        saving: false,
        showHistory: false,
        showSuccess: false,
        history: []
    });
    // Resumen del día al terminar / salir (punto 1 producto)
    const [sessionSummary, setSessionSummary] = useState(null);

    const [sets, setSets] = useState([]);
    const [isUnilateral, setIsUnilateral] = useState(false);
    const [completedAt, setCompletedAt] = useState(null);
    // Id del WorkoutLog de hoy — para PUT al resumir (Atajo parcial) y para el
    // enlace "Editar sesión" cuando el ejercicio ya está completo.
    const [todayLogId, setTodayLogId] = useState(null);
    const [todaySessionVersion, setTodaySessionVersion] = useState(null);
    const currentExerciseIdRef = useRef(null);
    const retryUnavailableDay = useRef(false);
    const dayRequestActive = useRef(false);
    // Resultados de ESTA sesión (para el resumen): { [exId]: { name, sets, volume, skipped } }
    const sessionResultsRef = useRef({});
    // Historial por ejercicio precargado en fetchDay (evita N+1 + refetch de
    // useExerciseHistory al cambiar de ejercicio). historiesLoaded=false → el
    // hook hace fetch propio; true → usa el mapa (array vacío = sin historial).
    const [historyByExerciseId, setHistoryByExerciseId] = useState({});
    const [historiesLoaded, setHistoriesLoaded] = useState(false);

    // Custom hooks
    const {
        workoutData, setWorkoutData,
        completedExerciseIds, setCompletedExerciseIds,
        skippedExerciseIds, setSkippedExerciseIds,
        saveToStorage, persistenceError, originalDay, sessionBases, setSessionBases, dayContext, setDayContext, exerciseModes, setExerciseModes
    } = useWorkoutPersistence(dayId, user?.id);
    const restTimer = useRestTimer(() => { void api.cancelRestReminder().then(result => { if (result?.cancelled === false) toast.info('El aviso ya fue procesado o reemplazado.'); }).catch(() => toast.error('Se detuvo el temporizador local; no se pudo cancelar el aviso remoto.')); });
    const [localOperations, setLocalOperations] = useState({});
    const [offlineContext, setOfflineContext] = useState(false);

    const currentExercise = workoutState.exercises[workoutState.currentIndex];
    const currentExerciseId = currentExercise?.id;
    const { configByExerciseId, setConfigByExerciseId, showLoadStepModal, setShowLoadStepModal, savingLoadConfig, handleSaveLoadConfig } =
        useLoadConfig({ currentExercise, exercises: workoutState.exercises, userId: user?.id, toast });
    const preloadedHistory = useMemo(
        () => (currentExerciseId && historiesLoaded ? (historyByExerciseId[currentExerciseId] ?? []) : undefined),
        [currentExerciseId, historiesLoaded, historyByExerciseId]
    );
    const currentLoadConfig = currentExercise ? (configByExerciseId[currentExercise.id] ?? null) : null;
    const { previousBest, suggestion, goalSessions, lastSession } = useExerciseHistory(
        currentExercise?.id,
        currentExercise?.targetReps,
        currentExercise?.muscleGroup,
        workoutState.phase,
        currentExercise?.name,
        preloadedHistory,
        currentLoadConfig
    );

    const goals = useGoals();
    const goalTarget = useGoalChip(currentExercise?.name, goals, goalSessions);

    // Escritura offline pendiente del ejercicio abierto.
    const pendingSync = usePendingSync({ currentExercise, ownerId: user.id, todayLogId, currentExerciseIdRef });

    useRemoteCommitRefresh({ exercises: workoutState.exercises, setHistoryByExerciseId, setTodayLogId, currentExerciseIdRef });

    // Valores computados
    const isAlreadyLogged = useMemo(() =>
        currentExercise && completedExerciseIds.includes(currentExercise.id),
        [currentExercise, completedExerciseIds]
    );

    const hasValidSets = useMemo(() =>
        sets.some(s => s.weight !== '' && s.reps !== ''),
        [sets]
    );

    // Guardado automático en localStorage
    useEffect(() => {
        if (workoutState.exercises.length > 0) {
            saveToStorage(workoutData, completedExerciseIds, skippedExerciseIds);
        }
    }, [workoutData, completedExerciseIds, skippedExerciseIds, saveToStorage, workoutState.exercises.length]);

    // Sincronizar sets al cambiar datos
    useEffect(() => {
        if (currentExercise && !completedExerciseIds.includes(currentExercise.id)) {
            setWorkoutData(prev => ({
                ...prev,
                [currentExercise.id]: sets
            }));
        }
    }, [sets, currentExercise, completedExerciseIds, setWorkoutData]);

    // Carga inicial
    useEffect(() => {
        fetchDay();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayId]);

    // Retry only a day that never loaded due to an outage. A loaded workout
    // owns its form state: resume must not rehydrate or overwrite its sets.
    useEffect(() => {
        const resume = () => {
            if (retryUnavailableDay.current && workoutState.exercises.length === 0) void fetchDay();
        };
        window.addEventListener('nexlift-availability-resume', resume);
        return () => window.removeEventListener('nexlift-availability-resume', resume);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayId, workoutState.exercises.length]);

    async function fetchDay() {
        if (dayRequestActive.current) return;
        dayRequestActive.current = true;
        retryUnavailableDay.current = false;
        setHistoriesLoaded(false);
        async function display(context, offline = false) {
            const { exercises, historyByExerciseId: map } = context;
            const items = operationsEnabled ? await operationRuntime().store.list(user.id, { includeHistory: false }) : [];
            // A durable unconfirmed creation must not become another Save button
            // after reload. Its original UUID/payload remain the only retry.
            const protectedOps = Object.fromEntries(items.filter(item => item.ownerId === user.id
                && item.originalDay === originalDay && item.payload.kind === 'workout.create'
                && !['confirmed', 'resolved_preserved'].includes(item.status)).map(item => [item.payload.exerciseId, item]));
            setLocalOperations(protectedOps); setOfflineContext(offline);
            setHistoryByExerciseId(map); setHistoriesLoaded(true);
            setWorkoutState(prev => ({ ...prev, exercises, dayName: context.dayName, phase: context.phase, currentIndex: 0 }));
            applyCompletedFromHistories(exercises, map, Object.keys(protectedOps));
            if (exercises.length) loadExerciseData(exercises[0], 0, map, protectedOps);
            else setSets([]);
        }
        try {
            const loaded = await loadWorkoutDay(dayId, user.id);
            if (loaded) {
                setConfigByExerciseId(loaded.configs);
                const context = { ownerId: user.id, dayId, originalDay, ...loaded.day };
                if (indexedStorageEnabled) setDayContext(context);
                await display(context);
            } else {
                toast.error('Día de rutina no encontrado');
                // Evita re-render con exercises vacíos a medias
                setWorkoutState(prev => ({ ...prev, exercises: [], dayName: '' }));
            }
        } catch (error) {
            if (indexedStorageEnabled && (error.isNetworkError || [500, 502, 503, 504].includes(error.status)) && dayContext?.ownerId === user.id
                && dayContext.dayId === dayId && dayContext.originalDay === originalDay && Array.isArray(dayContext.exercises)) {
                await display(dayContext, true);
            } else {
                retryUnavailableDay.current = error.isNetworkError || [502, 503, 504].includes(error.status);
                console.error('Error:', error);
                toast.error(error?.message || 'Error al cargar rutina');
                setWorkoutState(prev => ({ ...prev, exercises: [] }));
            }
        } finally {
            dayRequestActive.current = false;
            setWorkoutState(prev => ({ ...prev, loading: false }));
        }
    }

    // Sesión de hoy de un ejercicio. Lo guardado sin señal y aún no entregado
    // manda: se muestra en el formulario en vez de pedirlo otra vez.
    function todaysSession(exercise, history) {
        const found = findTodayLog(history);
        const queued = operationsEnabled ? null : queuedSave({ exerciseId: exercise.id, logId: found?.id });
        return queued ? { id: found?.id ?? null, ...queued } : found;
    }

    // Marca ejercicios completos hoy a partir del mapa de historiales (sin red).
    // "Hoy" = día calendario CDMX (mismo criterio que el server).
    function applyCompletedFromHistories(exerciseList, historyMap, protectedIds = []) {
        const completed = [];
        for (const ex of exerciseList) {
            const todayLog = todaysSession(ex, historyMap[ex.id]);
            // No basta con "hay un log hoy": el Atajo registra 1 serie a la vez,
            // así que un log de hoy puede ser sesión PARCIAL (editable).
            if (todayLog && (todayLog.sets?.length || 0) >= ex.targetSets) {
                completed.push(ex.id);
                // Pre-carga volumen para el resumen (si finaliza sin re-guardar)
                if (!sessionResultsRef.current[ex.id]) {
                    sessionResultsRef.current[ex.id] = {
                        name: ex.name,
                        sets: todayLog.sets,
                        volume: sessionVolumeFromSets(todayLog.sets),
                        skipped: false
                    };
                }
            }
        }
        const checkedIds = new Set(exerciseList.map(ex => ex.id));
        setCompletedExerciseIds(prev => [...new Set([...prev.filter(id => !checkedIds.has(id)), ...completed, ...protectedIds])]);
    }

    async function loadExerciseData(exercise, index, historyMapOverride, protectedOverride) {
        if (!exercise?.id) {
            setSets([]);
            return;
        }
        currentExerciseIdRef.current = exercise.id;
        const mode = indexedStorageEnabled && typeof exerciseModes[exercise.id] === 'boolean' ? exerciseModes[exercise.id]
            : !!exercise.isUnilateral || (indexedStorageEnabled && workoutData[exercise.id]?.some(s => s.weightR !== '' && s.weightR != null || s.repsR !== '' && s.repsR != null));
        setIsUnilateral(!!mode);
        setCompletedAt(null);
        setTodayLogId(null);
        setTodaySessionVersion(null);
        const protectedOperation = (protectedOverride || localOperations)[exercise.id];
        if (protectedOperation) {
            setIsUnilateral(protectedOperation.payload.sets.some(s => s.weightRight != null || s.repsRight != null));
            const localSets = rowsFromOperation(protectedOperation.payload.sets);
            setCompletedAt(new Date(protectedOperation.payload.performedAt));
            setSets(localSets); prevSetsSnapshotRef.current = { exerciseId: exercise.id, sets: localSets }; return;
        }
        // El descanso NO se cancela al cambiar de ejercicio: tras guardar se avanza
        // ~300ms y sigues descansando en la siguiente pantalla. Solo se detiene al
        // terminar el timer, al tocar la X, o al salir del entreno.

        const targetSets = Math.max(1, Number(exercise.targetSets) || 3);
        const historyMap = historyMapOverride || historyByExerciseId;
        const history = historyMap[exercise.id];
        let todayLog = findTodayLog(history);
        if (operationsEnabled && workoutData[exercise.id]?.length && (todayLog?.id || sessionBases[exercise.id])) {
            // An older draft without a base remains editable/exportable, but
            // cannot acquire today's remote version without explicit review.
            setTodayLogId(sessionBases[exercise.id]?.logId || todayLog.id);
            setTodaySessionVersion(sessionBases[exercise.id]?.version || null);
            setSets(workoutData[exercise.id]);
            prevSetsSnapshotRef.current = { exerciseId: exercise.id, sets: workoutData[exercise.id] };
            return;
        }
        if (operationsEnabled && todayLog?.id) {
            try {
                const found = await api.getWorkoutSession(todayLog.id);
                if (currentExerciseIdRef.current !== exercise.id) return;
                todayLog = found;
                setTodaySessionVersion(found.sessionVersion);
                setSessionBases(prev => ({ ...prev, [exercise.id]: { logId: found.id, version: found.sessionVersion,
                    ...(conflictResolutionEnabled ? { snapshot: { ownerId: user.id, workoutLog: found, sessionVersion: found.sessionVersion } } : {}) } }));
            } catch { /* Without a reviewed version, replacement stays blocked. */ }
        }

        if (!operationsEnabled) todayLog = todaysSession(exercise, history);

        if (todayLog?.sets?.length) {
            if (todayLog.sets.some(s => s.weightRight != null || s.repsRight != null)) {
                setIsUnilateral(true);
            }
            const loggedSets = rowsFromLog(todayLog.sets);
            setTodayLogId(todayLog.id || null);

            if (loggedSets.length >= targetSets) {
                // Sesión completa de hoy — bloqueada + enlace a editar
                setSets(loggedSets);
                // Snapshot ANTES del efecto de detección: evita timer/push fantasma
                // al reabrir un ejercicio ya guardado (series ya completed:true).
                prevSetsSnapshotRef.current = { exerciseId: exercise.id, sets: loggedSets };
                try {
                    setCompletedAt(todayLog.date ? new Date(todayLog.date) : new Date());
                } catch {
                    setCompletedAt(new Date());
                }
                setCompletedExerciseIds(prev =>
                    prev.includes(exercise.id) ? prev : [...prev, exercise.id]
                );
                return;
            }

            // Sesión parcial (Atajo): series hechas + filas vacías, editable.
            // Guardar hace PUT sobre todayLogId (no POST nuevo).
            const emptySets = Array.from(
                { length: Math.max(0, targetSets - loggedSets.length) },
                makeEmptySet
            );
            const mergedSets = [...loggedSets, ...emptySets];
            setSets(mergedSets);
            prevSetsSnapshotRef.current = { exerciseId: exercise.id, sets: mergedSets };
            return;
        }

        if (workoutData[exercise.id] && Array.isArray(workoutData[exercise.id])) {
            // localStorage a medio llenar — sincroniza snapshot para no releer
            // completed:true como "recién marcadas".
            const cachedSets = workoutData[exercise.id];
            setSets(cachedSets);
            prevSetsSnapshotRef.current = { exerciseId: exercise.id, sets: cachedSets };
        } else {
            const newSets = Array.from({ length: targetSets }, makeEmptySet);
            setSets(newSets);
            prevSetsSnapshotRef.current = { exerciseId: exercise.id, sets: newSets };
        }
    }

    // Handlers

    const prevSetsSnapshotRef = useRestOnSetCompletion({
        sets, currentExercise, restTimer, exercises: workoutState.exercises, currentIndex: workoutState.currentIndex,
    });

    const { resolvedLoadStep, priorBestScore, suggestionByIndex } = useSetSuggestions({
        sets, currentExercise, isAlreadyLogged, isUnilateral, phase: workoutState.phase,
        currentLoadConfig, preloadedHistory, lastSession, suggestion,
    });

    const { updateSet, toggleComplete, setRIR, rirPrompt, setRirPrompt, answerRirPrompt, applySetSuggestion, copyWeightToAll, applySuggestion } =
        useSetEditing({ sets, setSets, isAlreadyLogged, isUnilateral, currentExercise, phase: workoutState.phase, suggestion, toast });

    function goToExercise(newIndex, options = {}) {
        if (newIndex < 0 || newIndex >= workoutState.exercises.length) return;

        // Scroll al inicio suavemente. El contenedor con scroll real es <main>
        // (ver Layout.jsx), no window — window.scrollTo aquí no hacía nada.
        document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });

        if (!options.skipSaveCurrent && currentExercise) {
            const currentExId = currentExercise.id;
            const updatedWorkoutData = { ...workoutData, [currentExId]: sets };
            setWorkoutData(updatedWorkoutData);
        }
        setWorkoutState(prev => ({ ...prev, currentIndex: newIndex }));
        loadExerciseData(workoutState.exercises[newIndex], newIndex);
    }

    async function loadHistoryModal() {
        if (!currentExercise) return;
        setUIState(prev => ({ ...prev, loading: true }));
        try {
            const data = await api.getExerciseHistory(currentExercise.id);
            setUIState(prev => ({
                ...prev,
                history: data,
                showHistory: true,
                loading: false
            }));
        } catch {
            toast.error('Error al cargar historial');
            setUIState(prev => ({ ...prev, loading: false }));
        }
    }

    async function handlePrimaryAction() {
        if (originalDay !== mexicoCityDateStr()) {
            saveToStorage({ ...workoutData, [currentExercise.id]: sets }, completedExerciseIds, skippedExerciseIds);
            toast.error('Cambió el día en CDMX. El borrador conserva su fecha original y requiere revisión.');
            return;
        }
        if (isAlreadyLogged) {
            if (workoutState.currentIndex < workoutState.exercises.length - 1) {
                goToExercise(workoutState.currentIndex + 1);
            } else {
                finishWorkout();
            }
            return;
        }

        if (isUnilateral) {
            const incompleteSide = sets.some(s =>
                (s.weight || s.reps) && (!s.weightR || !s.repsR)
            );
            if (incompleteSide) {
                toast.error('En unilateral, completa izq y der en cada serie con datos');
                return;
            }
        }

        const validSets = setsToSave(sets, {
            isUnilateral,
            withIds: conflictResolutionEnabled && todayLogId && sessionBases[currentExercise.id]?.snapshot,
        });

        if (validSets.length === 0) {
            toast.error('Registra al menos 1 serie');
            return;
        }

        const missingRir = validSets.some(s => s.rpe == null);
        if (missingRir) {
            toast.error('Marca el RIR (0–3) en cada serie con peso y reps');
            return;
        }

        const target = currentExercise?.targetSets || validSets.length;
        if (validSets.length < target) {
            const ok = window.confirm(
                `Solo registraste ${validSets.length} de ${target} series. ¿Guardar igual?`
            );
            if (!ok) return;
        }

        setUIState(prev => ({ ...prev, saving: true }));

        try {
            // Sesión parcial del Atajo: PUT sobre todayLogId (no POST nuevo).
            const result = todayLogId
                ? await api.updateWorkoutSession(todayLogId, validSets, currentExercise.id, { ownerId: user.id, expectedVersion: todaySessionVersion,
                    baseSets: historyByExerciseId[currentExercise.id]?.find(log => log.id === todayLogId)?.sets,
                    ...(conflictResolutionEnabled ? { baseSnapshot: sessionBases[currentExercise.id]?.snapshot } : {}) })
                : await api.logWorkout(currentExercise.id, validSets, null, { ownerId: user.id });
            const { workoutLog, queued } = result;
            if (result.sessionVersion) setTodaySessionVersion(result.sessionVersion);
            setCompletedExerciseIds(prev => [...prev, currentExercise.id]);
            setCompletedAt(workoutLog?.date ? new Date(workoutLog.date) : new Date());
            if (workoutLog?.id) setTodayLogId(workoutLog.id);
            setWorkoutData(prev => {
                const updated = { ...prev };
                delete updated[currentExercise.id];
                return updated;
            });

            // Actualiza el caché de historial para que al volver a este ejercicio
            // (o recalcular sugerencia del siguiente) no sirva data vieja.
            if (workoutLog && currentExercise?.id) {
                setHistoryByExerciseId(prev => {
                    const prevList = prev[currentExercise.id] || [];
                    const rest = prevList.filter(l => l.id !== workoutLog.id);
                    return { ...prev, [currentExercise.id]: [workoutLog, ...rest] };
                });
            }

            // Acumula para el resumen post-sesión
            sessionResultsRef.current[currentExercise.id] = {
                name: currentExercise.name,
                sets: validSets,
                volume: sessionVolumeFromSets(validSets),
                skipped: false
            };
            // Si estaba saltado y ahora se guardó, quitar del set de saltados
            setSkippedExerciseIds(prev => prev.filter(id => id !== currentExercise.id));

            if (queued) {
                toast.info(result.reason || 'Guardado local — pendiente de confirmar en el servidor');
            } else {
                toast.success('¡Guardado!');
            }
            if (navigator.vibrate) navigator.vibrate([50, 100, 50]);

            if (workoutState.currentIndex < workoutState.exercises.length - 1) {
                const nextIndex = workoutState.currentIndex + 1;
                setTimeout(() => goToExercise(nextIndex, { skipSaveCurrent: true }), 300);
            } else {
                finishWorkout();
            }
        } catch (error) {
            console.error('Save error:', error);
            toast.error(error?.message || 'Error al guardar; conserva los datos antes de salir');
        } finally {
            setUIState(prev => ({ ...prev, saving: false }));
        }
    }

    async function finishWorkout() {
        restTimer.stop();
        const summary = buildSessionSummary({
            exercises: workoutState.exercises, dayName: workoutState.dayName, results: sessionResultsRef.current,
            completedExerciseIds, skippedExerciseIds, historyByExerciseId, workoutData,
        });
        if (!await saveToStorage({ ...workoutData, [currentExercise.id]: sets }, completedExerciseIds, skippedExerciseIds)) {
            toast.error('No se pudo conservar el borrador. Copia tus datos antes de salir.');
            return;
        }
        setSessionSummary(summary);
        setUIState(prev => ({ ...prev, showSuccess: true }));
    }

    function skipExercise() {
        if (!currentExercise || isAlreadyLogged) return;
        const ok = window.confirm(
            `¿Saltar "${currentExercise.name}"?\nNo se registra nada de este ejercicio hoy. Puedes volver a él con los puntos de arriba.`
        );
        if (!ok) return;

        sessionResultsRef.current[currentExercise.id] = {
            name: currentExercise.name,
            sets: [],
            volume: 0,
            skipped: true
        };
        setSkippedExerciseIds(prev => [...new Set([...prev, currentExercise.id])]);
        setWorkoutData(prev => {
            const next = { ...prev };
            delete next[currentExercise.id];
            return next;
        });
        restTimer.stop();
        toast.info('Ejercicio saltado');

        // Siguiente no completado (los saltados cuentan como “resueltos” para el avance)
        const exs = workoutState.exercises;
        const resolved = new Set([...completedExerciseIds, ...skippedExerciseIds, currentExercise.id]);
        let nextIdx = -1;
        for (let i = workoutState.currentIndex + 1; i < exs.length; i++) {
            if (!resolved.has(exs[i].id)) { nextIdx = i; break; }
        }
        if (nextIdx === -1) {
            for (let i = 0; i < workoutState.currentIndex; i++) {
                if (!resolved.has(exs[i].id)) { nextIdx = i; break; }
            }
        }
        if (nextIdx >= 0) goToExercise(nextIdx);
        else finishWorkout();
    }

    function toggleUnilateral() {
        if (isAlreadyLogged) return;
        if (indexedStorageEnabled) setExerciseModes(prev => ({ ...prev, [currentExercise.id]: !isUnilateral }));
        setIsUnilateral(!isUnilateral);
    }

    if (workoutState.loading) return <WorkoutSkeleton />;

    // Día vacío / no encontrado: no seguir al UI que asume currentExercise
    if (!workoutState.exercises.length) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center gap-3">
                <AlertTriangle size={32} className="text-[var(--warning)]" />
                <p className="font-bold text-lg">No se pudo abrir este día</p>
                <p className="text-sm text-[var(--text-secondary)]">
                    Puede que la rutina se haya actualizado o el día ya no esté disponible.
                </p>
                <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="mt-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-sm"
                >
                    Volver al inicio
                </button>
            </div>
        );
    }

    if (uiState.showSuccess && sessionSummary) return <SessionSummary summary={sessionSummary} onHome={() => navigate('/')} />;

    return (
        <div className="workout-screen min-h-[calc(100dvh-4rem)] max-w-lg mx-auto">
            {offlineContext && <p role="status" className="mb-3 text-sm text-amber-400">Sin conexión: recuperamos el día del borrador de esta cuenta. El historial mostrado puede estar desactualizado; los guardados esperan comprobante.</p>}

            <RestTimerPill restTimer={restTimer} />

            {/* Header flotante Liquid Glass */}
            <WorkoutTopBar
                dayName={workoutState.dayName}
                exercises={workoutState.exercises}
                currentIndex={workoutState.currentIndex}
                completedExerciseIds={completedExerciseIds}
                skippedExerciseIds={skippedExerciseIds}
                onBack={() => navigate(-1)}
                onSelect={goToExercise}
                onHistory={loadHistoryModal}
            />

            {persistenceError && <p role="alert" className="text-sm text-red-400 mb-3">{persistenceError}</p>}
            {/* Título + meta (compacto) */}
            <ExerciseHeader
                currentExercise={currentExercise}
                currentIndex={workoutState.currentIndex}
                total={workoutState.exercises.length}
                phase={workoutState.phase}
                pendingSync={pendingSync}
                isAlreadyLogged={isAlreadyLogged}
                isUnilateral={isUnilateral}
                resolvedLoadStep={resolvedLoadStep}
                goalTarget={goalTarget}
                onSelect={goToExercise}
                onToggleUnilateral={toggleUnilateral}
                onConfigureLoadStep={() => setShowLoadStepModal(true)}
            />

            {/* Estado del ejercicio (solo si aplica) */}
            <ExerciseStatus
                skipped={skippedExerciseIds.includes(currentExercise?.id)}
                isAlreadyLogged={isAlreadyLogged}
                pendingSync={pendingSync}
                completedAt={completedAt}
                todayLogId={todayLogId}
                user={user}
            />

            {/* Prescripción unificada ARRIBA de Serie 1 */}
            <PrescriptionCard
                isAlreadyLogged={isAlreadyLogged}
                suggestion={suggestion}
                suggestionByIndex={suggestionByIndex}
                lastSession={lastSession}
                previousBest={previousBest}
                phase={workoutState.phase}
                resolvedLoadStep={resolvedLoadStep}
                onApplySet={applySetSuggestion}
                onApplyAll={applySuggestion}
            />

            <h2 className="workout-set-heading">Series <span>{sets.filter(set => set.completed).length} de {sets.length}</span></h2>
            <div className="space-y-2.5">
                {sets.map((set, i) => (
                    <SetCard
                        key={i}
                        set={set}
                        index={i}
                        onUpdate={updateSet}
                        onToggle={toggleComplete}
                        onSetRIR={setRIR}
                        isLocked={isAlreadyLogged}
                        previousBestScore={priorBestScore ?? (previousBest ? estimate1RM(previousBest) : null)}
                        isUnilateral={isUnilateral}
                        lastSet={lastSession?.sets?.[i] || null}
                        setSuggestion={suggestionByIndex[i] || null}
                        onApplySetSuggestion={applySetSuggestion}
                    />
                ))}
            </div>
            {!isAlreadyLogged && (
                <div className="flex items-center justify-center gap-2 mt-3">
                    <button
                        type="button"
                        onClick={() => setSets(prev => [...prev, makeEmptySet()])}
                        className="text-xs font-bold text-[var(--primary)] bg-[var(--bg-card)] border border-[var(--border)] px-3.5 py-2 rounded-full min-h-[40px] active:scale-95"
                    >
                        + Añadir serie
                    </button>
                    {sets.length > (currentExercise?.targetSets || 1) && !sets[sets.length - 1]?.completed && (
                        <button
                            type="button"
                            onClick={() => setSets(prev => prev.slice(0, -1))}
                            className="text-xs font-semibold text-[var(--text-secondary)] bg-[var(--bg-card)] border border-[var(--border)] px-3.5 py-2 rounded-full min-h-[40px] active:scale-95"
                        >
                            Quitar última
                        </button>
                    )}
                </div>
            )}

            {/* Pregunta RIR obligatoria al completar serie */}
            {rirPrompt && <RirDialog index={rirPrompt.index} onClose={() => setRirPrompt(null)} onAnswer={answerRirPrompt} />}

            {/* Modal de salto real de barra / polea / máquina */}
            {showLoadStepModal && currentExercise && (
                <LoadStepDialog
                    exerciseName={currentExercise.name}
                    initialConfig={currentLoadConfig}
                    resolvedStep={resolvedLoadStep}
                    saving={savingLoadConfig}
                    onSave={handleSaveLoadConfig}
                    onClose={() => setShowLoadStepModal(false)}
                />
            )}

            {/* Botón Copiar Peso (Solo si hay datos y no está bloqueado) */}
            {!isAlreadyLogged && sets[0]?.weight && sets.length > 1 && (
                <div className="flex justify-center mt-5">
                    <button
                        onClick={copyWeightToAll}
                        data-liquid-lens="pill"
                        className="workout-pill-btn liquid-surface flex items-center gap-2 text-xs font-bold text-[var(--text-primary)] px-5 py-2.5 min-h-[44px] transition-transform active:scale-95"
                    >
                        <Dumbbell size={14} className="text-[var(--primary)]" />
                        <span>Copiar {sets[0].weight}kg a todo</span>
                    </button>
                </div>
            )}

            {/* Botón de acción + saltar */}
            <WorkoutActions
                saving={uiState.saving}
                isAlreadyLogged={isAlreadyLogged}
                hasValidSets={hasValidSets}
                currentIndex={workoutState.currentIndex}
                total={workoutState.exercises.length}
                canFinish={completedExerciseIds.length > 0 || skippedExerciseIds.length > 0}
                onPrimary={handlePrimaryAction}
                onSkip={skipExercise}
                onFinish={finishWorkout}
            />

            {/* History Modal */}
            {uiState.showHistory && (
                <HistorySheet
                    history={uiState.history}
                    exerciseName={currentExercise?.name}
                    onClose={() => setUIState(prev => ({ ...prev, showHistory: false }))}
                />
            )}
        </div>
    );
}
