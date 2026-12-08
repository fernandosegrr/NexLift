import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    Droplets,
    Flame,
    Lock,
    Minus,
    NotebookPen,
    Pill,
    Plus,
    SlidersHorizontal,
    Sparkles,
    Unlock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { accountScope, isCurrentScope, queryKey, remoteClient } from '../app/remote';
import { useRemoteRead } from '../app/useRemoteRead';
import { civilDayOfWeek, shiftTrainingCivilDate } from '../generated/training';
import { mexicoCityDateStr } from '../utils/dates';
import { api } from '../services/api';
import { DateSheet, DiaryPreferenceSheet, DiarySheet, FoodSheet } from '../features/diary/DiarySheet';
import { amount, formatBasisUnit, isNutrientMissing, mealGroups, metrics, shortDate, sourceLabels, totals, weekday } from '../features/diary/diaryData';
import { ActivitySection, DurationSheet, WalkStepsSheet, WorkoutBurnSheet } from '../features/diary/ActivitySection';
import { computeBudgetState, defaultMealForTime } from '../features/diary/energyHelpers';
import '../features/diary/diary.css';

const CalorieWizard = lazy(() => import('../features/diary/CalorieWizard'));
const weekdayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const sectionIcons = { water: Droplets, notes: NotebookPen, supplements: Pill };

function Macro({ metric: { key, label, unit }, value, goal, compact }) {
    const text = value == null ? '—' : amount(value, key === 'kcal');
    const compactEnergy = compact && key === 'kcal';
    return (
        <div className={`diary-macro${compactEnergy ? ' diary-macro--energy' : ''}`}>
            <span>{compactEnergy ? 'kcal' : label}</span>
            <p><strong>{text}</strong>{!compactEnergy && <small> {unit}</small>}</p>
            {goal ? <progress aria-label={label} value={Math.min(value ?? 0, goal)} max={goal} /> : <div className="diary-macro-line" aria-hidden />}
            {!compact && goal > 0 && <small className="diary-macro-goal">Meta {amount(goal)} {unit}</small>}
        </div>
    );
}

function MealCard({ group, entries, closed, busy, previousCount = 0, onCopyPrevious, onEdit, onAdd }) {
    const { id, label, Icon } = group;
    const sum = totals(entries);
    return (
        <section className="diary-card diary-meal" data-meal={id} aria-label={label}>
            <header className="diary-card-header">
                <span className="diary-card-icon"><Icon size={18} aria-hidden /></span>
                <div>
                    <h3>{label}</h3>
                    <p>{entries.length ? `${amount(sum.kcal, true)} kcal · ${entries.length} ${entries.length === 1 ? 'alimento' : 'alimentos'}` : 'Sin alimentos registrados'}</p>
                </div>
                {!closed && <button type="button" className="diary-icon diary-add" aria-label={`Agregar a ${label}`} disabled={busy} onClick={() => onAdd(id)}><Plus size={21} aria-hidden /></button>}
            </header>
            {!closed && entries.length === 0 && previousCount > 0 && onCopyPrevious && (
                <div className="mt-2 pt-2 border-t border-white/10">
                    <button
                        type="button"
                        className="diary-chip-btn"
                        disabled={busy}
                        onClick={() => onCopyPrevious(id)}
                    >
                        Copiar de ayer ({previousCount})
                    </button>
                </div>
            )}
            {entries.length > 0 && (
                <ul className="diary-entry-list">
                    {entries.map(item => {
                        const kcalMissing = isNutrientMissing(item, 'kcal');
                        const hasPartial = Array.isArray(item.missingNutrients) && item.missingNutrients.length > 0;
                        const kcal = kcalMissing ? null : amount(totals([item]).kcal, true);
                        const unit = formatBasisUnit(item);
                        const source = sourceLabels[item.source] ?? (item.foodKey ? sourceLabels.catalog : null);
                        const metaParts = [
                            item.portionLabel ? `${item.portionLabel} (${amount(item.grams)} ${unit})` : `${amount(item.grams)} ${unit}`,
                            item.preparation,
                            source,
                            hasPartial ? 'Parcial' : null,
                        ].filter(Boolean);
                        const details = <><span><strong>{item.name}</strong><small>{metaParts.join(' · ')}</small></span><span className="diary-entry-kcal">{kcal == null ? <small>Sin dato</small> : <>{kcal} <small>kcal</small></>}</span></>;
                        return <li key={item.id}>
                            {closed
                                ? <div className="diary-entry">{details}</div>
                                : <button type="button" className="diary-entry" aria-label={`Editar ${item.name}`} disabled={busy} onClick={() => onEdit(item)}>{details}<ChevronRight size={16} aria-hidden /></button>}
                        </li>;
                    })}
                </ul>
            )}
        </section>
    );
}

