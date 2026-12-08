import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { amount, formatBasisUnit, isNutrientMissing, mealGroups, metrics, totals } from './diaryData';
import { blankManual, draftRow, maximumIngredients, nutritionSnapshot, reviewedItems, rowWeight, sourceLabels, units } from './mealDraftData';

function IngredientSource({ row, onChange }) {
    const [search, setSearch] = useState(row.name);
    const [open, setOpen] = useState(false);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchError, setSearchError] = useState('');
    const [fetchedAuto, setFetchedAuto] = useState({ term: '', items: [] });
    const abortRef = useRef(null);

    const picked = row.catalogFood;
    const saved = row.saved;
    const term = row.name?.trim() || '';
    const hasRowCandidates = Array.isArray(row.candidates) && row.candidates.length > 0;

    // Si llega una fila dictada o escrita con nombre pero sin candidatos resueltos, sugerir vía backend
    useEffect(() => {
        if (picked || saved || row.manual || open || hasRowCandidates) return undefined;
        if (term.length < 2) return undefined;
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const res = await api.searchFoods({ q: term, limit: 5 });
                if (active) setFetchedAuto({ term, items: res.items ?? [] });
            } catch {
                if (active) setFetchedAuto({ term, items: [] });
            }
        }, 220);
        return () => { active = false; clearTimeout(timer); };
    }, [picked, saved, row.manual, term, hasRowCandidates, open]);

    // Búsqueda paginada en el catálogo cuando el usuario abre «Buscar en catálogo»
    useEffect(() => {
        if (!open) return undefined;
        let active = true;
        const timer = setTimeout(async () => {
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            setLoading(true);
            setSearchError('');
            try {
                const res = await api.searchFoods({ q: search.trim(), limit: 12, signal: controller.signal });
                if (active && !controller.signal.aborted) {
                    setResults(res.items ?? []);
                    setLoading(false);
                }
            } catch (failure) {
                if (active && !controller.signal.aborted) {
                    setSearchError(failure.message || 'No se pudo buscar en el catálogo.');
                    setLoading(false);
                }
            }
        }, search.trim() ? 180 : 0);
        return () => {
            active = false;
            clearTimeout(timer);
            abortRef.current?.abort();
        };
    }, [open, search]);

    const pick = food => {
        const portions = Array.isArray(food.portions) ? food.portions : [];
        let nextUnitGrams = row.unitGrams;
        if (!units[row.unit]?.[1] && portions.length) {
            const preferred = portions.find(p => row.unit === 'piece' ? /pieza|unidad|rebanada|taza|piece/i.test(p.label) : true) ?? portions[0];
            const val = food.basisUnit === 'ml' ? (preferred.ml ?? preferred.basisAmount ?? preferred.grams) : (preferred.basisAmount ?? preferred.grams);
            if (Number.isFinite(Number(val)) && Number(val) > 0) nextUnitGrams = String(Math.round(Number(val) * 10) / 10);
        }
        onChange({
            foodKey: food.foodKey,
            catalogFood: food,
            preparation: food.preparation || row.preparation,
            unit: food.basisUnit === 'ml' && row.unit === 'g' ? 'ml' : row.unit,
            unitGrams: nextUnitGrams,
            manual: null,
            saved: null,
        });
        setOpen(false);
    };

    const autoChoices = hasRowCandidates ? row.candidates : (fetchedAuto.term === term ? fetchedAuto.items : []);
    const choices = !picked && !saved && !row.manual ? autoChoices : [];
    return (
        <div className="diary-ingredient-source">
            {picked && (
                <p>
                    {sourceLabels[picked.source] ?? 'Catálogo'} · {picked.name}
                    {picked.preparation ? ` (${picked.preparation})` : ''}
                    {picked.completeness === 'partial' ? ' · Datos parciales' : ''}
                </p>
            )}
            {saved && <p>{sourceLabels[saved.source] ?? (saved.foodKey ? 'Catálogo' : 'Valores guardados')}{saved.barcode ? ` · ${saved.barcode}` : ''}</p>}
            {!picked && !saved && !row.manual && (
                <p>{choices.length > 1 ? 'Varias coincidencias. Elige la que corresponda.' : choices.length === 1 ? 'Elige la coincidencia.' : 'Sin coincidencia en el catálogo.'}</p>
            )}
            {!open && choices.slice(0, 5).map(food => (
                <button key={food.foodKey} type="button" className="diary-source-row" onClick={() => pick(food)}>
                    {food.name}{food.preparation ? ` · ${food.preparation}` : ''}
                </button>
            ))}
            <div className="diary-source-actions">
                <button type="button" className="diary-back" onClick={() => { setOpen(!open); if (!open) setSearch(row.name); }}>
                    {open ? 'Cerrar búsqueda' : picked || saved || row.manual ? 'Cambiar catálogo' : 'Buscar en catálogo'}
                </button>
                {!row.manual && <button type="button" className="diary-back" onClick={() => {
                    const manual = saved ? {
                        ...blankManual,
                        ...Object.fromEntries(['baseGrams', ...metrics.map(metric => metric.key)].map(key => [key, saved[key]])),
                        source: saved.source === 'open-food-facts' || saved.source === 'label' ? 'label' : 'manual',
                        barcode: saved.barcode,
                    } : blankManual;
                    onChange({ foodKey: '', catalogFood: null, manual, saved: null });
                    setOpen(false);
                }}>{saved?.barcode ? 'Corregir con etiqueta' : 'Etiqueta o manual'}</button>}
            </div>
            {open && <div className="diary-form">
                <label>Buscar coincidencia<input type="search" value={search} onChange={e => setSearch(e.target.value)} /></label>
                {loading && <p role="status">Buscando…</p>}
                {searchError && <p role="alert" className="diary-error">{searchError}</p>}
                {!loading && results.map(food => (
                    <button key={food.foodKey} type="button" className="diary-source-row" onClick={() => pick(food)}>
                        {food.name}{food.preparation ? ` · ${food.preparation}` : ''}
                        {food.kcal != null ? ` (${amount(food.kcal)} kcal/${amount(food.baseGrams)} ${formatBasisUnit(food)})` : ' (Parcial)'}
                    </button>
                ))}
                {!loading && !results.length && !searchError && <p>Sin resultados para esta búsqueda.</p>}
            </div>}
            {row.manual && <div className="diary-form diary-ingredient-manual">
                <div className="diary-fields-grid">
                    <label>Fuente de los valores<select value={row.manual.source ?? 'manual'}
                        onChange={event => onChange({ manual: { ...row.manual, source: event.target.value } })}>
                        <option value="manual">Captura manual</option><option value="label">Etiqueta del producto</option>
                    </select></label>
                    <label>Unidad de etiqueta<select value={row.manual.basisUnit ?? 'g'}
                        onChange={event => onChange({ manual: { ...row.manual, basisUnit: event.target.value } })}>
                        <option value="g">Gramos (g)</option><option value="ml">Mililitros (ml)</option>
                    </select></label>
                </div>
                <label>Gramos de referencia en la etiqueta o captura
                    <input type="number" inputMode="decimal" min=".1" max="10000" step="any" required value={row.manual.baseGrams}
                        onChange={e => onChange({ manual: { ...row.manual, baseGrams: e.target.value } })} />
                </label>
                <div className="diary-fields-grid">
                    {metrics.map(({ key, label, unit }) => <label key={key}>{label} ({unit})
                        <input type="number" inputMode="decimal" min="0" max={key === 'kcal' ? 100000 : 10000} step="any" required
                            value={row.manual[key]} onChange={e => onChange({ manual: { ...row.manual, [key]: e.target.value } })} />
                    </label>)}
                </div>
            </div>}
        </div>
    );
}

