import { interpolate, Easing } from 'remotion';
import { clamp01, polyPath, rand, smooth } from '../lib/geom';
import { Grass, LeafSprig } from './Sky';

/**
 * A standing culm of bamboo, and the sections the blade takes off it.
 *
 * The culm is the loading indicator's *narrative* half — the storyboard cuts
 * a vertical stalk in frames 2 through 6 and only lays the pieces out as a
 * horizontal bar in frame 7. Both halves are here: this draws the stalk, and
 * `<Tally>` draws the bar.
 *
 * A section is either standing or flying; nothing in between. `cuts` carries
 * a 0-1 flight progress per section, so the composition owns the timing and
 * this owns only the drawing.
 */
export function Bamboo({
    x,
    groundY,
    scale = 1,
    height = 380,
    sections = 5,
    growth = 1,
    cuts = {},
    seed = 1,
    leaves = true,
}) {
    const w = 30 * scale;
    const h = height * scale;
    const secH = h / sections;
    const grown = clamp01(growth);

    const parts = [];

    for (let i = 0; i < sections; i++) {
        /* Section 0 sits on the ground; the stalk grows upward, so a section
           only appears once the growth has reached its foot. */
        const from = i / sections;
        const to = (i + 1) / sections;
        const fill = clamp01((grown - from) / (to - from));
        if (fill <= 0) continue;

        const baseY = groundY - i * secH;
        /* Each section is a little narrower than the one below it. */
        const wBot = w * (1 - i * 0.045);
        const wTop = w * (1 - (i + 1) * 0.045);
        const flight = clamp01(cuts[i] ?? 0);

        /* The trajectory: up and to the right, turning as it goes, exactly
           the way the storyboard throws the cut sections. Eased out, because
           a section leaves the blade fast and then coasts. */
        const e = Easing.out(Easing.cubic)(flight);
        const dx = e * (90 + rand(seed + i) * 70) * scale;
        const dy = -e * (70 + rand(seed + i * 3) * 90) * scale + e * e * 60 * scale;
        const rot = e * (38 + rand(seed + i * 5) * 46);
        const fade = interpolate(flight, [0.72, 1], [1, 0], { extrapolateLeft: 'clamp' });

        parts.push(
            <g
                key={i}
                transform={`translate(${dx} ${dy}) rotate(${rot} ${x} ${baseY - secH / 2})`}
                opacity={fade}
            >
                {/* The culm body. Scaled from its own foot while it grows so
                    the stalk pushes up out of the ground rather than fading
                    in as a whole. */}
                <g transform={`translate(${x} ${baseY}) scale(1 ${fill}) translate(${-x} ${-baseY})`}>
                    {/* Tapered. A culm narrows as it rises, and drawn as a
                        constant-width rectangle it reads as a length of pipe -
                        which no amount of node detail rescues. The taper is
                        slight: a few per cent per section, accumulated. */}
                    <path
                        d={polyPath([
                            [x - wBot / 2, baseY],
                            [x - wTop / 2, baseY - secH],
                            [x + wTop / 2, baseY - secH],
                            [x + wBot / 2, baseY],
                        ], true)}
                        fill="url(#culmGrad)"
                    />
                    {/* The node: a thin dark collar with a lighter line just
                        above it, which is where the new growth pushes out. A
                        thick band reads as a joint in a scaffolding pole. */}
                    <rect
                        x={x - wTop / 2 - 1.2 * scale}
                        y={baseY - secH - 1.6 * scale}
                        width={wTop + 2.4 * scale}
                        height={3.4 * scale}
                        rx={1.7 * scale}
                        fill="var(--bamboo-700)"
                    />
                    <rect
                        x={x - wTop / 2}
                        y={baseY - secH + 2.4 * scale}
                        width={wTop}
                        height={1 * scale}
                        fill="var(--bamboo-300)"
                        opacity="0.45"
                    />
                    <rect
                        x={x - wBot / 2 + 2.5 * scale}
                        y={baseY - secH * 0.9}
                        width={w * 0.13}
                        height={secH * 0.78}
                        rx={w * 0.07}
                        fill="var(--bamboo-300)"
                        opacity="0.3"
                    />
                </g>

                {/* The pale inner face a fresh cut exposes — an ellipse, not a
                    rectangle, because the blade goes through a tube and the
                    reader is looking at the bore. It is the single detail that
                    says "cut" rather than "vanished". */}
                {flight > 0 && (
                    <ellipse
                        cx={x}
                        cy={baseY - secH}
                        rx={wTop / 2}
                        ry={wTop * 0.16}
                        fill="var(--bamboo-200)"
                        opacity={fade}
                    />
                )}
            </g>,
        );
    }

    /* The cut face left on top of the *standing* stalk. Drawn once, at the
       highest node that is still attached. */
    const topIntact = (() => {
        let top = -1;
        for (let i = 0; i < sections; i++) {
            const from = i / sections;
            if (grown > from && !(cuts[i] > 0)) top = i;
        }
        return top;
    })();

    return (
        <g aria-hidden="true">
            {parts}
            {topIntact >= 0 && Object.keys(cuts).length > 0 && (
                <ellipse
                    cx={x}
                    cy={groundY - (topIntact + 1) * secH}
                    rx={(w * (1 - (topIntact + 1) * 0.045)) / 2}
                    ry={w * 0.15}
                    fill="var(--bamboo-200)"
                    opacity={0.95}
                />
            )}

            {/* Every sprig belongs to a section, so the blade that takes the
                section takes its foliage with it. Left unbound they stayed
                hanging in the air at the height they grew at, while the piece
                of culm they were attached to spun away behind them. */}
            {leaves && grown > 0.45 && (
                <>
                    <LeafSprig
                        x={x - w * 0.4}
                        y={groundY - h * 0.74}
                        scale={scale * 1.15}
                        seed={seed + 11}
                        opacity={smooth((grown - 0.45) / 0.3)}
                        fall={cuts[Math.floor(0.74 * sections)] ?? 0}
                    />
                    <LeafSprig
                        x={x + w * 0.5}
                        y={groundY - h * 0.52}
                        scale={scale * 0.9}
                        seed={seed + 23}
                        spread={-1}
                        opacity={smooth((grown - 0.55) / 0.3)}
                        fall={cuts[Math.floor(0.52 * sections)] ?? 0}
                    />
                </>
            )}
            <Grass x={x} y={groundY} scale={scale * 1.2} seed={seed + 4} progress={grown} />
        </g>
    );
}

/**
 * The gradient every culm shares.
 *
 * One definition in the composition's `<defs>` rather than one per stalk:
 * `url(#id)` resolves document-wide, so two stalks each carrying their own
 * copy of the same id would both point at whichever rendered first — and the
 * survivors would lose their fill the moment that one unmounted.
 */
export function CulmGradient() {
    return (
        <linearGradient id="culmGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--bamboo-700)" />
            <stop offset="24%" stopColor="var(--bamboo-500)" />
            <stop offset="48%" stopColor="var(--bamboo-300)" />
            <stop offset="78%" stopColor="var(--bamboo-500)" />
            <stop offset="100%" stopColor="var(--bamboo-700)" />
        </linearGradient>
    );
}
