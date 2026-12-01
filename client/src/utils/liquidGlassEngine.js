/**
 * Motor óptico de Liquid Glass para NexLift.
 *
 * Basado en las técnicas MIT de:
 * - archisvaze/liquid-glass (refracción física por Ley de Snell sobre perfil
 *   convex_squircle y mapa especular direccional en el bisel redondeado)
 * - deepika-builds/liquid-glass (aberración cromática sutil por canales R/G/B,
 *   sRGB obligatorio en filtros SVG y fallback limpio para Safari/Firefox)
 *
 * En Safari/iOS WebKit y Firefox nunca inyecta `backdrop-filter: url(#...)`,
 * dejando activo el sistema CSS multicapa `-webkit-backdrop-filter` + bordes
 * especulares direccionales por máscara. En modo «Reducir transparencia»
 * (`data-opaque-surfaces="true"`) limpia los filtros de inmediato.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_CACHED_FILTERS = 48;

const PRESETS = {
    bar: {
        glassThickness: 52,
        bezelWidth: 18,
        ior: 1.52,
        scaleRatio: 0.92,
        blur: 2.2,
        specOpacity: 0.56,
        specSat: 3.4,
        chroma: 2.2,
        backdropExtra: 'saturate(1.75) brightness(1.08)',
    },
    header: {
        glassThickness: 50,
        bezelWidth: 18,
        ior: 1.50,
        scaleRatio: 0.88,
        blur: 3.8,
        specOpacity: 0.50,
        specSat: 3.0,
        chroma: 1.8,
        backdropExtra: 'saturate(1.70) brightness(1.04)',
    },
    pill: {
        glassThickness: 44,
        bezelWidth: 15,
        ior: 1.56,
        scaleRatio: 0.96,
        blur: 1.35,
        specOpacity: 0.68,
        specSat: 3.8,
        chroma: 2.6,
        backdropExtra: 'saturate(1.85) brightness(1.12)',
    },
    sheet: {
        glassThickness: 56,
        bezelWidth: 22,
        ior: 1.48,
        scaleRatio: 0.84,
        blur: 4.4,
        specOpacity: 0.46,
        specSat: 2.5,
        chroma: 1.3,
        backdropExtra: 'saturate(1.65) brightness(1.06)',
    },
    card: {
        glassThickness: 38,
        bezelWidth: 15,
        ior: 1.46,
        scaleRatio: 0.68,
        blur: 2.8,
        specOpacity: 0.38,
        specSat: 2.2,
        chroma: 0,
        backdropExtra: 'saturate(1.55) brightness(1.05)',
    },
};

// Perfil convexo squircle de Apple (suavidad C2 en el borde del vidrio)
const convexSquircle = (x) => Math.pow(1 - Math.pow(1 - x, 4), 0.25);

const profileCache = new Map();
const filterCache = new Map();
let filterCounter = 0;

function getRefractionProfile(glassThickness, bezelWidth, ior, samples = 96) {
    const key = `${glassThickness}:${bezelWidth}:${ior}:${samples}`;
    const cached = profileCache.get(key);
    if (cached) return cached;

    const eta = 1 / ior;
    const profile = new Float64Array(samples);
    for (let i = 0; i < samples; i++) {
        const x = i / samples;
        const y = convexSquircle(x);
        const dx = x < 1 ? 0.0001 : -0.0001;
        const y2 = convexSquircle(Math.min(1, Math.max(0, x + dx)));
        const deriv = (y2 - y) / dx;
        const mag = Math.sqrt(deriv * deriv + 1);
        const nx = -deriv / mag;
        const ny = -1 / mag;
        const dot = ny;
        const k = 1 - eta * eta * (1 - dot * dot);
        if (k < 0) {
            profile[i] = 0;
            continue;
        }
        const sq = Math.sqrt(k);
        const rx = -(eta * dot + sq) * nx;
        const ry = eta - (eta * dot + sq) * ny;
        profile[i] = ry !== 0 ? rx * ((y * bezelWidth + glassThickness) / ry) : 0;
    }

    let maxDisp = 1;
    for (let i = 0; i < samples; i++) {
        const a = Math.abs(profile[i]);
        if (a > maxDisp) maxDisp = a;
    }
    const result = { profile, maxDisp };
    profileCache.set(key, result);
    return result;
}

function generateOpticMaps(w, h, radius, bezelWidth, profile, maxDisp, angle = Math.PI / 3) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const dispImg = ctx.createImageData(w, h);
    const specImg = ctx.createImageData(w, h);
    const dd = dispImg.data;
    const sd = specImg.data;

    // Inicializar mapa de desplazamiento en gris neutro (128, 128) => 0 desplazamiento en el centro
    for (let i = 0; i < dd.length; i += 4) {
        dd[i] = 128;
        dd[i + 1] = 128;
        dd[i + 2] = 0;
        dd[i + 3] = 255;
    }

    const r = radius;
    const rSq = r * r;
    const r1Sq = (r + 1) * (r + 1);
    const rOuter = Math.sqrt(r1Sq);
    const rInner = Math.sqrt(rSq);
    const dispBezel = Math.max(2, Math.min(bezelWidth, r - 1));
    const specBezel = Math.max(3, Math.min(bezelWidth * 2.1, r - 0.5));
    const rDispMinSq = Math.max(r - dispBezel, 0) ** 2;
    const rSpecMinSq = Math.max(r - specBezel, 0) ** 2;
    const wB = w - r * 2;
    const hB = h - r * 2;
    const S = profile.length;
    const svx = Math.cos(angle);
    const svy = Math.sin(angle);

    for (let y1 = 0; y1 < h; y1++) {
        const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0;
        const ySq = y * y;
        for (let x1 = 0; x1 < w; x1++) {
            const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0;
            const dSq = x * x + ySq;
            if (dSq > r1Sq || (dSq < rDispMinSq && dSq < rSpecMinSq)) continue;

            const dist = Math.sqrt(dSq);
            if (dist === 0) continue;
            const op = dSq < rSq ? 1 : 1 - (dist - rInner) / (rOuter - rInner);
            if (op <= 0) continue;

            const fromSide = r - dist;
            const cos = x / dist;
            const sin = y / dist;
            const idx = (y1 * w + x1) * 4;

            if (dSq >= rDispMinSq && fromSide >= 0) {
                const bi = Math.min(((fromSide / dispBezel) * S) | 0, S - 1);
                const disp = profile[bi] || 0;
                const dX = (-cos * disp) / maxDisp;
                const dY = (-sin * disp) / maxDisp;
                dd[idx] = Math.max(0, Math.min(255, (128 + dX * 127 * op + 0.5) | 0));
                dd[idx + 1] = Math.max(0, Math.min(255, (128 + dY * 127 * op + 0.5) | 0));
            }

            if (dSq >= rSpecMinSq && fromSide >= 0) {
                const dot = Math.abs(cos * svx + (-sin) * svy);
                const rimFalloff = Math.max(0, 1 - fromSide / specBezel);
                const rimCurve = Math.pow(rimFalloff, 1.55);
                const edgePeak = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(fromSide, 1)) ** 2));
                const coeff = dot * (0.28 * rimCurve + 0.72 * edgePeak * Math.pow(rimFalloff, 0.7));
                const col = Math.max(0, Math.min(255, (255 * coeff) | 0));
                const alpha = Math.max(0, Math.min(255, (col * coeff * op) | 0));
                sd[idx] = col;
                sd[idx + 1] = col;
                sd[idx + 2] = Math.min(255, (col * 1.06) | 0);
                sd[idx + 3] = alpha;
            }
        }
    }

    ctx.putImageData(dispImg, 0, 0);
    const dispUrl = canvas.toDataURL('image/png');
    ctx.putImageData(specImg, 0, 0);
    const specUrl = canvas.toDataURL('image/png');
    return { dispUrl, specUrl };
}

function createEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
}

function getOrCreateFilter(defsEl, presetName, w, h, radius) {
    const preset = PRESETS[presetName] || PRESETS.bar;
    // Cuantizamos a múltiplos de 4px para maximizar reutilización de filtros
    const qw = Math.max(24, Math.round(w / 4) * 4);
    const qh = Math.max(24, Math.round(h / 4) * 4);
    const maxR = Math.floor(Math.min(qw, qh) / 2);
    const qr = Math.max(6, Math.min(maxR, Math.round(radius / 2) * 2));
    const key = `${presetName}:${qw}x${qh}:r${qr}`;

    const existing = filterCache.get(key);
    if (existing) return existing;

    const clampedBezel = Math.max(4, Math.min(preset.bezelWidth, qr - 1, Math.min(qw, qh) / 2 - 2));
    const { profile, maxDisp } = getRefractionProfile(preset.glassThickness, clampedBezel, preset.ior, 96);
    const maps = generateOpticMaps(qw, qh, qr, clampedBezel, profile, maxDisp);
    if (!maps) return null;

    if (filterCache.size >= MAX_CACHED_FILTERS) {
        const oldestKey = filterCache.keys().next().value;
        const oldest = filterCache.get(oldestKey);
        oldest?.node?.remove();
        filterCache.delete(oldestKey);
    }

    const id = `nl-lg-${++filterCounter}`;
    const scale = Math.max(4, Math.min(48, +(maxDisp * preset.scaleRatio).toFixed(2)));
    const filter = createEl('filter', {
        id,
        x: '0%',
        y: '0%',
        width: '100%',
        height: '100%',
        'color-interpolation-filters': 'sRGB',
    });

    filter.appendChild(createEl('feGaussianBlur', {
        in: 'SourceGraphic',
        stdDeviation: preset.blur,
        result: 'blurred',
    }));

    filter.appendChild(createEl('feImage', {
        href: maps.dispUrl,
        x: 0,
        y: 0,
        width: qw,
        height: qh,
        preserveAspectRatio: 'none',
        result: 'disp_map',
    }));

    let displacedResult = 'displaced';
    if (preset.chroma > 0) {
        const scales = [scale + preset.chroma, scale, Math.max(1, scale - preset.chroma)];
        const matrices = [
            '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
            '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
            '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0',
        ];
        for (let i = 0; i < 3; i++) {
            filter.appendChild(createEl('feDisplacementMap', {
                in: 'blurred',
                in2: 'disp_map',
                scale: scales[i].toFixed(2),
                xChannelSelector: 'R',
                yChannelSelector: 'G',
                result: `d${i}`,
            }));
            filter.appendChild(createEl('feColorMatrix', {
                in: `d${i}`,
                type: 'matrix',
                values: matrices[i],
                result: `c${i}`,
            }));
        }
        filter.appendChild(createEl('feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'c01' }));
        filter.appendChild(createEl('feBlend', { in: 'c01', in2: 'c2', mode: 'screen', result: 'displaced' }));
    } else {
        filter.appendChild(createEl('feDisplacementMap', {
            in: 'blurred',
            in2: 'disp_map',
            scale: scale.toFixed(2),
            xChannelSelector: 'R',
            yChannelSelector: 'G',
            result: 'displaced',
        }));
    }

    filter.appendChild(createEl('feColorMatrix', {
        in: displacedResult,
        type: 'saturate',
        values: preset.specSat,
        result: 'displaced_sat',
    }));

    filter.appendChild(createEl('feImage', {
        href: maps.specUrl,
        x: 0,
        y: 0,
        width: qw,
        height: qh,
        preserveAspectRatio: 'none',
        result: 'spec_layer',
    }));

    filter.appendChild(createEl('feComposite', {
        in: 'displaced_sat',
        in2: 'spec_layer',
        operator: 'in',
        result: 'spec_masked',
    }));

    const transfer = createEl('feComponentTransfer', {
        in: 'spec_layer',
        result: 'spec_faded',
    });
    transfer.appendChild(createEl('feFuncA', { type: 'linear', slope: preset.specOpacity }));
    filter.appendChild(transfer);

    filter.appendChild(createEl('feBlend', { in: 'spec_masked', in2: displacedResult, mode: 'normal', result: 'with_sat' }));
    filter.appendChild(createEl('feBlend', { in: 'spec_faded', in2: 'with_sat', mode: 'normal' }));

    defsEl.appendChild(filter);
    const entry = { id, node: filter, backdropValue: `url(#${id}) ${preset.backdropExtra}` };
    filterCache.set(key, entry);
    return entry;
}

function resolveBorderRadius(el, w, h) {
    const raw = getComputedStyle(el).borderTopLeftRadius || '0px';
    const v = parseFloat(raw) || 0;
    if (raw.trim().endsWith('%')) return Math.min(w, h) * (v / 100);
    return Math.min(v, w / 2, h / 2);
}

function isEngineActive() {
    const root = document.documentElement;
    if (!root) return false;
    if (root.dataset.opaqueSurfaces === 'true') return false;
    if (root.dataset.glassRefraction !== 'edge') return false;
    return true;
}

function canUseCanvasMaps() {
    try {
        if (typeof document === 'undefined' || typeof ResizeObserver === 'undefined') return false;
        const c = document.createElement('canvas');
        c.width = c.height = 2;
        const ctx = c.getContext('2d');
        return Boolean(ctx && typeof ctx.createImageData === 'function');
    } catch {
        return false;
    }
}

/**
 * Instala un observador ligero para todas las superficies `[data-liquid-lens]`
 * dentro del documento. Devuelve una función de limpieza.
 */