function Ingredient({ row, index, onChange, onRemove }) {
    const weight = rowWeight(row);
    const current = nutritionSnapshot(row);
    const label = row.name.trim() || `ingrediente ${index + 1}`;
    const isLiquidDirect = row.unit === 'ml' && (row.catalogFood?.basisUnit === 'ml' || row.saved?.basisUnit === 'ml');
    const changeUnit = unit => {
        const fixed = units[unit][1];
        onChange({ unit, unitGrams: fixed || (unit === 'ml' && (row.catalogFood?.basisUnit === 'ml' || row.saved?.basisUnit === 'ml')) ? '' : row.unitGrams, quantity: fixed && weight > 0 ? String(Number((weight / fixed).toPrecision(8))) : row.quantity });
    };
    return (
        <section className="diary-ingredient" aria-label={label}>
            <div className="diary-ingredient-name">
                <label>Ingrediente {index + 1}
                    <input autoComplete="off" maxLength={120} placeholder="Ej. aceite de oliva" value={row.name} required
                        onChange={e => {
                            const nextName = e.target.value;
                            if (row.catalogFood && nextName.trim().toLowerCase() !== row.catalogFood.name.trim().toLowerCase()) {
                                onChange({ name: nextName, foodKey: '', catalogFood: null });
                            } else {
                                onChange({ name: nextName });
                            }
                        }} />
                </label>
                <button className="diary-icon" type="button" onClick={onRemove} aria-label={`Quitar ${label}`}><Trash2 size={18} aria-hidden /></button>
            </div>
            {row.preparation && <p className="diary-ingredient-preparation">Preparación · {row.preparation}</p>}
            <div className="diary-fields-grid">
                <label>Cantidad<input type="number" inputMode="decimal" min=".0001" max="10000" step="any" required value={row.quantity}
                    onChange={e => onChange({ quantity: e.target.value })} /></label>
                <label>Unidad<select value={row.unit} onChange={e => changeUnit(e.target.value)}>
                    {Object.entries(units).map(([key, [unitLabel]]) => <option key={key} value={key}>{unitLabel}</option>)}
                </select></label>
            </div>
            {!units[row.unit][1] && !isLiquidDirect && (
                <label>Peso por unidad (g)<input type="number" inputMode="decimal" min=".1" max="10000" step="any" required value={row.unitGrams}
                    onChange={e => onChange({ unitGrams: e.target.value })} /></label>
            )}
            <IngredientSource row={row} onChange={onChange} />
            {current && (
                <p className="diary-ingredient-preparation">
                    {amount(current.grams)} {formatBasisUnit(current)} · {isNutrientMissing(current, 'kcal') ? 'Kcal sin dato' : `${amount(totals([current]).kcal, true)} kcal`}
                </p>
            )}
        </section>
    );
}

