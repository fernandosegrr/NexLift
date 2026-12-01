import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera } from 'lucide-react';
import { DiarySheet } from './DiaryDialog';
import { api } from '../../services/api';
import { mealGroups, weekday } from './diaryData';
import { draftRow } from './mealDraftData';
import { MealReview } from './MealReview';
import { readPhotoDraft, storePhotoDraft } from './photoDraft';
import { photoBase64, prepareMealPhoto } from './prepareMealPhoto';

export function PhotoMealSheet({ file, date, initialMeal, draftKey, busy, onClose, onBack, onWrite }) {
    const [draft, setDraft] = useState(() => readPhotoDraft(draftKey));
    const [review, setReview] = useState(!file || !!draft?.pending);
    const [photo, setPhoto] = useState(null);
    const [error, setError] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [notice, setNotice] = useState('');
    const analysis = useRef(null);
    const dialogBody = useRef(null);
    const meal = draft?.meal ?? initialMeal;
    const mealLabel = mealGroups.find(group => group.id === meal)?.label;

    useEffect(() => {
        if (!file || review) return;
        let active = true;
        let url;
        void prepareMealPhoto(file).then(blob => {
            if (!active) return;
            url = URL.createObjectURL(blob);
            setPhoto({ blob, url });
        }).catch(failure => { if (active) setError(failure.message); });
        return () => { active = false; if (url) URL.revokeObjectURL(url); };
    }, [file, review]);
    useEffect(() => () => analysis.current?.abort(), []);

    const saveDraft = next => { setDraft(next); storePhotoDraft(draftKey, next); };
    const update = rows => saveDraft({ rows, meal, pending: null });
    const enterReview = rows => {
        update(rows);
        setReview(true);
        setPhoto(null);
        dialogBody.current?.closest('.diary-sheet-inner')?.scrollTo({ top: 0 });
    };
    const analyze = async () => {
        if (!photo || analysis.current) return;
        if (navigator.onLine === false) { setError('Sin conexión. Conserva tu foto aquí y reintenta o termina manualmente.'); return; }
        const request = new AbortController();
        analysis.current = request;
        let timedOut = false;
        const timer = setTimeout(() => { timedOut = true; request.abort(); }, 24000);
        setAnalyzing(true);
        setError('');
        try {
            const image = await photoBase64(photo.blob);
            if (request.signal.aborted) return;
            const { items } = await api.diary(date, '/photo-analysis', { image, mimeType: photo.blob.type }, 'POST',
                { signal: request.signal, notifyCommit: false });
            if (request.signal.aborted) return;
            if (!Array.isArray(items)) throw new Error('El análisis devolvió un resultado inválido.');
            if (!items.length) setNotice('No se reconocieron alimentos. Completa los ingredientes que ves en el plato.');
            enterReview(items.length ? items.map(draftRow) : [draftRow()]);
        } catch (failure) {
            if (!request.signal.aborted) setError(failure.status === 413 ? 'La foto es demasiado grande. Prueba con una más pequeña.' : failure.message);
        } finally {
            clearTimeout(timer);
            if (analysis.current === request) {
                analysis.current = null;
                if (timedOut) setError('El análisis tardó demasiado. Reintenta o termina manualmente.');
                if (!request.signal.aborted || timedOut) setAnalyzing(false);
            }
        }
    };
    const manual = () => {
        analysis.current?.abort();
        setAnalyzing(false);
        setError('');
        setNotice('');
        enterReview(draft?.rows ?? [draftRow()]);
    };
    const title = review ? 'Revisar comida' : 'Vista previa';
    const subtitle = `${mealLabel} · ${weekday(date)}`;
    return (
        <DiarySheet title={title} subtitle={subtitle} onClose={onClose} busy={busy} variant="photo">
            <div ref={dialogBody}>
                {!review ? (
                    <div className="diary-form">
                        {photo && <img className="diary-photo-preview" src={photo.url} alt="Vista previa del plato" />}
                        {!photo && !error && <p role="status" className="diary-photo-hint">Preparando la imagen…</p>}
                        {photo && <p className="diary-photo-hint">Al analizar, compartes esta foto con OpenAI para estimar los alimentos y las porciones. Quitamos sus metadatos y NexLift no guarda la foto.</p>}
                        {draft && <p className="diary-photo-hint">Ya tienes un borrador. El análisis nuevo reemplazará sus ingredientes.</p>}
                        {error && <p className="diary-error" role="alert">{error}</p>}
                        {photo && <button className="diary-primary" type="button" disabled={analyzing} onClick={analyze}>
                            <Camera size={19} aria-hidden /> {analyzing ? 'Analizando foto…' : error ? 'Reintentar análisis' : 'Analizar foto'}
                        </button>}
                        <button type="button" className="diary-back" onClick={manual}>{draft ? 'Retomar borrador' : 'Terminar manualmente'}</button>
                        <button type="button" className="diary-back" onClick={onBack}><ArrowLeft size={17} aria-hidden /> Registrar</button>
                    </div>
                ) : (
                    <MealReview draft={draft ?? { rows: [], meal }} onChange={saveDraft} estimated notice={notice} busy={busy}
                        onWrite={onWrite} onConfirmed={() => { storePhotoDraft(draftKey, null); onClose(); }} />
                )}
            </div>
        </DiarySheet>
    );
}
