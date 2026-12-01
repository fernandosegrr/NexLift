const key = 'nexlift-opaque-surfaces';

export function opaqueSurfacesEnabled() {
    try { return localStorage.getItem(key) === 'true'; } catch { return false; }
}

/**
 * Safari/WebKit (incluyendo iOS PWA) no soporta `backdrop-filter: url(#svg)`.
 * Si se declara junto con `blur()`, WebKit puede ignorar todo `backdrop-filter`.
 * Por eso activamos la capa de refracción SVG solo en Chromium de escritorio/Android
 * (nunca en iOS/WebKit ni en modo opaco/transparencia reducida), dejando a Safari
 * su vidrio multicapa nativo (`-webkit-backdrop-filter` + borde especular por máscara).
 */
export function detectGlassRefractionMode(opaque = opaqueSurfacesEnabled()) {
    if (opaque || typeof window === 'undefined' || typeof navigator === 'undefined') return 'none';
    const reducedTransparency = window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches;
    const forcedColors = window.matchMedia?.('(forced-colors: active)').matches;
    if (reducedTransparency || forcedColors) return 'none';
    const supportsBackdrop = typeof CSS !== 'undefined' && (
        CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
    );
    if (!supportsBackdrop) return 'none';
    const ua = navigator.userAgent || '';
    const isAppleTouch = /\b(?:iPhone|iPad|iPod)\b/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isChromium = !isAppleTouch && /\b(?:Chrome|Edg|Chromium)\/\d+/i.test(ua) && !/\b(?:Firefox|FxiOS)\b/i.test(ua);
    return isChromium ? 'edge' : 'webkit-native';
}

export function applyOpaqueSurfaces(enabled = opaqueSurfacesEnabled()) {
    const root = document.documentElement;
    root.dataset.opaqueSurfaces = String(enabled);
    root.dataset.glassRefraction = detectGlassRefractionMode(enabled);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('nexlift-appearance-change', { detail: { opaque: enabled } }));
    }
}

export function saveOpaqueSurfaces(enabled) {
    applyOpaqueSurfaces(enabled);
    try { localStorage.setItem(key, String(enabled)); } catch { /* Apply for this session. */ }
}
