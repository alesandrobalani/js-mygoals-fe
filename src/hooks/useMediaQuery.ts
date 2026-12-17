import { useCallback, useSyncExternalStore } from 'react';

/**
 * `true` enquanto a media query casar (ex.: `'(max-width: 767px)'`), reagindo a redimensionamentos.
 * Sem `window.matchMedia` (jsdom, SSR) retorna `false`, ou seja, o layout de desktop.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );

  const getSnapshot = () =>
    typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches;

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/** Abaixo do breakpoint `lg` do Tailwind (1024px): celulares e tablets. */
export const COMPACT_QUERY = '(max-width: 1023px)';
