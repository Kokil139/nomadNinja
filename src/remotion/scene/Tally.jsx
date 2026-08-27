import { Easing, interpolate } from 'remotion';
import { clamp01 } from '../lib/geom';
import { LeafSprig } from './Sky';

/**
 * Frame 7: the cut sections laid out as a horizontal pole.
 *
 * This is the storyboard's one abstract beat, and it is the one that makes the
 * whole sequence legible as *loading*. Everything before it is a fight with a
 * plant; this says "that was five of five" by laying the pieces end to end and
 * standing the figure on the finished bar.
 *
 * The sections do not fade in — they fly in from where each was cut. That is
 * the join between the narrative half and the abstract half, and if it is a
 * cross-fade the beat reads as a scene change instead of as a tally.
 */
export default function Tally({ x, y, width, sections = 5, progress, from = [], scale = 1 }) {
    const p = clamp01(progress);
    const segW = width / sections;
    const h = 34 * scale;

    return (
        <g aria-hidden="true">
            {Array.from({ length: sections }, (_, i) => {
                /* Staggered, right to left: the last piece cut is the first to
                   land, so the bar assembles the way it was filled. */
                const t = clamp01(interpolate(p, [i * 0.07, 0.55 + i * 0.07], [0, 1]));
                const e = Easing.out(Easing.cubic)(t);

                const dest = [x + i * segW, y];
                const src = from[i] ?? [dest[0], dest[1] - 260 * scale];
                const cx = src[0] + (dest[0] - src[0]) * e;
                const cy = src[1] + (dest[1] - src[1]) * e;
                /* Spins down to level: a section arrives tumbling and settles. */
                const rot = (1 - e) * (i % 2 ? 52 : -64);

                return (
                    <g key={i} transform={`translate(${cx} ${cy}) rotate(${rot})`} opacity={t > 0 ? 1 : 0}>
                        <rect
                            x={0} y={-h / 2}
                            width={segW} height={h}
                            rx={h * 0.2}
                            fill="url(#culmGrad)"
                        />
                        {/* The node closing each section, and the bore the
                            blade opened, kept visible on the finished bar. */}
                        <rect
                            x={segW - 7 * scale} y={-h / 2 - 2.5 * scale}
                            width={7 * scale} height={h + 5 * scale}
                            rx={3.5 * scale}
                            fill="var(--bamboo-700)"
                        />
                        <ellipse
                            cx={3 * scale} cy={0}
                            rx={3 * scale} ry={h * 0.44}
                            fill="var(--bamboo-200)"
                        />
                    </g>
                );
            })}

            {/* Leaf caps. The storyboard finishes the bar at both ends with a
                sprig, which is what stops it reading as a UI component. */}
            <LeafSprig
                x={x - 6 * scale} y={y} scale={scale * 1.25} seed={91} spread={-1}
                opacity={interpolate(p, [0.55, 0.8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
            />
            <LeafSprig
                x={x + width + 6 * scale} y={y} scale={scale * 1.25} seed={97}
                opacity={interpolate(p, [0.6, 0.85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
            />
        </g>
    );
}