export function MealReview({ draft, onChange, busy, onWrite, onConfirmed, estimated = false, notice, extra }) {
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const submission = useRef(false);
    const { rows = [], pending, meal } = draft ?? {};
    const resolved = rows.map(nutritionSnapshot).filter(Boolean);
    const total = totals(resolved);
    const waiting = busy || submitting;
    const update = next => onChange({ ...draft, rows: next, pending: null });
    const confirm = async event => {
        event.preventDefault();
        if (submission.current || !rows.length) return;
        setError('');
        if (navigator.onLine === false) {
            setError('Sin conexión. Tus cambios quedan en el borrador. Confirma cuando vuelvas a conectarte.');
            return;
        }
        let payload = pending;
        try { payload ??= { requestId: crypto.randomUUID(), meal, items: reviewedItems(rows) }; }
        catch (failure) { setError(failure.message); return; }
        submission.current = true;
        onChange({ ...draft, pending: payload });
        setSubmitting(true);
        try {
            await onWrite('/meal', payload, 'POST');
            onConfirmed();
        } catch (failure) {
            if ([400, 422].includes(failure.status)) onChange({ ...draft, pending: null });
            setError(failure.message);
        } finally { submission.current = false; setSubmitting(false); }
    };
    return <>
        <form className="diary-form" onSubmit={confirm}>
            <div className="diary-scan-summary">
                <div><strong>{amount(total.kcal, true)}</strong> <span>{estimated ? 'kcal estimadas' : 'kcal'}</span></div>
                <p>{estimated ? 'Revisa alimentos, preparación y porciones. Solo se suman al confirmar.' : 'Revisa las porciones. Los alimentos se suman al confirmar.'}</p>
                {resolved.length < rows.length && <p>Completa cada ingrediente para calcular el total.</p>}
            </div>
            {notice && <p role="status" className="diary-photo-hint">{notice}</p>}
            {pending && <p role="status" className="diary-photo-hint">Puedes reintentar esta confirmación. Si el registro ya llegó, el Diario lo recuperará sin duplicarlo.</p>}
            <fieldset disabled={waiting || !!pending} className="diary-form">
                <label className="diary-scan-meal">Registrar en<select value={meal} onChange={event => onChange({ ...draft, meal: event.target.value })}>
                    {mealGroups.map(group => <option value={group.id} key={group.id}>{group.label}</option>)}
                </select></label>
                {rows.map((row, index) => <Ingredient key={row.id} row={row} index={index}
                    onChange={patch => update(rows.map(item => item.id === row.id ? { ...item, ...patch } : item))}
                    onRemove={() => update(rows.filter(item => item.id !== row.id))} />)}
                {rows.length < maximumIngredients && <button type="button" className="diary-back diary-scan-add"
                    onClick={() => update([...rows, draftRow()])}><Plus size={19} aria-hidden /> Añadir ingrediente o extra</button>}
            </fieldset>
            <div className="diary-scan-actions">
                {error && <p className="diary-error" role="alert">{error}</p>}
                <button type="submit" className="diary-primary" disabled={waiting || !rows.length}><Check size={19} aria-hidden />
                    {waiting ? 'Confirmando…' : pending ? 'Reintentar confirmación' : 'Confirmar comida'}
                </button>
            </div>
        </form>
        {extra && !pending && !waiting && extra(rows)}
    </>;
}
