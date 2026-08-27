import { useRef } from 'react';
import {
    motion,
    useAnimationFrame,
    useMotionValue,
    useTransform,
    useReducedMotion,
} from 'motion/react';
import Photo from '@/components/motion/Photo';
import useScrollVelocityFactor from '@/components/motion/useScrollVelocityFactor';
import { cn } from '@/lib/utils';

const BASE_SPEED = 34; // px per second at rest

/** Every plate the same box, so the rhythm is the gap and nothing else. */
const PLATE = 'h-[9.5rem] w-[15rem] sm:h-[12rem] sm:w-[19rem] lg:h-[15rem] lg:w-[24rem]';
const PLATE_SIZES = '(min-width: 1024px) 384px, (min-width: 640px) 304px, 240px';

/**
 * The photograph ticker, whose speed and lean are driven by scroll velocity.
 *
 * Rather than a fixed CSS animation, the track's position is advanced by hand
 * each frame so scrolling can push it: flick down and the plates accelerate
 * and lean into the travel; scroll up and they reverse. That coupling is what
 * makes the page feel physical rather than decorative.
 *
 * Implementation notes:
 * - Position is a MotionValue advanced in `useAnimationFrame`; it never
 *   touches React state, so this does not re-render while scrolling.
 * - The track holds exactly two copies of the list and wraps against half its
 *   own width, so the loop restarts on an identical frame and there is no
 *   visible jump. Every plate is a fixed size in CSS, which matters: if the
 *   width depended on images having decoded, `scrollWidth` would be wrong for
 *   the first few frames and the wrap point would land mid-plate.
 * - Under reduced motion the track simply does not advance — a still row of
 *   photographs, not a slower one.
 */
export default function Marquee({ images, className }) {
    const trackRef = useRef(null);
    const reduced = useReducedMotion();

    const baseX = useMotionValue(0);
    const velocityFactor = useScrollVelocityFactor();

    /* Lean into the direction of travel.
       Clamped deliberately, unlike the speed below: the velocity factor is
       unbounded so momentum can keep accelerating the track, but a photograph
       sheared past a few degrees stops reading as a photograph and starts
       reading as a rendering bug. Speed may run away; the picture may not. */
    const skewX = useTransform(velocityFactor, [-1, 0, 1], [3, 0, -3]);

    useAnimationFrame((_, delta) => {
        if (reduced || !trackRef.current) return;

        // Half the track is one full copy of the list.
        const wrapWidth = trackRef.current.scrollWidth / 2;
        if (!wrapWidth) return;

        const v = velocityFactor.get();
        // Direction flips when scrolling up; magnitude scales with velocity.
        const speed = BASE_SPEED + BASE_SPEED * 6 * Math.abs(v);
        const direction = v < -0.02 ? 1 : -1;

        let next = baseX.get() + (direction * speed * delta) / 1000;

        // Keep the value inside one copy so it never drifts to huge numbers.
        if (next <= -wrapWidth) next += wrapWidth;
        if (next > 0) next -= wrapWidth;

        baseX.set(next);
    });

    return (
        <div
            /* Decorative in full: every photograph on the track is a card
               directly underneath it, so announcing this would read the
               section twice. */
            aria-hidden="true"
            className={cn(
                'relative overflow-hidden border-y border-border bg-sand py-10 sm:py-14',
                className,
            )}
        >
            <div
                className="flex overflow-hidden"
                style={{
                    maskImage:
                        'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)',
                    WebkitMaskImage:
                        'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)',
                }}
            >
                <motion.div
                    ref={trackRef}
                    style={reduced ? undefined : { x: baseX, skewX, willChange: 'transform' }}
                    className="flex shrink-0"
                >
                    {[0, 1].map((copy) => (
                        <ul key={copy} className="flex shrink-0 items-center gap-5 pr-5 sm:gap-7 sm:pr-7">
                            {images.map((name) => (
                                <li key={name} className="shrink-0">
                                    <Photo
                                        name={name}
                                        alt=""
                                        sizes={PLATE_SIZES}
                                        ratio="auto"
                                        /* Not lazy. Half the plates start well
                                           outside the viewport, so lazy ones
                                           would only begin loading as they
                                           scrolled into frame — and pop from
                                           placeholder to photograph in front of
                                           the reader. Both copies share eight
                                           URLs, so this is eight requests, not
                                           sixteen. */
                                        loading="eager"
                                        className={cn(PLATE, 'rounded-2xl hairline lift')}
                                    />
                                </li>
                            ))}
                        </ul>
                    ))}
                </motion.div>
            </div>
        </div>
    );
}
