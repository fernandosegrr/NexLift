import { useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Droplets, Lock, Minus, NotebookPen, Pill, Plus, SlidersHorizontal, Unlock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { accountScope, isCurrentScope, queryKey, remoteClient } from '../app/remote';
import { useRemoteRead } from '../app/useRemoteRead';
import { civilDayOfWeek, shiftTrainingCivilDate } from '../generated/training';
import { mexicoCityDateStr } from '../utils/dates';
import { api } from '../services/api';
import { DateSheet, DiaryPreferenceSheet, DiarySheet, FoodSheet } from '../features/diary/DiarySheet';
import { amount, formatBasisUnit, isNutrientMissing, mealGroups, metrics, shortDate, sourceLabels, totals, weekday } from '../features/diary/diaryData';
import { ActivitySection, DurationSheet } from '../features/diary/ActivitySection';
import '../features/diary/diary.css';

const weekdayLabels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const sectionIcons = { water: Droplets, notes: NotebookPen, supplements: Pill };

function Macro({ metric: { key, label, unit }, value, goal, compact }) {
    const text = value == null ? '—' : amount(value, key === 'kcal');
    const compactEnergy = compact && key === 'kcal';
    return (
        <div className={`diary-macro${compactEnergy ? ' diary-macro--energy' : ''}`}>
            <span>{compactEnergy ? 'kcal' : label}</span>
            <p><strong>{text}</strong>{!compactEnergy && <small> {unit}</small>}</p>
            {goal ? <progress aria-label={label} value={Math.min(value, goal)} max={goal} /> : <div className="diary-macro-line" aria-hidden />}
            {!compact && goal > 0 && <small className="diary-macro-goal">Meta {amount(goal)} {unit}</small>}
        </div>
    );
}

function MealCard({ group, entries, closed, busy, onEdit, onAdd }) {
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
    const [draft, setDraft] = useState(kind === 'notes' ? day.notes : kind === 'steps' ? (day.steps ?? '') : '');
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
        } else if (kind === 'steps') {
            void write({ steps: draft === '' ? null : Number(draft) });
        } else void write({ notes: draft });
    };
    return (
        <DiarySheet title={{ notes: 'Editar notas', steps: 'Registrar pasos', supplements: 'Agregar suplemento' }[kind]} busy={busy} onClose={onClose}>
            <form className="diary-form" onSubmit={submit}>
                {kind === 'notes' && <label>Notas del día<textarea rows={5} maxLength={2000} disabled={busy} value={draft} onChange={event => setDraft(event.target.value)} /></label>}
                {kind === 'steps' && <label>Pasos<input type="number" inputMode="numeric" min="0" max="250000" disabled={busy} value={draft} onChange={event => setDraft(event.target.value)} /></label>}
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
    const [compact, setCompact] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const writing = useRef(false);
    const header = useRef(null);
    const summary = useRef(null);
    const scope = accountScope(user?.id, token);
    const remote = useRemoteRead('diary', [date], () => api.diary(date), value => {
        if (value?.date !== date || !value.day || !value.preferences || !Array.isArray(value.week)) throw new Error('Respuesta del diario inválida.');
        return value;
    });
    const data = remote.data;
    const day = data?.day;
    const preferences = data?.preferences;
    const activity = data?.activity;
    const goals = activity?.informationOnly ? {} : preferences;
    const total = day?.nutrition ?? totals(day?.entries ?? []);
    const monday = shiftTrainingCivilDate(date, -((civilDayOfWeek(date) + 6) % 7));
    const week = Array.from({ length: 7 }, (_, offset) => shiftTrainingCivilDate(monday, offset));
    const statuses = new Map(data?.week.map(item => [item.date, item]));
    const loadState = !!data;

    useLayoutEffect(() => {
        const target = header.current;
        const card = summary.current;
        const scroller = target?.closest('main');
        if (!scroller || !card) return;
        const update = () => {
            const inset = parseFloat(getComputedStyle(target).top) || 0;
            const viewportTop = scroller.getBoundingClientRect().top + inset;
            const bottom = card.getBoundingClientRect().bottom;
            setCompact(prev => (prev ? bottom <= viewportTop + 148 : bottom <= viewportTop + 108));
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
        setCompact(false);
        setDate(next);
        header.current?.closest('main')?.scrollTo({ top: 0 });
    };
    const close = () => { setPanel(null); };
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
        } finally { writing.current = false; setBusy(false); }
    };
    const inline = (path, payload) => { void write(path, payload).catch(failure => setError(failure.message)); };
    const show = kind => preferences.sections.includes(kind);
    const closeLabel = day?.closed ? 'Reabrir día' : 'Cerrar día';
    const topDate = date === today ? 'Hoy' : shortDate(date);

    return (
        <div className="diary-screen">
            <div className="screen-heading diary-heading">
                <div><h1 className="screen-title">Diario</h1></div>
                <button type="button" className="diary-icon diary-settings liquid-surface" data-liquid-lens="pill" aria-label="Personalizar diario" disabled={!data || busy} onClick={() => setPanel({ type: 'preferences' })}><SlidersHorizontal size={21} aria-hidden /></button>
            </div>
            <header ref={header} className="diary-calendar" data-compact={compact && data ? 'true' : 'false'}>
                {compact && data && <div className="diary-calendar-glass liquid-surface" data-liquid-lens="header" aria-hidden="true" />}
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
                        {metrics.map(metric => <Macro key={metric.key} metric={metric} value={day.entries.length ? total[metric.key] : null} goal={goals[metric.key]} compact />)}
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
                    {goals.kcal && <progress className="diary-energy-progress" aria-label="Meta de energía" max={goals.kcal} value={Math.min(total.kcal, goals.kcal)} />}
                    {activity?.informationOnly ? <p className="diary-kcal-goal">Modo informativo</p> : <dl className="diary-energy-reference">
                        <div><dt>Meta diaria</dt><dd>{goals.kcal == null ? 'Sin meta' : `${amount(goals.kcal)} kcal`}</dd></div>
                        <div><dt>Gasto diario de referencia</dt><dd>{activity?.referenceKcal == null ? 'Sin datos' : `≈ ${amount(activity.referenceKcal)} kcal`}</dd></div>
                    </dl>}
                    <div className="diary-macros">
                        {metrics.slice(1).map(metric => <Macro key={metric.key} metric={metric} value={day.entries.length ? total[metric.key] : null} goal={goals[metric.key]} />)}
                    </div>
                    {day.entries.some(item => Array.isArray(item.missingNutrients) && item.missingNutrients.length > 0) && (
                        <p className="diary-partial-note">Algunos registros tienen nutrientes sin dato en su fuente original; se omiten del total sin asumir cero.</p>
                    )}
                </section>

                <div className="diary-section-heading"><h2>Comidas</h2><span>{day.closed ? 'Día cerrado' : `${day.entries.length} ${day.entries.length === 1 ? 'registro' : 'registros'}`}</span></div>
                <div className="diary-stack diary-stack--meals">
                    {mealGroups.map(group => <MealCard key={group.id} group={group} entries={day.entries.filter(item => item.meal === group.id)}
                        closed={day.closed} busy={busy} onAdd={add} onEdit={item => setPanel({ type: 'food', meal: item.meal, editing: item })} />)}
                </div>

                {activity && <ActivitySection activity={activity} showSteps={show('steps')} steps={day.steps} stepsEditable={!day.closed}
                    busy={busy} onSteps={() => setPanel({ type: 'steps' })} onDuration={session => setPanel({ type: 'duration', session })} />}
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
                {!day.closed && <button type="button" className="diary-register liquid-surface" data-liquid-lens="pill" onClick={() => add('breakfast')} disabled={busy}><Plus size={20} strokeWidth={2.4} aria-hidden /> <span>Registrar</span></button>}
            </>}

            {panel?.type === 'date' && <DateSheet date={date} today={today} onClose={close} onSelect={select} />}
            {panel?.type === 'preferences' && data && <DiaryPreferenceSheet preferences={preferences} activity={activity} busy={busy} onClose={close} onWrite={write} />}
            {panel?.type === 'duration' && <DurationSheet session={panel.session} busy={busy} onClose={close} onWrite={write} />}
            {panel?.type === 'food' && data && <FoodSheet key={`${scope?.generation}:${date}:${panel.meal}`} meal={panel.meal} editing={panel.editing}
                date={date} ownerId={scope?.ownerId} busy={busy} onClose={close} onWrite={write} />}
            {['notes', 'steps', 'supplements'].includes(panel?.type) && data && <HabitEditor kind={panel.type} day={day} busy={busy} onClose={close} onWrite={write} />}
        </div>
    );
}
