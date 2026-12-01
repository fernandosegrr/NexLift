import { useState } from 'react';
import { Activity, Bike, Dumbbell, Footprints, PencilLine } from 'lucide-react';
import { DiarySheet } from './DiaryDialog';
import { amount } from './diaryData';

export function ActivitySection({ activity, steps, showSteps, stepsEditable, busy, onSteps, onDuration }) {
    const sessions = activity?.sessions ?? [];
    return <section aria-labelledby="diary-activity-title">
        <div className="diary-section-heading"><h2 id="diary-activity-title">Actividad</h2><span>Ciudad de México</span></div>
        <div className="diary-card diary-activity">
            {showSteps && <div className="diary-activity-row">
                <Footprints size={21} aria-hidden />
                <span><strong>Pasos</strong><small>Indicador de movimiento</small></span>
                <b>{steps == null ? 'Sin datos' : amount(steps)}</b>
                {stepsEditable && <button type="button" className="diary-icon" aria-label={steps == null ? 'Registrar pasos' : 'Editar pasos'}
                    disabled={busy} onClick={onSteps}><PencilLine size={17} aria-hidden /></button>}
            </div>}
            {sessions.map(session => {
                const Icon = session.type === 'strength' ? Dumbbell : Bike;
                return <div className="diary-activity-row" key={session.type + ':' + session.id}>
                    <Icon size={21} aria-hidden />
                    <span><strong>{session.title}</strong><small>{session.type === 'strength' ? 'Fuerza' : 'Cardio'} · {session.durationMin == null ? 'Sin duración' : `${amount(session.durationMin)} min`}</small></span>
                    <b>{activity.informationOnly ? 'Informativo' : session.kcal == null ? 'Sin datos' : `≈ ${amount(session.kcal, true)} kcal`}</b>
                    <button type="button" className="diary-icon" aria-label={`Editar duración de ${session.title}`} disabled={busy}
                        onClick={() => onDuration(session)}><PencilLine size={17} aria-hidden /></button>
                </div>;
            })}
            {!sessions.length && <div className="diary-activity-row"><Activity size={21} aria-hidden /><span><strong>Sin sesiones registradas</strong></span></div>}
        </div>
        {sessions.length > 0 && <p className="diary-activity-note">{activity.informationOnly
            ? 'Modo informativo. Se muestran tus sesiones y pasos.'
            : 'Gasto estimado por sesión. La meta y la referencia diaria se mantienen separadas.'}</p>}
    </section>;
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
    return <DiarySheet title="Editar duración" subtitle={session.title} busy={busy} onClose={onClose}>
        <form className="diary-form" onSubmit={submit}>
            <label>Duración (min)<input type="number" inputMode="decimal" min=".1" max="1440" step="any"
                required={session.type === 'cardio'} value={minutes} disabled={busy} onChange={event => setMinutes(event.target.value)} /></label>
            <p className="diary-photo-hint">{session.type === 'cardio'
                ? 'La corrección se distribuye entre los tramos registrados.'
                : 'Indica los minutos de este ejercicio. Puedes dejarlo vacío si no los conoces.'}</p>
            {error && <p className="diary-error" role="alert">{error}</p>}
            <button type="submit" className="diary-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar duración'}</button>
        </form>
    </DiarySheet>;
}
