import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Barcode, BookOpen, ChevronRight, Mic } from 'lucide-react';
import { useRemoteRead } from '../../app/useRemoteRead';
import { api } from '../../services/api';
import { DiarySheet } from './DiaryDialog';
import { formatBasisUnit, isNutrientMissing, mealGroups, weekday } from './diaryData';
import { blankManual, draftFromTemplate, draftRow, maximumIngredients, reviewedItems } from './mealDraftData';
import { MealReview } from './MealReview';
import { readPhotoDraft, storePhotoDraft } from './photoDraft';
import { dictatedRows, isProductCode } from './quickInput';

const BarcodeCamera = lazy(() => import('./BarcodeCamera'));
const fallbackNotice = 'Usa el peso y los valores impresos en el envase.';

function BarcodeForm({ date, onAdd }) {
    const [barcode, setBarcode] = useState('');
    const [camera, setCamera] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [looking, setLooking] = useState(false);
    const request = useRef(null);
    useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
    const lookup = async value => {
        if (request.current) return;
        setError('');
        setResult(null);
        const code = value.trim();
        if (!isProductCode(code)) { setError('Revisa los dígitos del código de barras impreso en el envase.'); return; }
        const controller = new AbortController();
        request.current = controller;
        setLooking(true);
        setCamera(false);
        try {
            const found = await api.diary(date, '/barcode', { barcode: code }, 'POST', { notifyCommit: false, signal: controller.signal });
            if (!controller.signal.aborted) setResult(found);
        } catch (failure) { if (!controller.signal.aborted) setError(failure.message); }
        finally { if (request.current === controller) { request.current = null; setLooking(false); } }
    };
    const useLabel = () => onAdd([draftRow({ name: result?.match?.name ?? result?.name ?? '', manual: {
        ...blankManual, source: 'label', ...(isProductCode(barcode.trim()) ? { barcode: barcode.trim() } : {}),
    } })], fallbackNotice);
    return <div className="diary-form">
        <form className="diary-form" onSubmit={event => { event.preventDefault(); void lookup(barcode); }}>
            <label>Código del envase<input inputMode="numeric" autoComplete="off" maxLength={14} value={barcode} disabled={looking}
                onChange={event => { setBarcode(event.target.value.replace(/\D/g, '')); setResult(null); setError(''); }} /></label>
            <button type="submit" className="diary-primary" disabled={looking || !barcode}>{looking ? 'Buscando…' : 'Buscar producto'}</button>
        </form>
        {!looking && <button type="button" className="diary-back" onClick={() => { setCamera(!camera); setError(''); }}><Barcode size={18} aria-hidden />
            {camera ? 'Apagar cámara' : 'Leer con cámara'}
        </button>}
        {camera && <Suspense fallback={<p role="status">Abriendo cámara…</p>}><BarcodeCamera
            onCode={code => { setBarcode(code); void lookup(code); }} onError={message => { setCamera(false); setError(message); }} /></Suspense>}
        {error && <p role="alert" className="diary-error">{error}</p>}
        {result?.match && <div className="diary-product">
            <strong>{result.match.name}</strong>
            <p>
                {isNutrientMissing(result.match, 'kcal') ? 'Kcal sin dato' : `${result.match.kcal} kcal`} por {result.match.baseGrams} {formatBasisUnit(result.match)}
                {result.match.portionLabel ? ` · ${result.match.portionLabel}` : ''}
                {' · '}Datos de <a href={`https://world.openfoodfacts.org/product/${result.barcode}`} target="_blank" rel="noreferrer">Open Food Facts</a> (ODbL)
            </p>
            {result.match.missingNutrients?.length > 0 && (
                <p className="diary-warn-note" role="status">Algunos nutrientes no están declarados en Open Food Facts y quedan como sin dato.</p>
            )}
            <button type="button" className="diary-back" onClick={() => {
                const { name, portionGrams, ...saved } = result.match;
                onAdd([draftRow({
                    name,
                    grams: portionGrams ?? saved.baseGrams,
                    unit: saved.basisUnit === 'ml' ? 'ml' : 'g',
                    saved,
                })]);
            }}>Revisar producto <ChevronRight size={17} aria-hidden /></button>
        </div>}
        {result && !result.match && <p className="diary-photo-hint" role="status">Sin coincidencia nutricional utilizable. Puedes capturar la etiqueta.</p>}
        <button type="button" className="diary-back" disabled={looking} onClick={useLabel}>Capturar etiqueta</button>
    </div>;
}