function HabitEditor({ kind, day, busy, onWrite, onClose }) {
    const [draft, setDraft] = useState(kind === 'notes' ? day.notes : '');
    const [error, setError] = useState('');
    const write = async patch => {
        setError('');
        try { await onWrite('/day', patch); onClose(); } catch (failure) { setError(failure.message); }
    };
    const submit = event => {
        event.preventDefault();
        if (kind === 'supplements') {
            const name = draft.trim();
            if (!name) { setError('Escribe el nombre del suplemento.'); return; }
            if (/\bcreatina\b/i.test(name)) { setError('Marca Creatina en el interruptor del diario.'); return; }
            void write({ supplements: [...day.supplements, name] });
        } else void write({ notes: draft });
    };
    return (
        <DiarySheet title={{ notes: 'Editar notas', supplements: 'Agregar suplemento' }[kind]} busy={busy} onClose={onClose}>
            <form className="diary-form" onSubmit={submit}>
                {kind === 'notes' && <label>Notas del día<textarea rows={5} maxLength={2000} disabled={busy} value={draft} onChange={event => setDraft(event.target.value)} /></label>}
                {kind === 'supplements' && <label>Nombre y dosis<input maxLength={100} required placeholder="Ej. Magnesio, 1 cápsula" disabled={busy} value={draft} onChange={event => setDraft(event.target.value)} /></label>}
                {error && <p className="diary-error" role="alert">{error}</p>}
                <button type="submit" className="diary-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
            </form>
        </DiarySheet>
    );
}

function TrackingCard({ kind, title, subtitle, children }) {
    const Icon = sectionIcons[kind];
    return <section className="diary-card diary-tracking">
        <header className="diary-card-header">
            <span className="diary-card-icon"><Icon size={20} aria-hidden /></span>
            <div><h3>{title}</h3><p>{subtitle}</p></div>
        </header>
        {children}
    </section>;
}

