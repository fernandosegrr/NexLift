import { useEffect, useRef, useState } from 'react';
import {
    Activity,
    ArrowLeft,
    ArrowRight,
    Check,
    Dumbbell,
    Flame,
    Footprints,
    Moon,
    Ruler,
    Scale,
    Sparkles,
    Target,
    TrendingDown,
    TrendingUp,
    X,
    Zap,
} from 'lucide-react';
import { Portal } from '../../components/ui/Portal';
import { api } from '../../services/api';
import { mexicoCityDateStr } from '../../utils/dates';
import { amount, shortDate } from './diaryData';
import { computeBudgetState } from './energyHelpers';
import './wizard.css';

const GOALS = [
    { id: 'cut', label: 'Bajar grasa', desc: 'Déficit inteligente cuidando tu masa muscular', Icon: TrendingDown },
    { id: 'recomp', label: 'Recomposición', desc: 'Bajar grasa poco a poco mientras ganas músculo', Icon: Sparkles },
    { id: 'maintain', label: 'Mantener peso', desc: 'Energía equilibrada y rendimiento estable', Icon: Scale },
    { id: 'bulk', label: 'Ganar músculo', desc: 'Superávit limpio para hipertrofia y fuerza', Icon: TrendingUp },
    { id: 'performance', label: 'Rendimiento deportivo', desc: 'Prioridad a recuperación y potencia en sesiones', Icon: Zap },
];

const PACES = [
    { id: 'mild', label: 'Suave' },
    { id: 'moderate', label: 'Moderado' },
    { id: 'aggressive', label: 'Más rápido' },
];

const NEAT_LEVELS = [
    { id: 'inactive', label: 'Sedentario', desc: 'Escuela u oficina · menos de 5,000 pasos/día', Icon: Moon },
    { id: 'low', label: 'Ligeramente activo', desc: 'Caminatas ligeras · 5,000–7,500 pasos/día', Icon: Footprints },
    { id: 'active', label: 'Activo', desc: 'De pie o moviéndote · 7,500–10,000 pasos/día', Icon: Activity },
    { id: 'very', label: 'Muy activo', desc: 'Trabajo físico o deporte intenso diario', Icon: Flame },
];

const EXTRA_CARDIO = [
    { id: 'none', label: 'Nada' },
    { id: 'light', label: 'Ligero' },
    { id: 'moderate', label: 'Moderado' },
    { id: 'high', label: 'Alto' },
];

const SLEEP_OPTIONS = [
    { value: 5.5, label: '< 6 h' },
    { value: 6.5, label: '6–7 h' },
    { value: 7.5, label: '7–8 h' },
    { value: 8.5, label: '8+ h' },
];

const ANALYSIS_STEPS = [
    'Calculando metabolismo basal (TMB)',
    'Integrando tu rutina y gasto diario',
    'Ajustando calorías y macros',
];

