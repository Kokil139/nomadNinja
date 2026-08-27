import { interpolate } from 'remotion';
import { clamp01, lerp, polyPath, rand, taperedPath } from '../lib/geom';

/**
 * What is printed on the paper behind the action: the sun, a range of
 * ink-wash hills, and the dry ground stroke the figure stands on.
 *
 * It is deliberately the quietest layer in the composition. In the storyboard
 * the range is barely there — a few washes that give the frame depth and then
 * get out of the way — and the moment it competes with the ninja the whole
 * thing stops reading as sumi-e and starts reading as an illustration with a
 * background.
 */
export function Sky({ layout, progress, id }) {
    const { W, H, groundY, sun } = layout;

    /* The wash comes up from the horizon rather than fading as a whole: ink
       on wet paper spreads upward from where the brush was, and a uniform
       fade reads as a slide transition. */
    const rise = interpolate(progress, [0, 1], [26, 0]);
    const alpha = interpolate(progress, [0, 0.55], [0, 1], { extrapolateRight: 'clamp' });

    return (
        <g aria-hidden="true">
            <defs>
                <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--ink)" stopOpacity="0.62" />
                    <stop offset="100%" stopColor="var(--ink)" stopOpacity="0" />
                </linearGradient>
                <radialGradient id={`${id}-sun`}>
                    <stop offset="72%" stopColor="var(--shu-500)" stopOpacity="0.94" />
                    <stop offset="100%" stopColor="var(--shu-500)" stopOpacity="0.74" />
                </radialGradient>
                <clipPath id={`${id}-disc`}>
                    <circle cx={sun.x} cy={sun.y} r={sun.r} />
                </clipPath>
            </defs>

            {/* 日の丸. Flat, printed, slightly ragged at the rim — a stamp, not
                a light source, so it never gets a glow. */}
            <circle
                cx={sun.x}
                cy={sun.y}
                r={sun.r}
                fill={`url(#${id}-sun)`}
                opacity={interpolate(progress, [0, 0.5], [0, 0.82], { extrapolateRight: 'clamp' })}
            />
            {/* The mottling of an uneven print. Soft-edged and clipped to the
                disc: two hard-edged bars across it read as a logo, not as ink
                that did not take. */}
            <g clipPath={`url(#${id}-disc)`} opacity={alpha}>
                {/* Barely there. Anything with an edge you can find reads as a
                    device - a logo, a planet - rather than as ink that did not
                    take evenly, and the storyboard's disc is very nearly
                    flat. */}
                <ellipse
                    cx={sun.x - sun.r * 0.15} cy={sun.y - sun.r * 0.2}
                    rx={sun.r * 1.15} ry={sun.r * 0.14}
                    fill="var(--washi)" opacity="0.05"
                />
                <ellipse
                    cx={sun.x + sun.r * 0.25} cy={sun.y + sun.r * 0.36}
                    rx={sun.r * 1.15} ry={sun.r * 0.1}
                    fill="var(--washi)" opacity="0.04"
                />
            </g>

            <g transform={`translate(0 ${rise})`} opacity={alpha}>
                {/* Two ranges, back to front. Peaked, not rolling. A range built from smooth humps reads
                    as sand dunes; the storyboard's hills have a hard summit
                    and a soft skirt, which is what a loaded brush does when it
                    is dragged down off a point. The quadratic controls sit
                    close to each apex so the top stays sharp and only the
                    flanks curve. */}
                {/* A summit is a corner, so it is reached with `L` and left
                    with `Q`. Approaching it with a quadratic on both sides
                    rounds it off, and a range of rounded tops is a row of sand
                    dunes - which is what the first two attempts at this drew,
                    however the control points were pushed around. */}
                <path
                    d={`M0 ${groundY - H * 0.14}
                        L${W * 0.16} ${groundY - H * 0.36}
                        Q ${W * 0.2} ${groundY - H * 0.22} ${W * 0.25} ${groundY - H * 0.26}
                        L${W * 0.4} ${groundY - H * 0.44}
                        Q ${W * 0.45} ${groundY - H * 0.27} ${W * 0.5} ${groundY - H * 0.3}
                        L${W * 0.63} ${groundY - H * 0.38}
                        Q ${W * 0.7} ${groundY - H * 0.24} ${W * 0.78} ${groundY - H * 0.28}
                        L${W * 0.88} ${groundY - H * 0.34}
                        Q ${W * 0.94} ${groundY - H * 0.2} ${W} ${groundY - H * 0.22}
                        L${W} ${groundY} L0 ${groundY} Z`}
                    fill={`url(#${id}-wash)`}
                    opacity="0.2"
                />
                <path
                    d={`M0 ${groundY - H * 0.07}
                        L${W * 0.21} ${groundY - H * 0.23}
                        Q ${W * 0.26} ${groundY - H * 0.12} ${W * 0.32} ${groundY - H * 0.15}
                        L${W * 0.48} ${groundY - H * 0.26}
                        Q ${W * 0.55} ${groundY - H * 0.13} ${W * 0.63} ${groundY - H * 0.16}
                        L${W * 0.8} ${groundY - H * 0.24}
                        Q ${W * 0.88} ${groundY - H * 0.11} ${W} ${groundY - H * 0.13}
                        L${W} ${groundY} L0 ${groundY} Z`}
                    fill={`url(#${id}-wash)`}
                    opacity="0.15"
                />

                {/* The ground. Not a line — three broken dry-brush strokes, so
                    the horizon has the grain of a brush running out of ink. */}
                {[0, 1, 2].map((i) => {
                    const y = groundY + i * 2.5;
                    const x0 = W * (0.02 + rand(i * 5) * 0.1);
                    const x1 = W * (0.72 + rand(i * 5 + 1) * 0.28);
                    return (
                        <path
                            key={i}
                            d={taperedPath(
                                [[x0, y + 1], [(x0 + x1) / 2, y - 1.5], [x1, y + 0.5]],
                                (t) => (1.2 + rand(i + t * 9) * 1.4) * Math.sin(Math.PI * t) ** 0.4,
                            )}
                            fill="var(--ink)"
                            opacity={0.32 - i * 0.08}
                        />
                    );
                })}
            </g>
        </g>
    );
}