export function installLiquidGlassEngine(defsEl) {
    if (!defsEl || !canUseCanvasMaps()) return () => {};

    const tracked = new Set();
    let rafId = 0;

    function clearElement(el) {
        if (el.dataset.liquidLensApplied) {
            el.style.removeProperty('backdrop-filter');
            delete el.dataset.liquidLensApplied;
            delete el.dataset.liquidLensFilter;
        }
    }

    function updateElement(el) {
        if (!el.isConnected) {
            tracked.delete(el);
            return;
        }
        if (!isEngineActive()) {
            clearElement(el);
            return;
        }
        const rect = el.getBoundingClientRect();
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (w < 24 || h < 24) return;

        const presetName = el.getAttribute('data-liquid-lens') || 'bar';
        const radius = resolveBorderRadius(el, w, h);
        const entry = getOrCreateFilter(defsEl, presetName, w, h, radius);
        if (!entry) return;

        if (el.dataset.liquidLensFilter !== entry.id) {
            el.style.setProperty('backdrop-filter', entry.backdropValue);
            el.dataset.liquidLensApplied = 'true';
            el.dataset.liquidLensFilter = entry.id;
        }
    }

    function scheduleSync(elements) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
            rafId = 0;
            const list = elements || tracked;
            for (const el of list) updateElement(el);
        });
    }

    const resizeObserver = new ResizeObserver((entries) => {
        if (!isEngineActive()) return;
        const changed = [];
        for (const entry of entries) changed.push(entry.target);
        scheduleSync(changed);
    });

    function registerElement(el) {
        if (tracked.has(el)) return;
        tracked.add(el);
        resizeObserver.observe(el);
        updateElement(el);
    }

    function unregisterElement(el) {
        if (!tracked.has(el)) return;
        tracked.delete(el);
        resizeObserver.unobserve(el);
        clearElement(el);
    }

    function scan(rootNode) {
        if (!rootNode || rootNode.nodeType !== 1) return;
        if (rootNode.matches?.('[data-liquid-lens]')) registerElement(rootNode);
        const nodes = rootNode.querySelectorAll?.('[data-liquid-lens]');
        if (nodes) for (const node of nodes) registerElement(node);
    }

    function unscan(rootNode) {
        if (!rootNode || rootNode.nodeType !== 1) return;
        if (rootNode.matches?.('[data-liquid-lens]')) unregisterElement(rootNode);
        const nodes = rootNode.querySelectorAll?.('[data-liquid-lens]');
        if (nodes) for (const node of nodes) unregisterElement(node);
    }

    scan(document.body);

    const mutationObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
            if (m.type === 'childList') {
                for (const node of m.addedNodes) scan(node);
                for (const node of m.removedNodes) unscan(node);
            } else if (m.type === 'attributes' && m.target.nodeType === 1) {
                if (m.target === document.documentElement) {
                    scheduleSync();
                } else if (m.target.hasAttribute('data-liquid-lens')) {
                    registerElement(m.target);
                    updateElement(m.target);
                } else {
                    unregisterElement(m.target);
                }
            }
        }
    });

    mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-liquid-lens'],
    });

    mutationObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-opaque-surfaces', 'data-glass-refraction'],
    });

    const onAppearanceChange = () => {
        if (!isEngineActive()) {
            for (const el of tracked) clearElement(el);
        } else {
            for (const el of tracked) updateElement(el);
        }
    };
    window.addEventListener('nexlift-appearance-change', onAppearanceChange);

    // Brillo especular interactivo al toque/puntero (respeta prefers-reduced-motion)
    const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const onPointer = (event) => {
        if (reducedMotion() || document.documentElement.dataset.opaqueSurfaces === 'true') return;
        const target = event.target?.closest?.('.liquid-surface');
        if (!target) return;
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const gx = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
        const gy = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
        target.style.setProperty('--gx', `${gx.toFixed(1)}%`);
        target.style.setProperty('--gy', `${gy.toFixed(1)}%`);
        target.dataset.glassLit = 'true';
    };
    const onPointerEnd = (event) => {
        const target = event.target?.closest?.('.liquid-surface');
        if (target) delete target.dataset.glassLit;
    };
    document.addEventListener('pointerdown', onPointer, { passive: true });
    document.addEventListener('pointerup', onPointerEnd, { passive: true });
    document.addEventListener('pointercancel', onPointerEnd, { passive: true });

    return () => {
        if (rafId) cancelAnimationFrame(rafId);
        mutationObserver.disconnect();
        resizeObserver.disconnect();
        window.removeEventListener('nexlift-appearance-change', onAppearanceChange);
        document.removeEventListener('pointerdown', onPointer);
        document.removeEventListener('pointerup', onPointerEnd);
        document.removeEventListener('pointercancel', onPointerEnd);
        for (const el of tracked) clearElement(el);
        tracked.clear();
        for (const entry of filterCache.values()) entry.node.remove();
        filterCache.clear();
    };
}
