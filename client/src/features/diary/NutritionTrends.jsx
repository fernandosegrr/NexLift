import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRemoteRead } from '../../app/useRemoteRead';
import { api } from '../../services/api';
import { shiftTrainingCivilDate, civilDayOfWeek } from '../../generated/training';
import { mexicoCityDateStr } from '../../utils/dates';
import { amount, shortDate, weekday } from './diaryData';
import './trends.css';

const names = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const figure = (value, unit) => value == null ? 'Sin datos' : `${amount(value, unit === 'kcal')} ${unit}`;

function Trend({ title, days, getValue, unit, headline, chosen, onChoose, weight = false }) {
    const values = days.map(getValue);
    const recorded = values.filter(value => value != null);
    const low = weight && recorded.length ? Math.min(...recorded) - 1 : 0;
    const high = Math.max(1, ...recorded) + (weight ? 1 : 0);
    return <section className="nutrition-trend" aria-label={title}>
        <header><h3>{title}</h3><p>{headline}</p></header>
        <div className="nutrition-trend-bars">
            {values.map((value, index) => <button key={days[index].date} type="button" className="nutrition-trend-bar"
                aria-label={`${weekday(days[index].date)} · ${figure(value, unit)}`}
                aria-pressed={chosen === index} data-value={value == null ? 'missing' : value === 0 ? 'zero' : 'present'}
                onClick={() => onChoose(index, title)}>
                <span aria-hidden="true" className="nutrition-trend-column" style={{
                    '--trend-height': value == null ? '0%' : `${Math.max(0, (value - low) / (high - low)) * 100}%`,
                }}><i /></span>
                <small>{names[index]}</small>
            </button>)}
        </div>
    </section>;
}

export default function NutritionTrends() {
    const today = mexicoCityDateStr();
    const current = shiftTrainingCivilDate(today, -((civilDayOfWeek(today) + 6) % 7));
    const [week, setWeek] = useState(current);
    const [selected, setSelected] = useState(null);
    const detail = useRef(null);
    useEffect(() => { if (selected) detail.current?.scrollIntoView({ block: 'nearest' }); }, [selected]);
    const data = useRemoteRead('nutrition-trends', [week], () => api.diary(week, '/trends'), value => {
        if (value?.from !== week || value.days?.length !== 7) throw new Error('Tendencias inválidas.');
        return value;
    });
    const move = offset => { setWeek(shiftTrainingCivilDate(week, offset)); setSelected(null); };
    const days = data.data?.days;
    const intake = days?.flatMap(row => row.intake ? [row.intake.kcal] : []) ?? [];
    const activity = days?.flatMap(row => row.sessions == null ? [] : [row.sessions]) ?? [];
    const weight = days?.findLast(row => row.weight != null)?.weight;
    const day = selected == null ? null : days?.[selected.index];
    const choose = (index, title) => setSelected({ index, title });
    return <section className="nutrition-trends" aria-labelledby="nutrition-trends-title">
        <header className="nutrition-trends-header">
            <div><h2 id="nutrition-trends-title">Tendencias semanales</h2><p>{shortDate(week)} – {shortDate(shiftTrainingCivilDate(week, 6))} · CDMX</p></div>
            <div className="nutrition-trends-arrows">
                <button type="button" aria-label="Semana anterior" disabled={week < '2000-01-10'} onClick={() => move(-7)}><ChevronLeft size={20} aria-hidden /></button>
                <button type="button" aria-label="Semana siguiente" disabled={week >= current} onClick={() => move(7)}><ChevronRight size={20} aria-hidden /></button>
            </div>
        </header>
        {data.isPending && <p role="status">Cargando tendencias…</p>}
        {data.isError && <div role="alert"><p>No se pudieron cargar las tendencias.</p><button className="nutrition-trend-retry" onClick={() => void data.refetch()}>Reintentar</button></div>}
        {days && <>
            <div className="nutrition-trend-grid">
                <Trend title="Ingesta" unit="kcal" days={days} getValue={row => row.intake?.kcal} chosen={selected?.index} onChoose={choose}
                    headline={intake.length ? `${figure(intake.reduce((sum, value) => sum + value, 0) / intake.length, 'kcal')} de promedio` : 'Sin datos'} />
                <Trend title="Actividad" unit="sesiones" days={days} getValue={row => row.sessions} chosen={selected?.index} onChoose={choose}
                    headline={activity.length ? `${amount(activity.reduce((sum, value) => sum + value, 0))} sesiones` : 'Sin datos'} />
                <Trend title="Peso" unit="kg" days={days} getValue={row => row.weight} chosen={selected?.index} onChoose={choose} weight
                    headline={weight == null ? 'Sin datos' : `${figure(weight, 'kg')} · último`} />
            </div>
            <p className="nutrition-trend-legend"><span aria-hidden="true">–</span> Sin datos <b aria-hidden="true">●</b> Cero registrado. Toca un día para ver el detalle.</p>
            {day && <section ref={detail} className="nutrition-trend-detail" aria-live="polite" aria-label={`Detalle de ${weekday(day.date)}`}>
                <h3>{weekday(day.date)} · {selected.title}</h3>
                <dl>
                    <div><dt>Ingesta</dt><dd>{figure(day.intake?.kcal, 'kcal')}</dd></div>
                    <div><dt>Sesiones</dt><dd>{day.sessions == null ? 'Sin datos' : amount(day.sessions)}</dd></div>
                    <div><dt>Duración total</dt><dd>{figure(day.minutes, 'min')}</dd></div>
                    <div><dt>Pasos</dt><dd>{figure(day.steps, 'pasos')}</dd></div>
                    <div><dt>Peso</dt><dd>{figure(day.weight, 'kg')}</dd></div>
                </dl>
                {day.intake && <p>Proteína {figure(day.intake.protein, 'g')} · Carb. {figure(day.intake.carbs, 'g')} · Grasas {figure(day.intake.fat, 'g')}</p>}
            </section>}
        </>}
    </section>;
}