function CountUpNumber({ target }) {
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const [display, setDisplay] = useState(() => (prefersReduced ? target : Math.round((target || 0) * 0.72)));
    useEffect(() => {
        if (!Number.isFinite(target) || prefersReduced) return undefined;
        const start = Math.round(target * 0.72);
        const startedAt = performance.now();
        const duration = 560;
        let raf;
        const frame = now => {
            const p = Math.min(1, (now - startedAt) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplay(Math.round(start + (target - start) * eased));
            if (p < 1) raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, [target, prefersReduced]);
    return <>{amount(prefersReduced ? target : display, true)}</>;
}

export function CalorieWizard({
    date,
    preferences,
    profileContext,
    todayConsumedKcal = 0,
    activityBonusKcal = 0,
    hasEntriesToday = false,
    onApply,
    onClose,
}) {
    const existing = preferences?.energyProfile ?? null;
    const [step, setStep] = useState(0);
    const [dir, setDir] = useState('forward');
    const [goal, setGoal] = useState(existing?.goal || '');
    const [pace, setPace] = useState(existing?.pace || 'moderate');
    const [equation, setEquation] = useState(existing?.equation || 'male');
    const [age, setAge] = useState(String(existing?.age ?? profileContext?.age ?? ''));
    const [weightKg, setWeightKg] = useState(String(existing?.weightKg ?? profileContext?.latestWeightKg ?? ''));
    const [heightCm, setHeightCm] = useState(String(existing?.heightCm ?? profileContext?.heightCm ?? ''));
    const [bodyFatPct, setBodyFatPct] = useState(
        existing?.bodyFatPct != null
            ? String(existing.bodyFatPct)
            : (profileContext?.latestBodyFatPct != null ? String(profileContext.latestBodyFatPct) : ''),
    );
    const [saveWeightToBody, setSaveWeightToBody] = useState(true);
    const [level, setLevel] = useState(existing?.level || '');
    const [trainingDaysPerWeek, setTrainingDaysPerWeek] = useState(
        existing?.trainingDaysPerWeek ?? profileContext?.routineTrainingDays ?? 4,
    );
    const [sessionMinutes, setSessionMinutes] = useState(existing?.sessionMinutes ?? 60);
    const [extraCardio, setExtraCardio] = useState(existing?.extraCardio || 'none');
    const [sleepHours, setSleepHours] = useState(existing?.sleepHours ?? 7.5);
    const [includeActivityInTarget, setIncludeActivityInTarget] = useState(
        existing?.includeActivityInTarget === true,
    );
    const [notes, setNotes] = useState(existing?.notes || '');

    const [analyzing, setAnalyzing] = useState(false);
    const [analysisTick, setAnalysisTick] = useState(0);
    const [result, setResult] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const autoTimer = useRef(null);

    useEffect(() => () => clearTimeout(autoTimer.current), []);

    useEffect(() => {
        const onKey = event => {
            if (event.key === 'Escape' && !saving && !analyzing) onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [saving, analyzing, onClose]);

    const weightChanged = Number.isFinite(Number(weightKg)) && Number(weightKg) > 0
        && (profileContext?.latestWeightKg == null || Math.abs(Number(weightKg) - Number(profileContext.latestWeightKg)) >= 0.2);

    const goTo = (next, direction = 'forward', preserveError = false) => {
        clearTimeout(autoTimer.current);
        if (!preserveError) setError('');
        setDir(direction);
        setStep(next);
    };

    const pickGoal = id => {
        setGoal(id);
        setError('');
        if (!['cut', 'bulk'].includes(id)) {
            clearTimeout(autoTimer.current);
            autoTimer.current = setTimeout(() => goTo(1, 'forward'), 200);
        }
    };

    const pickLevel = id => {
        setLevel(id);
        setError('');
        clearTimeout(autoTimer.current);
        autoTimer.current = setTimeout(() => goTo(3, 'forward'), 200);
    };

    const validateMetrics = () => {
        const a = Number(age);
        const w = Number(weightKg);
        const h = Number(heightCm);
        if (!['male', 'female'].includes(equation)) return 'Elige tu sexo biológico para la fórmula metabólica.';
        if (!Number.isInteger(a) || a < 14 || a > 100) return 'Ingresa una edad válida (14 a 100 años).';
        if (!Number.isFinite(w) || w < 30 || w > 250) return 'Ingresa tu peso en kg (30 a 250 kg).';
        if (!Number.isFinite(h) || h < 110 || h > 230) return 'Ingresa tu estatura en cm (110 a 230 cm).';
        if (bodyFatPct !== '' && (!Number.isFinite(Number(bodyFatPct)) || Number(bodyFatPct) < 4 || Number(bodyFatPct) > 65)) {
            return 'El porcentaje de grasa debe estar entre 4% y 65%.';
        }
        return '';
    };

    const runAnalysis = async () => {
        const metricsError = validateMetrics();
        if (metricsError) {
            setError(metricsError);
            goTo(1, 'back', true);
            return;
        }
        setError('');
        setDir('forward');
        setStep(5);
        setAnalyzing(true);
        setAnalysisTick(0);
        setResult(null);

        const tick1 = setTimeout(() => setAnalysisTick(1), 280);
        const tick2 = setTimeout(() => setAnalysisTick(2), 620);
        const minWait = new Promise(resolve => setTimeout(resolve, 920));

        try {
            const payload = {
                equation,
                age: Math.round(Number(age)),
                weightKg: Number(weightKg),
                heightCm: Number(heightCm),
                bodyFatPct: bodyFatPct === '' ? null : Number(bodyFatPct),
                level: level || 'low',
                goal: goal || 'maintain',
                pace,
                trainingDaysPerWeek,
                sessionMinutes,
                extraCardio,
                sleepHours,
                notes: notes.trim(),
                includeActivityInTarget,
            };
            const [response] = await Promise.all([
                api.diary(date, '/energy-estimate', payload, 'POST'),
                minWait,
            ]);
            setAnalysisTick(3);
            setResult(response.estimate);
        } catch (failure) {
            setError(failure.message || 'No se pudo calcular tu estimación. Intenta de nuevo.');
            setStep(4);
        } finally {
            clearTimeout(tick1);
            clearTimeout(tick2);
            setAnalyzing(false);
        }
    };

    const applyEstimate = async () => {
        if (!result || saving) return;
        setSaving(true);
        setError('');
        try {
            const energyProfile = {
                equation,
                level: level || 'low',
                heightCm: Number(heightCm),
                weightKg: Number(weightKg),
                age: Math.round(Number(age)),
                ...(bodyFatPct !== '' ? { bodyFatPct: Number(bodyFatPct) } : {}),
                goal: goal || 'maintain',
                pace,
                trainingDaysPerWeek,
                sessionMinutes,
                extraCardio,
                sleepHours,
                ...(notes.trim() ? { notes: notes.trim() } : {}),
                includeActivityInTarget,
                onboardingCompleted: true,
                estimatedAt: new Date().toISOString(),
                estimate: result,
            };
            await onApply({
                kcal: Math.round(result.targetKcal),
                protein: Math.round(result.proteinG),
                carbs: Math.round(result.carbsG),
                fat: Math.round(result.fatG),
                cupMl: preferences?.cupMl ?? 250,
                sections: preferences?.sections ?? ['water', 'steps', 'notes', 'supplements'],
                energyProfile,
                saveWeightToBody: saveWeightToBody && weightChanged,
                weightKg: Number(weightKg),
                bodyFatPct: bodyFatPct === '' ? null : Number(bodyFatPct),
            });
            onClose();
        } catch (failure) {
            setError(failure.message || 'No se pudo guardar tu estimación.');
        } finally {
            setSaving(false);
        }
    };

    const ageNum = Number(age);
    const isYouth = Number.isFinite(ageNum) && ageNum >= 14 && ageNum < 19;
    const isToday = date === mexicoCityDateStr();
    const previewBudget = result
        ? computeBudgetState(result.targetKcal, result.includeActivityInTarget ? activityBonusKcal : 0, todayConsumedKcal, hasEntriesToday, goal)
        : null;
    const todayDiff = previewBudget?.remainingKcal ?? 0;
    const todayStatus = previewBudget?.status ?? 'under';

    return (
        <Portal>
            <div className="calwiz-backdrop" role="dialog" aria-modal="true" aria-labelledby="calwiz-title">
                <div className="calwiz-modal">
                    <header className="calwiz-header">
                        <div className="calwiz-topbar">
                            <span className="calwiz-step-badge">
                                <Sparkles size={13} aria-hidden />
                                {step < 5 ? `${profileContext?.aiAvailable ? 'Estimación IA' : 'Cálculo metabólico'} · Paso ${step + 1} de 5` : analyzing ? 'Analizando perfil…' : 'Tu estimación lista'}
                            </span>
                            <button
                                type="button"
                                className="diary-icon diary-sheet-close"
                                aria-label="Cerrar cuestionario"
                                disabled={saving || analyzing}
                                onClick={onClose}
                            >
                                <X size={19} aria-hidden />
                            </button>
                        </div>
                        <div className="calwiz-progress-track" aria-hidden="true">
                            {[0, 1, 2, 3, 4].map(idx => (
                                <span
                                    key={idx}
                                    className="calwiz-progress-seg"
                                    data-state={step > idx ? 'done' : step === idx ? 'active' : 'pending'}
                                >
                                    <i />
                                </span>
                            ))}
                        </div>
                    </header>

                    <div className="calwiz-body">
                        {step === 0 && (
                            <div key="step-0" className="calwiz-stage" data-dir={dir}>
                                <div className="calwiz-hero">
                                    <span className="calwiz-hero-icon"><Target size={22} aria-hidden /></span>
                                    <h2 id="calwiz-title">¿Cuál es tu objetivo en Diario?</h2>
                                    <p>En 5 pasos rápidos calculamos cuántas calorías necesitas al día y si lo que comes entra en tu meta.</p>
                                </div>
                                <div className="calwiz-cards" role="group" aria-label="Objetivo calórico">
                                    {GOALS.map(({ id, label, desc, Icon }) => (
                                        <button
                                            key={id}
                                            type="button"
                                            className="calwiz-card"
                                            aria-pressed={goal === id}
                                            onClick={() => pickGoal(id)}
                                        >
                                            <span className="calwiz-card-icon"><Icon size={20} aria-hidden /></span>
                                            <span><strong>{label}</strong><small>{desc}</small></span>
                                            <span className="calwiz-check-dot"><Check size={14} strokeWidth={2.8} aria-hidden /></span>
                                        </button>
                                    ))}
                                </div>
                                {['cut', 'bulk'].includes(goal) && (
                                    <div className="calwiz-subpanel">
                                        <span className="calwiz-subpanel-label">Ritmo de avance</span>
                                        <div className="calwiz-pills">
                                            {PACES.map(item => (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    className="calwiz-pill"
                                                    aria-pressed={pace === item.id}
                                                    onClick={() => setPace(item.id)}
                                                >
                                                    {item.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {step === 1 && (
                            <div key="step-1" className="calwiz-stage" data-dir={dir}>
                                <div className="calwiz-hero">
                                    <span className="calwiz-hero-icon"><Ruler size={22} aria-hidden /></span>
                                    <h2 id="calwiz-title">Tus datos físicos</h2>
                                    <p>Usamos tu peso, estatura y edad para calcular tu metabolismo basal con precisión.</p>
                                </div>
                                <div className="calwiz-sex-grid" role="group" aria-label="Sexo biológico">
                                    <button
                                        type="button"
                                        className="calwiz-sex-card"
                                        aria-pressed={equation === 'male'}
                                        onClick={() => setEquation('male')}
                                    >
                                        Hombre
                                    </button>
                                    <button
                                        type="button"
                                        className="calwiz-sex-card"
                                        aria-pressed={equation === 'female'}
                                        onClick={() => setEquation('female')}
                                    >
                                        Mujer
                                    </button>
                                </div>
                                <div className="calwiz-metrics-grid">
                                    <label className="calwiz-field">
                                        <span>
                                            Peso actual
                                            {profileContext?.latestWeightKg != null && (
                                                <em className="calwiz-prefill-tag">Cuerpo</em>
                                            )}
                                        </span>
                                        <div className="calwiz-input-wrap">
                                            <input
                                                type="number"
                                                inputMode="decimal"
                                                min="30"
                                                max="250"
                                                step="0.1"
                                                placeholder="75"
                                                value={weightKg}
                                                onChange={e => setWeightKg(e.target.value)}
                                            />
                                            <span className="calwiz-input-unit">kg</span>
                                        </div>
                                    </label>
                                    <label className="calwiz-field">
                                        <span>Estatura</span>
                                        <div className="calwiz-input-wrap">
                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min="110"
                                                max="230"
                                                step="1"
                                                placeholder="175"
                                                value={heightCm}
                                                onChange={e => setHeightCm(e.target.value)}
                                            />
                                            <span className="calwiz-input-unit">cm</span>
                                        </div>
                                    </label>
                                    <label className="calwiz-field">
                                        <span>
                                            Edad
                                            {profileContext?.birthDate && <em className="calwiz-prefill-tag">Perfil</em>}
                                        </span>
                                        <div className="calwiz-input-wrap">
                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min="14"
                                                max="100"
                                                step="1"
                                                placeholder="22"
                                                value={age}
                                                onChange={e => setAge(e.target.value)}
                                            />
                                            <span className="calwiz-input-unit">años</span>
                                        </div>
                                    </label>
                                    <label className="calwiz-field">
                                        <span>
                                            % Grasa (opc.)
                                            {profileContext?.latestBodyFatPct != null && <em className="calwiz-prefill-tag">Báscula</em>}
                                        </span>
                                        <div className="calwiz-input-wrap">
                                            <input
                                                type="number"
                                                inputMode="decimal"
                                                min="4"
                                                max="65"
                                                step="0.1"
                                                placeholder="Ej. 18"
                                                value={bodyFatPct}
                                                onChange={e => setBodyFatPct(e.target.value)}
                                            />
                                            <span className="calwiz-input-unit">%</span>
                                        </div>
                                    </label>
                                </div>
                                {profileContext?.inferredHeightCm && String(profileContext.inferredHeightCm) !== heightCm && (
                                    <button
                                        type="button"
                                        className="calwiz-hint-chip"
                                        onClick={() => setHeightCm(String(profileContext.inferredHeightCm))}
                                    >
                                        Sugerencia por tu IMC: usar {profileContext.inferredHeightCm} cm
                                    </button>
                                )}
                                {weightChanged && (
                                    <label className="diary-check" style={{ fontSize: '.8rem', color: 'var(--text-secondary)' }}>
                                        <input
                                            type="checkbox"
                                            checked={saveWeightToBody}
                                            onChange={e => setSaveWeightToBody(e.target.checked)}
                                        />
                                        Guardar {weightKg} kg en mi historial de Cuerpo
                                    </label>
                                )}
                                {isYouth && (
                                    <p className="calwiz-youth-note">
                                        Usamos las ecuaciones NASEM 2023 para adolescentes (14–18 años) con margen seguro para crecimiento y rendimiento.
                                    </p>
                                )}
                            </div>
                        )}

                        {step === 2 && (
                            <div key="step-2" className="calwiz-stage" data-dir={dir}>
                                <div className="calwiz-hero">
                                    <span className="calwiz-hero-icon"><Footprints size={22} aria-hidden /></span>
                                    <h2 id="calwiz-title">¿Cómo es tu día fuera del gym?</h2>
                                    <p>Esto define tu gasto base (NEAT) sin contar todavía tu entrenamiento de fuerza.</p>
                                </div>
                                <div className="calwiz-cards" role="group" aria-label="Nivel de actividad diaria">
                                    {NEAT_LEVELS.map(({ id, label, desc, Icon }) => (
                                        <button
                                            key={id}
                                            type="button"
                                            className="calwiz-card"
                                            aria-pressed={level === id}
                                            onClick={() => pickLevel(id)}
                                        >
                                            <span className="calwiz-card-icon"><Icon size={20} aria-hidden /></span>
                                            <span><strong>{label}</strong><small>{desc}</small></span>
                                            <span className="calwiz-check-dot"><Check size={14} strokeWidth={2.8} aria-hidden /></span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div key="step-3" className="calwiz-stage" data-dir={dir}>
                                <div className="calwiz-hero">
                                    <span className="calwiz-hero-icon"><Dumbbell size={22} aria-hidden /></span>
                                    <h2 id="calwiz-title">Tu entrenamiento semanal</h2>
                                    <p>
                                        {profileContext?.routineTrainingDays
                                            ? `Detectamos ${profileContext.routineTrainingDays} días/sem en tu rutina activa. Ajústalo si cambia.`
                                            : '¿Cuántos días entrenas pesas a la semana y cuánto duran tus sesiones?'}
                                    </p>
                                </div>
                                <div className="calwiz-days-grid" role="group" aria-label="Días de entrenamiento por semana">
                                    {[0, 1, 2, 3, 4, 5, 6, 7].map(days => (
                                        <button
                                            key={days}
                                            type="button"
                                            className="calwiz-day-btn"
                                            aria-pressed={trainingDaysPerWeek === days}
                                            onClick={() => setTrainingDaysPerWeek(days)}
                                        >
                                            <strong>{days}</strong>
                                            <small>{days === 1 ? 'día' : 'días'}</small>
                                        </button>
                                    ))}
                                </div>
                                {trainingDaysPerWeek > 0 && (
                                    <div className="calwiz-subpanel">
                                        <span className="calwiz-subpanel-label">Duración promedio por sesión</span>
                                        <div className="calwiz-pills calwiz-pills--5">
                                            {[30, 45, 60, 75, 90].map(mins => (
                                                <button
                                                    key={mins}
                                                    type="button"
                                                    className="calwiz-pill"
                                                    aria-pressed={sessionMinutes === mins}
                                                    onClick={() => setSessionMinutes(mins)}
                                                >
                                                    {mins}m
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="calwiz-subpanel">
                                    <span className="calwiz-subpanel-label">Cardio o caminatas extra habituales</span>
                                    <div className="calwiz-pills calwiz-pills--4">
                                        {EXTRA_CARDIO.map(item => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                className="calwiz-pill"
                                                aria-pressed={extraCardio === item.id}
                                                onClick={() => setExtraCardio(item.id)}
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {step === 4 && (
                            <div key="step-4" className="calwiz-stage" data-dir={dir}>
                                <div className="calwiz-hero">
                                    <span className="calwiz-hero-icon"><Sparkles size={22} aria-hidden /></span>
                                    <h2 id="calwiz-title">{profileContext?.aiAvailable ? 'Último toque para la IA' : 'Último ajuste'}</h2>
                                    <p>Personaliza cómo quieres que Diario ajuste tu meta con tu actividad diaria.</p>
                                </div>
                                <div className="calwiz-subpanel">
                                    <span className="calwiz-subpanel-label">Sueño promedio por noche</span>
                                    <div className="calwiz-pills calwiz-pills--4">
                                        {SLEEP_OPTIONS.map(opt => (
                                            <button
                                                key={opt.label}
                                                type="button"
                                                className="calwiz-pill"
                                                aria-pressed={sleepHours === opt.value}
                                                onClick={() => setSleepHours(opt.value)}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={includeActivityInTarget}
                                    className="calwiz-toggle-card"
                                    onClick={() => setIncludeActivityInTarget(prev => !prev)}
                                >
                                    <span>
                                        <strong>Sumar mi entreno y caminatas a la meta de hoy</strong>
                                        <small>
                                            {includeActivityInTarget
                                                ? 'Activo: cada día sumaremos tu entreno de fuerza y caminatas registradas a lo que puedes comer.'
                                                : 'Fijo: tendrás la misma meta promedio todos los días sin variar por actividad.'}
                                        </small>
                                    </span>
                                    <span className="calwiz-switch" aria-hidden="true" />
                                </button>
                                <label className="calwiz-field">
                                    <span>Nota opcional para la IA</span>
                                    <textarea
                                        className="calwiz-textarea"
                                        maxLength={300}
                                        placeholder="Ej. Entreno pesado en la tarde y quiero cuidar mi fuerza en banca..."
                                        value={notes}
                                        onChange={e => setNotes(e.target.value)}
                                    />
                                </label>
                            </div>
                        )}

                        {step === 5 && analyzing && (
                            <div key="step-5-loading" className="calwiz-analyzing" role="status" aria-live="polite">
                                <div className="calwiz-orb-wrap" aria-hidden="true">
                                    <div className="calwiz-orb-glow" />
                                    <div className="calwiz-orb-ring" />
                                    <div className="calwiz-orb-core"><Sparkles size={26} /></div>
                                </div>
                                <div>
                                    <h2 id="calwiz-title" style={{ fontSize: '1.35rem', fontWeight: 770 }}>Procesando tu estimación…</h2>
                                    <p style={{ fontSize: '.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                                        Combinando fisiología metabólica con tus objetivos y rutina
                                    </p>
                                </div>
                                <div className="calwiz-analysis-steps">
                                    {ANALYSIS_STEPS.map((label, idx) => {
                                        const state = analysisTick > idx ? 'done' : analysisTick === idx ? 'active' : 'pending';
                                        return (
                                            <div key={label} className="calwiz-analysis-row" data-state={state}>
                                                {state === 'done'
                                                    ? <Check size={16} aria-hidden />
                                                    : <Sparkles size={15} aria-hidden />}
                                                <span>{label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {step === 5 && !analyzing && result && (
                            <div key="step-5-result" className="calwiz-stage" data-dir="forward">
                                <div className="calwiz-result-hero">
                                    <span className="calwiz-source-pill">
                                        <Sparkles size={13} aria-hidden />
                                        {result.source === 'ai' ? 'Calibrado con IA + DRI' : 'Cálculo metabólico DRI + Mifflin'}
                                    </span>
                                    <div className="calwiz-result-number">
                                        <strong id="calwiz-title"><CountUpNumber target={result.targetKcal} /></strong>
                                        <span>kcal / día</span>
                                    </div>
                                    <p className="calwiz-result-sub">
                                        {result.includeActivityInTarget && result.trainingDayTargetKcal > result.targetKcal
                                            ? `Meta base · ≈ ${amount(result.trainingDayTargetKcal, true)} kcal en días de gym`
                                            : `Rango sugerido: ${amount(result.rangeMin, true)} – ${amount(result.rangeMax, true)} kcal`}
                                    </p>
                                    {hasEntriesToday && previewBudget && (
                                        <div className="calwiz-today-preview">
                                            <span>{isToday ? 'Hoy llevas' : `El ${shortDate(date)} llevas`} {amount(todayConsumedKcal, true)} kcal</span>
                                            <b data-status={todayStatus}>
                                                {todayStatus === 'over'
                                                    ? `Te pasaste por ${amount(previewBudget.exceededByKcal, true)} kcal`
                                                    : todayStatus === 'on_target'
                                                        ? '¡Dentro de tu rango!'
                                                        : `Te quedan ${amount(todayDiff, true)} kcal`}
                                            </b>
                                        </div>
                                    )}
                                </div>

                                <div className="calwiz-result-macros">
                                    <div className="calwiz-macro-box">
                                        <span>Proteína</span>
                                        <strong>{amount(result.proteinG, true)} g</strong>
                                    </div>
                                    <div className="calwiz-macro-box">
                                        <span>Carbos</span>
                                        <strong>{amount(result.carbsG, true)} g</strong>
                                    </div>
                                    <div className="calwiz-macro-box">
                                        <span>Grasas</span>
                                        <strong>{amount(result.fatG, true)} g</strong>
                                    </div>
                                </div>

                                <dl className="calwiz-breakdown">
                                    <div>
                                        <dt>Metabolismo basal (TMB)</dt>
                                        <dd>{amount(result.bmr, true)} kcal</dd>
                                    </div>
                                    <div>
                                        <dt>Gasto base (NEAT)</dt>
                                        <dd>{amount(result.neatTdee, true)} kcal</dd>
                                    </div>
                                    <div>
                                        <dt>Ajuste por objetivo</dt>
                                        <dd>{result.deltaKcal > 0 ? `+${amount(result.deltaKcal, true)}` : amount(result.deltaKcal, true)} kcal</dd>
                                    </div>
                                    <div>
                                        <dt>Referencia DRI 2023</dt>
                                        <dd>{result.driReferenceKcal ? `${amount(result.driReferenceKcal, true)} kcal` : '—'}</dd>
                                    </div>
                                </dl>

                                <p className="calwiz-summary-text">{result.summary}</p>

                                {result.tips?.length > 0 && (
                                    <ul className="calwiz-tips">
                                        {result.tips.map(tip => (
                                            <li key={tip}>
                                                <Check size={15} aria-hidden />
                                                <span>{tip}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                {result.isYouthGuidance && (
                                    <p className="calwiz-youth-note">
                                        Estimación orientativa con límites responsables para menores de 19 años. Para un plan clínico individual, consulta a un profesional de la salud.
                                    </p>
                                )}
                            </div>
                        )}

                        {error && <p className="diary-error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
                    </div>

                    {!analyzing && (
                        <footer className="calwiz-footer">
                            {step > 0 && (
                                <button
                                    type="button"
                                    className="calwiz-back-btn"
                                    aria-label="Paso anterior"
                                    disabled={saving}
                                    onClick={() => goTo(step - 1, 'back')}
                                >
                                    <ArrowLeft size={19} aria-hidden />
                                </button>
                            )}
                            {step === 0 && (
                                <button
                                    type="button"
                                    className="diary-primary"
                                    disabled={!goal}
                                    onClick={() => goTo(1, 'forward')}
                                >
                                    Continuar <ArrowRight size={18} aria-hidden />
                                </button>
                            )}
                            {step === 1 && (
                                <button
                                    type="button"
                                    className="diary-primary"
                                    onClick={() => {
                                        const msg = validateMetrics();
                                        if (msg) { setError(msg); return; }
                                        goTo(2, 'forward');
                                    }}
                                >
                                    Siguiente <ArrowRight size={18} aria-hidden />
                                </button>
                            )}
                            {step === 2 && (
                                <button
                                    type="button"
                                    className="diary-primary"
                                    disabled={!level}
                                    onClick={() => goTo(3, 'forward')}
                                >
                                    Siguiente <ArrowRight size={18} aria-hidden />
                                </button>
                            )}
                            {step === 3 && (
                                <button
                                    type="button"
                                    className="diary-primary"
                                    onClick={() => goTo(4, 'forward')}
                                >
                                    Casi listo <ArrowRight size={18} aria-hidden />
                                </button>
                            )}
                            {step === 4 && (
                                <button
                                    type="button"
                                    className="diary-primary"
                                    onClick={() => void runAnalysis()}
                                >
                                    <Sparkles size={18} aria-hidden /> Calcular mis calorías
                                </button>
                            )}
                            {step === 5 && result && (
                                <button
                                    type="button"
                                    className="diary-primary"
                                    disabled={saving}
                                    onClick={() => void applyEstimate()}
                                >
                                    <Check size={18} aria-hidden />
                                    {saving ? 'Aplicando…' : 'Aplicar a mi Diario'}
                                </button>
                            )}
                        </footer>
                    )}
                </div>
            </div>
        </Portal>
    );
}
export default CalorieWizard;