function DictationForm({ onAdd }) {
    const [text, setText] = useState('');
    const [listening, setListening] = useState(false);
    const [error, setError] = useState('');
    const speech = useRef(null);
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    useEffect(() => () => {
        const recognition = speech.current;
        speech.current = null;
        recognition?.abort();
    }, []);
    const start = () => {
        if (!Recognition || speech.current) return;
        setError('');
        const recognition = new Recognition();
        speech.current = recognition;
        recognition.lang = 'es-MX';
        recognition.interimResults = false;
        recognition.onresult = event => {
            if (speech.current !== recognition) return;
            const phrase = Array.from(event.results).slice(event.resultIndex).map(row => row[0].transcript).join(' ');
            setText(previous => previous ? `${previous}\n${phrase}` : phrase);
        };
        recognition.onerror = () => {
            if (speech.current === recognition) setError('No se pudo usar el dictado. Puedes escribir o corregir la lista.');
        };
        recognition.onend = () => {
            if (speech.current !== recognition) return;
            speech.current = null;
            setListening(false);
        };
        try { recognition.start(); setListening(true); }
        catch { speech.current = null; setError('El dictado no está disponible. Puedes escribir aquí.'); }
    };
    return <form className="diary-form" onSubmit={event => {
        event.preventDefault();
        setError('');
        try { onAdd(dictatedRows(text)); } catch (failure) { setError(failure.message); }
    }}>
        {Recognition ? <>
            <p className="diary-photo-hint">Tu navegador puede usar su servicio de voz para transcribir. Revisa el texto antes de continuar.</p>
            <button type="button" className="diary-back" onClick={() => listening ? speech.current?.stop() : start()}>
                <Mic size={18} aria-hidden /> {listening ? 'Detener dictado' : 'Empezar dictado'}
            </button>
        </> : <p className="diary-photo-hint">Tu navegador no ofrece dictado. Puedes escribir la lista o hacer una captura manual.</p>}
        <label>Lista editable<textarea value={text} onChange={event => setText(event.target.value)} rows={4}
            maxLength={1600} placeholder="150 g de arroz; 2 piezas de tortilla de maíz" /></label>
        {error && <p className="diary-error" role="alert">{error}</p>}
        <button type="submit" className="diary-primary" disabled={listening || !text.trim()}>Revisar lista</button>
    </form>;
}

function TemplatePicker({ date, onAdd, onNew }) {
    const [removing, setRemoving] = useState(null);
    const [error, setError] = useState('');
    const list = useRemoteRead('diary-templates', [], () => api.diary(date, '/templates'), value => {
        if (!Array.isArray(value)) throw new Error('Lista de recetas inválida.');
        return value;
    });
    const remove = async id => {
        setError('');
        try { await api.diary(date, `/templates/${encodeURIComponent(id)}`, undefined, 'DELETE'); setRemoving(null); }
        catch (failure) { setError(failure.message); }
    };
    return <div className="diary-form">
        {list.isPending && <p role="status">Cargando tus recetas y comidas…</p>}
        {list.isError && <p role="alert" className="diary-error">No se pudieron cargar. <button type="button" className="diary-back" onClick={() => void list.refetch()}>Reintentar</button></p>}
        {list.data?.length === 0 && <p className="diary-photo-hint">Agrega alimentos a una lista para guardar una receta o una comida frecuente.</p>}
        {list.data?.map(template => <div className="diary-template" key={template.id}>
            <button type="button" className="diary-option" onClick={() => onAdd(draftFromTemplate(template), template.kind === 'recipe'
                ? `Una porción de ${template.name}. Puedes ajustar las cantidades.` : `Comida guardada · ${template.name}`)}>
                <span className="diary-option-icon"><BookOpen size={20} aria-hidden /></span>
                <span><strong>{template.name}</strong><small>{template.kind === 'recipe' ? `Receta · ${template.servings} porciones` : 'Comida guardada'} · {template.items.length} alimentos</small></span>
                <ChevronRight size={18} aria-hidden />
            </button>
            {removing === template.id ? <div className="diary-source-actions">
                <button type="button" className="diary-danger" onClick={() => void remove(template.id)}>Confirmar eliminación</button>
                <button type="button" className="diary-back" onClick={() => setRemoving(null)}>Cancelar</button>
            </div> : <button type="button" className="diary-back" aria-label={`Quitar de guardadas: ${template.name}`} onClick={() => setRemoving(template.id)}>Quitar de guardadas</button>}
        </div>)}
        {error && <p className="diary-error" role="alert">{error}</p>}
        <button type="button" className="diary-primary" onClick={onNew}>Crear receta o comida</button>
    </div>;
}

