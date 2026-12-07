export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const randomBetween = (min, max) => min + Math.random() * (max - min);

export const DEGREES_TO_RADIANS = Math.PI / 180;
