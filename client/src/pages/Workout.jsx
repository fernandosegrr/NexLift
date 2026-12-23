import RirDialog from '../features/workouts/RirDialog';
import LoadStepDialog from '../features/workouts/LoadStepDialog';
import SetCard from '../features/workouts/SetCard';
import { useRestTimer } from '../features/workouts/useRestTimer';
import { formRirToStoredRpe, storedRpeToFormRir } from '../generated/training.js';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Check, Save, Trophy, History, X, ChevronLeft, ChevronRight,
    Target, ArrowRight, TrendingUp, Sparkles, Dumbbell, AlertTriangle, Percent, Pencil, FileDown, Loader2, SlidersHorizontal
} from 'lucide-react';
import { api, operationRuntime, operationsEnabled } from '../services/api';
import { useToast } from '../components/ui/Toast';
import { Portal } from '../components/ui/Portal';
import {
    computeHypertrophySuggestion,
    suggestHypertrophyNextSet,
    resolveExerciseLoadStep,
    resolveWeightIncrement,
    computeWorkoutSuggestion,
    effectiveWorkoutSet,
    roundWorkoutWeight,
    parseRepRange
} from '../utils/smartLoading';
import { hasPendingWrite, subscribeQueueChange } from '../services/offlineQueue';
import { pendingSave as queuedSave } from '../services/offlineSync';
import { canonicalExerciseKey } from '../utils/exerciseName';
import { getCurrentGoalTarget } from '../utils/goalPlanner';
import { mexicoCityDateStr } from '../utils/dates';
import { downloadSessionPdf } from '../utils/sessionPdf';
import { useAuth } from '../context/AuthContext';
import { usePreparedDraft } from '../storage/usePreparedDraft';
import DraftBoundary from '../components/layout/DraftBoundary';
import { conflictResolutionEnabled, indexedStorageEnabled } from '../storage/runtime';

// Fila vacía de serie — siempre incluye L/R para no romper el toggle a unilateral
// a mitad de ejercicio ni las sesiones parciales del Atajo.
function makeEmptySet() {
    return { weight: '', reps: '', weightR: '', repsR: '', rir: null, completed: false };
}

// ==================== CUSTOM HOOKS ====================

// Drafts are account/day scoped. Legacy and earlier-day drafts remain available
// for explicit recovery in the synchronization panel; they are never auto-loaded.
function useWorkoutPersistence(dayId, ownerId) {
    const store = usePreparedDraft('workout', dayId, ownerId);
    const [initial] = useState(() => {
        try { return { data: store.load() || {}, error: null }; }
        catch (error) { return { data: {}, error: error.message }; }
    });
    const [workoutData, setWorkoutData] = useState(initial.data.workoutData || {});
    const [sessionBases, setSessionBases] = useState(initial.data.sessionBases || {});
    const [dayContext, setDayContext] = useState(initial.data.dayContext || null);
    const [exerciseModes, setExerciseModes] = useState(initial.data.exerciseModes || {});
    const [completedExerciseIds, setCompletedExerciseIds] = useState(initial.data.completedExerciseIds || []);
    const [skippedExerciseIds, setSkippedExerciseIds] = useState(initial.data.skippedExerciseIds || []);
    const [persistenceError, setPersistenceError] = useState(initial.error);
    const saveToStorage = useCallback(async (data, completed, skipped = []) => {
        try {
            if (initial.error) throw new Error(initial.error);
            await store.save({ workoutData: data, completedExerciseIds: completed, skippedExerciseIds: skipped, sessionBases,
                ...(indexedStorageEnabled ? { dayContext, exerciseModes } : {}) });
            setPersistenceError(null);
            return true;
        } catch (error) {
            setPersistenceError(`No se pudo guardar el borrador: ${error.message}. Copia tus datos antes de salir.`);
            return false;
        }
    }, [store, initial.error, sessionBases, dayContext, exerciseModes]);
    return { workoutData, setWorkoutData, completedExerciseIds, setCompletedExerciseIds,
        skippedExerciseIds, setSkippedExerciseIds, saveToStorage,
        persistenceError, originalDay: store.originalDay, sessionBases, setSessionBases, dayContext, setDayContext, exerciseModes, setExerciseModes };
}

// Alias locales: effectiveSet/roundWeight se usan en varios sitios del archivo
// (SetCard, goalSessions, calentamiento). La lógica canónica vive en smartLoading.js.
const effectiveSet = effectiveWorkoutSet;
const roundWeight = roundWorkoutWeight;

// 1RM estimado (Epley) sobre la serie efectiva
function estimate1RM(set) {
    const e = effectiveSet(set);
    return e.weight * (1 + e.reps / 30);
}

// Deriva mejor anterior + sugerencia + sesiones de goal a partir de un array de
// historial ya cargado (DESC). Extraída para reusar el caché de fetchDay sin un
// GET /history extra por cada cambio de ejercicio.
// eslint-disable-next-line no-unused-vars
function deriveHistoryDerived(history, targetReps, muscleGroup, phase, exerciseName) {
    const sessions = (history || []).filter(s => Array.isArray(s?.sets) && s.sets.length > 0);
    if (sessions.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }

    const allSets = sessions.flatMap(s => s.sets).filter(Boolean);
    if (allSets.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }
    const previousBest = allSets.reduce(
        (b, s) => (estimate1RM(s) > estimate1RM(b) ? s : b),
        allSets[0]
    );

    // Comparativa = sesión ANTERIOR a hoy (DESC). Si sessions[0] es de hoy
    // (recién guardado o reabierto), usamos la siguiente — si no, se "compara"
    // consigo misma y el delta siempre sale 0 / vacío.
    const todayKey = mexicoCityDateStr();
    const priorSessions = sessions.filter(
        s => mexicoCityDateStr(new Date(s.date)) !== todayKey
    );
    const prior = priorSessions[0] || null;
    const lastSession = prior
        ? {
            date: prior.date,
            sets: [...(prior.sets || [])].sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0))
        }
        : null;

    // S1 (entre sesiones): anclar en la sesión pasada, NO en un log parcial de hoy
    // (misma regla que GET /api/shortcuts/next-set). Si solo hay datos de hoy, cae a eso.
    const increment = resolveWeightIncrement(muscleGroup, exerciseName);
    const anchorSessions = priorSessions.length > 0 ? priorSessions : sessions;
    const raw = computeWorkoutSuggestion(anchorSessions, targetReps, increment, phase);
    const suggestion = (raw && phase === 'deload')
        ? { ...raw, weight: roundWeight(raw.weight * 0.9, increment, raw.weight) }
        : raw;

    // goalPlanner espera ASC (regresión lineal: más viejo primero)
    const goalSessions = sessions.slice().reverse().map(s => {
        const validSets = s.sets.map(effectiveSet).filter(x => x.weight > 0 && x.reps > 0);
        const bestSet = validSets.reduce(
            (b, x) => (estimate1RM(x) > estimate1RM(b) ? x : b),
            validSets[0]
        );
        return {
            date: s.date,
            best1RM: validSets.length ? estimate1RM(bestSet) : 0,
            weight: bestSet?.weight,
            reps: bestSet?.reps,
            sets: validSets
        };
    });

    return { previousBest, suggestion, goalSessions, lastSession };
}

