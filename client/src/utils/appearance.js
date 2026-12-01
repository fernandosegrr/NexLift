const key = 'nexlift-opaque-surfaces';

export function opaqueSurfacesEnabled() {
    try { return localStorage.getItem(key) === 'true'; } catch { return false; }
}

export function applyOpaqueSurfaces(enabled = opaqueSurfacesEnabled()) {
    document.documentElement.dataset.opaqueSurfaces = String(enabled);
}

export function saveOpaqueSurfaces(enabled) {
    applyOpaqueSurfaces(enabled);
    try { localStorage.setItem(key, String(enabled)); } catch { /* Apply for this session. */ }
}
