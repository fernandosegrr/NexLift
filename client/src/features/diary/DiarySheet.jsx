import { lazy, Suspense, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Barcode, BookOpen, CalendarDays, Camera, ChevronRight, Images, ListPlus, Mic, PencilLine, Search, Trash2 } from 'lucide-react';
import { DiarySheet } from './DiaryDialog';
import { amount, mealGroups, metrics, sectionLabels, totals } from './diaryData';
import { findDiaryFoods, foodCatalogSource } from '../../generated/diaryCatalog';
import { readPhotoDraft } from './photoDraft';

export { DiarySheet } from './DiaryDialog';
const PhotoMealSheet = lazy(() => import('./PhotoMealSheet').then(module => ({ default: module.PhotoMealSheet })));
const QuickMealSheet = lazy(() => import('./QuickMealSheet'));
const photoTypes = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif';
const quickMethods = [
    ['barcode', 'Código de barras', Barcode], ['batch', 'Varios alimentos', ListPlus],
    ['saved', 'Recetas y comidas', BookOpen], ['dictate', 'Dictar alimentos', Mic],
];

const initialFood = { name: '', grams: '', kcal: '', protein: '', carbs: '', fat: '' };

function MealSelect({ meal, onChange }) {
    return <label>Comida<select value={meal} onChange={e => onChange(e.target.value)}>
        {mealGroups.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
    </select></label>;
}

function Quantity({ value, onChange }) {
    return <label>Porción en gramos<input type="number" inputMode="decimal" min=".1" max="10000" step="any" value={value} onChange={e => onChange(e.target.value)} required /></label>;
}

export function FoodSheet({ meal: initialMeal, editing, date, ownerId, busy, onClose, onWrite }) {
    const [mode, setMode] = useState(editing ? 'edit' : 'choice');
    const [meal, setMeal] = useState(initialMeal);
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState(editing ?? null);
    const [form, setForm] = useState({ ...initialFood, grams: editing?.grams ?? '' });
    const [requestId, setRequestId] = useState('');
    const [error, setError] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [attempted, setAttempted] = useState(false);
    const [photo, setPhoto] = useState(null);
    const [quick, setQuick] = useState(null);
    const [cameraHint, setCameraHint] = useState(false);
    const gallery = useRef(null);
    const camera = useRef(null);
    const draftKey = ownerId ? `nexlift_diary_photo_v1:${ownerId}:${date}:${initialMeal}` : '';
    const quickKey = ownerId ? `nexlift_diary_quick_v1:${ownerId}:${date}:${initialMeal}` : '';
    const results = mode === 'search' ? findDiaryFoods(query) : [];
    const selectPhoto = event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setCameraHint(false);
        setPhoto({ file });
    };
    const formField = (name, value) => setForm(previous => ({ ...previous, [name]: value }));
    const pick = food => {
        setPicked(food);
        setMode('portion');
        setForm({ ...initialFood, grams: food.baseGrams });
    };
    const choose = next => { setMode(next); setError(''); setRequestId(crypto.randomUUID()); };
    const mealLabel = mealGroups.find(group => group.id === meal)?.label;
    const submit = async event => {
        event.preventDefault();
        setError('');
        const grams = Number(form.grams);
        try {
            if (editing) {
                await onWrite(`/entries/${editing.id}/portion`, { grams });
            } else {
                if (mode === 'manual' && !form.name.trim()) { setError('Escribe el nombre del alimento.'); return; }
                const id = requestId || crypto.randomUUID();
                setRequestId(id);
                setAttempted(true);
                const snapshot = picked
                    ? { name: picked.name, foodKey: picked.foodKey, baseGrams: picked.baseGrams, ...Object.fromEntries(metrics.map(({ key }) => [key, picked[key]])) }
                    : { name: form.name, baseGrams: grams, ...Object.fromEntries(metrics.map(({ key }) => [key, Number(form[key])])) };
                await onWrite('/entries', { ...snapshot, grams, meal, requestId: id }, 'POST');
            }
            onClose();
        } catch (failure) { setError(failure.message); }
    };
    const remove = async () => {
        setError('');
        try {
            await onWrite(`/entries/${editing.id}`, undefined, 'DELETE');
            onClose();
        } catch (failure) { setError(failure.message); }
    };
    const title = {
        choice: 'Registrar', search: 'Buscar alimentos', manual: 'Captura manual', portion: 'Confirmar alimento', edit: 'Editar porción',
    }[mode];

    if (photo || quick) return <Suspense fallback={<DiarySheet title="Registrar" onClose={onClose}><p role="status">Abriendo registro…</p></DiarySheet>}>
        {photo ? <PhotoMealSheet file={photo.file} date={date} initialMeal={initialMeal} draftKey={draftKey} busy={busy}
            onWrite={onWrite} onClose={onClose} onBack={() => setPhoto(null)} />
            : <QuickMealSheet method={quick} date={date} initialMeal={initialMeal} draftKey={quickKey} busy={busy}
                onWrite={onWrite} onClose={onClose} onBack={() => setQuick(null)} />}
    </Suspense>;

    return (
        <DiarySheet title={title} subtitle={editing ? editing.name : mealLabel} busy={busy} onClose={onClose}>
            {mode === 'choice' ? (
                <div className="diary-options">
                    <input ref={camera} type="file" accept="image/*" capture="environment" hidden aria-label="Archivo de cámara" onChange={selectPhoto} />
                    <input ref={gallery} type="file" accept={photoTypes} hidden aria-label="Archivo de galería" onChange={selectPhoto} />
                    {readPhotoDraft(draftKey) && (
                        <button className="diary-option" type="button" onClick={() => setPhoto({})}>
                            <span className="diary-option-icon"><PencilLine size={22} aria-hidden /></span>
                            <span><strong>Retomar borrador</strong><small>Continúa la revisión de esta comida</small></span>
                            <ChevronRight size={19} aria-hidden />
                        </button>
                    )}
                    <button className="diary-option" type="button" onClick={() => { setCameraHint(true); camera.current.click(); }}>
                        <span className="diary-option-icon"><Camera size={22} aria-hidden /></span>
                        <span><strong>Tomar foto</strong><small>Usa la cámara del teléfono</small></span>
                        <ChevronRight size={19} aria-hidden />
                    </button>
                    <button className="diary-option" type="button" onClick={() => gallery.current.click()}>
                        <span className="diary-option-icon"><Images size={22} aria-hidden /></span>
                        <span><strong>Elegir de la galería</strong><small>Selecciona una foto de tu plato</small></span>
                        <ChevronRight size={19} aria-hidden />
                    </button>
                    <button className="diary-option" type="button" onClick={() => choose('search')}>
                        <span className="diary-option-icon"><Search size={22} aria-hidden /></span>
                        <span><strong>Buscar alimentos</strong><small>Elige del catálogo y ajusta la porción</small></span>
                        <ChevronRight size={19} aria-hidden />
                    </button>
                    <button className="diary-option" type="button" onClick={() => { setPicked(null); setForm(initialFood); choose('manual'); }}>
                        <span className="diary-option-icon"><PencilLine size={22} aria-hidden /></span>
                        <span><strong>Captura manual</strong><small>Ingresa el peso, las kcal y los macros</small></span>
                        <ChevronRight size={19} aria-hidden />
                    </button>
                    <div className="diary-quick-options" aria-label="Registro rápido">
                        {quickMethods.map(([id, label, icon]) => {
                            const Icon = icon;
                            return <button type="button" key={id} onClick={() => setQuick(id)}>
                                <Icon size={19} aria-hidden /><strong>{label}</strong>
                            </button>;
                        })}
                    </div>
                    {readPhotoDraft(quickKey) && <button className="diary-back" type="button" onClick={() => setQuick('batch')}>Retomar lista de alimentos</button>}
                    {cameraHint && <p role="status" className="diary-photo-hint">Si la cámara no abre o el permiso está bloqueado, revisa los permisos del dispositivo o elige de la galería.</p>}
                </div>
            ) : mode === 'search' ? (
                <div className="diary-form">
                    <button className="diary-back" type="button" onClick={() => setMode('choice')}><ArrowLeft size={17} aria-hidden /> Registro</button>
                    <label>Alimento<input type="search" value={query} placeholder="Ej. pollo, arroz o plátano" onChange={e => setQuery(e.target.value)} /></label>
                    <div className="diary-results">
                        {results.slice(0, 12).map(food => (
                            <button type="button" key={food.foodKey} onClick={() => pick(food)}>
                                <span>{food.name}</span><small>{amount(food.kcal)} kcal / 100 g</small>
                                <ChevronRight size={16} aria-hidden />
                            </button>
                        ))}
                        {!results.length && <p role="status">Sin resultados. Puedes ingresar el alimento manualmente.</p>}
                    </div>
                    <button className="diary-back" type="button" onClick={() => { setPicked(null); setForm(initialFood); choose('manual'); }}>Usar captura manual <ArrowUpRight size={16} aria-hidden /></button>
                    <a href={foodCatalogSource} className="diary-source" target="_blank" rel="noreferrer">Canadian Nutrient File · Health Canada, 2015</a>
                </div>
            ) : (
                <form className="diary-form" onSubmit={submit}>
                    <fieldset disabled={busy || deleting || (attempted && !editing)} className="diary-form">
                        {!editing && <MealSelect meal={meal} onChange={setMeal} />}
                        {mode === 'manual' && <label>Nombre del alimento<input required maxLength={120} value={form.name} onChange={e => formField('name', e.target.value)} /></label>}
                        <Quantity value={form.grams} onChange={value => formField('grams', value)} />
                        {mode === 'manual' ? (
                            <div className="diary-fields-grid">
                                {metrics.map(({ key, label, unit }) => (
                                    <label key={key}>{key === 'kcal' ? 'Calorías (kcal)' : `${label} (${unit})`}
                                        <input type="number" inputMode="decimal" min="0" max={key === 'kcal' ? 100000 : 10000}
                                            step="any" required value={form[key]} onChange={e => formField(key, e.target.value)} />
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <div className="diary-food-preview">
                                {!editing && <strong>{picked.name}</strong>}
                                <p>{metrics.map(({ key, unit, label }) => `${key === 'kcal' ? '' : label + ' '}${amount(totals([{ ...picked, grams: Number(form.grams) }])[key], key === 'kcal')} ${unit}`).join(' · ')}</p>
                            </div>
                        )}
                    </fieldset>
                    {error && <p className="diary-error" role="alert">{error}</p>}
                    {deleting ? (
                        <div className="diary-form">
                            <p>¿Eliminar este alimento de {mealLabel.toLowerCase()}?</p>
                            <button type="button" className="diary-danger" disabled={busy} onClick={remove}>Confirmar eliminación</button>
                            <button type="button" className="diary-back" disabled={busy} onClick={() => setDeleting(false)}>Cancelar</button>
                        </div>
                    ) : (
                        <div className="diary-sheet-actions">
                            <button type="submit" className="diary-primary" disabled={busy}>{busy ? 'Guardando…' : editing ? 'Guardar porción' : attempted ? 'Reintentar registro' : 'Confirmar alimento'}</button>
                            {editing
                                ? <button type="button" className="diary-danger" disabled={busy} onClick={() => setDeleting(true)}><Trash2 size={17} aria-hidden /> Eliminar alimento</button>
                                : !attempted && <button type="button" className="diary-back" disabled={busy} onClick={() => setMode(mode === 'portion' ? 'search' : 'choice')}><ArrowLeft size={17} aria-hidden /> Volver</button>}
                        </div>
                    )}
                </form>
            )}
        </DiarySheet>
    );
}

export function DiaryPreferenceSheet({ preferences, activity, busy, onClose, onWrite }) {
    const [draft, setDraft] = useState(preferences);
    const [error, setError] = useState('');
    const field = (key, value) => setDraft(previous => ({ ...previous, [key]: value }));
    const save = async event => {
        event.preventDefault();
        setError('');
        const values = Object.fromEntries(metrics.map(({ key }) => [key, draft[key] ? Number(draft[key]) : null]));
        try {
            const energyProfile = draft.energyProfile ? { ...draft.energyProfile, heightCm: Number(draft.energyProfile.heightCm) } : null;
            await onWrite('/preferences', { ...values, cupMl: Number(draft.cupMl), sections: draft.sections, energyProfile });
            onClose();
        } catch (failure) { setError(failure.message); }
    };
    return (
        <DiarySheet title="Personalizar diario" busy={busy} onClose={onClose}>
            <form className="diary-form" onSubmit={save}>
                <fieldset disabled={busy} className="diary-form">
                    <label>Tamaño del vaso (ml)<input type="number" inputMode="numeric" min="50" max="2000" required value={draft.cupMl} onChange={e => field('cupMl', e.target.value)} /></label>
                    {!activity?.informationOnly && <div className="diary-form">
                        <strong>Metas opcionales</strong>
                        <div className="diary-fields-grid">
                            {metrics.map(({ key, label, unit }) => (
                                <label key={key}>{label} ({unit})<input type="number" inputMode="numeric" min="1" max={key === 'kcal' ? 20000 : 2000} value={draft[key] ?? ''} onChange={e => field(key, e.target.value)} /></label>
                            ))}
                        </div>
                    </div>}
                    {activity?.informationOnly ? <p className="diary-photo-hint">En modo informativo se muestran los registros del día y las tendencias.</p> :
                        <div className="diary-form">
                            <label className="diary-check">
                                <input type="checkbox" checked={!!draft.energyProfile} onChange={event => field('energyProfile',
                                    event.target.checked ? { heightCm: '', level: 'inactive', equation: '' } : null)} />
                                Calcular gasto diario de referencia
                            </label>
                            {draft.energyProfile && <>
                                <p className="diary-photo-hint">Estimación para adultos con estatura, fecha de nacimiento en tu perfil y un peso registrado en Cuerpo. Elige tu actividad habitual. Tu meta se configura por separado.</p>
                                <div className="diary-fields-grid">
                                    <label>Estatura (cm)<input type="number" inputMode="decimal" min="80" max="250" step="any" required
                                        value={draft.energyProfile.heightCm} onChange={event => field('energyProfile', { ...draft.energyProfile, heightCm: event.target.value })} /></label>
                                    <label>Ecuación DRI<select required value={draft.energyProfile.equation} onChange={event => field('energyProfile', { ...draft.energyProfile, equation: event.target.value })}>
                                        <option value="">Selecciona</option><option value="female">Femenina</option><option value="male">Masculina</option>
                                    </select></label>
                                </div>
                                <label>Actividad habitual<select value={draft.energyProfile.level} onChange={event => field('energyProfile', { ...draft.energyProfile, level: event.target.value })}>
                                    <option value="inactive">Inactiva</option><option value="low">Poco activa</option><option value="active">Activa</option><option value="very">Muy activa</option>
                                </select></label>
                            </>}
                        </div>}
                    <div className="diary-form">
                        <strong>Secciones visibles</strong>
                        <div className="diary-fields-grid">
                            {Object.entries(sectionLabels).map(([key, label]) => (
                                <label key={key} className="diary-check">
                                    <input type="checkbox" checked={draft.sections.includes(key)}
                                        onChange={e => field('sections', e.target.checked ? [...draft.sections, key] : draft.sections.filter(value => value !== key))} />
                                    {label}
                                </label>
                            ))}
                        </div>
                    </div>
                </fieldset>
                {error && <p role="alert" className="diary-error">{error}</p>}
                <button type="submit" className="diary-primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar preferencias'}</button>
            </form>
        </DiarySheet>
    );
}

export function DateSheet({ date, today, onClose, onSelect }) {
    const [next, setNext] = useState(date);
    return (
        <DiarySheet title="Elegir fecha" onClose={onClose}>
            <form className="diary-form" onSubmit={event => { event.preventDefault(); onSelect(next); }}>
                <label>Fecha del diario<input type="date" min="2000-01-01" max="9999-12-25" required value={next} onChange={e => setNext(e.target.value)} /></label>
                <button type="submit" className="diary-primary"><CalendarDays size={18} aria-hidden /> Ver fecha</button>
                <button type="button" className="diary-back" onClick={() => onSelect(today)}>Ir a hoy</button>
            </form>
        </DiarySheet>
    );
}
