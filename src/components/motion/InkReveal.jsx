import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { rand } from '@/remotion/lib/geom';
import { cn } from '@/lib/utils';

/**
 * A brush-edged wipe: the image is uncovered by a stroke crossing it, not by
 * a straight-sided curtain.
 *
 * `src/remotion/lib/geom.js` is imported for `rand` and nothing else. That
 * module is deliberately free of imports — it is the seeded maths the intro's
 * ink is built from — so reaching for it here costs a handful of bytes and no
 * Remotion runtime. It is the same brush that draws the curtain, which is why
 * the two read as one piece of art direction rather than two.
 *
 * ## Why the polygon is interpolated rather than rebuilt
 *
 * The jitter is generated **once** and baked into both the hidden and the
 * shown polygon, which differ only in where the edge sits. Motion can then
 * interpolate between two `polygon()` strings directly, because they have the
 * same number of points — so the brush edge *travels* rather than being
 * regenerated per frame. Rebuilding the path on every frame would mean a
 * string join and a style write sixty times a second per plate, and the edge
 * would crawl as the noise resampled.
 */

const EDGE_POINTS = 18;

/**
 * One side of a brush stroke, as a `polygon()`.
 *
 * `at` is where the edge sits, in percent across the box. The edge is tilted
 * so the stroke crosses on a diagonal — a wipe square to the frame reads as a
 * loading bar, and this is meant to read as a hand moving.
 */
export function inkPolygon(at, { seed = 1, tilt = 16, jitter = 3.2 } = {}) {
    const pts = [];
    for (let i = 0; i <= EDGE_POINTS; i++) {
        const t = i / EDGE_POINTS;
        /* Held to zero at both ends so the stroke meets the top and bottom
           edges cleanly instead of leaving a notch in the corner. */
        const fade = Math.sin(Math.PI * t);
        const noise =
            (rand(seed + i * 2.7) - 0.5) * jitter * fade +
            (rand(seed * 3 + i * 0.9) - 0.5) * jitter * 0.5 * fade;
        const x = at + tilt * (0.5 - t) + noise;
        pts.push(`${x.toFixed(2)}% ${(t * 100).toFixed(2)}%`);
    }
    return `polygon(-40% 0%, ${pts.join(', ')}, -40% 100%)`;
}

/**
 * Scroll-triggered ink wipe.
 *
 * `from`/`to` are the scroll offsets the reveal runs across; `lift` gives the
 * plate a little travel of its own so it arrives as well as uncovers.
 */
export default function InkReveal({
    children,
    className,
    seed = 1,
    tilt = 16,
    lift = 0,
    rotate = 0,
    scaleFrom = 1,
    from = 'start 0.92',
    to = 'center 0.62',
}) {
    const ref = useRef(null);
    const reduced = useReducedMotion();

    const { scrollYProgress } = useScroll({ target: ref, offset: [from, to] });

    /* Both ends carry identical noise, so the edge translates. */
    const clipPath = useTransform(scrollYProgress, [0, 1], [
        inkPolygon(-8, { seed, tilt }),
        inkPolygon(120, { seed, tilt }),
    ]);
    const y = useTransform(scrollYProgress, [0, 1], [lift, 0]);
    const rotateZ = useTransform(scrollYProgress, [0, 1], [rotate, 0]);
    const scale = useTransform(scrollYProgress, [0, 1], [scaleFrom, 1]);

    if (reduced) {
        return <div className={cn('overflow-hidden', className)}>{children}</div>;
    }

    return (
        <motion.div
            ref={ref}
            /* The rounding lives on the element as well as inside the clip, so
               a finished or skipped reveal is still rounded. */
            className={cn('overflow-hidden', className)}
            style={{ clipPath, y, rotate: rotateZ, scale, willChange: 'clip-path, transform' }}
        >
            {children}
        </motion.div>
    );
}

/**
 * The two ends of the stroke, for callers animating it with `initial`/`animate`
 * rather than with scroll — the route preview, where the reveal is caused by a
 * pointer landing on a row and not by the page moving.
 *
 * They are handed out as a pair on purpose: the interpolation only works
 * because both polygons carry the *same* seeded noise and the same number of
 * points. Build one end from `inkPolygon` and the other by hand and the edge
 * will scramble rather than travel.
 */
export function inkEnds(opts) {
    return { hidden: inkPolygon(-8, opts), shown: inkPolygon(120, opts) };
}
