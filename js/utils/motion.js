export const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

export const prefersReducedMotion = () => reducedMotionQuery.matches;

export const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
