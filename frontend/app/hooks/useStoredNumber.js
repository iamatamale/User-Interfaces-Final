import { useSyncExternalStore, useCallback } from 'react';

// a number saved in the browser (localStorage) so it's still there after a reload, ex: the volume
// const [volume, setVolume] = useStoredNumber('volume', 1)
//
// useSyncExternalStore (instead of useState + useEffect) because:
// - the server has no localStorage, so the first render uses `fallback` and React swaps in the saved
//   value right after, without a hydration mismatch
// - it stays in sync if the value is changed in another tab

// values set this session, so it still works if localStorage is blocked (ex: some private windows)
const memory = new Map();
const listeners = new Set();

function subscribe(callback) {
    listeners.add(callback);
    window.addEventListener('storage', callback); // changes made in other tabs
    return () => {
        listeners.delete(callback);
        window.removeEventListener('storage', callback);
    };
}

function read(key, fallback) {
    if (memory.has(key)) return memory.get(key);
    try {
        const raw = localStorage.getItem(key);
        const value = raw === null ? NaN : Number(raw);
        return Number.isFinite(value) ? value : fallback;
    } catch {
        return fallback;
    }
}

export function useStoredNumber(key, fallback) {
    const value = useSyncExternalStore(
        subscribe,
        () => read(key, fallback),
        () => fallback // what the server renders
    );

    const setValue = useCallback((newValue) => {
        memory.set(key, newValue);
        try {
            localStorage.setItem(key, String(newValue));
        } catch {
            // storage blocked or full, the value still works for this session through `memory`
        }
        listeners.forEach(listener => listener());
    }, [key]);

    return [value, setValue];
}
