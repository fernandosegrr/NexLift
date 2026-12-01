export function readPhotoDraft(key) {
    if (!key) return null;
    try {
        const value = JSON.parse(sessionStorage.getItem(key));
        return Array.isArray(value?.rows) ? value : null;
    } catch { return null; }
}

export function storePhotoDraft(key, draft) {
    if (!key) return;
    try {
        if (draft) sessionStorage.setItem(key, JSON.stringify(draft));
        else sessionStorage.removeItem(key);
    } catch { /* The editor also keeps the draft in memory when storage is unavailable. */ }
}