function deriveHypertrophyHistory(history, targetReps, muscleGroup, phase, exerciseName, loadConfig = null) {
    const sessions = (history || []).filter(s => Array.isArray(s?.sets) && s.sets.length > 0);
    if (sessions.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }

    const allSets = sessions.flatMap(s => s.sets).filter(Boolean);
    if (allSets.length === 0) {
        return { previousBest: null, suggestion: null, goalSessions: [], lastSession: null };
    }
    const previousBest = allSets.reduce(
        (b, s) => (estimate1RM(s) > estimate1RM(b) ? s : b),
        allSets[0]
    );

    const todayKey = mexicoCityDateStr();
    const priorSessions = sessions.filter(
        s => mexicoCityDateStr(new Date(s.date)) !== todayKey
    );
    const prior = priorSessions[0] || null;
    const lastSession = prior
        ? {
            date: prior.date,
            sets: [...(prior.sets || [])].sort((a, b) => (a.setNumber || 0) - (b.setNumber || 0))
        }
        : null;

    const anchorSessions = priorSessions.length > 0 ? priorSessions : sessions;
    const suggestion = computeHypertrophySuggestion(anchorSessions, targetReps, {
        muscleGroup,
        exerciseName,
        phase,
        config: loadConfig
    });

    const goalSessions = sessions.slice().reverse().map(s => {
        const validSets = s.sets.map(effectiveSet).filter(x => x.weight > 0 && x.reps > 0);
        const bestSet = validSets.reduce(
            (b, x) => (estimate1RM(x) > estimate1RM(b) ? x : b),
            validSets[0]
        );
        return {
            date: s.date,
            best1RM: validSets.length ? estimate1RM(bestSet) : 0,
            weight: bestSet?.weight,
            reps: bestSet?.reps,
            sets: validSets
        };
    });

    return { previousBest, suggestion, goalSessions, lastSession };
}

// Hook para gestión de historial de ejercicio (mejor marca previa + sugerencia).
// `preloadedHistory`: si el padre ya trajo el historial en batch (fetchDay), se
// usa directo y se evita un round-trip. Si es undefined, hace fetch propio
// (p.ej. tras invalidar el caché al guardar).
function useExerciseHistory(exerciseId, targetReps, muscleGroup, phase, exerciseName, preloadedHistory, loadConfig = null) {
    const [previousBest, setPreviousBest] = useState(null);
    const [suggestion, setSuggestion] = useState(null);
    const [loading, setLoading] = useState(false);
    const [goalSessions, setGoalSessions] = useState([]);
    const [lastSession, setLastSession] = useState(null);
    const currentRequestRef = useRef(null);

    useEffect(() => {
        // Reset derived remote history when the selected exercise changes, never the workout draft.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreviousBest(null);
        setSuggestion(null);
        setGoalSessions([]);
        setLastSession(null);
        if (!exerciseId) return;

        const requestId = Symbol(exerciseId);
        currentRequestRef.current = requestId;

        function apply(history) {
            if (currentRequestRef.current !== requestId) return;
            const derived = deriveHypertrophyHistory(history, targetReps, muscleGroup, phase, exerciseName, loadConfig);
            setPreviousBest(derived.previousBest);
            setSuggestion(derived.suggestion);
            setGoalSessions(derived.goalSessions);
            setLastSession(derived.lastSession);
            setLoading(false);
        }

        // Caché del día disponible (incluso array vacío = "sin historial, no refetch")
        if (preloadedHistory !== undefined) {
            setLoading(false);
            apply(preloadedHistory);
            return;
        }

        setLoading(true);
        (async () => {
            try {
                const history = await api.getExerciseHistory(exerciseId);
                apply(history);
            } catch {
                if (currentRequestRef.current === requestId) {
                    setPreviousBest(null);
                    setSuggestion(null);
                    setGoalSessions([]);
                    setLastSession(null);
                    setLoading(false);
                }
            }
        })();
        return () => { if (currentRequestRef.current === requestId) currentRequestRef.current = null; };
    }, [exerciseId, targetReps, muscleGroup, phase, exerciseName, preloadedHistory, loadConfig]);

    return { previousBest, suggestion, loading, goalSessions, lastSession };
}

function sessionVolumeFromSets(sets) {
    let v = 0;
    for (const s of sets || []) {
        // Acepta strings del form y números del API
        const w = parseFloat(s.weight);
        const r = parseFloat(s.reps);
        if (Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0) {
            v += w * r;
        }
        const wR = s.weightRight != null ? parseFloat(s.weightRight)
            : (s.weightR != null && s.weightR !== '' ? parseFloat(s.weightR) : NaN);
        const rR = s.repsRight != null ? parseFloat(s.repsRight)
            : (s.repsR != null && s.repsR !== '' ? parseFloat(s.repsR) : NaN);
        if (Number.isFinite(wR) && Number.isFinite(rR) && wR > 0 && rR > 0) {
            v += wR * rR;
        }
    }
    return v;
}

/** Log de HOY (CDMX) en un historial DESC, si existe. */
function findTodayLog(history) {
    if (!history?.length) return null;
    const today = mexicoCityDateStr();
    return history.find(h => mexicoCityDateStr(new Date(h.date)) === today) || null;
}

/** Compara lo que YA escribiste/marcaste vs la misma serie de la sesión pasada. No es una sugerencia. */
// Objetivo activo (no alcanzado) para el ejercicio actual, si existe — reusa la
// misma lógica de predicción que GoalCard.jsx (client/src/utils/goalPlanner.js),
// sin fusionarse con computeSuggestion/Smart Loading (algoritmos deliberadamente
// separados, ver CLAUDE.md).
function useGoalChip(exerciseName, goals, goalSessions) {
    return useMemo(() => {
        if (!exerciseName || !goals || goals.length === 0) return null;
        const key = canonicalExerciseKey(exerciseName);
        const goal = goals.find(g => !g.achievedAt && canonicalExerciseKey(g.exerciseName) === key);
        if (!goal) return null;
        return getCurrentGoalTarget(goal, { sessions: goalSessions || [] });
    }, [exerciseName, goals, goalSessions]);
}

// Hook para el temporizador visual de descanso (respaldo cliente de la notificación
// push de scheduleRestReminder, que no es fiable en iOS Safari/PWA). Cuenta hacia
// atrás desde `seconds` y se puede reiniciar llamando a start() de nuevo.
// ==================== COMPONENTES UI ====================

const SkeletonLoader = () => (
    <div className="space-y-6 w-full animate-pulse p-4 max-w-lg mx-auto">
        <div className="flex justify-between items-center mb-6">
            <div className="h-8 bg-[var(--bg-card)] rounded-lg w-1/3" />
            <div className="h-8 bg-[var(--bg-card)] rounded-full w-8" />
        </div>
        <div className="h-32 bg-[var(--bg-card)] rounded-2xl w-full mb-6" />
        {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-[var(--bg-card)] rounded-xl w-full" />
        ))}
    </div>
);

// Preguntas RIR (obligatorio al completar) — lenguaje de gym, no jerga fría
// Aviso por fase del bloque activo (nunca silencioso). Compacto en chips del header.
// Clases Tailwind literales completas — el compilador no genera las interpoladas.
const PHASE_BANNER = {
    deload: {
        title: 'Descarga',
        desc: 'Descarga (~-12% en escalones reales para facilitar recuperación)',
        Icon: AlertTriangle,
        wrapperClass: 'bg-[var(--warning)]/10 border-[var(--warning)]/20',
        titleClass: 'text-[var(--warning)]',
        descClass: 'text-[var(--warning)]/80'
    },
    intensification: {
        title: 'Intensificación',
        desc: 'Enfoque de fuerza: exige completar el rango antes de subir carga',
        Icon: TrendingUp,
        wrapperClass: 'bg-[var(--primary)]/10 border-[var(--primary)]/20',
        titleClass: 'text-[var(--primary)]',
        descClass: 'text-[var(--primary)]/80'
    },
    accumulation: {
        title: 'Acumulación',
        desc: 'Construcción de volumen con doble progresión dentro del rango',
        Icon: Dumbbell,
        wrapperClass: 'bg-[var(--primary)]/10 border-[var(--primary)]/20',
        titleClass: 'text-[var(--primary)]',
        descClass: 'text-[var(--primary)]/80'
    }
};

// Guía de calentamiento — puramente informativa, parte del peso de trabajo
// objetivo (o respaldo proporcional al 1RM estimado) redondeado al escalón real.
const RAMP_STEPS = [
    { pct: 0.5, reps: 6 },
    { pct: 0.7, reps: 4 },
    { pct: 0.85, reps: 2 }
];

function snapWarmupWeight(rawWeight, increment, availableLoads = []) {
    if (!Number.isFinite(rawWeight) || rawWeight <= 0) return 0;
    if (Array.isArray(availableLoads) && availableLoads.length > 0) {
        return availableLoads.reduce((best, w) => (Math.abs(w - rawWeight) < Math.abs(best - rawWeight) ? w : best), availableLoads[0]);
    }
    return roundWeight(rawWeight, increment, rawWeight);
}

