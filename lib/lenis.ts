import type Lenis from "lenis";

/** The single Lenis instance (created in components/SmoothScroll). */
let instance: Lenis | null = null;

export const setLenis = (lenis: Lenis | null) => {
  instance = lenis;
};
export const getLenis = () => instance;
