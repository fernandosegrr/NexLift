// Links to private photos expire. When one fails to load, ask for fresh ones,
// at most once a minute so a broken photo cannot loop.
let lastRefresh = -Infinity;

export function refreshExpiredPhoto(url, refresh, now = Date.now()) {
    if (!String(url || '').startsWith('/api/photos/') || now - lastRefresh < 60000) return false;
    lastRefresh = now;
    new Promise(resolve => resolve(refresh())).catch(() => {}); // runs now, swallows failures
    return true;
}