function WarmupCalculator({ workingWeight, base1RM, increment, availableLoads = [] }) {
    const [customPct, setCustomPct] = useState('70');

    const anchorWeight = workingWeight > 0 ? workingWeight : (base1RM ? base1RM * 0.78 : 0);
    if (!anchorWeight) return null;

    const pctNum = parseFloat(customPct);
    const customWeight = pctNum > 0
        ? snapWarmupWeight(anchorWeight * (pctNum / 100), increment, availableLoads)
        : null;

    return (
        <details className="text-[10px] text-[var(--text-secondary)] bg-[var(--bg-card)] rounded-2xl border border-[var(--border)]">
            <summary className="p-2.5 min-h-[40px] cursor-pointer flex items-center gap-1 select-none">
                <Percent size={11} className="text-[var(--primary)]" />
                <span className="font-bold text-[var(--primary)]">Calculadora de calentamiento</span>
                <span className="ml-auto text-[9px] opacity-75">sobre {Math.round(anchorWeight * 10) / 10} kg</span>
            </summary>
            <div className="px-2.5 pb-3 space-y-2.5">
                <div className="flex gap-2 pt-1">
                    {RAMP_STEPS.map(({ pct, reps }) => (
                        <div key={pct} className="flex-1 flex flex-col items-center gap-0.5 bg-[var(--bg-dark)]/50 rounded-lg px-2 py-1.5">
                            <span className="text-[9px] uppercase tracking-wide">{Math.round(pct * 100)}%</span>
                            <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                                {snapWarmupWeight(anchorWeight * pct, increment, availableLoads)}kg
                            </span>
                            <span className="text-[9px]">× {reps}</span>
                        </div>
                    ))}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
                    <span>Serie a</span>
                    <input
                        type="number"
                        inputMode="numeric"
                        value={customPct}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => setCustomPct(e.target.value)}
                        className="w-12 bg-[var(--bg-dark)]/50 rounded px-1 py-0.5 text-center text-[var(--text-primary)] font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[var(--primary)]/50"
                    />
                    <span>% =</span>
                    <span className="font-bold text-[var(--text-primary)] tabular-nums">
                        {customWeight != null ? `${customWeight}kg` : '—'}
                    </span>
                </div>
            </div>
        </details>
    );
}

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
    const [configByExerciseId, setConfigByExerciseId] = useState({});
    const [historiesLoaded, setHistoriesLoaded] = useState(false);
    const [showLoadStepModal, setShowLoadStepModal] = useState(false);
    const [savingLoadConfig, setSavingLoadConfig] = useState(false);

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

    // Objetivos activos del usuario — lista pequeña, independiente del ejercicio
    // actual, se carga una sola vez (no en cada cambio de ejercicio).
    const [goals, setGoals] = useState([]);
    useEffect(() => {
        api.getGoals().then(setGoals).catch(() => {});
    }, []);
    const goalTarget = useGoalChip(currentExercise?.name, goals, goalSessions);

    // P3: ¿el ejercicio actual tiene una escritura offline pendiente de
    // sincronizar? Se re-evalúa al cambiar de ejercicio y cuando la cola cambia
    // (se encola algo nuevo al guardar sin red, o el replay la vacía al volver
    // la conexión) — nunca un poll, vía suscripción de offlineQueue.js.
    const [pendingSync, setPendingSync] = useState(false);
    useEffect(() => {
        if (!currentExercise) { setPendingSync(false); return undefined; }
        const refresh = () => {
            try { setPendingSync(hasPendingWrite(currentExercise.id)); } catch { setPendingSync(true); }
            if (operationsEnabled) void operationRuntime().store.list(user.id, { includeHistory: false }).then(items => {
                if (currentExerciseIdRef.current === currentExercise.id) setPendingSync(hasPendingWrite(currentExercise.id)
                    || items.some(item => !['confirmed', 'resolved_preserved'].includes(item.status) && (item.payload.exerciseId === currentExercise.id || item.payload.logId === todayLogId)));
            }).catch(() => setPendingSync(true));
        };
        refresh();
        const old = subscribeQueueChange(refresh);
        const next = operationsEnabled ? operationRuntime().store.subscribe(refresh) : () => {};
        return () => { old(); next(); };
    }, [currentExercise, user.id, todayLogId]);

    // Algo en cola llegó al servidor con la pantalla abierta: el historial en
    // memoria no lo tiene y el ejercicio se vería vacío.
    useEffect(() => {
        if (operationsEnabled || !workoutState.exercises.length) return undefined;
        let live = true;
        const refresh = async () => {
            const pairs = await Promise.all(workoutState.exercises.map(async ex =>
                [ex.id, await api.getExerciseHistory(ex.id).catch(() => null)]));
            if (!live) return;
            const fresh = Object.fromEntries(pairs.filter(([, history]) => Array.isArray(history)));
            setHistoryByExerciseId(prev => ({ ...prev, ...fresh }));
            // Si el formulario abierto ya existe en el servidor, guardar lo edita.
            const log = findTodayLog(fresh[currentExerciseIdRef.current]);
            if (log) setTodayLogId(log.id);
        };
        window.addEventListener('nexlift-remote-commit', refresh);
        return () => { live = false; window.removeEventListener('nexlift-remote-commit', refresh); };
    }, [workoutState.exercises]);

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
            const routines = await api.getRoutines();
            let found = false;
            for (const routine of routines) {
                const day = (routine.days || []).find(d => d.id === dayId);
                if (!day) continue;
                found = true;

                const exercises = Array.isArray(day.exercises) ? day.exercises : [];

                // Batch de historiales y configs reales sin 404 por ejercicio
                const [pairs, remoteLoadConfigs] = await Promise.all([
                    Promise.all(
                        exercises.map(async (ex) => {
                            try {
                                const h = await api.getExerciseHistory(ex.id);
                                return [ex.id, Array.isArray(h) ? h : []];
                            } catch {
                                return [ex.id, []];
                            }
                        })
                    ),
                    api.getExerciseLoadConfigs().catch(() => ({ configs: {}, byName: {} })),
                ]);
                const map = Object.fromEntries(pairs);
                const resolvedConfigs = Object.fromEntries(exercises.map((ex) => {
                    const nameKey = ex.name?.trim().toLowerCase();
                    const remoteCfg = remoteLoadConfigs?.configs?.[ex.id] || (nameKey ? remoteLoadConfigs?.byName?.[nameKey] : null);
                    if (remoteCfg) return [ex.id, remoteCfg];
                    try {
                        const canonKey = canonicalExerciseKey(ex.name);
                        const scoped = localStorage.getItem(`nexlift_load_step:${user.id}:${canonKey}`)
                            || localStorage.getItem(`nexlift_load_step:${ex.id}`);
                        return [ex.id, scoped ? JSON.parse(scoped) : null];
                    } catch {
                        return [ex.id, null];
                    }
                }));
                setConfigByExerciseId(resolvedConfigs);
                const context = { ownerId: user.id, dayId, originalDay, exercises, dayName: day.dayName || '',
                    phase: routine.phase || null, historyByExerciseId: map };
                if (indexedStorageEnabled) setDayContext(context);
                await display(context);
                break;
            }
            if (!found) {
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
            const localSets = protectedOperation.payload.sets.map(s => ({ weight: String(s.weight), reps: String(s.reps),
                weightR: s.weightRight == null ? '' : String(s.weightRight), repsR: s.repsRight == null ? '' : String(s.repsRight),
                rir: storedRpeToFormRir(s.rpe), completed: s.completed }));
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
            const loggedSets = todayLog.sets.map(s => ({
                id: s.id,
                // weight/reps null del API reventaban .toString() y crasheaban al reabrir
                weight: s.weight != null ? String(s.weight) : '',
                reps: s.reps != null ? String(s.reps) : '',
                weightR: s.weightRight != null ? String(s.weightRight) : '',
                repsR: s.repsRight != null ? String(s.repsRight) : '',
                rir: storedRpeToFormRir(s.rpe),
                completed: s.completed ?? true
            }));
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

    // Descanso entre SERIES del mismo ejercicio: se dispara al marcar una serie
    // como completada (no al terminar el ejercicio completo). El timer visual es
    // la fuente principal; el push de respaldo se pide al backend en paralelo,
    // sin bloquear la UI si falla (no es crítico, solo un aviso de refuerzo).
    const triggerSetCompleted = useCallback(() => {
        if (!currentExercise) return;
        restTimer.start(currentExercise.restSeconds || 90);
        // Si esta era la última serie de este ejercicio, el descanso que empieza
        // ahora es en realidad para el ejercicio SIGUIENTE — el recordatorio debe
        // mencionar ese, no el actual (ej. terminar búlgaras y que avise "sigue con
        // femoral", no "sigue con búlgaras").
        const isLastSet = sets.every(s => s.completed);
        const nextExercise = isLastSet ? workoutState.exercises[workoutState.currentIndex + 1] : null;
        api.scheduleRestReminder(currentExercise.id, nextExercise?.name).catch(() => {});
    }, [currentExercise, restTimer, sets, workoutState.exercises, workoutState.currentIndex]);

    // Detecta cuándo una fila pasa a completada para disparar triggerSetCompleted.
    // Esto NO puede hacerse leyendo una variable seteada dentro del updater de
    // setSets(prev => ...) e inspeccionada justo después de llamarlo — React no
    // ejecuta ese updater de forma síncrona en ese punto, lo difiere a la fase de
    // render, así que esa variable seguiría teniendo su valor inicial. Comparar
    // contra el snapshot anterior en un efecto, que sí corre después de que React
    // confirma el estado nuevo, es la forma correcta.
    const prevSetsSnapshotRef = useRef({ exerciseId: null, sets: [] });
    useEffect(() => {
        const snapshot = prevSetsSnapshotRef.current;
        if (currentExercise && snapshot.exerciseId === currentExercise.id) {
            const justCompletedSomeSet = sets.some((s, i) => !snapshot.sets[i]?.completed && s.completed);
            if (justCompletedSomeSet) triggerSetCompleted();
        }
        prevSetsSnapshotRef.current = { exerciseId: currentExercise?.id ?? null, sets };
    }, [sets, currentExercise, triggerSetCompleted]);

    const updateSet = useCallback((index, field, value) => {
        if (isAlreadyLogged) return;
        // Solo rellena datos — NO marca completed ni arranca descanso.
        // Completar es exclusivo del botón ✓ (toggleComplete).
        if ((field === 'weight' || field === 'reps' || field === 'weightR' || field === 'repsR')
            && value && parseFloat(value) < 0) return;
        setSets(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });
    }, [isAlreadyLogged]);

    // Modal RIR obligatorio al marcar serie completa sin RIR
    const [rirPrompt, setRirPrompt] = useState(null); // { index } | null

    const markSetCompleted = useCallback((index, withRir = null) => {
        if (isAlreadyLogged) return;
        setSets(prev => {
            const updated = [...prev];
            const cur = updated[index];
            if (!cur) return prev;
            updated[index] = {
                ...cur,
                completed: true,
                ...(withRir != null ? { rir: withRir } : {})
            };
            return updated;
        });
        if (navigator.vibrate) navigator.vibrate(50);
    }, [isAlreadyLogged]);

    const toggleComplete = useCallback((index) => {
        if (isAlreadyLogged) return;
        const s = sets[index];
        if (!s) return;
        if (s.completed) {
            // Desmarcar: no pide RIR
            setSets(prev => {
                const updated = [...prev];
                updated[index] = { ...updated[index], completed: false };
                return updated;
            });
            return;
        }
        if (!s.weight || !s.reps) {
            toast.error('Pon peso y reps antes de marcar la serie');
            return;
        }
        if (isUnilateral && (!s.weightR || !s.repsR)) {
            toast.error('Completa ambos lados (izq y der)');
            return;
        }
        // RIR obligatorio: si no lo eligió, abrimos pregunta
        if (s.rir == null) {
            setRirPrompt({ index });
            return;
        }
        markSetCompleted(index);
    }, [isAlreadyLogged, isUnilateral, toast, sets, markSetCompleted]);

    const answerRirPrompt = useCallback((rir) => {
        if (!rirPrompt) return;
        const { index } = rirPrompt;
        setRirPrompt(null);
        markSetCompleted(index, rir);
    }, [rirPrompt, markSetCompleted]);

    const setRIR = useCallback((index, rir) => {
        if (isAlreadyLogged) return;
        updateSet(index, 'rir', rir);
    }, [isAlreadyLogged, updateSet]);

    // Autorregulación intra-sesión: con series de HOY (RIR en todas) sugiere la siguiente
    const { lo: repLo, hi: repHi } = useMemo(
        () => parseRepRange(currentExercise?.targetReps),
        [currentExercise?.targetReps]
    );
    const activeRefWeight = useMemo(() => {
        const w0 = parseFloat(sets[0]?.weight);
        if (Number.isFinite(w0) && w0 > 0) return w0;
        const lastW = Number(lastSession?.sets?.[0]?.weight);
        return Number.isFinite(lastW) && lastW > 0 ? lastW : null;
    }, [sets, lastSession]);

    const resolvedLoadStep = useMemo(
        () => resolveExerciseLoadStep({
            muscleGroup: currentExercise?.muscleGroup,
            exerciseName: currentExercise?.name,
            config: currentLoadConfig,
            sessions: preloadedHistory,
            currentWeight: activeRefWeight,
        }),
        [currentExercise?.muscleGroup, currentExercise?.name, currentLoadConfig, preloadedHistory, activeRefWeight]
    );

    const priorBestScore = useMemo(() => {
        if (!Array.isArray(preloadedHistory) || preloadedHistory.length === 0) return null;
        const todayKey = mexicoCityDateStr();
        const priorSets = preloadedHistory
            .filter(s => s && s.date && mexicoCityDateStr(new Date(s.date)) !== todayKey)
            .flatMap(s => s.sets || [])
            .filter(Boolean);
        if (!priorSets.length) return null;
        return priorSets.reduce((best, s) => Math.max(best, estimate1RM(s)), 0);
    }, [preloadedHistory]);

    const handleSaveLoadConfig = useCallback(async ({ increment, availableLoads }) => {
        if (!currentExercise?.id) return;
        setSavingLoadConfig(true);
        const prev = configByExerciseId[currentExercise.id];
        const payload = {
            directMuscle: prev?.directMuscle ?? null,
            secondaryMuscles: Array.isArray(prev?.secondaryMuscles) ? prev.secondaryMuscles : [],
            indirectWeight: prev?.indirectWeight ?? 0.5,
            equipment: prev?.equipment ?? null,
            increment,
            availableLoads
        };
        const canonKey = canonicalExerciseKey(currentExercise.name);
        const applyConfigLocally = (savedObj) => {
            setConfigByExerciseId(curr => {
                const next = { ...curr, [currentExercise.id]: savedObj };
                for (const ex of workoutState.exercises) {
                    if (canonicalExerciseKey(ex.name) === canonKey) next[ex.id] = savedObj;
                }
                return next;
            });
            try {
                localStorage.setItem(`nexlift_load_step:${user.id}:${canonKey}`, JSON.stringify(savedObj));
            } catch { /* ignore */ }
        };
        try {
            const saved = await api.saveExerciseLoadConfig(currentExercise.id, payload);
            applyConfigLocally(saved);
            setShowLoadStepModal(false);
            toast.success(
                availableLoads.length
                    ? `Placas guardadas (${availableLoads.length} cargas)`
                    : increment != null
                        ? `Salto actualizado a ±${increment} kg`
                        : 'Salto automático activado'
            );
        } catch (err) {
            if (err?.status === 404 || err?.isNetworkError) {
                applyConfigLocally(payload);
                setShowLoadStepModal(false);
                toast.success(
                    availableLoads.length
                        ? `Placas guardadas en este dispositivo (${availableLoads.length})`
                        : increment != null
                            ? `Salto guardado a ±${increment} kg`
                            : 'Salto automático activado'
                );
            } else {
                toast.error(err?.message || 'No se pudo guardar el salto de peso');
            }
        } finally {
            setSavingLoadConfig(false);
        }
    }, [currentExercise?.id, currentExercise?.name, configByExerciseId, toast, user?.id, workoutState.exercises]);

    // Sugerencia por fila:
    // - Antes de completar ninguna: S1…Sn muestran la sugerencia entre sesiones (V2 hipertrofia)
    // - Tras completar con RIR: la siguiente incompleta usa autorregulación realista de hoy
    const suggestionByIndex = useMemo(() => {
        if (isAlreadyLogged || !currentExercise) return {};
        const completedToday = [];
        const map = {};
        let anyCompleted = false;

        for (let i = 0; i < sets.length; i++) {
            const s = sets[i];
            if (s.completed && s.weight && s.reps) {
                anyCompleted = true;
                const eff = effectiveSet({
                    weight: s.weight,
                    reps: s.reps,
                    weightRight: isUnilateral && s.weightR !== '' ? s.weightR : null,
                    repsRight: isUnilateral && s.repsR !== '' ? s.repsR : null,
                    rir: s.rir,
                    rpe: formRirToStoredRpe(s.rir)
                });
                completedToday.push({
                    weight: eff.weight,
                    reps: eff.reps,
                    rir: s.rir
                });
            }
        }

        if (!anyCompleted) {
            if (suggestion) {
                for (let i = 0; i < sets.length; i++) {
                    if (!sets[i].completed) map[i] = suggestion;
                }
            }
            return map;
        }

        for (let i = 0; i < sets.length; i++) {
            const s = sets[i];
            if (s.completed) continue;
            const sug = suggestHypertrophyNextSet(completedToday, {
                lo: repLo,
                hi: repHi,
                muscleGroup: currentExercise.muscleGroup,
                exerciseName: currentExercise.name,
                phase: workoutState.phase,
                config: currentLoadConfig,
                historySessions: preloadedHistory
            });
            if (sug) map[i] = sug;
            break;
        }
        return map;
    }, [sets, isAlreadyLogged, isUnilateral, currentExercise, repLo, repHi, workoutState.phase, currentLoadConfig, preloadedHistory, suggestion]);


    // Las sugerencias (entre sesiones e intra-sesión) se muestran en el chip "Sugerido"
    // de cada fila para aplicarlas en 1 toque sin rellenar ni bloquear series vacías.

    const applySetSuggestion = useCallback((index, sug) => {
        if (isAlreadyLogged || !sug) return;
        setSets(prev => {
            const next = [...prev];
            if (!next[index] || next[index].completed) return prev;
            const filled = {
                ...next[index],
                weight: String(sug.weight),
                reps: String(sug.reps)
            };
            if (isUnilateral) {
                filled.weightR = String(sug.weight);
                filled.repsR = String(sug.reps);
            }
            next[index] = filled;
            return next;
        });
        toast.success(`${sug.weight} kg × ${sug.reps}`);
        if (currentExercise?.id) {
            api.logSuggestionApplied(currentExercise.id, sug.weight, sug.reps, workoutState.phase).catch(() => {});
        }
    }, [isAlreadyLogged, isUnilateral, toast, currentExercise?.id, workoutState.phase]);

    const copyWeightToAll = useCallback(() => {
        if (isAlreadyLogged || !sets[0]?.weight) return;
        setSets(prev => prev.map(s => (s.completed ? s : {
            ...s,
            weight: prev[0].weight,
            ...(isUnilateral && prev[0].weightR ? { weightR: prev[0].weightR } : {})
        })));
        toast.success('Peso copiado a las series pendientes');
    }, [isAlreadyLogged, sets, toast, isUnilateral]);

    const applySuggestion = useCallback(() => {
        if (isAlreadyLogged || !suggestion) return;
        const emptyCount = sets.filter(s => !s.weight && !s.reps).length;
        if (emptyCount === 0) {
            toast.info('No hay series vacías que rellenar');
            return;
        }
        const w = suggestion.weight.toString();
        const r = suggestion.reps.toString();
        setSets(prev => prev.map(s => {
            if (s.weight || s.reps) return s;
            const next = { ...s, weight: w, reps: r };
            if (isUnilateral) { next.weightR = w; next.repsR = r; }
            return next;
        }));
        toast.success(emptyCount === 1 ? 'Sugerencia aplicada' : `Sugerencia en ${emptyCount} series`);
        api.logSuggestionApplied(currentExercise.id, suggestion.weight, suggestion.reps, workoutState.phase).catch(() => {});
    }, [isAlreadyLogged, suggestion, isUnilateral, toast, currentExercise, workoutState.phase, sets]);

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

        const validSets = sets
            .filter(s => s.weight !== '' && s.reps !== '' && parseFloat(s.weight) > 0 && parseInt(s.reps, 10) > 0)
            .map(s => {
                const setData = {
                    ...(conflictResolutionEnabled && todayLogId && sessionBases[currentExercise.id]?.snapshot ? { id: s.id || crypto.randomUUID() } : {}),
                    weight: parseFloat(s.weight),
                    reps: parseInt(s.reps, 10),
                    rpe: formRirToStoredRpe(s.rir),
                    // Solo true si el usuario marcó ✓ (RIR obligatorio en esas)
                    completed: !!s.completed
                };
                if (isUnilateral) {
                    setData.weightRight = s.weightR ? parseFloat(s.weightR) : parseFloat(s.weight);
                    setData.repsRight = s.repsR ? parseInt(s.repsR, 10) : parseInt(s.reps, 10);
                }
                return setData;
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

    function buildSessionSummary() {
        const rows = workoutState.exercises.map(ex => {
            const logged = sessionResultsRef.current[ex.id];
            const skipped = skippedExerciseIds.includes(ex.id) || logged?.skipped;
            const done = completedExerciseIds.includes(ex.id) && !skipped;

            // 1) Guardado en esta visita (ref)
            if (logged && !logged.skipped) {
                const vol = logged.volume != null && logged.volume > 0
                    ? logged.volume
                    : sessionVolumeFromSets(logged.sets);
                return {
                    id: ex.id,
                    name: ex.name,
                    status: 'done',
                    setsCount: logged.sets?.length || 0,
                    volume: vol
                };
            }
            if (skipped) {
                return { id: ex.id, name: ex.name, status: 'skipped', setsCount: 0, volume: 0 };
            }
            // 2) Completado hoy (API / reabrir) — sacar series del historial de hoy
            if (done) {
                const todayLog = findTodayLog(historyByExerciseId[ex.id]);
                const sets = todayLog?.sets || [];
                return {
                    id: ex.id,
                    name: ex.name,
                    status: 'done',
                    setsCount: sets.length || null,
                    volume: sets.length ? sessionVolumeFromSets(sets) : 0
                };
            }
            // 3) Series en memoria aún no guardadas (terminar día a medias)
            const draft = workoutData[ex.id];
            if (Array.isArray(draft) && draft.some(s => s.weight && s.reps)) {
                const filled = draft.filter(s => s.weight !== '' && s.reps !== '');
                return {
                    id: ex.id,
                    name: ex.name,
                    status: 'pending',
                    setsCount: filled.length,
                    volume: sessionVolumeFromSets(filled)
                };
            }
            return { id: ex.id, name: ex.name, status: 'pending', setsCount: 0, volume: 0 };
        });
        const doneRows = rows.filter(r => r.status === 'done');
        const skippedRows = rows.filter(r => r.status === 'skipped');
        const totalVolume = rows.reduce((a, r) => a + (Number(r.volume) || 0), 0);
        return {
            dayName: workoutState.dayName,
            rows,
            doneCount: doneRows.length,
            skippedCount: skippedRows.length,
            total: rows.length,
            totalVolume
        };
    }

    async function finishWorkout() {
        restTimer.stop();
        const summary = buildSessionSummary();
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

    if (workoutState.loading) return <SkeletonLoader />;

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

    if (uiState.showSuccess && sessionSummary) {
        return (
            <div className="min-h-[calc(100vh-80px)] max-w-lg mx-auto px-4 py-8 animate-fade-in">
                <div className="text-center mb-6">
                    <div className="w-20 h-20 mx-auto bg-[var(--success)]/20 rounded-full flex items-center justify-center mb-4 ring-4 ring-[var(--success)]/10">
                        <Trophy size={40} className="text-[var(--success)]" />
                    </div>
                    <h2 className="text-2xl font-black text-[var(--text-primary)] mb-1">¡Entrenamiento listo!</h2>
                    <p className="text-[var(--text-secondary)] text-sm capitalize">{sessionSummary.dayName}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-5">
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 text-center">
                        <p className="text-2xl font-black text-[var(--success)] tabular-nums">{sessionSummary.doneCount}</p>
                        <p className="text-[10px] text-[var(--text-secondary)] uppercase">Hechos</p>
                    </div>
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 text-center">
                        <p className="text-2xl font-black text-orange-400 tabular-nums">{sessionSummary.skippedCount}</p>
                        <p className="text-[10px] text-[var(--text-secondary)] uppercase">Saltados</p>
                    </div>
                    <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-xl p-3 text-center">
                        <p className="text-lg font-black text-[var(--primary)] tabular-nums leading-tight">
                            {Math.round(sessionSummary.totalVolume).toLocaleString('es')}
                        </p>
                        <p className="text-[10px] text-[var(--text-secondary)] uppercase">kg×reps</p>
                    </div>
                </div>

                <div className="bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl divide-y divide-[var(--border)] mb-6">
                    {sessionSummary.rows.map(row => (
                        <div key={row.id} className="px-4 py-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="font-semibold text-sm truncate">{row.name}</p>
                                {row.status === 'done' && row.setsCount != null && (
                                    <p className="text-[11px] text-[var(--text-secondary)]">
                                        {row.setsCount} serie{row.setsCount === 1 ? '' : 's'}
                                        {row.volume != null ? ` · ${Math.round(row.volume).toLocaleString('es')} kg×r` : ''}
                                    </p>
                                )}
                                {row.status === 'done' && row.setsCount == null && (
                                    <p className="text-[11px] text-[var(--text-secondary)]">Completado hoy</p>
                                )}
                            </div>
                            <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full shrink-0 ${
                                row.status === 'done'
                                    ? 'bg-[var(--success)]/15 text-[var(--success)]'
                                    : row.status === 'skipped'
                                        ? 'bg-orange-500/15 text-orange-400'
                                        : 'bg-[var(--bg-dark)] text-[var(--text-secondary)]'
                            }`}>
                                {row.status === 'done' ? 'Hecho' : row.status === 'skipped' ? 'Saltado' : 'Pendiente'}
                            </span>
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="w-full py-4 rounded-2xl font-bold text-lg bg-[var(--primary)] text-[var(--on-primary)] shadow-xl active:scale-[0.98]"
                >
                    Volver al inicio
                </button>
            </div>
        );
    }

    return (
        <div className="workout-screen min-h-[calc(100dvh-4rem)] max-w-lg mx-auto">
            {offlineContext && <p role="status" className="mb-3 text-sm text-amber-400">Sin conexión: recuperamos el día del borrador de esta cuenta. El historial mostrado puede estar desactualizado; los guardados esperan comprobante.</p>}

            {/* Timer — cápsula Liquid Glass sobre bottom nav + safe area iOS */}
            {restTimer.secondsLeft !== null && (
                <Portal>
                <div className="workout-timer">
                    <div
                        className={`workout-timer-pill liquid-surface${restTimer.isDone ? ' workout-timer-pill--done' : ''}`}
                        data-liquid-lens="pill"
                    >
                        {restTimer.isDone ? (
                            <>
                                <Check size={16} strokeWidth={3} aria-hidden />
                                <span className="font-bold text-sm">¡Listo para la siguiente serie!</span>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => restTimer.adjust(-15)}
                                    aria-label="Restar 15 segundos"
                                    className="px-2 py-1 text-[11px] font-bold rounded-full bg-white/10 hover:bg-white/20 active:scale-90 tabular-nums"
                                >
                                    -15s
                                </button>
                                <span className="font-bold text-lg tabular-nums leading-none" role="timer">
                                    {Math.floor(restTimer.secondsLeft / 60)}:{String(restTimer.secondsLeft % 60).padStart(2, '0')}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => restTimer.adjust(30)}
                                    aria-label="Sumar 30 segundos"
                                    className="px-2 py-1 text-[11px] font-bold rounded-full bg-white/10 hover:bg-white/20 active:scale-90 tabular-nums"
                                >
                                    +30s
                                </button>
                            </>
                        )}
                        <button
                            type="button"
                            onClick={restTimer.stop}
                            aria-label="Cerrar temporizador de descanso"
                            className="p-2 min-w-[40px] min-h-[40px] rounded-full hover:bg-white/10 transition-colors active:scale-90 flex items-center justify-center"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
                </Portal>
            )}

            {/* Header flotante Liquid Glass */}
            <div className="workout-topbar liquid-surface" data-liquid-lens="bar">
                <button type="button" onClick={() => navigate(-1)} aria-label="Volver" className="workout-topbar-btn">
                    <ArrowLeft size={19} />
                </button>
                <div className="flex flex-col items-center min-w-0 px-2">
                    <span className="text-[10px] font-bold text-[var(--text-primary)]/85 uppercase tracking-widest truncate max-w-[12rem]">
                        {workoutState.dayName}
                    </span>
                    <div className="flex gap-0.5 mt-0.5 items-center" role="tablist" aria-label="Ejercicios del día">
                        {workoutState.exercises.map((ex, i) => {
                            const done = completedExerciseIds.includes(ex.id);
                            const skipped = skippedExerciseIds.includes(ex.id);
                            return (
                            <button
                                key={ex.id || i}
                                type="button"
                                role="tab"
                                aria-selected={i === workoutState.currentIndex}
                                aria-label={`Ejercicio ${i + 1}: ${ex.name}${done ? ' (completado)' : skipped ? ' (saltado)' : ''}`}
                                onClick={() => goToExercise(i)}
                                className={`min-h-[24px] min-w-[24px] flex items-center justify-center rounded-full transition-all active:scale-90 ${
                                    i === workoutState.currentIndex ? 'px-1' : ''
                                }`}
                            >
                                <span className={`rounded-full block transition-all ${
                                    i === workoutState.currentIndex ? 'w-5 h-2 bg-[#e2d4ff] shadow-[0_0_8px_rgba(226,212,255,0.55)]'
                                    : done ? 'w-2 h-2 bg-[var(--success)]'
                                    : skipped ? 'w-2 h-2 bg-orange-500/70'
                                    : 'w-2 h-2 bg-white/25'
                                }`} />
                            </button>
                            );
                        })}
                    </div>
                </div>
                <button type="button" onClick={loadHistoryModal} aria-label="Historial del ejercicio" className="workout-topbar-btn text-[var(--text-primary)]/85">
                    <History size={19} />
                </button>
            </div>

            {persistenceError && <p role="alert" className="text-sm text-red-400 mb-3">{persistenceError}</p>}
            {/* Título + meta (compacto) */}
            <div className="workout-title-panel">
                <div className="flex items-center justify-between gap-2 mb-1">
                    <button
                        type="button"
                        onClick={() => goToExercise(workoutState.currentIndex - 1)}
                        disabled={workoutState.currentIndex === 0}
                        aria-label="Ejercicio anterior"
                        className="workout-pill-btn liquid-surface p-2 min-w-[44px] min-h-[44px] text-[var(--text-primary)] disabled:opacity-25 flex items-center justify-center active:scale-90 transition-transform"
                        data-liquid-lens="pill"
                    >
                        <ChevronLeft size={21} />
                    </button>
                    <h1 className="workout-title flex-1 min-w-0">
                        {currentExercise?.name || 'Ejercicio'}
                    </h1>
                    <button
                        type="button"
                        onClick={() => goToExercise(workoutState.currentIndex + 1)}
                        disabled={workoutState.currentIndex === workoutState.exercises.length - 1}
                        aria-label="Ejercicio siguiente"
                        className="workout-pill-btn liquid-surface p-2 min-w-[44px] min-h-[44px] text-[var(--text-primary)] disabled:opacity-25 flex items-center justify-center active:scale-90 transition-transform"
                        data-liquid-lens="pill"
                    >
                        <ChevronRight size={21} />
                    </button>
                </div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2.5">
                    {workoutState.currentIndex + 1} / {workoutState.exercises.length}
                    <span className="mx-1.5 opacity-40">·</span>
                    Meta {currentExercise?.targetSets}×{currentExercise?.targetReps}
                </p>

                {!!currentExercise?.note && (
                    <div className="mx-1 mb-2 text-left bg-[var(--primary)]/10 border border-[var(--primary)]/25 rounded-xl px-3 py-2 flex gap-2">
                        <span className="text-sm shrink-0" aria-hidden>💡</span>
                        <p className="text-xs text-[var(--text-primary)]/90 leading-snug font-medium">
                            {currentExercise.note}
                        </p>
                    </div>
                )}

                {pendingSync && (
                    <div className="flex justify-center mb-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--warning)] bg-[var(--warning)]/10 px-3 py-1.5 rounded-full border border-[var(--warning)]/30">
                            <AlertTriangle size={12} aria-hidden />
                            <span>Guardado local — pendiente</span>
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-center gap-2 flex-wrap">
                    <button
                        type="button"
                        disabled={isAlreadyLogged}
                        onClick={() => {
                            if (isAlreadyLogged) return;
                            if (indexedStorageEnabled) setExerciseModes(prev => ({ ...prev, [currentExercise.id]: !isUnilateral }));
                            setIsUnilateral(!isUnilateral);
                        }}
                        aria-pressed={isUnilateral}
                        data-liquid-lens="pill"
                        className={`workout-pill-btn liquid-surface min-h-[44px] px-4 py-1.5 text-xs font-bold transition-transform active:scale-95 disabled:opacity-50 ${isUnilateral
                            ? 'text-orange-300'
                            : 'text-[var(--text-primary)]/90'
                        }`}
                    >
                        <span>{isUnilateral ? 'Unilateral' : 'Bilateral'}</span>
                    </button>
                    {currentExercise && (
                        <button
                            type="button"
                            disabled={isAlreadyLogged}
                            onClick={() => setShowLoadStepModal(true)}
                            aria-label="Configurar salto de peso"
                            data-liquid-lens="pill"
                            className="workout-pill-btn liquid-surface min-h-[44px] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)]/90 inline-flex items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-50"
                        >
                            <SlidersHorizontal size={13} className="text-[var(--primary)]" aria-hidden />
                            <span>
                                {resolvedLoadStep.source === 'available-loads'
                                    ? `Placas (${resolvedLoadStep.availableLoads.length})`
                                    : `±${resolvedLoadStep.step} kg`}
                            </span>
                        </button>
                    )}
                    {goalTarget && !goalTarget.planExhausted && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--primary)] bg-[var(--primary)]/10 border border-[var(--primary)]/25 px-2.5 py-1.5 rounded-full">
                            <Target size={12} aria-hidden />
                            {goalTarget.achieved
                                ? 'Objetivo ✓'
                                : `${goalTarget.weight}kg×${goalTarget.reps} · s${goalTarget.week}/${goalTarget.totalWeeks}`}
                        </span>
                    )}
                    {workoutState.phase && PHASE_BANNER[workoutState.phase] && (
                        <span className={`text-[10px] font-bold px-2.5 py-1.5 rounded-full border ${PHASE_BANNER[workoutState.phase].wrapperClass} ${PHASE_BANNER[workoutState.phase].titleClass}`}>
                            {PHASE_BANNER[workoutState.phase].title}
                        </span>
                    )}
                </div>
            </div>

            {/* Estado del ejercicio (solo si aplica) */}
            {(skippedExerciseIds.includes(currentExercise?.id) && !isAlreadyLogged) && (
                <div className="mb-3 bg-orange-500/10 border border-orange-500/20 rounded-2xl p-3 flex items-center gap-3">
                    <ArrowRight size={16} className="text-orange-400 shrink-0" aria-hidden />
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-orange-400 text-sm">Ejercicio saltado</p>
                        <p className="text-orange-400/80 text-xs">Puedes registrarlo igual</p>
                    </div>
                </div>
            )}
            {isAlreadyLogged && (
                <div className="mb-3 bg-[var(--success)]/10 border border-[var(--success)]/20 rounded-2xl p-3 flex items-center gap-3">
                    <div className="bg-[var(--success)] p-2 rounded-full text-white shrink-0">
                        <Check size={16} strokeWidth={3} aria-hidden />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-bold text-[var(--success)] text-sm">{pendingSync ? 'Guardado local; pendiente de comprobante' : 'Completado'}</p>
                        <p className="text-[var(--success)]/80 text-xs">Hoy a las {(completedAt || new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    {todayLogId && (
                        <div className="flex gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        const full = await api.getWorkoutSession(todayLogId);
                                        await downloadSessionPdf(full, {
                                            userName: user?.firstName
                                                ? `${user.firstName}${user.lastName ? ' ' + user.lastName : ''}`
                                                : user?.username
                                        });
                                        toast.success('PDF descargado');
                                    } catch {
                                        toast.error('No se pudo generar el PDF');
                                    }
                                }}
                                className="min-h-[44px] flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] bg-[var(--bg-card)] border border-[var(--primary)]/30 px-3 py-2 rounded-xl active:scale-95"
                                aria-label="Descargar PDF de la sesión"
                            >
                                <FileDown size={14} />
                                PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/session/${todayLogId}/edit`)}
                                className="min-h-[44px] flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border)] px-3 py-2 rounded-xl active:scale-95"
                                aria-label="Editar sesión guardada"
                            >
                                <Pencil size={14} />
                                Editar
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Prescripción unificada ARRIBA de Serie 1 */}
            {!isAlreadyLogged && (suggestion || Object.values(suggestionByIndex).some(s => s?.source === 'intra') || lastSession || previousBest) && (() => {
                const intraEntry = Object.entries(suggestionByIndex).find(([, val]) => val?.source === 'intra');
                const activePresc = intraEntry ? { index: Number(intraEntry[0]), ...intraEntry[1] } : suggestion ? { index: 0, ...suggestion } : null;
                return (
                    <section className="mb-3 bg-[var(--bg-card)] border border-[var(--border)] rounded-2xl p-3 space-y-2">
                        {activePresc ? (
                            <div className="flex items-center justify-between gap-2.5">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--primary)] uppercase tracking-wide">
                                        <Sparkles size={12} aria-hidden />
                                        <span>{activePresc.source === 'intra' ? `Siguiente (Serie ${activePresc.index + 1})` : 'Prescripción de hoy'}</span>
                                    </div>
                                    <p className="text-base font-extrabold text-[var(--text-primary)] tabular-nums mt-0.5">
                                        {activePresc.source === 'intra'
                                            ? `Objetivo: ${activePresc.weight} kg × ${activePresc.reps}`
                                            : `Sugerido: ${activePresc.weight} kg × ${activePresc.reps}`}
                                    </p>
                                    {activePresc.rationale && (
                                        <p className="text-xs text-[var(--text-secondary)] leading-snug mt-0.5">
                                            {activePresc.rationale}
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => activePresc.source === 'intra' ? applySetSuggestion(activePresc.index, activePresc) : applySuggestion()}
                                    className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--primary)]/15 border border-[var(--primary)]/35 text-xs font-bold text-[var(--primary)] active:scale-95 transition-transform"
                                >
                                    {activePresc.source === 'intra' ? `Aplicar S${activePresc.index + 1}` : 'Aplicar'}
                                </button>
                            </div>
                        ) : null}

                        <details className="group border-t border-[var(--border)]/70 pt-2">
                            <summary className="cursor-pointer flex items-center justify-between text-xs text-[var(--text-secondary)] font-semibold select-none min-h-[34px] list-none [&::-webkit-details-marker]:hidden">
                                <span>Última sesión, mejor marca y calentamiento</span>
                                <span className="text-[10px] opacity-80 group-open:hidden">ver más</span>
                            </summary>
                            <div className="pt-2 space-y-2">
                                {workoutState.phase && PHASE_BANNER[workoutState.phase] && (
                                    <p className={`text-xs ${PHASE_BANNER[workoutState.phase].descClass}`}>
                                        {PHASE_BANNER[workoutState.phase].desc}
                                    </p>
                                )}
                                {lastSession?.sets?.length > 0 && (
                                    <div className="bg-[var(--bg-dark)]/60 border border-[var(--border)] rounded-xl px-3 py-2">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-[var(--text-secondary)] mb-1.5">
                                            Última sesión
                                            <span className="font-medium normal-case tracking-normal ml-1 opacity-80">
                                                · {new Date(lastSession.date).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                                            </span>
                                        </p>
                                        <div className="flex gap-1.5 flex-wrap">
                                            {lastSession.sets.map((s, idx) => {
                                                const rir = storedRpeToFormRir(s.rpe);
                                                const unilateralLabel = s.weightRight != null || s.repsRight != null
                                                    ? `I ${s.weight}×${s.reps} · D ${s.weightRight ?? s.weight}×${s.repsRight ?? s.reps}`
                                                    : `${s.weight}×${s.reps}`;
                                                return (
                                                    <span
                                                        key={idx}
                                                        className="text-[11px] font-mono font-semibold bg-[var(--bg-card)] border border-[var(--border)] px-2 py-1 rounded-lg tabular-nums"
                                                    >
                                                        {unilateralLabel}{rir != null ? ` · RIR${rir}` : ''}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                                {previousBest && (
                                    <div className="flex items-center justify-between text-xs bg-[var(--bg-dark)]/40 border border-[var(--border)] rounded-xl px-3 py-2">
                                        <span className="text-[var(--text-secondary)] font-semibold">Mejor marca histórica</span>
                                        <span className="font-bold tabular-nums text-[var(--text-primary)]">{previousBest.weight} kg × {previousBest.reps}</span>
                                    </div>
                                )}
                                <WarmupCalculator
                                    workingWeight={suggestion?.weight || lastSession?.sets?.[0]?.weight || 0}
                                    base1RM={(suggestion || previousBest) ? estimate1RM(suggestion || previousBest) : 0}
                                    increment={resolvedLoadStep.step}
                                    availableLoads={resolvedLoadStep.availableLoads}
                                />
                            </div>
                        </details>
                    </section>
                );
            })()}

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
            <div className="mt-6 mb-4 space-y-2.5">
                <button
                    type="button"
                    onClick={handlePrimaryAction}
                    disabled={uiState.saving || (!isAlreadyLogged && !hasValidSets)}
                    data-liquid-lens={!isAlreadyLogged && hasValidSets ? 'pill' : undefined}
                    className={`w-full py-4 rounded-full font-bold text-lg flex items-center justify-center gap-3 transition-all active:scale-[0.98] ${isAlreadyLogged
                        ? 'liquid-surface workout-pill-btn text-[var(--text-primary)]'
                        : uiState.saving
                            ? 'liquid-surface liquid-cta-primary opacity-80 cursor-wait'
                            : hasValidSets
                                ? 'liquid-surface liquid-cta-primary hover:brightness-110'
                                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] opacity-50 cursor-not-allowed border border-[var(--border)] shadow-none'
                        }`}
                >
                    {uiState.saving ? (
                        <>
                            <div className="animate-spin h-5 w-5 border-2 border-white/30 border-t-white rounded-full" />
                            <span>Guardando...</span>
                        </>
                    ) : isAlreadyLogged ? (
                        workoutState.currentIndex < workoutState.exercises.length - 1 ? (
                            <>
                                <span>Siguiente ejercicio</span>
                                <ArrowRight size={22} />
                            </>
                        ) : (
                            <>
                                <Trophy size={22} />
                                <span>Finalizar</span>
                            </>
                        )
                    ) : (
                        <>
                            <Save size={20} strokeWidth={2.5} />
                            <span>
                                {workoutState.currentIndex < workoutState.exercises.length - 1
                                    ? 'Guardar y seguir'
                                    : 'Guardar y finalizar'}
                            </span>
                        </>
                    )}
                </button>

                {!isAlreadyLogged && !uiState.saving && (
                    <button
                        type="button"
                        onClick={skipExercise}
                        className="w-full py-3 rounded-2xl font-semibold text-sm text-[var(--text-secondary)] border border-[var(--border)] bg-[var(--bg-card)] hover:border-orange-500/40 hover:text-orange-400 transition-all active:scale-[0.98]"
                    >
                        Saltar este ejercicio
                    </button>
                )}

                {(completedExerciseIds.length > 0 || skippedExerciseIds.length > 0) && !uiState.saving && (
                    <button
                        type="button"
                        onClick={() => {
                            if (window.confirm('¿Terminar el entrenamiento con lo que ya hiciste?')) {
                                finishWorkout();
                            }
                        }}
                        className="w-full py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-white transition-colors"
                    >
                        Terminar día con lo registrado
                    </button>
                )}
            </div>

            {/* Bottom action spacing */}

            {/* History Modal */}
            {uiState.showHistory && (
                <Portal>
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end animate-fade-in"
                    onClick={() => setUIState(prev => ({ ...prev, showHistory: false }))}
                >
                    <div
                        className="workout-sheet liquid-surface w-full max-h-[80vh] rounded-t-3xl overflow-hidden flex flex-col animate-slide-up"
                        data-liquid-lens="sheet"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-5 border-b border-[var(--border)]">
                            <div>
                                <h3 className="font-bold text-lg text-[var(--text-primary)]">Historial</h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{currentExercise?.name}</p>
                            </div>
                            <button
                                onClick={() => setUIState(prev => ({ ...prev, showHistory: false }))}
                                className="p-2 bg-[var(--bg-dark)] rounded-full hover:bg-[var(--border)] transition-colors active:scale-90"
                            >
                                <X size={20} className="text-[var(--text-secondary)]" />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto overscroll-contain">
                            {uiState.history.length === 0 ? (
                                <div className="text-center py-16 flex flex-col items-center">
                                    <History size={48} className="text-[var(--border)] mb-4" />
                                    <p className="text-[var(--text-secondary)] font-medium">No hay registros previos</p>
                                </div>
                            ) : (
                                <div className="space-y-4 pb-8">
                                    {uiState.history.map((log, i) => (
                                        <div key={i} className="bg-[var(--bg-dark)]/50 p-4 rounded-2xl border border-[var(--border)]">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-sm font-bold text-[var(--text-secondary)] capitalize">
                                                    {new Date(log.date).toLocaleDateString('es-ES', {
                                                        weekday: 'short', day: 'numeric', month: 'short'
                                                    })}
                                                </span>
                                                {i === 0 && (
                                                    <span className="text-[10px] uppercase tracking-wider bg-[var(--primary)]/20 text-[var(--primary)] px-2 py-0.5 rounded-full font-bold">
                                                        Último
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex gap-2 flex-wrap">
                                                {log.sets.map((s, j) => {
                                                    const hasRight = s.repsRight != null || s.weightRight != null;
                                                    const rir = storedRpeToFormRir(s.rpe);
                                                    return (
                                                        <div key={j} className="bg-[var(--bg-card)] px-3 py-1.5 rounded-lg border border-[var(--border)] flex items-baseline gap-1 shadow-sm">
                                                            {hasRight ? (
                                                                <span className="font-bold text-[var(--text-primary)] text-sm">
                                                                    <span className="text-orange-400 text-[10px]">I </span>{s.weight}×{s.reps}
                                                                    <span className="text-[var(--border)] mx-1">·</span>
                                                                    <span className="text-orange-400 text-[10px]">D </span>{s.weightRight ?? s.weight}×{s.repsRight ?? s.reps}
                                                                </span>
                                                            ) : (
                                                                <>
                                                                    <span className="font-bold text-[var(--text-primary)]">{s.weight}</span>
                                                                    <span className="text-[10px] text-[var(--text-secondary)]">kg</span>
                                                                    <span className="text-[var(--border)] mx-0.5">/</span>
                                                                    <span className="font-bold text-[var(--text-primary)]">{s.reps}</span>
                                                                    <span className="text-[10px] text-[var(--text-secondary)]">reps</span>
                                                                </>
                                                            )}
                                                            {rir != null && (
                                                                <span className="text-[9px] text-[var(--primary)] ml-1 font-bold">RIR{rir}</span>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                </Portal>
            )}
        </div>
    );
}