export default function Diary() {
    const { user, token } = useAuth();
    const today = mexicoCityDateStr();
    const [date, setDate] = useState(today);
    const [panel, setPanel] = useState(null);
    const [stuck, setStuck] = useState(false);
    const [compact, setCompact] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const writing = useRef(false);
    const header = useRef(null);
    const summary = useRef(null);
    const checkedInitialEntry = useRef(false);
    const scope = accountScope(user?.id, token);
    const remote = useRemoteRead('diary', [date], () => api.diary(date), value => {
        if (value?.date !== date || !value.day || !value.preferences || !Array.isArray(value.week)) throw new Error('Respuesta del diario inválida.');
        return value;
    });
    const data = remote.data;
    const day = data?.day;
    const preferences = data?.preferences;
    const activity = data?.activity;
    const profileContext = data?.profileContext;
    const goals = activity?.informationOnly ? {} : preferences;
    const total = day?.nutrition ?? totals(day?.entries ?? []);
    const budget = activity?.budget ?? computeBudgetState(goals?.kcal, 0, total.kcal, (day?.entries?.length ?? 0) > 0, preferences?.energyProfile?.goal);
    const effectiveKcalGoal = activity?.informationOnly ? null : (budget.adjustedTargetKcal ?? goals?.kcal ?? null);
    const monday = shiftTrainingCivilDate(date, -((civilDayOfWeek(date) + 6) % 7));
    const week = Array.from({ length: 7 }, (_, offset) => shiftTrainingCivilDate(monday, offset));
    const statuses = new Map(data?.week.map(item => [item.date, item]));
    const loadState = !!data;

    // Si el usuario ya tenía registros en Diario pero aún no ha hecho su estimación
    // de calorías, abre automáticamente el cuestionario animado al entrar.
    useEffect(() => {
        if (!data || checkedInitialEntry.current) return;
        checkedInitialEntry.current = true;
        if (activity?.informationOnly) return;
        const alreadyConfigured = preferences?.kcal != null || preferences?.energyProfile?.onboardingCompleted === true || preferences?.energyProfile != null;
        if (alreadyConfigured) return;
        const hasPriorLogs = Boolean(profileContext?.hasDiaryHistory) || (day?.entries?.length ?? 0) > 0 || (data.week?.some(item => item.entries > 0) ?? false);
        if (!hasPriorLogs) return;
        const dismissKey = scope?.ownerId ? `nexlift_diary_calwiz_dismissed:${scope.ownerId}` : 'nexlift_diary_calwiz_dismissed';
        try {
            if (sessionStorage.getItem(dismissKey) === '1') return;
        } catch {
            // sessionStorage no disponible
        }
        setPanel({ type: 'wizard', auto: true });
    }, [data, activity?.informationOnly, preferences, day?.entries?.length, profileContext?.hasDiaryHistory, scope?.ownerId]);

    useLayoutEffect(() => {
        const target = header.current;
        const card = summary.current;
        const scroller = target?.closest('main');
        if (!scroller || !card) return;
        const update = () => {
            const calRect = target.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            const stuckNow = scroller.scrollTop > 8 && cardRect.top < calRect.bottom;
            setStuck(prev => (prev === stuckNow ? prev : stuckNow));
            setCompact(prev => (prev ? cardRect.bottom <= calRect.top + 148 : cardRect.bottom <= calRect.top + 108));
        };
        update();
        scroller.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => { scroller.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
    }, [date, loadState]);

    const select = next => {
        if (!next || writing.current) return;
        setPanel(null);
        setError('');
        setMessage('');
        setStuck(false);
        setCompact(false);
        setDate(next);
        header.current?.closest('main')?.scrollTo({ top: 0 });
    };
    const close = () => {
        if (panel?.type === 'wizard' && panel.auto) {
            const dismissKey = scope?.ownerId ? `nexlift_diary_calwiz_dismissed:${scope.ownerId}` : 'nexlift_diary_calwiz_dismissed';
            try { sessionStorage.setItem(dismissKey, '1'); } catch { /* ignore */ }
        }
        setPanel(null);
    };
    const add = meal => setPanel({ type: 'food', meal });
    const write = async (path, payload, method = 'PUT') => {
        if (writing.current) throw new Error('Espera a que termine el guardado en curso.');
        writing.current = true;
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const updated = await api.diary(date, path, payload, method);
            if (!scope || !isCurrentScope(scope)) throw new Error('La sesión cambió.');
            remoteClient.setQueryData(queryKey(scope, 'diary', [date]), updated);
            setMessage('Cambios guardados.');
            return updated;
        } finally { writing.current = false; setBusy(false); }
    };
    const inline = (path, payload, method = 'PUT') => { void write(path, payload, method).catch(failure => setError(failure.message)); };

    const handleApplyWizard = async ({ kcal, protein, carbs, fat, cupMl, sections, energyProfile, saveWeightToBody, weightKg, bodyFatPct }) => {
        if (saveWeightToBody && Number.isFinite(weightKg) && weightKg > 0) {
            try {
                await api.logBodyData({ weight: weightKg, ...(bodyFatPct != null ? { bodyFat: bodyFatPct } : {}) });
            } catch {
                // No bloquear guardado de preferencias si Cuerpo falla
            }
        }
        await write('/preferences', { kcal, protein, carbs, fat, cupMl, sections, energyProfile });
    };

    const handleQuickApplyWorkoutBurn = workoutBurn => {
        if (!workoutBurn?.totalKcal) return;
        const perExercise = Array.isArray(workoutBurn.exercises)
            ? workoutBurn.exercises.slice(0, 40).map(ex => ({
                workoutLogId: ex.workoutLogId,
                exerciseName: ex.exerciseName,
                kcalPerRep: Number(ex.kcalPerRep) || 0,
                totalKcal: Math.round(Number(ex.totalKcal) || 0),
                biomechanicsNote: (ex.biomechanicsNote || '').slice(0, 340),
            }))
            : null;
        inline('/activity/strength-burn', {
            calories: Math.round(workoutBurn.totalKcal),
            appliedToBudget: true,
            source: workoutBurn.source === 'ai' ? 'ai' : 'biomechanical',
            summary: workoutBurn.summary?.slice(0, 580) ?? null,
            ...(perExercise ? { perExercise } : {}),
        });
    };

    const handleDeleteWalk = session => {
        inline(`/activity/cardio/${encodeURIComponent(session.id)}?subtractSteps=true`, undefined, 'DELETE');
    };

    const handleToggleIncludeActivity = () => {
        if (!preferences?.energyProfile) return;
        const ep = preferences.energyProfile;
        const nextInclude = !(ep.includeActivityInTarget === true);
        const est = ep.estimate;
        let nextKcal = preferences.kcal;
        let nextProtein = preferences.protein;
        let nextCarbs = preferences.carbs;
        let nextFat = preferences.fat;
        if (est && !ep.manualKcalOverride && est.neatTdee && est.weeklyAvgTdee) {
            const maintenance = nextInclude ? est.neatTdee : est.weeklyAvgTdee;
            const candidateKcal = Math.round((maintenance + (est.deltaKcal ?? 0)) / 10) * 10;
            const floorKcal = Math.max(1200, Math.round((est.bmr || 1300) * 1.05));
            nextKcal = Math.max(floorKcal, candidateKcal);
            if (nextProtein != null && nextFat != null) {
                nextCarbs = Math.max(80, Math.round((nextKcal - nextProtein * 4 - nextFat * 9) / 4));
            }
        }
        const nextProfile = {
            ...ep,
            includeActivityInTarget: nextInclude,
        };
        inline('/preferences', {
            cupMl: preferences.cupMl,
            sections: preferences.sections,
            kcal: nextKcal,
            protein: nextProtein,
            carbs: nextCarbs,
            fat: nextFat,
            energyProfile: nextProfile,
        });
    };

    const show = kind => preferences.sections.includes(kind);
    const closeLabel = day?.closed ? 'Reabrir día' : 'Cerrar día';
    const topDate = date === today ? 'Hoy' : shortDate(date);
    const statusLabel = (() => {
        if (budget.status === 'over') return `Te pasaste por ${amount(budget.exceededByKcal, true)} kcal`;
        if (budget.status === 'on_target') return 'En tu meta diaria';
        if (budget.status === 'under' && budget.remainingKcal != null) return `Te quedan ${amount(budget.remainingKcal, true)} kcal`;
        if (budget.status === 'empty' && effectiveKcalGoal != null) return `Meta de hoy: ${amount(effectiveKcalGoal, true)} kcal`;
        return null;
    })();
    const progressPct = effectiveKcalGoal > 0 ? Math.min(100, Math.round((total.kcal / effectiveKcalGoal) * 100)) : 0;

    return (
        <div className="diary-screen">
            <div className="screen-heading diary-heading">
                <div><h1 className="screen-title">Diario</h1></div>
                <button type="button" className="diary-icon diary-settings liquid-surface" data-liquid-lens="pill" aria-label="Personalizar diario" disabled={!data || busy} onClick={() => setPanel({ type: 'preferences' })}><SlidersHorizontal size={21} aria-hidden /></button>
            </div>
            <header ref={header} className="diary-calendar" data-stuck={stuck && data ? 'true' : 'false'} data-compact={compact && data ? 'true' : 'false'}>
                {data && <div className="diary-calendar-glass liquid-surface" data-liquid-lens="header" aria-hidden="true" />}
                <div className="diary-calendar-controls">
                    <button type="button" className="diary-date-button" disabled={busy} onClick={() => setPanel({ type: 'date' })}><CalendarDays size={16} aria-hidden /> {topDate}</button>
                    <span className="diary-week-label">{compact && data ? shortDate(date) : `${shortDate(week[0])} – ${shortDate(week[6])}`}</span>
                    <div className="diary-week-arrows">
                        <button type="button" className="diary-icon" aria-label="Semana anterior" disabled={busy || date < '2000-01-08'} onClick={() => select(shiftTrainingCivilDate(date, -7))}><ChevronLeft size={19} aria-hidden /></button>
                        <button type="button" className="diary-icon" aria-label="Semana siguiente" disabled={busy || date >= '9999-12-18'} onClick={() => select(shiftTrainingCivilDate(date, 7))}><ChevronRight size={19} aria-hidden /></button>
                    </div>
                </div>
                <div className="diary-week" aria-label="Días de la semana" hidden={compact && !!data}>
                    {week.map((value, index) => {
                        const status = statuses.get(value);
                        const state = status?.closed ? ', cerrado' : status?.entries ? ', con alimentos' : '';
                        return <button type="button" key={value} aria-pressed={value === date} aria-current={value === today ? 'date' : undefined}
                            aria-label={weekday(value) + state} disabled={busy || value < '2000-01-01'} onClick={() => select(value)}>
                            <span>{weekdayLabels[index]}</span><strong>{Number(value.slice(-2))}</strong>
                            <i aria-hidden className={status?.closed ? 'closed' : status?.entries ? 'logged' : ''} />
                        </button>;
                    })}
                </div>
                {compact && data && (
                    <div className="diary-condensed" aria-label="Resumen nutricional compacto">
                        {metrics.map(metric => (
                            <Macro
                                key={metric.key}
                                metric={metric}
                                value={day.entries.length ? total[metric.key] : null}
                                goal={metric.key === 'kcal' ? effectiveKcalGoal : goals[metric.key]}
                                compact
                            />
                        ))}
                    </div>
                )}
            </header>

            {!data && !remote.isError && <div className="diary-card diary-placeholder" role="status">Cargando diario…</div>}
            {remote.isError && <div className="diary-card diary-placeholder" role="alert">
                <p>{data ? 'No se pudo actualizar el diario.' : 'No se pudo cargar el diario.'}</p>
                <button type="button" className="diary-back" onClick={() => { void remote.refetch(); }}>Reintentar</button>
            </div>}
            {error && <div className="diary-card diary-error" role="alert">{error}</div>}
            <p className="sr-only" role="status">{message}</p>

            {data && <>
                <section ref={summary} className="diary-summary" aria-label="Resumen nutricional">
                    <div className="diary-summary-top">
                        <div>
                            <p>Kcal consumidas</p>
                            <div className="diary-kcal"><strong>{day.entries.length ? amount(total.kcal, true) : '—'}</strong><span>kcal</span></div>
                        </div>
                        <button type="button" className="diary-close" disabled={busy} onClick={() => inline('/day', { closed: !day.closed })}>
                            {day.closed ? <Unlock size={15} aria-hidden /> : <Lock size={15} aria-hidden />} {closeLabel}
                        </button>
                    </div>

                    {!activity?.informationOnly && effectiveKcalGoal > 0 && (
                        <>
                            <div className="diary-status-row">
                                <span className="diary-status-pill" data-status={budget.status}>
                                    {budget.status === 'on_target' && <Check size={13} strokeWidth={2.8} aria-hidden />}
                                    {statusLabel}
                                </span>
                                <span className="diary-status-pct">{progressPct}%</span>
                            </div>
                            <progress
                                className="diary-energy-progress"
                                data-status={budget.status}
                                aria-label="Meta de energía"
                                max={effectiveKcalGoal}
                                value={Math.min(total.kcal, effectiveKcalGoal)}
                            />
                        </>
                    )}

                    {activity?.informationOnly ? <p className="diary-kcal-goal">Modo informativo</p> : (
                        <>
                            {effectiveKcalGoal == null ? (
                                <button
                                    type="button"
                                    className="diary-wizard-cta"
                                    disabled={busy}
                                    onClick={() => setPanel({ type: 'wizard' })}
                                >
                                    <span className="diary-wizard-cta-icon"><Sparkles size={18} aria-hidden /></span>
                                    <span>
                                        <strong>Calcula cuántas calorías necesitas al día</strong>
                                        <small>Cuestionario rápido con IA · usa tu peso, estatura y rutina</small>
                                    </span>
                                    <ChevronRight size={18} aria-hidden />
                                </button>
                            ) : (
                                <div className="diary-budget-strip">
                                    <dl className="diary-energy-reference">
                                        <div>
                                            <dt>{budget.activityBonusKcal > 0 ? 'Meta hoy (con actividad)' : 'Meta diaria'}</dt>
                                            <dd>{amount(effectiveKcalGoal, true)} kcal</dd>
                                        </div>
                                        {budget.activityBonusKcal > 0 ? (
                                            <div>
                                                <dt>Base + actividad hoy</dt>
                                                <dd className="diary-dd-activity">
                                                    {amount(budget.baseTargetKcal, true)} + <Flame size={12} aria-hidden /> {amount(budget.activityBonusKcal, true)}
                                                </dd>
                                            </div>
                                        ) : (
                                            <div>
                                                <dt>Gasto diario de referencia</dt>
                                                <dd>{activity?.referenceKcal == null ? 'Sin datos' : `≈ ${amount(activity.referenceKcal)} kcal`}</dd>
                                            </div>
                                        )}
                                    </dl>
                                    <button
                                        type="button"
                                        className="diary-recalc-btn"
                                        disabled={busy}
                                        onClick={() => setPanel({ type: 'wizard' })}
                                    >
                                        <Sparkles size={13} aria-hidden /> {profileContext?.aiAvailable ? 'Recalcular IA' : 'Recalcular meta'}
                                    </button>
                                </div>
                            )}
                        </>
                    )}

                    <div className="diary-macros">
                        {metrics.slice(1).map(metric => <Macro key={metric.key} metric={metric} value={day.entries.length ? total[metric.key] : null} goal={goals[metric.key]} />)}
                    </div>
                    {!activity?.informationOnly && preferences?.energyProfile?.estimate?.fiberG > 0 && (
                        <p className="diary-kcal-goal" style={{ marginTop: 8 }}>
                            Sugerencia diaria: ~{amount(preferences.energyProfile.estimate.fiberG, true)} g fibra
                            {preferences.energyProfile.estimate.waterMl > 0 ? ` · ${(preferences.energyProfile.estimate.waterMl / 1000).toFixed(1)} L agua` : ''}
                        </p>
                    )}
                    {day.entries.some(item => Array.isArray(item.missingNutrients) && item.missingNutrients.length > 0) && (
                        <p className="diary-partial-note">Algunos registros tienen nutrientes sin dato en su fuente original; se omiten del total sin asumir cero.</p>
                    )}
                </section>

                <div className="diary-section-heading"><h2>Comidas</h2><span>{day.closed ? 'Día cerrado' : `${day.entries.length} ${day.entries.length === 1 ? 'registro' : 'registros'}`}</span></div>
                <div className="diary-stack diary-stack--meals">
                    {mealGroups.map(group => <MealCard key={group.id} group={group} entries={day.entries.filter(item => item.meal === group.id)}
                        closed={day.closed} busy={busy} previousCount={data?.previousDay?.meals?.[group.id] ?? 0}
                        onCopyPrevious={mealId => inline('/copy-previous', { meal: mealId }, 'POST')}
                        onAdd={add} onEdit={item => setPanel({ type: 'food', meal: item.meal, editing: item })} />)}
                </div>

                {activity && (
                    <ActivitySection
                        activity={activity}
                        showSteps={show('steps')}
                        steps={day.steps}
                        stepsEditable={!day.closed}
                        dayEditable={!day.closed}
                        busy={busy}
                        hasEnergyProfile={Boolean(preferences?.energyProfile)}
                        onSteps={() => setPanel({ type: 'walkSteps', tab: 'steps' })}
                        onWalk={() => setPanel({ type: 'walkSteps', tab: 'walk' })}
                        onDuration={session => setPanel({ type: 'duration', session })}
                        onWorkoutBurn={() => setPanel({ type: 'workoutBurn' })}
                        onQuickApplyWorkoutBurn={handleQuickApplyWorkoutBurn}
                        onDeleteWalk={handleDeleteWalk}
                        onToggleIncludeActivity={handleToggleIncludeActivity}
                    />
                )}

                {preferences.sections.some(kind => kind !== 'steps') && <div className="diary-section-heading"><h2>Hábitos</h2></div>}
                <div className="diary-stack">
                    {show('water') && <TrackingCard kind="water" title="Agua" subtitle={`${amount(day.waterMl)} ml · vaso de ${amount(preferences.cupMl)} ml`}>
                        {!day.closed && <div className="diary-water-actions">
                            <button type="button" className="diary-icon" aria-label="Quitar un vaso" disabled={busy || day.waterMl === 0} onClick={() => inline('/day', { waterMl: Math.max(0, day.waterMl - preferences.cupMl) })}><Minus size={20} aria-hidden /></button>
                            <button type="button" className="diary-back" disabled={busy || day.waterMl + preferences.cupMl > 20000} onClick={() => inline('/day', { waterMl: day.waterMl + preferences.cupMl })}><Plus size={19} aria-hidden /> Añadir vaso</button>
                        </div>}
                    </TrackingCard>}
                    {show('notes') && <TrackingCard kind="notes" title="Notas" subtitle={day.notes ? '' : 'Sin notas'}>
                        {day.notes && <p className="diary-note">{day.notes}</p>}
                        {!day.closed && <button type="button" className="diary-back" disabled={busy} onClick={() => setPanel({ type: 'notes' })}>{day.notes ? 'Editar notas' : 'Añadir nota'}</button>}
                    </TrackingCard>}
                    {show('supplements') && <TrackingCard kind="supplements" title="Suplementos">
                        <button type="button" role="switch" aria-checked={day.creatineTaken} disabled={day.closed || busy} className="diary-creatine" onClick={() => inline('/creatine', { creatineTaken: !day.creatineTaken })}>
                            <span>Creatina</span><span><Check size={16} aria-hidden /></span>
                        </button>
                        <ul className="diary-supplements">
                            {day.supplements.map((name, index) => (
                                <li key={`${name}-${index}`}><span>{name}</span>{!day.closed && <button type="button" className="diary-icon" aria-label={`Quitar ${name}`} disabled={busy}
                                    onClick={() => inline('/day', { supplements: day.supplements.filter((_, row) => row !== index) })}><Minus size={17} aria-hidden /></button>}</li>
                            ))}
                        </ul>
                        {!day.closed && <button type="button" className="diary-back" disabled={busy || day.supplements.length >= 30} onClick={() => setPanel({ type: 'supplements' })}><Plus size={18} aria-hidden /> Agregar suplemento</button>}
                    </TrackingCard>}
                </div>
                {!day.closed && <button type="button" className="diary-register liquid-surface" data-liquid-lens="pill" onClick={() => add(defaultMealForTime())} disabled={busy}><Plus size={20} strokeWidth={2.4} aria-hidden /> <span>Registrar</span></button>}
            </>}

            {panel?.type === 'date' && <DateSheet date={date} today={today} onClose={close} onSelect={select} />}
            {panel?.type === 'preferences' && data && (
                <DiaryPreferenceSheet
                    preferences={preferences}
                    activity={activity}
                    busy={busy}
                    onClose={close}
                    onWrite={write}
                    onOpenWizard={() => setPanel({ type: 'wizard' })}
                />
            )}
            {panel?.type === 'duration' && <DurationSheet session={panel.session} busy={busy} onClose={close} onWrite={write} />}
            {panel?.type === 'walkSteps' && data && (
                <WalkStepsSheet
                    initialTab={panel.tab}
                    steps={day.steps}
                    profileContext={profileContext}
                    energyProfile={preferences?.energyProfile}
                    busy={busy}
                    onClose={close}
                    onWrite={write}
                />
            )}
            {panel?.type === 'workoutBurn' && data && (
                <WorkoutBurnSheet
                    date={date}
                    workoutBurn={activity?.workoutBurn}
                    dayEditable={!day.closed}
                    busy={busy}
                    onClose={close}
                    onWrite={write}
                />
            )}
            {panel?.type === 'wizard' && data && (
                <Suspense fallback={null}>
                    <CalorieWizard
                        date={date}
                        preferences={preferences}
                        profileContext={profileContext}
                        todayConsumedKcal={total.kcal}
                        activityBonusKcal={budget.activityBonusKcal}
                        hasEntriesToday={day.entries.length > 0}
                        onApply={handleApplyWizard}
                        onClose={close}
                    />
                </Suspense>
            )}
            {panel?.type === 'food' && data && <FoodSheet key={`${scope?.generation}:${date}:${panel.meal}:${panel.editing?.id ?? 'new'}`} meal={panel.meal} editing={panel.editing}
                recentFoods={data?.recentFoods ?? []} date={date} ownerId={scope?.ownerId} busy={busy} onClose={close} onWrite={write} />}
            {['notes', 'supplements'].includes(panel?.type) && data && <HabitEditor kind={panel.type} day={day} busy={busy} onClose={close} onWrite={write} />}
        </div>
    );
}