/**
 * A sprig of bamboo leaves.
 *
 * Used at the foot of the culms and as the caps on the tally pole. Every leaf
 * is a tapered stroke with a slight bow, because a leaf drawn as a symmetric
 * lens looks like a fish.
 */
export function LeafSprig({ x, y, scale = 1, seed = 1, spread = 1, opacity = 1, fall = 0 }) {
    const f = clamp01(fall);
    const parts = [];

    /* A stem first, then leaves fanned off its far end. Bamboo leaves grow in
       small groups from the end of a twig; fanning them over a full circle
       from a single point - which is what the first version did - draws a
       spiky black star, and five of those down a culm look like caltrops.

       The stem goes with the section the blade took, so it is the first thing
       to disappear once the sprig is falling. */
    const stemLen = 16 * scale * spread;
    if (f < 0.12) {
        parts.push(
            <path
                key="stem"
                d={taperedPath([[0, 0], [stemLen * 0.6, -6 * scale], [stemLen, -10 * scale]],
                    (t) => lerp(1.1, 0.5, t) * scale)}
                fill="var(--ink)"
                opacity={0.75 * (1 - f / 0.12)}
            />,
        );
    }

    for (let i = 0; i < 4; i++) {
        /* A narrow upward fan, not a starburst. */
        const a = -58 + i * 26 + rand(seed + i) * 12;
        const len = (26 + rand(seed + i * 3) * 20) * scale;
        const r = (a * Math.PI) / 180;
        const dir = spread < 0 ? -1 : 1;
        const base = [stemLen, -10 * scale];
        const tip = [base[0] + Math.cos(r) * len * dir, base[1] + Math.sin(r) * len];
        /* Bowed, so each leaf has a spine rather than being a symmetric lens
           - a lens reads as a fish. */
        const mid = [
            base[0] + (tip[0] - base[0]) * 0.5 - Math.sin(r) * len * 0.16 * dir,
            base[1] + (tip[1] - base[1]) * 0.5 + Math.cos(r) * len * 0.16,
        ];

        /**
         * Falling.
         *
         * Each leaf leaves on its own beat and takes its own path, because a
         * sprig that drops as one rigid object reads as a twig, not as
         * foliage. A leaf is light: it does not follow the section that was
         * cut, it lags behind it, swings, and takes a while to reach the
         * ground - so the drop is eased *in* (slow, then quicker) while the
         * heavy culm section it came off is eased out.
         */
        const t = clamp01((f - i * 0.07) / (1 - i * 0.07));
        const swing = Math.sin(t * Math.PI * 2.4 + i * 1.7);
        const drift = (rand(seed + i * 11) - 0.35) * 90 * scale;
        const leafTransform = t > 0
            ? `translate(${drift * t + swing * 16 * scale} ${t ** 1.7 * 170 * scale})` +
              ` rotate(${swing * 34 + (rand(seed + i * 5) - 0.5) * 120 * t})`
            : undefined;

        parts.push(
            <g key={i} transform={leafTransform} opacity={t > 0 ? Math.max(0, 1 - t ** 2.2) : 1}>
                <path
                    d={taperedPath([base, mid, tip], (u) => Math.sin(Math.PI * u) ** 0.85 * 2.1 * scale)}
                    fill="var(--ink)"
                    opacity={0.68 + rand(seed + i * 7) * 0.3}
                />
            </g>,
        );
    }

    return (
        <g transform={`translate(${x} ${y})`} opacity={opacity}>
            {parts}
        </g>
    );
}

/** A short run of stray grass, for the base of a culm. */
/**
 * A short run of stray grass at the foot of a culm.
 *
 * `progress` is the stalk's own growth, and it is not optional. Drawn without
 * it the grass was on screen from the first frame of the composition - so the
 * opening beat, which is meant to be nothing but the mark on bare paper, had
 * two tufts of grass sitting in the bottom right corner waiting for a bamboo
 * that had not arrived yet.
 *
 * Each blade rises from the ground rather than fading in, on its own slightly
 * different clock, so the tuft grows the way the stalk beside it does.
 */
export function Grass({ x, y, scale = 1, seed = 5, progress = 1 }) {
    const grown = clamp01(progress);
    if (grown <= 0) return null;

    return (
        <g transform={`translate(${x} ${y})`}>
            {Array.from({ length: 5 }, (_, i) => {
                const lean = (rand(seed + i) - 0.5) * 20 * scale;
                const h = (8 + rand(seed + i * 2) * 13) * scale;
                /* Staggered: the blades do not all break the surface at once. */
                const up = clamp01((grown - i * 0.05) / 0.34);
                if (up <= 0) return null;
                const x0 = i * 3 * scale - 8 * scale;
                return (
                    <path
                        key={i}
                        d={polyPath([
                            [x0, 0],
                            [x0 + lean * 0.5 * up, -h * 0.6 * up],
                            [x0 + lean * up, -h * up],
                        ])}
                        stroke="var(--ink)"
                        strokeWidth={1.3 * scale}
                        strokeLinecap="round"
                        fill="none"
                        opacity={(0.5 + rand(seed + i * 5) * 0.4) * up}
                    />
                );
            })}
        </g>
    );
}
