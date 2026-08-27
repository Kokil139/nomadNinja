import { interpolate, Easing } from 'remotion';
import { clamp01, quadPoints, rand, randRange, rotate, taperedPath } from '../lib/geom';

/**
 * Ink thrown off a strike.
 *
 * Every particle is a pure function of its index and the beat's progress, so
 * frame N always draws the same splatter. Remotion can ask for frames out of
 * order and, when rendering, from several processes at once — a `Math.random()`
 * in here would make the ink jump on every frame of the finished video.
 *
 * The shapes are elongated and rotated to their direction of travel: real
 * flicked ink lands as a comma, not a dot, and a field of circles reads as
 * confetti.
 */
export function InkBurst({ x, y, progress, count = 22, spread = 200, scale = 1, seed = 1, gravity = 1 }) {
    const p = clamp01(progress);
    if (p <= 0) return null;

    const e = Easing.out(Easing.quad)(p);
    const marks = [];

    for (let i = 0; i < count; i++) {
        const s = seed + i * 9.13;
        /* Biased to the upper right — the direction the blade is travelling.
           A symmetric burst reads as an explosion rather than as a cut. */
        const angle = randRange(s, -145, 25);
        const reach = randRange(s + 1, 0.35, 1) * spread * scale;
        const size = randRange(s + 2, 1.4, 5.2) * scale;
        const r = (angle * Math.PI) / 180;

        const px = x + Math.cos(r) * reach * e;
        const py = y + Math.sin(r) * reach * e + gravity * e * e * 70 * scale * randRange(s + 3, 0.4, 1.3);
        const spin = randRange(s + 4, -60, 60) + angle;

        /* Each fleck runs out at its own moment, so the burst thins rather
           than switching off. */
        const life = randRange(s + 5, 0.55, 1);
        const fade = interpolate(p, [life * 0.6, life], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
        });
        if (fade <= 0) continue;

        marks.push(
            <ellipse
                key={i}
                cx={px}
                cy={py}
                rx={size * randRange(s + 6, 1.2, 3)}
                ry={size * 0.42}
                transform={`rotate(${spin} ${px} ${py})`}
                fill="var(--ink)"
                opacity={fade * randRange(s + 7, 0.55, 1)}
            />,
        );
    }

    return <g aria-hidden="true">{marks}</g>;
}

/**
 * The arc the blade leaves.
 *
 * A crescent that tapers to nothing at both ends, drawn from the hilt end
 * outward. `reveal` clips it by shortening the spine rather than by
 * `stroke-dasharray`, so the *tip* is what advances — a dash reveal on a
 * tapered outline would uncover a shape that already has its full width.
 */
export function SwordArc({ from, to, bow = 90, progress, width = 16, scale = 1, opacity = 1 }) {
    const p = clamp01(progress);
    if (p <= 0.01) return null;

    const draw = Easing.out(Easing.cubic)(clamp01(p / 0.45));
    const fade = interpolate(p, [0.55, 1], [1, 0], { extrapolateLeft: 'clamp' });
    if (fade <= 0) return null;

    const mx = (from[0] + to[0]) / 2;
    const my = (from[1] + to[1]) / 2;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const ctrl = [mx - (dy / len) * bow * scale, my + (dx / len) * bow * scale];

    const full = quadPoints(from, ctrl, to, 34);
    const cut = Math.max(2, Math.round(full.length * draw));
    const spine = full.slice(0, cut);

    return (
        <path
            aria-hidden="true"
            d={taperedPath(spine, (t) => Math.sin(Math.PI * t * 0.92) ** 0.55 * width * scale)}
            fill="var(--ink)"
            opacity={fade * opacity}
        />
    );
}