function SaveTemplate({ date, rows }) {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [kind, setKind] = useState('meal');
    const [servings, setServings] = useState('2');
    const [pending, setPending] = useState(null);
    const [working, setWorking] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const inFlight = useRef(false);
    const save = async event => {
        event.preventDefault();
        if (inFlight.current) return;
        setError('');
        let payload = pending;
        try { payload ??= { requestId: crypto.randomUUID(), name: name.trim(), kind, servings: kind === 'recipe' ? Number(servings) : 1, items: reviewedItems(rows) }; }
        catch (failure) { setError(failure.message); return; }
        inFlight.current = true;
        setWorking(true);
        setPending(payload);
        try {
            const saved = await api.diary(date, '/templates', payload, 'POST');
            setMessage(`${saved.name} quedó guardada para repetir.`);
            setOpen(false);
            setName('');
            setPending(null);
        } catch (failure) {
            if ([400, 422].includes(failure.status)) setPending(null);
            setError(failure.message);
        } finally { inFlight.current = false; setWorking(false); }
    };
    return <div className="diary-form diary-save-template">
        {message && <p role="status" className="diary-photo-hint">{message}</p>}
        {open ? <form className="diary-form" onSubmit={save}>
            <fieldset className="diary-form" disabled={!!pending || working}>
                <label>Guardar como<select value={kind} onChange={event => setKind(event.target.value)}>
                    <option value="meal">Comida guardada</option><option value="recipe">Receta</option>
                </select></label>
                <label>Nombre para repetir<input value={name} onChange={event => setName(event.target.value)} maxLength={80} required /></label>
                {kind === 'recipe' && <label>Porciones que rinde<input value={servings} onChange={event => setServings(event.target.value)} type="number"
                    inputMode="numeric" required min={1} max={30} /></label>}
            </fieldset>
            <p className="diary-photo-hint">Queda disponible para repetir. Puedes confirmar por separado si comiste hoy.</p>
            {error && <p role="alert" className="diary-error">{error}</p>}
            <button type="submit" className="diary-primary" disabled={working}>{working ? 'Guardando…' : pending ? 'Reintentar guardado' : 'Guardar para repetir'}</button>
            {!pending && <button type="button" className="diary-back" onClick={() => setOpen(false)}>Cancelar</button>}
        </form> : <button type="button" className="diary-back" disabled={!rows.length} onClick={() => { setMessage(''); setOpen(true); }}>
            <BookOpen size={18} aria-hidden /> Guardar como receta o comida
        </button>}
    </div>;
}

const titles = { batch: 'Registrar varios alimentos', barcode: 'Código de barras', saved: 'Recetas y comidas', dictate: 'Dictar alimentos' };
export default function QuickMealSheet({ method, date, initialMeal, draftKey, busy, onClose, onBack, onWrite }) {
    const [draft, setDraft] = useState(() => readPhotoDraft(draftKey) ?? { rows: method === 'batch' ? [draftRow()] : [], meal: initialMeal, pending: null });
    const [view, setView] = useState(() => draft.pending ? 'batch' : method);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const body = useRef(null);
    const store = next => { setDraft(next); storePhotoDraft(draftKey, next); };
    const add = (rows, message) => {
        if (draft.rows.length + rows.length > maximumIngredients) {
            setError('La lista admite 12 alimentos. Revisa el borrador para quitar alguno y volver a intentar.');
            return;
        }
        setError('');
        store({ ...draft, rows: [...draft.rows, ...rows] });
        setNotice(message ?? '');
        setView('batch');
        body.current?.closest('.diary-sheet-inner')?.scrollTo({ top: 0 });
    };
    const subtitle = `${mealGroups.find(group => group.id === draft.meal)?.label} · ${weekday(date)}`;
    return <DiarySheet title={titles[view]} subtitle={subtitle} busy={busy} variant={view === 'batch' ? 'photo' : undefined} onClose={onClose}>
        <div ref={body} className="diary-form">
            {view === 'barcode' && <BarcodeForm date={date} onAdd={add} />}
            {view === 'dictate' && <DictationForm onAdd={add} />}
            {view === 'saved' && <TemplatePicker date={date} onAdd={add} onNew={() => add(draft.rows.length ? [] : [draftRow()])} />}
            {view === 'batch' && <MealReview draft={draft} onChange={store} busy={busy} onWrite={onWrite} notice={notice}
                onConfirmed={() => { storePhotoDraft(draftKey, null); onClose(); }} extra={rows => <>
                    <SaveTemplate date={date} rows={rows} />
                    {rows.length < maximumIngredients && <div className="diary-source-actions">
                        <button type="button" className="diary-back" onClick={() => setView('barcode')}>Añadir por código</button>
                        <button type="button" className="diary-back" onClick={() => setView('saved')}>Añadir de guardadas</button>
                    </div>}
                </>} />}
            {error && <p className="diary-error" role="alert">{error}</p>}
            {!busy && !draft.pending && <button type="button" className="diary-back" onClick={onBack}><ArrowLeft size={18} aria-hidden /> Registrar</button>}
        </div>
    </DiarySheet>;
}
