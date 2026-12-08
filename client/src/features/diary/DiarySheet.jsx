import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Barcode, BookOpen, CalendarDays, Camera, ChevronRight, Images, ListPlus, Mic, PencilLine, Search, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { DiarySheet } from './DiaryDialog';
import { amount, formatBasisUnit, formatEntryMetric, isNutrientMissing, mealGroups, metrics, preparationFilters, sectionLabels, sourceLabels } from './diaryData';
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
const PAGE_SIZE = 20;

function MealSelect({ meal, onChange }) {
    return <label>Comida<select value={meal} onChange={e => onChange(e.target.value)}>
        {mealGroups.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
    </select></label>;
}

function Quantity({ value, onChange, unit = 'g' }) {
    const label = unit === 'ml' ? 'Porción en mililitros (ml)' : 'Porción en gramos (g)';
    return <label>{label}<input type="number" inputMode="decimal" min=".1" max="10000" step="any" value={value} onChange={e => onChange(e.target.value)} required /></label>;
}

function formatPortionLabel(portion, count) {
    if (!portion?.label) return null;
    if (count === 1) return portion.label;
    return `${count} × ${portion.label}`;
}

export function FoodSheet({ meal: initialMeal, editing, recentFoods = [], date, ownerId, busy, onClose, onWrite }) {
    const [mode, setMode] = useState(editing ? 'edit' : 'choice');
    const [meal, setMeal] = useState(editing?.meal ?? initialMeal);
    const [query, setQuery] = useState('');
    const [prepFilter, setPrepFilter] = useState('');
    const [searchState, setSearchState] = useState({ items: [], total: 0, hasMore: false, loading: false, loadingMore: false, error: '' });
    const [picked, setPicked] = useState(editing ?? null);
    const [selectedPortionIdx, setSelectedPortionIdx] = useState(-1);
    const [portionCount, setPortionCount] = useState('1');
    const [form, setForm] = useState(editing ? {
        name: editing.name ?? '',
        grams: editing.grams ?? '',
        kcal: editing.kcal ?? '',
        protein: editing.protein ?? '',
        carbs: editing.carbs ?? '',
        fat: editing.fat ?? '',
    } : { ...initialFood, grams: '' });
    const [requestId, setRequestId] = useState('');
    const [error, setError] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [attempted, setAttempted] = useState(false);
    const [photo, setPhoto] = useState(null);
    const [quick, setQuick] = useState(null);
    const [cameraHint, setCameraHint] = useState(false);
    const gallery = useRef(null);
    const camera = useRef(null);
    const searchAbort = useRef(null);
    const draftKey = ownerId ? `nexlift_diary_photo_v1:${ownerId}:${date}:${meal}` : '';
    const quickKey = ownerId ? `nexlift_diary_quick_v1:${ownerId}:${date}:${meal}` : '';

    useEffect(() => {
        if (mode !== 'search') return undefined;
        let active = true;
        const delay = query.trim() ? 180 : 0;
        const timer = setTimeout(async () => {
            searchAbort.current?.abort();
            const controller = new AbortController();
            searchAbort.current = controller;
            setSearchState(prev => ({ ...prev, loading: true, error: '' }));
            try {
                const res = await api.searchFoods({ q: query.trim(), preparation: prepFilter, limit: PAGE_SIZE, offset: 0, signal: controller.signal });
                if (!active || controller.signal.aborted) return;
                setSearchState({ items: res.items ?? [], total: res.total ?? 0, hasMore: Boolean(res.hasMore), loading: false, loadingMore: false, error: '' });
            } catch (failure) {
                if (!active || controller.signal.aborted) return;
                setSearchState(prev => ({ ...prev, loading: false, loadingMore: false, error: failure.message || 'No se pudo consultar el catálogo.' }));
            }
        }, delay);
        return () => {
            active = false;
            clearTimeout(timer);
            searchAbort.current?.abort();
        };
    }, [mode, query, prepFilter]);

    const loadMore = async () => {
        if (searchState.loadingMore || !searchState.hasMore) return;
        setSearchState(prev => ({ ...prev, loadingMore: true, error: '' }));
        try {
            const res = await api.searchFoods({
                q: query.trim(),
                preparation: prepFilter,
                limit: PAGE_SIZE,
                offset: searchState.items.length,
            });
            setSearchState(prev => ({
                items: [...prev.items, ...(res.items ?? [])],
                total: res.total ?? prev.total,
                hasMore: Boolean(res.hasMore),
                loading: false,
                loadingMore: false,
                error: '',
            }));
        } catch (failure) {
            setSearchState(prev => ({ ...prev, loadingMore: false, error: failure.message || 'No se pudieron cargar más resultados.' }));
        }
    };

    const selectPhoto = event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        setCameraHint(false);
        setPhoto({ file });
    };
    const formField = (name, value) => {
        if (name === 'grams') setSelectedPortionIdx(-1);
        setForm(previous => ({ ...previous, [name]: value }));
    };
    const pick = food => {
        const portions = Array.isArray(food.portions) ? food.portions : [];
        const firstPortion = portions[0];
        const defaultAmount = firstPortion
            ? (food.basisUnit === 'ml' ? (firstPortion.ml ?? firstPortion.basisAmount ?? firstPortion.grams) : (firstPortion.basisAmount ?? firstPortion.grams))
            : (food.baseGrams ?? food.basisAmount ?? 100);
        setPicked(food);
        setSelectedPortionIdx(firstPortion ? 0 : -1);
        setPortionCount('1');
        setMode('portion');
        setForm({ ...initialFood, grams: String(Math.round(Number(defaultAmount) * 10) / 10) });
    };
    const applyPortion = (idx, nextCount = portionCount) => {
        setSelectedPortionIdx(idx);
        const p = picked?.portions?.[idx];
        if (!p) return;
        const unitAmount = picked.basisUnit === 'ml' ? (p.ml ?? p.basisAmount ?? p.grams) : (p.basisAmount ?? p.grams);
        const mult = Number(nextCount);
        if (Number.isFinite(mult) && mult > 0) {
            setForm(previous => ({ ...previous, grams: String(Math.round(unitAmount * mult * 10) / 10) }));
        }
    };
    const pickRecent = item => {
        if (item.foodKey) {
            pick(item);
            return;
        }
        setPicked({
            name: item.name,
            baseGrams: item.baseGrams ?? 100,
            basisUnit: item.basisUnit ?? 'g',
            source: item.source ?? 'manual',
            barcode: item.barcode ?? null,
            missingNutrients: item.missingNutrients ?? [],
            kcal: item.kcal,
            protein: item.protein,
            carbs: item.carbs,
            fat: item.fat,
        });
        setSelectedPortionIdx(-1);
        setPortionCount('1');
        setMode('portion');
        setForm({ ...initialFood, grams: String(Math.round(Number(item.grams || item.baseGrams || 100) * 10) / 10) });
    };
    const choose = next => { setMode(next); setError(''); setAttempted(false); setRequestId(crypto.randomUUID()); };
    const mealLabel = mealGroups.find(group => group.id === meal)?.label;

    const editingIsManual = Boolean(editing && !editing.foodKey);
    const editingMetaChanged = Boolean(editing && (
        meal !== editing.meal
        || (editingIsManual && (
            form.name.trim() !== (editing.name ?? '')
            || Number(form.kcal) !== Number(editing.kcal)
            || Number(form.protein) !== Number(editing.protein)
            || Number(form.carbs) !== Number(editing.carbs)
            || Number(form.fat) !== Number(editing.fat)
        ))
    ));

    const submit = async event => {
        event.preventDefault();
        setError('');
        const grams = Number(form.grams);
        try {
            if (editing) {
                if (editingMetaChanged) {
                    const ratio = editing.baseGrams > 0 && editing.grams > 0 ? grams / editing.grams : 1;
                    await onWrite(`/entries/${editing.id}`, {
                        meal,
                        grams,
                        portionLabel: null,
                        portionQuantity: null,
                        ...(editingIsManual ? {
                            name: form.name.trim(),
                            baseGrams: editing.baseGrams,
                            kcal: Number(form.kcal),
                            protein: Number(form.protein),
                            carbs: Number(form.carbs),
                            fat: Number(form.fat),
                            ...(ratio === 1 ? {} : {}),
                        } : {}),
                    });
                } else {
                    await onWrite(`/entries/${editing.id}/portion`, { grams, portionLabel: null, portionQuantity: null });
                }
            } else {
                if (mode === 'manual' && !form.name.trim()) { setError('Escribe el nombre del alimento.'); return; }
                const id = requestId || crypto.randomUUID();
                setRequestId(id);
                let snapshot;
                if (picked) {
                    const activePortion = selectedPortionIdx >= 0 ? picked.portions?.[selectedPortionIdx] : null;
                    const qtyNum = Number(portionCount);
                    const missing = Array.isArray(picked.missingNutrients) ? picked.missingNutrients : [];
                    snapshot = {
                        name: picked.name,
                        ...(picked.foodKey ? { foodKey: picked.foodKey } : {}),
                        baseGrams: picked.baseGrams ?? picked.basisAmount ?? 100,
                        basisUnit: picked.basisUnit ?? 'g',
                        source: picked.source ?? 'catalog',
                        ...(picked.barcode ? { barcode: picked.barcode } : {}),
                        ...(picked.sourceVersion ? { sourceVersion: picked.sourceVersion } : {}),
                        ...(picked.externalId ? { externalId: picked.externalId } : {}),
                        ...(picked.preparation ? { preparation: picked.preparation } : {}),
                        ...(activePortion && Number.isFinite(qtyNum) && qtyNum > 0
                            ? { portionLabel: formatPortionLabel(activePortion, qtyNum), portionQuantity: qtyNum }
                            : {}),
                        ...(missing.length ? { missingNutrients: missing } : {}),
                        ...Object.fromEntries(metrics.map(({ key }) => [key, isNutrientMissing(picked, key) ? 0 : Number(picked[key])])),
                    };
                } else {
                    snapshot = {
                        name: form.name,
                        baseGrams: grams,
                        source: 'manual',
                        ...Object.fromEntries(metrics.map(({ key }) => [key, Number(form[key])])),
                    };
                }
                await onWrite('/entries', { ...snapshot, grams, meal, requestId: id }, 'POST');
            }
            onClose();
        } catch (failure) {
            if (!editing && (!failure?.status || failure.status >= 500)) {
                setAttempted(true);
            } else {
                setAttempted(false);
            }
            setError(failure.message);
        }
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
        {photo ? <PhotoMealSheet file={photo.file} date={date} initialMeal={meal} draftKey={draftKey} busy={busy}
            onWrite={onWrite} onClose={onClose} onBack={() => setPhoto(null)} />
            : <QuickMealSheet method={quick} date={date} initialMeal={meal} draftKey={quickKey} busy={busy}
                onWrite={onWrite} onClose={onClose} onBack={() => setQuick(null)} />}
    </Suspense>;

    const activeUnit = formatBasisUnit(picked);
    const missingNames = picked
        ? metrics.filter(({ key }) => isNutrientMissing(picked, key)).map(({ label }) => label.toLowerCase())
        : [];

    return (
        <DiarySheet title={title} subtitle={editing ? editing.name : mealLabel} busy={busy} onClose={onClose}>
            {mode === 'choice' ? (
                <div className="diary-options">
                    <div className="diary-meal-picker" role="radiogroup" aria-label="Elegir comida">
                        {mealGroups.map(({ id, label }) => (
                            <button
                                key={id}
                                type="button"
                                role="radio"
                                aria-checked={meal === id}
                                onClick={() => setMeal(id)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                    <input ref={camera} type="file" accept="image/*" capture="environment" hidden aria-label="Archivo de cámara" onChange={selectPhoto} />
                    <input ref={gallery} type="file" accept={photoTypes} hidden aria-label="Archivo de galería" onChange={selectPhoto} />
                    {readPhotoDraft(draftKey) && (
                        <button className="diary-resume-pill" type="button" onClick={() => setPhoto({})}>
                            <PencilLine size={18} aria-hidden />
                            <span><strong>Retomar borrador</strong><small>Continúa la revisión pendiente</small></span>
                            <ChevronRight size={17} aria-hidden />
                        </button>
                    )}
                    <div className="diary-primary-methods" aria-label="Acciones principales de registro">
                        <button className="diary-hero-tile diary-hero-tile--accent" type="button" onClick={() => { setCameraHint(true); camera.current.click(); }}>
                            <span className="diary-hero-tile-icon"><Camera size={22} aria-hidden /></span>
                            <strong>Tomar foto</strong>
                            <small>Cámara</small>
                        </button>
                        <button className="diary-hero-tile" type="button" onClick={() => choose('search')}>
                            <span className="diary-hero-tile-icon"><Search size={22} aria-hidden /></span>
                            <strong>Buscar alimentos</strong>
                            <small>Catálogo MX</small>
                        </button>
                        <button className="diary-hero-tile" type="button" onClick={() => { setPicked(null); setForm(initialFood); choose('manual'); }}>
                            <span className="diary-hero-tile-icon"><PencilLine size={22} aria-hidden /></span>
                            <strong>Captura manual</strong>
                            <small>Kcal y macros</small>
                        </button>
                    </div>
                    <div className="diary-quick-options" aria-label="Más formas de registrar">
                        <button type="button" onClick={() => gallery.current.click()}>
                            <Images size={18} aria-hidden /><strong>Elegir de la galería</strong>
                        </button>
                        {quickMethods.map(([id, label, icon]) => {
                            const Icon = icon;
                            return <button type="button" key={id} onClick={() => setQuick(id)}>
                                <Icon size={18} aria-hidden /><strong>{label}</strong>
                            </button>;
                        })}
                    </div>
                    {readPhotoDraft(quickKey) && <button className="diary-back" type="button" onClick={() => setQuick('batch')}>Retomar lista de alimentos</button>}
                    {cameraHint && <p role="status" className="diary-photo-hint">Si la cámara no abre o el permiso está bloqueado, revisa los permisos del dispositivo o elige de la galería.</p>}
                </div>
            ) : mode === 'search' ? (
                <div className="diary-form">
                    <button className="diary-back" type="button" onClick={() => setMode('choice')}><ArrowLeft size={17} aria-hidden /> Registro</button>
                    <label>Alimento
                        <input type="search" value={query} placeholder="Ej. tortilla de maíz, bolillo, frijoles, pechuga" onChange={e => setQuery(e.target.value)} />
                    </label>
                    <div className="diary-prep-chips" role="group" aria-label="Filtrar por preparación">
                        {preparationFilters.map(filter => (
                            <button
                                key={filter.id || 'all'}
                                type="button"
                                aria-pressed={prepFilter === filter.id}
                                className="diary-chip"
                                onClick={() => setPrepFilter(filter.id)}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                    {searchState.error && <p className="diary-error" role="alert">{searchState.error}</p>}
                    {!query.trim() && recentFoods.length > 0 && (
                        <div className="diary-recent-foods" aria-label="Alimentos recientes">
                            <span className="diary-portions-label">Recientes</span>
                            <div className="diary-prep-chips">
                                {recentFoods.slice(0, 6).map((item, idx) => (
                                    <button
                                        key={`${item.foodKey || item.name}-${idx}`}
                                        type="button"
                                        className="diary-chip"
                                        onClick={() => pickRecent(item)}
                                    >
                                        {item.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="diary-results" aria-busy={searchState.loading}>
                        {searchState.loading && !searchState.items.length && <p role="status">Buscando en el catálogo…</p>}
                        {searchState.items.map(food => {
                            const unit = formatBasisUnit(food);
                            const kcalText = isNutrientMissing(food, 'kcal')
                                ? `Kcal sin dato · / ${amount(food.baseGrams)} ${unit}`
                                : `${amount(food.kcal)} kcal / ${amount(food.baseGrams)} ${unit}`;
                            const src = sourceLabels[food.source] ?? food.sourceLabel ?? food.source;
                            return (
                                <button type="button" key={food.foodKey} className="diary-result-row" onClick={() => pick(food)}>
                                    <span className="diary-result-main">
                                        <strong>{food.name}</strong>
                                        <span className="diary-result-meta">
                                            {food.preparation && <span className="diary-badge">{food.preparation[0].toUpperCase() + food.preparation.slice(1)}</span>}
                                            <span className="diary-badge">{amount(food.baseGrams)} {unit}</span>
                                            <span className="diary-badge diary-badge--source">{src}</span>
                                            {food.completeness === 'partial' && <span className="diary-badge diary-badge--warn">Parcial</span>}
                                        </span>
                                        <small>{kcalText}</small>
                                    </span>
                                    <ChevronRight size={16} aria-hidden />
                                </button>
                            );
                        })}
                        {!searchState.loading && !searchState.items.length && (
                            <p role="status" className="diary-photo-hint">
                                Sin coincidencia confiable en el catálogo. Puedes ingresarlo manualmente o armarlo como receta con cantidades explícitas.
                            </p>
                        )}
                    </div>
                    {searchState.hasMore && (
                        <button type="button" className="diary-back" disabled={searchState.loadingMore} onClick={() => void loadMore()}>
                            {searchState.loadingMore ? 'Cargando más…' : `Cargar más resultados (${searchState.items.length} de ${searchState.total})`}
                        </button>
                    )}
                    <div className="diary-source-actions">
                        <button className="diary-back" type="button" onClick={() => { setPicked(null); setForm({ ...initialFood, name: query.trim() }); choose('manual'); }}>
                            Usar captura manual <ArrowUpRight size={16} aria-hidden />
                        </button>
                        <button className="diary-back" type="button" onClick={() => setQuick('saved')}>
                            Recetas y comidas
                        </button>
                    </div>
                    <a href="https://fdc.nal.usda.gov/download-datasets/" className="diary-source" target="_blank" rel="noreferrer">
                        USDA FoodData Central (CC0 1.0) · Canadian Nutrient File 2015
                    </a>
                </div>
            ) : (
                <form className="diary-form" onSubmit={submit}>
                    <fieldset disabled={busy || deleting || (attempted && !editing)} className="diary-form">
                        <MealSelect meal={meal} onChange={setMeal} />
                        {(mode === 'manual' || editingIsManual) && <label>Nombre del alimento<input required maxLength={120} value={form.name} onChange={e => formField('name', e.target.value)} /></label>}
                        {mode === 'portion' && picked?.portions?.length > 0 && (
                            <div className="diary-portions">
                                <span className="diary-portions-label">Porciones verificables</span>
                                <div className="diary-prep-chips" role="group" aria-label="Porciones verificables del alimento">
                                    {picked.portions.map((portion, idx) => (
                                        <button
                                            key={`${portion.label}-${idx}`}
                                            type="button"
                                            className="diary-chip"
                                            aria-pressed={selectedPortionIdx === idx}
                                            onClick={() => applyPortion(idx, portionCount || '1')}
                                        >
                                            {portion.label}
                                        </button>
                                    ))}
                                </div>
                                {selectedPortionIdx >= 0 && (
                                    <label>Número de porciones
                                        <input
                                            type="number"
                                            inputMode="decimal"
                                            min=".25"
                                            max="50"
                                            step="any"
                                            value={portionCount}
                                            onChange={e => { setPortionCount(e.target.value); applyPortion(selectedPortionIdx, e.target.value); }}
                                        />
                                    </label>
                                )}
                            </div>
                        )}
                        <Quantity value={form.grams} unit={activeUnit} onChange={value => formField('grams', value)} />
                        {(mode === 'manual' || editingIsManual) ? (
                            <div className="diary-fields-grid">
                                {metrics.map(({ key, label, unit }) => (
                                    <label key={key}>{key === 'kcal' ? `Calorías (kcal${editingIsManual ? ` / ${amount(editing.baseGrams)}${activeUnit}` : ''})` : `${label} (${unit})`}
                                        <input type="number" inputMode="decimal" min="0" max={key === 'kcal' ? 100000 : 10000}
                                            step="any" required value={form[key]} onChange={e => formField(key, e.target.value)} />
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <div className="diary-food-preview">
                                {!editing && (
                                    <div className="diary-food-preview-head">
                                        <strong>{picked.name}</strong>
                                        <span className="diary-result-meta">
                                            {picked.preparation && <span className="diary-badge">{picked.preparation[0].toUpperCase() + picked.preparation.slice(1)}</span>}
                                            <span className="diary-badge">Base {amount(picked.baseGrams ?? picked.basisAmount ?? 100)} {activeUnit}</span>
                                            {picked.source && <span className="diary-badge diary-badge--source">{sourceLabels[picked.source] ?? picked.source}</span>}
                                        </span>
                                    </div>
                                )}
                                <p>{metrics.map(({ key, label }) => `${key === 'kcal' ? '' : `${label} `}${formatEntryMetric(picked, key, Number(form.grams))}`).join(' · ')}</p>
                                {missingNames.length > 0 && (
                                    <p className="diary-warn-note" role="status">
                                        Dato incompleto en la fuente ({missingNames.join(', ')} sin reportar). No se sustituye por cero.
                                    </p>
                                )}
                                {picked?.referenceNote && <p className="diary-photo-hint">{picked.referenceNote}</p>}
                                {picked?.sourceUrl && (
                                    <a href={picked.sourceUrl} className="diary-source" target="_blank" rel="noreferrer">
                                        Fuente: {picked.sourceLabel ?? sourceLabels[picked.source] ?? picked.source}
                                        {picked.sourceVersion ? ` (${picked.sourceVersion})` : ''}
                                        {picked.externalId ? ` · ID ${picked.externalId}` : ''}
                                    </a>
                                )}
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
                            <button type="submit" className="diary-primary" disabled={busy}>{busy ? 'Guardando…' : editing ? (editingMetaChanged ? 'Guardar cambios' : 'Guardar porción') : attempted ? 'Reintentar registro' : 'Confirmar alimento'}</button>
                            {editing
                                ? <button type="button" className="diary-danger" disabled={busy} onClick={() => setDeleting(true)}><Trash2 size={17} aria-hidden /> Eliminar alimento</button>
                                : attempted
                                    ? <button type="button" className="diary-back" disabled={busy} onClick={() => { setAttempted(false); setRequestId(crypto.randomUUID()); }}>Editar datos</button>
                                    : <button type="button" className="diary-back" disabled={busy} onClick={() => setMode(mode === 'portion' ? 'search' : 'choice')}><ArrowLeft size={17} aria-hidden /> Volver</button>}
                        </div>
                    )}
                </form>
            )}
        </DiarySheet>
    );
}

export function DiaryPreferenceSheet({ preferences, activity, busy, onClose, onWrite, onOpenWizard }) {
    const [draft, setDraft] = useState(preferences);
    const [error, setError] = useState('');
    const field = (key, value) => setDraft(previous => {
        if (key === 'kcal' && previous.energyProfile && Number(value) !== Number(previous.energyProfile?.estimate?.baseTargetKcal ?? previous.energyProfile?.estimate?.targetKcal)) {
            return { ...previous, [key]: value, energyProfile: { ...previous.energyProfile, manualKcalOverride: true } };
        }
        return { ...previous, [key]: value };
    });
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
                    {!activity?.informationOnly && onOpenWizard && (
                        <button
                            type="button"
                            className="diary-resume-pill"
                            onClick={() => { onClose(); onOpenWizard(); }}
                        >
                            <Sparkles size={18} aria-hidden />
                            <span>
                                <strong>{preferences?.energyProfile?.onboardingCompleted ? 'Recalcular calorías' : 'Calcular meta calórica'}</strong>
                                <small>Calcula tu meta diaria y macros en 5 pasos</small>
                            </span>
                            <ChevronRight size={17} aria-hidden />
                        </button>
                    )}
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
                                <p className="diary-photo-hint">Estimación con estatura, edad y tu peso en Cuerpo. También puedes usar el cuestionario con IA arriba.</p>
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
                                <label className="diary-check">
                                    <input
                                        type="checkbox"
                                        checked={draft.energyProfile.includeActivityInTarget === true}
                                        onChange={event => field('energyProfile', { ...draft.energyProfile, includeActivityInTarget: event.target.checked })}
                                    />
                                    Sumar entrenamiento y caminatas a mi meta diaria
                                </label>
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
