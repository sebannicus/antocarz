/// <reference path="../.astro/types.d.ts" />

/** Google Analytics (gtag.js), cargado por BaseLayout. */
interface Window {
  gtag?: (...args: unknown[]) => void;
}
