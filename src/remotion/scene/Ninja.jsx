import { footDust, ninjaPaths } from '../lib/ninja';

/**
 * The figure, placed on the stage.
 *
 * The pose arrives already blended — this owns placement and nothing else, so
 * the same component draws him lunging at a culm, standing on the tally pole
 * and running the length of the tear without knowing which is happening.
 *
 * `scale` is uniform and `dust` is drawn under the feet in stage units, so a
 * figure at a quarter size still lands on the ground rather than hovering a
 * scaled distance above it.
 */
export default function Ninja({ pose, x, y, scale = 1, frame = 0, dust = true, opacity = 1 }) {
    const paths = ninjaPaths(pose, { frame });

    return (
        <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity} aria-hidden="true">
            {dust &&
                footDust(pose).map((m, i) => (
                    <path
                        key={`d${i}`}
                        d={m.d}
                        stroke="var(--ink)"
                        strokeWidth={m.w}
                        strokeLinecap="round"
                        fill="none"
                        opacity={m.o}
                    />
                ))}
            {paths.map((p, i) => (
                <path key={i} d={p.d} fill={p.fill} opacity={p.opacity} />
            ))}
        </g>
    );
}
