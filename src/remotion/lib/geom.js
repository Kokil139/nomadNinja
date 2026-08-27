/**
 * Geometry for the sumi-e intro.
 *
 * Everything here is a pure function of its arguments — no `Math.random()`,
 * no `Date.now()`. Remotion renders a composition by asking for frame N in
 * whatever order it likes (and, when rendering to video, from several
 * processes at once), so anything that is not deterministic flickers: the ink
 * splatter would land somewhere different every time the same frame is drawn.
 * `rand()` below is the seeded substitute, and every particle takes an index.
 */

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
export const clamp01 = (n) => clamp(n, 0, 1);

/** Smooth Hermite step, for shaping a value that is already 0-1. */
export const smooth = (t) => {
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
};

/**
 * A cheap deterministic hash → [0, 1).
 *
 * Not a good PRNG and it does not need to be: it needs to be stable, fast,
 * and to decorrelate neighbouring integers, so that particle 7 and particle 8
 * do not fly in the same direction.
 */
export function rand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
}

/** Seeded value in [min, max). */
export const randRange = (seed, min, max) => min + rand(seed) * (max - min);

/** Rotate (x, y) about the origin by `deg`. */
export function rotate(x, y, deg) {
    const r = (deg * Math.PI) / 180;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [x * c - y * s, x * s + y * c];
}

/**
 * The outline of a stroke whose width varies along its length.
 *
 * This is what makes a mark read as a *brush* rather than as a line. A CSS or
 * SVG stroke is one width for its whole length; a loaded brush is fat where
 * it is pressed and tapers to nothing where it leaves the paper, and the eye
 * reads the difference immediately even at speed.
 *
 * `points` is the spine, `widthAt(t)` the half-width at 0-1 along it. The
 * result walks the spine offsetting by the normal on one side, then walks it
 * back on the other, and closes — a filled shape, not a stroked one.
 */
export function taperedPath(points, widthAt) {
    if (points.length < 2) return '';
    const n = points.length;
    const left = [];
    const right = [];

    for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const [x, y] = points[i];
        /* Central difference for the tangent, so the normal does not kink at
           the joins the way a forward difference does. */
        const [px, py] = points[Math.max(0, i - 1)];
        const [nx2, ny2] = points[Math.min(n - 1, i + 1)];
        let tx = nx2 - px;
        let ty = ny2 - py;
        const len = Math.hypot(tx, ty) || 1;
        tx /= len;
        ty /= len;
        const w = widthAt(t);
        left.push([x - ty * w, y + tx * w]);
        right.push([x + ty * w, y - tx * w]);
    }

    const d = [`M${left[0][0].toFixed(2)} ${left[0][1].toFixed(2)}`];
    for (let i = 1; i < n; i++) d.push(`L${left[i][0].toFixed(2)} ${left[i][1].toFixed(2)}`);
    for (let i = n - 1; i >= 0; i--) d.push(`L${right[i][0].toFixed(2)} ${right[i][1].toFixed(2)}`);
    d.push('Z');
    return d.join(' ');
}

/** Sample a quadratic Bézier — the spine most of these strokes are built on. */
export function quadPoints(p0, p1, p2, steps = 28) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        out.push([
            u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
            u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
        ]);
    }
    return out;
}

/**
 * A torn edge between two points.
 *
 * Paper does not cut straight — it fails along its fibres, so the edge is a
 * jagged walk that stays close to the line. Both flaps of the sheet are built
 * from the *same* seed and the same baseline, so their teeth interlock exactly
 * while the tear is still closed; that is the whole reason this is seeded
 * rather than random.
 *
 * `openness` pushes the edge along its own normal, scaled by a lens profile —
 * zero at both ends, widest in the middle — which is the shape a blade leaves
 * and the shape the storyboard's ninth frame draws.
 */
export function tornEdge({ from, to, seed = 1, steps = 46, jitter = 9, openness = 0, side = 1, bow = 0 }) {
    const [x0, y0] = from;
    const [x1, y1] = to;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    /* Unit normal, pointing to one side of the line. */
    const nx = -dy / len;
    const ny = dx / len;

    const pts = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        /* The lens: sin gives 0 at both ends and 1 in the middle, and the
           power sharpens the points so the tear ends in a nick rather than a
           rounded slot. */
        const lens = Math.sin(Math.PI * t) ** 1.35;
        /* Fibre jitter, held to zero at the very ends so the two flaps always
           meet exactly at the tips however far the tear has opened. */
        const edge = Math.sin(Math.PI * t);
        const noise =
            (rand(seed + i * 3.1) - 0.5) * jitter * edge +
            (rand(seed * 2 + i * 0.7) - 0.5) * jitter * 0.45 * edge;
        /* `openness` may be negative, which is how the two flaps are made to
           overlap while the sheet is still whole: each is pushed a hair past
           the shared baseline, in opposite directions. Without it both clip
           paths anti-alias against transparency along the same line and the
           seam shows as a hairline across the screen — a diagonal scratch on
           an otherwise blank sheet, which is the first thing the eye finds. */
        const push = openness * lens * side + noise;
        const sag = Math.sin(Math.PI * t) * bow;
        pts.push([
            x0 + dx * t + nx * push,
            y0 + dy * t + ny * push + sag,
        ]);
    }
    return pts;
}

/** `M…L…` for a point list, optionally closed. */
export function polyPath(points, close = false) {
    if (!points.length) return '';
    const d = [`M${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`];
    for (let i = 1; i < points.length; i++) {
        d.push(`L${points[i][0].toFixed(2)} ${points[i][1].toFixed(2)}`);
    }
    if (close) d.push('Z');
    return d.join(' ');
}
