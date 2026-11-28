import { useSyncExternalStore } from 'react';

// the browser window's width in pixels, updated live when the window is resized
// const width = useWindowWidth()
//
// useSyncExternalStore (instead of useState + useEffect) so the project's lint rules are happy and the
// first render matches the server: the server has no window, so it renders as a wide laptop screen
// (SERVER_WIDTH) and React switches to the real width straight after

const SERVER_WIDTH = 1280;

function subscribe(callback) {
    window.addEventListener('resize', callback);
    return () => window.removeEventListener('resize', callback);
}

export function useWindowWidth() {
    return useSyncExternalStore(
        subscribe,
        () => window.innerWidth,
        () => SERVER_WIDTH
    );
}