/**
 * The final stroke: the one that goes through the paper.
 *
 * Three passes on one spine — a thin full-length pass, a heavier middle, a
 * heaviest core — plus a vermilion flash underneath. A brush loads in the
 * middle of a sweep and leaves the paper at a point, so a constant-width mark
 * reads as a scratch; stacking tapers is what gives it the swell the
 * storyboard's eighth frame has.
 *
 * `reveal` advances the tip. The flecks are thrown from the tip as it goes,
 * not sprayed along the whole length at the end.
 */
export function BigStroke({ from, to, bow, progress, width, seed = 41 }) {
    const p = clamp01(progress);
    if (p <= 0) return null;

    const draw = Easing.bezier(0.5, 0, 0.18, 1)(clamp01(p / 0.62));
    const mx = (from[0] + to[0]) / 2;
    const my = (from[1] + to[1]) / 2;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const ctrl = [mx - (dy / len) * bow, my + (dx / len) * bow];

    const full = quadPoints(from, ctrl, to, 60);
    const cut = Math.max(2, Math.round(full.length * draw));
    const spine = full.slice(0, cut);
    const tip = spine[spine.length - 1];

    /**
     * The swell, positioned along the *whole* stroke rather than along the
     * part drawn so far, so the taper travels with the tip instead of the
     * mark reshaping itself once it has landed.
     *
     * The exponent is what makes it a brush mark rather than a wedge. At 0.6
     * the profile sat above nine tenths of full width across the middle two
     * thirds of the length, and four passes stacked on that came out as a
     * solid black slab with a point at each end. 1.5 keeps the swell in the
     * middle third and lets the rest run thin.
     */
    const shape = (t) => {
        const u = t * draw;
        return Math.sin(Math.PI * Math.min(1, u) ** 0.85) ** 1.5;
    };

    return (
        <g aria-hidden="true">
            <path d={taperedPath(spine, (t) => shape(t) * width * 1.2 + 1)} fill="var(--shu-400)" opacity={0.26} />
            {/* Thin pass first and widest last: each is a separate loading of
                the brush, and the heaviest is the one that actually presses. */}
            <path d={taperedPath(spine, (t) => shape(t) * width * 0.3 + 0.8)} fill="var(--ink)" opacity={0.85} />
            <path d={taperedPath(spine, (t) => shape(t) * width * 0.62)} fill="var(--ink)" opacity={0.94} />
            <path d={taperedPath(spine, (t) => shape(t) * width)} fill="var(--ink)" />

            {/* Flecks thrown from the tip. They trail behind it because they
                were thrown a moment ago, from further back along the spine. */}
            {Array.from({ length: 16 }, (_, i) => {
                const s = seed + i * 5.7;
                const bornAt = randRange(s, 0.05, 0.6);
                if (draw < bornAt) return null;
                const age = clamp01((draw - bornAt) / 0.5);
                const at = full[Math.round(full.length * bornAt)];
                const a = randRange(s + 1, -160, 20);
                const r = (a * Math.PI) / 180;
                const d = randRange(s + 2, 20, 130) * age;
                const px = at[0] + Math.cos(r) * d;
                const py = at[1] + Math.sin(r) * d + age * age * 40;
                const [ex, ey] = rotate(randRange(s + 3, 3, 9), 0, a);
                return (
                    <ellipse
                        key={i}
                        cx={px} cy={py}
                        rx={Math.abs(ex) * 0.6 + 1.5} ry={Math.abs(ey) * 0.2 + 1.4}
                        transform={`rotate(${a} ${px} ${py})`}
                        fill="var(--ink)"
                        opacity={(1 - age) * 0.9}
                    />
                );
            })}

            {/* A wet accent at the tip while the brush is still moving. */}
            {draw < 0.995 && (
                <ellipse cx={tip[0]} cy={tip[1]} rx={width * 0.34} ry={width * 0.34} fill="var(--ink)" opacity={0.45} />
            )}
        </g>
    );
}

