import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge class strings, with later Tailwind utilities winning conflicts. */
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

/**
 * Clamp to [0, 1].
 *
 * Load-bearing for anything scroll-linked: Motion hands `useTransform` input
 * ranges to the browser's `ScrollTimeline` as keyframe offsets, and WAAPI
 * rejects an offset outside [0,1] with "Offsets must be null or in the range
 * [0,1]" — which throws and blanks the page. Any range built by padding a
 * slice (`start - fade`, `end + fade`) can land outside it.
 */
export const clamp01 = (n) => Math.min(1, Math.max(0, n));
