import { useState } from 'react';
import {
    Activity,
    Bike,
    Check,
    Dumbbell,
    Flame,
    Footprints,
    PencilLine,
    Plus,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { DiarySheet } from './DiaryDialog';
import { amount } from './diaryData';
import { formatPace, previewStepsMetrics, previewWalkMetrics } from './energyHelpers';

const WALK_DIST_PRESETS = [0.5, 1, 2, 3, 5];
const WALK_MIN_PRESETS = [10, 15, 20, 30, 45];

export function ActivitySection({
    activity,
    steps,
    showSteps,
    stepsEditable,
    dayEditable = true,
    busy,
    onSteps,
    onWalk,
    onDuration,
    onWorkoutBurn,
    onQuickApplyWorkoutBurn,
    onDeleteWalk,
    onToggleIncludeActivity,
    hasEnergyProfile = false,
}) {
    const sessions = activity?.sessions ?? [];
    const workoutBurn = activity?.workoutBurn;
    const burnedToday = activity?.burnedToday;
    const stepsMetrics = activity?.stepsMetrics;
    const hasStrengthLogs = (workoutBurn?.exercisesCount ?? 0) > 0;
    const showBurnSummary = !activity?.informationOnly && ((burnedToday?.totalKcal ?? 0) > 0 || hasStrengthLogs);

    return (
        <section aria-labelledby="diary-activity-title" id="diary-activity-section">
            <div className="diary-section-heading">
                <h2 id="diary-activity-title">Actividad</h2>
                <span>
                    {!activity?.informationOnly && burnedToday?.totalKcal > 0
                        ? `≈ ${amount(burnedToday.totalKcal, true)} kcal quemadas hoy`
                        : 'Ciudad de México'}
                </span>
            </div>

            {showBurnSummary && (
                <div className="diary-card diary-burn-banner">
                    <div className="diary-burn-banner-top">
                        <div className="diary-burn-banner-title">
                            <span className="diary-burn-icon"><Flame size={18} aria-hidden /></span>
                            <div>
                                <strong>Gasto activo de hoy</strong>
                                <small>
                                    {burnedToday?.totalKcal > 0
                                        ? `${burnedToday.strengthKcal > 0 ? `Entreno ${amount(burnedToday.strengthKcal, true)}` : ''}${burnedToday.strengthKcal > 0 && burnedToday.cardioKcal > 0 ? ' + ' : ''}${burnedToday.cardioKcal > 0 ? `Caminata/cardio ${amount(burnedToday.cardioKcal, true)}` : ''} kcal`
                                        : 'Entrenamiento detectado · listo para sumar'}
                                </small>
                            </div>
                        </div>
                        <b className="diary-burn-total">
                            {burnedToday?.totalKcal > 0 ? `+${amount(burnedToday.totalKcal, true)} kcal` : '0 kcal'}
                        </b>
                    </div>
                    {hasEnergyProfile && onToggleIncludeActivity && (
                        <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(burnedToday?.includeInBudget)}
                            disabled={busy}
                            className="diary-burn-toggle"
                            onClick={onToggleIncludeActivity}
                        >
                            <span>
                                {burnedToday?.includeInBudget
                                    ? 'Sumando actividad a lo que debes comer hoy'
                                    : 'No se suma a tu meta diaria (solo informativo)'}
                            </span>
                            <span className="diary-mini-switch" aria-hidden="true" />
                        </button>
                    )}
                </div>
            )}

            <div className="diary-card diary-activity">
                {showSteps && (
                    <div className="diary-activity-steps">
                        <div className="diary-activity-row diary-activity-row--steps">
                            <Footprints size={21} aria-hidden />
                            <span>
                                <strong>Pasos y caminatas</strong>
                                <small>
                                    {steps != null && stepsMetrics
                                        ? `≈ ${amount(stepsMetrics.distanceKm)} km · ~${amount(stepsMetrics.activeKcal, true)} kcal de movimiento`
                                        : 'Registra tus pasos o una caminata (ej. 1 km en 15 min)'}
                                </small>
                            </span>
                            <b>{steps == null ? 'Sin datos' : amount(steps)}</b>
                        </div>
                        {stepsEditable && (
                            <div className="diary-steps-actions">
                                <button
                                    type="button"
                                    className="diary-chip-btn diary-chip-btn--primary"
                                    disabled={busy}
                                    onClick={onWalk}
                                >
                                    <Plus size={14} aria-hidden /> Registrar caminata
                                </button>
                                <button
                                    type="button"
                                    className="diary-chip-btn"
                                    aria-label={steps == null ? 'Registrar pasos' : 'Editar pasos'}
                                    disabled={busy}
                                    onClick={onSteps}
                                >
                                    <PencilLine size={14} aria-hidden /> {steps == null ? 'Pasos' : 'Editar pasos'}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {!activity?.informationOnly && (hasStrengthLogs || workoutBurn?.savedCalories != null) && (
                    <div className="diary-workout-burn-box">
                        <div className="diary-workout-burn-head">
                            <span className="diary-workout-burn-badge">
                                <Sparkles size={13} aria-hidden />
                                {workoutBurn?.source === 'ai'
                                    ? 'Investigación IA por rep'
                                    : workoutBurn?.source === 'manual'
                                        ? 'Calorías de entreno'
                                        : 'Cálculo biomecánico por rep'}
                            </span>
                            <strong>≈ {amount(workoutBurn.isOutdated ? workoutBurn.totalKcal : workoutBurn.effectiveKcal, true)} kcal</strong>
                        </div>
                        {hasStrengthLogs ? (
                            <p className="diary-workout-burn-meta">
                                {workoutBurn.exercisesCount} {workoutBurn.exercisesCount === 1 ? 'ejercicio' : 'ejercicios'} · {workoutBurn.totalSets} series · {workoutBurn.totalReps} reps · {amount(workoutBurn.totalVolumeKg, true)} kg · ~{workoutBurn.avgKcalPerRep} kcal/rep
                            </p>
                        ) : (
                            <p className="diary-workout-burn-meta">Calorías agregadas manualmente para tu entrenamiento de hoy.</p>
                        )}
                        <div className="diary-workout-burn-actions">
                            {burnedToday?.strengthApplied && !workoutBurn.isOutdated ? (
                                <span className="diary-applied-pill">
                                    <Check size={14} aria-hidden /> {hasEnergyProfile && burnedToday?.includeInBudget === false
                                        ? `Registrado en meta fija (${amount(burnedToday.strengthKcal, true)} kcal)`
                                        : `Sumado (${amount(burnedToday.strengthKcal, true)} kcal)`}
                                </span>
                            ) : (
                                dayEditable && workoutBurn.totalKcal > 0 && (
                                    <button
                                        type="button"
                                        className="diary-chip-btn diary-chip-btn--primary"
                                        disabled={busy}
                                        onClick={() => onQuickApplyWorkoutBurn(workoutBurn)}
                                    >
                                        <Plus size={14} aria-hidden /> {workoutBurn.isOutdated
                                            ? `Actualizar a ${amount(workoutBurn.totalKcal, true)} kcal`
                                            : `Agregar ${amount(workoutBurn.totalKcal, true)} kcal`}
                                    </button>
                                )
                            )}
                            <button
                                type="button"
                                className="diary-chip-btn"
                                disabled={busy}
                                onClick={onWorkoutBurn}
                            >
                                <Sparkles size={14} aria-hidden /> {hasStrengthLogs ? (activity?.aiAvailable ? 'Ver por rep / IA' : 'Ver detalle por rep') : 'Editar kcal'}
                            </button>
                        </div>
                    </div>
                )}

                {sessions.map(session => {
                    const isWalk = session.type === 'cardio' && session.activity === 'caminata';
                    const Icon = session.type === 'strength' ? Dumbbell : isWalk ? Footprints : Bike;
                    const rep = session.repBurn;
                    const walk = session.walkMeta;
                    const displayKcal = session.effectiveKcal ?? session.kcal;
                    const subtitle = session.type === 'strength'
                        ? [
                            'Fuerza',
                            rep ? `${rep.setsCount}s · ${rep.totalReps} reps · ~${rep.kcalPerRep} kcal/rep` : null,
                            session.durationMin != null ? `${amount(session.durationMin)} min` : (!rep ? 'Sin duración' : null),
                        ].filter(Boolean).join(' · ')
                        : isWalk && walk
                            ? [
                                walk.distanceKm != null ? `${amount(walk.distanceKm)} km` : null,
                                session.durationMin != null ? `${amount(session.durationMin)} min` : null,
                                walk.speedKmh != null ? `${amount(walk.speedKmh)} km/h` : null,
                                walk.estimatedSteps != null ? `~${amount(walk.estimatedSteps, true)} pasos` : null,
                            ].filter(Boolean).join(' · ')
                            : `Cardio · ${session.durationMin == null ? 'Sin duración' : `${amount(session.durationMin)} min`}`;

                    return (
                        <div className="diary-activity-row" key={session.type + ':' + session.id}>
                            <Icon size={21} aria-hidden />
                            <span>
                                <strong>{session.title}</strong>
                                <small>{subtitle}</small>
                            </span>
                            <b>
                                {activity.informationOnly
                                    ? 'Informativo'
                                    : displayKcal == null
                                        ? 'Sin datos'
                                        : `≈ ${amount(displayKcal, true)} kcal`}
                            </b>
                            <div className="diary-row-actions">
                                {isWalk && session.removable && dayEditable && onDeleteWalk && (
                                    <button
                                        type="button"
                                        className="diary-icon diary-icon--danger"
                                        aria-label={`Eliminar ${session.title}`}
                                        disabled={busy}
                                        onClick={() => onDeleteWalk(session)}
                                    >
                                        <Trash2 size={16} aria-hidden />
                                    </button>
                                )}
                                {dayEditable && (
                                    <button
                                        type="button"
                                        className="diary-icon"
                                        aria-label={`Editar duración de ${session.title}`}
                                        disabled={busy}
                                        onClick={() => onDuration(session)}
                                    >
                                        <PencilLine size={17} aria-hidden />
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}

                {!sessions.length && (
                    <div className="diary-activity-row">
                        <Activity size={21} aria-hidden />
                        <span>
                            <strong>Sin sesiones registradas</strong>
                            <small>Cuando entrenes hoy o registres una caminata aparecerá aquí.</small>
                        </span>
                        {!activity?.informationOnly && dayEditable && (
                            <button
                                type="button"
                                className="diary-chip-btn"
                                disabled={busy}
                                onClick={onWorkoutBurn}
                            >
                                <Plus size={14} aria-hidden /> Kcal entreno
                            </button>
                        )}
                    </div>
                )}
            </div>

            {sessions.length > 0 && (
                <p className="diary-activity-note">
                    {activity.informationOnly
                        ? 'Modo informativo. Se muestran tus sesiones y pasos.'
                        : burnedToday?.includeInBudget
                            ? 'El gasto de caminatas y del entrenamiento agregado se suma automáticamente a tu meta calórica de hoy.'
                            : 'Gasto estimado por sesión. Activa el ajuste dinámico para sumarlo a tu meta diaria.'}
                </p>
            )}
        </section>
    );
}

export function WalkStepsSheet({
    initialTab = 'walk',
    steps,
    profileContext,
    energyProfile,
    busy,
    onWrite,
    onClose,
}) {
    const [tab, setTab] = useState(initialTab);
    const [unit, setUnit] = useState('km');
    const [distanceInput, setDistanceInput] = useState('1');
    const [durationMin, setDurationMin] = useState('15');
    const [inclinePct, setInclinePct] = useState('0');
    const [customCalories, setCustomCalories] = useState('');
    const [addToSteps, setAddToSteps] = useState(true);
    const [stepsDraft, setStepsDraft] = useState(steps ?? '');
    const [error, setError] = useState('');

    const bodyContext = {
        weightKg: profileContext?.latestWeightKg ?? energyProfile?.weightKg ?? 75,
        heightCm: energyProfile?.heightCm ?? profileContext?.heightCm ?? 172,
        equation: energyProfile?.equation ?? 'male',
    };

    const distanceKm = unit === 'm' ? Number(distanceInput) / 1000 : Number(distanceInput);
    const walkPreview = previewWalkMetrics({
        distanceKm,
        durationMin,
        inclinePct,
        ...bodyContext,
    });
    const stepsPreview = previewStepsMetrics(stepsDraft, bodyContext);

    const submitWalk = async event => {
        event.preventDefault();
        setError('');
        if (!walkPreview) {
            setError('Ingresa una distancia y tiempo válidos (ej. 1 km en 15 min).');
            return;
        }
        try {
            await onWrite('/activity/walk', {
                distanceKm: walkPreview.distanceKm,
                durationMin: Number(durationMin),
                inclinePct: inclinePct === '' ? 0 : Number(inclinePct),
                addToSteps,
                ...(customCalories !== '' ? { customCalories: Math.round(Number(customCalories)) } : {}),
            }, 'POST');
            onClose();
        } catch (failure) {
            setError(failure.message);
        }
    };

    const submitSteps = async event => {
        event.preventDefault();
        setError('');
        try {
            await onWrite('/day', { steps: stepsDraft === '' ? null : Number(stepsDraft) });
            onClose();
        } catch (failure) {
            setError(failure.message);
        }
    };

    const effectiveWalkKcal = customCalories !== '' && Number(customCalories) > 0
        ? Math.round(Number(customCalories))
        : walkPreview?.calories ?? null;

    return (
        <DiarySheet
            title={tab === 'walk' ? 'Registrar caminata' : 'Registrar pasos'}
            subtitle={tab === 'walk' ? 'Cuenta para tus pasos y calorías de actividad' : 'Total de pasos del día'}
            busy={busy}
            onClose={onClose}
        >
            <div className="diary-segmented" role="tablist" aria-label="Modo de registro de pasos">
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'walk'}
                    onClick={() => { setTab('walk'); setError(''); }}
                >
                    Caminata (km + min)
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'steps'}
                    onClick={() => { setTab('steps'); setError(''); }}
                >
                    Pasos totales
                </button>
            </div>

            {tab === 'walk' ? (
                <form className="diary-form" onSubmit={submitWalk}>
                    <div className="diary-walk-unit-row">
                        <label style={{ flex: 1 }}>
                            Distancia ({unit})
                            <input
                                type="number"
                                inputMode="decimal"
                                min={unit === 'm' ? '50' : '0.05'}
                                max={unit === 'm' ? '100000' : '100'}
                                step="any"
                                required
                                disabled={busy}
                                value={distanceInput}
                                onChange={e => setDistanceInput(e.target.value)}
                            />
                        </label>
                        <div className="diary-unit-toggle" role="group" aria-label="Unidad de distancia">
                            <button
                                type="button"
                                aria-pressed={unit === 'km'}
                                onClick={() => {
                                    if (unit === 'm' && Number(distanceInput) > 0) {
                                        setDistanceInput(String(Math.round((Number(distanceInput) / 1000) * 100) / 100));
                                    }
                                    setUnit('km');
                                }}
                            >
                                km
                            </button>
                            <button
                                type="button"
                                aria-pressed={unit === 'm'}
                                onClick={() => {
                                    if (unit === 'km' && Number(distanceInput) > 0) {
                                        setDistanceInput(String(Math.round(Number(distanceInput) * 1000)));
                                    }
                                    setUnit('m');
                                }}
                            >
                                m
                            </button>
                        </div>
                    </div>

                    <div className="diary-prep-chips" role="group" aria-label="Distancias rápidas">
                        {WALK_DIST_PRESETS.map(km => {
                            const active = Math.abs(distanceKm - km) < 0.01;
                            return (
                                <button
                                    key={km}
                                    type="button"
                                    className="diary-chip"
                                    aria-pressed={active}
                                    onClick={() => { setUnit('km'); setDistanceInput(String(km)); }}
                                >
                                    {km} km
                                </button>
                            );
                        })}
                    </div>

                    <label>
                        Tiempo (minutos)
                        <input
                            type="number"
                            inputMode="decimal"
                            min="1"
                            max="720"
                            step="any"
                            required
                            disabled={busy}
                            value={durationMin}
                            onChange={e => setDurationMin(e.target.value)}
                        />
                    </label>

                    <div className="diary-prep-chips" role="group" aria-label="Tiempos rápidos">
                        {WALK_MIN_PRESETS.map(mins => (
                            <button
                                key={mins}
                                type="button"
                                className="diary-chip"
                                aria-pressed={Number(durationMin) === mins}
                                onClick={() => setDurationMin(String(mins))}
                            >
                                {mins} min
                            </button>
                        ))}
                    </div>

                    <div className="diary-fields-grid">
                        <label>
                            Inclinación % (opc.)
                            <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                max="30"
                                step="0.5"
                                disabled={busy}
                                value={inclinePct}
                                onChange={e => setInclinePct(e.target.value)}
                            />
                        </label>
                        <label>
                            Kcal manual (opc.)
                            <input
                                type="number"
                                inputMode="numeric"
                                min="1"
                                max="10000"
                                placeholder={walkPreview ? `Auto: ${walkPreview.calories}` : 'Auto'}
                                disabled={busy}
                                value={customCalories}
                                onChange={e => setCustomCalories(e.target.value)}
                            />
                        </label>
                    </div>

                    {walkPreview && (
                        <div className="diary-walk-preview">
                            <div className="diary-walk-preview-head">
                                <strong>{walkPreview.paceLabel}</strong>
                                <span>≈ {amount(effectiveWalkKcal ?? walkPreview.calories, true)} kcal</span>
                            </div>
                            <dl className="diary-walk-stats">
                                <div><dt>Velocidad</dt><dd>{amount(walkPreview.speedKmh)} km/h</dd></div>
                                <div><dt>Ritmo</dt><dd>{formatPace(walkPreview.paceMinPerKm)}</dd></div>
                                <div><dt>Pasos est.</dt><dd>~{amount(walkPreview.estimatedSteps, true)}</dd></div>
                            </dl>
                        </div>
                    )}

                    <label className="diary-check" style={{ fontSize: '.82rem' }}>
                        <input
                            type="checkbox"
                            checked={addToSteps}
                            disabled={busy}
                            onChange={e => setAddToSteps(e.target.checked)}
                        />
                        Sumar {walkPreview ? `~${amount(walkPreview.estimatedSteps, true)} pasos` : 'los pasos estimados'} al total de hoy
                    </label>

                    {error && <p className="diary-error" role="alert">{error}</p>}
                    <button type="submit" className="diary-primary" disabled={busy || !walkPreview}>
                        {busy
                            ? 'Guardando…'
                            : effectiveWalkKcal
                                ? `Guardar caminata (+${amount(effectiveWalkKcal, true)} kcal)`
                                : 'Guardar caminata'}
                    </button>
                </form>
            ) : (
                <form className="diary-form" onSubmit={submitSteps}>
                    <label>
                        Pasos
                        <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            max="250000"
                            disabled={busy}
                            value={stepsDraft}
                            onChange={e => setStepsDraft(e.target.value)}
                        />
                    </label>
                    {stepsPreview && (
                        <div className="diary-food-preview">
                            <strong>Estimación de movimiento</strong>
                            <p>≈ {amount(stepsPreview.distanceKm)} km recorridos · ~{amount(stepsPreview.activeKcal, true)} kcal activas</p>
                        </div>
                    )}
                    {error && <p className="diary-error" role="alert">{error}</p>}
                    <button type="submit" className="diary-primary" disabled={busy}>
                        {busy ? 'Guardando…' : 'Guardar'}
                    </button>
                </form>
            )}
        </DiarySheet>
    );
}

export function WorkoutBurnSheet({ date, workoutBurn, dayEditable = true, busy, onWrite, onClose }) {
    const [research, setResearch] = useState(workoutBurn);
    const [researching, setResearching] = useState(false);
    const [caloriesDraft, setCaloriesDraft] = useState(
        String(workoutBurn?.isOutdated ? workoutBurn.totalKcal : (workoutBurn?.savedCalories ?? workoutBurn?.totalKcal ?? '')),
    );
    const [appliedToBudget, setAppliedToBudget] = useState(
        workoutBurn?.savedCalories != null ? workoutBurn.appliedToBudget !== false : true,
    );
    const [error, setError] = useState('');

    const runResearch = async () => {
        setError('');
        setResearching(true);
        try {
            const fresh = await api.diary(date, '/activity/workout-research', {}, 'POST');
            setResearch(fresh);
            setCaloriesDraft(String(fresh.totalKcal ?? ''));
        } catch (failure) {
            setError(failure.message || 'No se pudo completar la investigación del entrenamiento.');
        } finally {
            setResearching(false);
        }
    };

    const save = async event => {
        event.preventDefault();
        setError('');
        const kcalNum = Math.round(Number(caloriesDraft));
        if (!Number.isFinite(kcalNum) || kcalNum < 0 || kcalNum > 10000) {
            setError('Ingresa una cantidad válida de calorías (0 a 10,000 kcal).');
            return;
        }
        const source = research?.totalKcal === kcalNum
            ? (research?.source === 'ai' ? 'ai' : 'biomechanical')
            : 'manual';
        const perExercise = Array.isArray(research?.exercises) && research.exercises.length > 0
            ? research.exercises.slice(0, 40).map(ex => ({
                workoutLogId: ex.workoutLogId,
                exerciseName: ex.exerciseName,
                kcalPerRep: Number(ex.kcalPerRep) || 0,
                totalKcal: Math.round(Number(ex.totalKcal) || 0),
                biomechanicsNote: (ex.biomechanicsNote || '').slice(0, 340),
            }))
            : null;
        try {
            await onWrite('/activity/strength-burn', {
                calories: kcalNum,
                appliedToBudget,
                source,
                summary: research?.summary?.slice(0, 580) ?? null,
                ...(perExercise ? { perExercise } : {}),
            });
            onClose();
        } catch (failure) {
            setError(failure.message);
        }
    };

    const removeBurn = async () => {
        setError('');
        try {
            await onWrite('/activity/strength-burn', { calories: null });
            onClose();
        } catch (failure) {
            setError(failure.message);
        }
    };

    const exercises = research?.exercises ?? [];

    return (
        <DiarySheet
            title="Gasto del entrenamiento"
            subtitle="Investigación por repetición según peso y esfuerzo"
            busy={busy || researching}
            onClose={onClose}
        >
            <div className="diary-form">
                {exercises.length > 0 ? (
                    <>
                        <div className="diary-research-hero">
                            <div>
                                <span>Total investigado ({research.source === 'ai' ? 'IA + biomecánica' : 'Biomecánica'})</span>
                                <strong>≈ {amount(research.totalKcal, true)} kcal</strong>
                                <small>
                                    {research.totalSets} series · {research.totalReps} reps · {amount(research.totalVolumeKg, true)} kg · ~{research.avgKcalPerRep} kcal/rep
                                </small>
                            </div>
                            <button
                                type="button"
                                className="diary-chip-btn diary-chip-btn--primary"
                                disabled={researching || busy}
                                onClick={() => void runResearch()}
                            >
                                <Sparkles size={14} aria-hidden />
                                {researching ? 'Analizando…' : 'Analizar con IA'}
                            </button>
                        </div>

                        {research.summary && <p className="diary-photo-hint">{research.summary}</p>}

                        <ul className="diary-rep-list">
                            {exercises.map(ex => (
                                <li key={ex.workoutLogId} className="diary-rep-card">
                                    <div className="diary-rep-card-head">
                                        <div>
                                            <strong>{ex.exerciseName}</strong>
                                            <span className="diary-badge diary-badge--source">{ex.tierLabel}</span>
                                        </div>
                                        <div className="diary-rep-kcal">
                                            <b>≈ {amount(ex.totalKcal, true)} kcal</b>
                                            <small>~{ex.kcalPerRep} kcal/rep</small>
                                        </div>
                                    </div>
                                    <p className="diary-rep-stats">
                                        {ex.setsCount} {ex.setsCount === 1 ? 'serie' : 'series'} · {ex.totalReps} reps
                                        {ex.avgWeightKg > 0 ? ` · prom. ${amount(ex.avgWeightKg)} kg (máx. ${amount(ex.maxWeightKg)} kg)` : ''}
                                        {ex.avgRir != null ? ` · RIR ${amount(ex.avgRir)}` : ''}
                                    </p>
                                    {ex.biomechanicsNote && <p className="diary-rep-note">{ex.biomechanicsNote}</p>}
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <p className="diary-photo-hint">
                        Aún no hay series de fuerza registradas hoy. Cuando registres tu rutina, calcularemos automáticamente cuántas kcal quema cada repetición según el peso — o puedes agregar manualmente las calorías quemadas aquí abajo.
                    </p>
                )}

                {dayEditable && (
                    <form className="diary-form" onSubmit={save}>
                        <label>
                            Calorías quemadas en tu entrenamiento (kcal)
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                max="10000"
                                required
                                disabled={busy || researching}
                                placeholder="Ej. 240"
                                value={caloriesDraft}
                                onChange={e => setCaloriesDraft(e.target.value)}
                            />
                        </label>
                        <label className="diary-check" style={{ fontSize: '.82rem' }}>
                            <input
                                type="checkbox"
                                checked={appliedToBudget}
                                disabled={busy || researching}
                                onChange={e => setAppliedToBudget(e.target.checked)}
                            />
                            Sumar estas calorías a lo que puedo comer hoy
                        </label>
                        {error && <p className="diary-error" role="alert">{error}</p>}
                        <button type="submit" className="diary-primary" disabled={busy || researching}>
                            {busy ? 'Guardando…' : 'Guardar y aplicar a hoy'}
                        </button>
                        {workoutBurn?.savedCalories != null && (
                            <button type="button" className="diary-danger" disabled={busy || researching} onClick={() => void removeBurn()}>
                                Quitar gasto guardado de hoy
                            </button>
                        )}
                    </form>
                )}
            </div>
        </DiarySheet>
    );
}

export function DurationSheet({ session, busy, onWrite, onClose }) {
    const [minutes, setMinutes] = useState(session.durationMin == null ? '' : Number(session.durationMin.toFixed(3)));
    const [error, setError] = useState('');
    const submit = async event => {
        event.preventDefault();
        setError('');
        try {
            await onWrite(`/activity/${session.type}/${encodeURIComponent(session.id)}`, { durationMin: minutes === '' ? null : Number(minutes) });
            onClose();
        } catch (failure) { setError(failure.message); }
    };
    return (
        <DiarySheet title="Editar duración" subtitle={session.title} busy={busy} onClose={onClose}>
            <form className="diary-form" onSubmit={submit}>
                <label>Duración (min)<input type="number" inputMode="decimal" min=".1" max="1440" step="any"
                    required={session.type === 'cardio'} value={minutes} disabled={busy} onChange={event => setMinutes(event.target.value)} /></label>
                <p className="diary-photo-hint">{session.type === 'cardio'
                    ? 'La corrección se distribuye entre los tramos registrados.'
                    : 'Indica los minutos de este ejercicio. Puedes dejarlo vacío si no los conoces.'}</p>
                {error && <p className="diary-error" role="alert">{error}</p>}
                <button type="submit" className="diary-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar duración'}</button>
            </form>
        </DiarySheet>
    );
}