/**
 * Leaves knocked loose by a strike.
 *
 * Separate from the sprigs bound to each section: those go with the piece of
 * culm the blade takes, but a cut shakes foliage off the whole stalk, and the
 * storyboard scatters leaves on every one of its cutting frames. Without this
 * a strike that landed on a bare section threw ink and chips and nothing
 * green at all.
 *
 * Leaves are light, so they behave differently from everything else in the
 * burst: they are thrown outward, lose that speed almost at once, and then
 * *swing* down slowly on their own axis. Sharing the ink's ballistic arc
 * would make them read as more debris.
 */
export function LeafBurst({ x, y, progress, count = 7, scale = 1, seed = 5 }) {
    const p = clamp01(progress);
    if (p <= 0) return null;

    return (
        <g aria-hidden="true">
            {Array.from({ length: count }, (_, i) => {
                const s = seed + i * 8.3;
                const t = clamp01((p - randRange(s, 0, 0.22)) / 0.78);
                if (t <= 0) return null;

                /* Thrown, then dropped. The outward push is eased out so it is
                   spent in the first third; the fall is eased in so it takes
                   over afterwards. */
                /* `Easing.poly(4)`, not `Easing.quart` - Remotion's Easing has
                   no `quart`, and reaching for one throws `t is not a
                   function` from inside the Player, which surfaces as the
                   whole intro silently failing over to its chunk-budget
                   timeout rather than as an error anywhere near the leaf. */
                const throwOut = Easing.out(Easing.poly(4))(t);
                const a = randRange(s + 1, -150, 10);
                const r = (a * Math.PI) / 180;
                const reach = randRange(s + 2, 40, 150) * scale;

                const swing = Math.sin(t * Math.PI * 2.6 + i * 1.3);
                const px = x + Math.cos(r) * reach * throwOut + swing * 18 * scale;
                const py = y + Math.sin(r) * reach * throwOut + t ** 1.8 * 190 * scale;

                const len = randRange(s + 3, 15, 26) * scale;
                const spin = swing * 40 + randRange(s + 4, -140, 140) * t;
                const fade = 1 - t ** 2.4;
                if (fade <= 0) return null;

                return (
                    <g key={i} transform={`translate(${px} ${py}) rotate(${spin})`} opacity={fade}>
                        <path
                            d={taperedPath(
                                [[-len / 2, 0], [0, -len * 0.16], [len / 2, 0]],
                                (u) => Math.sin(Math.PI * u) ** 0.85 * 2 * scale,
                            )}
                            fill="var(--ink)"
                            opacity={randRange(s + 5, 0.6, 0.95)}
                        />
                    </g>
                );
            })}
        </g>
    );
}

/** Loose bamboo chips: heavier than ink, so they tumble and fall out. */
export function Chips({ x, y, progress, count = 7, scale = 1, seed = 77 }) {
    const p = clamp01(progress);
    if (p <= 0) return null;
    const e = Easing.out(Easing.quad)(p);

    return (
        <g aria-hidden="true">
            {Array.from({ length: count }, (_, i) => {
                const s = seed + i * 12.7;
                const a = randRange(s, -140, 10);
                const r = (a * Math.PI) / 180;
                const reach = randRange(s + 1, 60, 210) * scale;
                const px = x + Math.cos(r) * reach * e;
                const py = y + Math.sin(r) * reach * e + e * e * 150 * scale;
                const spin = randRange(s + 2, -220, 220) * p;
                const w = randRange(s + 3, 5, 13) * scale;
                const fade = interpolate(p, [0.7, 1], [1, 0], { extrapolateLeft: 'clamp' });
                return (
                    <rect
                        key={i}
                        x={px - w / 2} y={py - w * 0.2}
                        width={w} height={w * 0.42}
                        rx={w * 0.2}
                        transform={`rotate(${spin} ${px} ${py})`}
                        fill={i % 3 === 0 ? 'var(--bamboo-700)' : 'var(--bamboo-500)'}
                        opacity={fade}
                    />
                );
            })}
        </g>
    );
}
