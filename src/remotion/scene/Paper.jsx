import { Easing, interpolate } from 'remotion';
import IntroMark from '@/components/IntroMark';
import { clamp01, polyPath, tornEdge } from '../lib/geom';
import { Sky } from './Sky';

/**
 * The sheet of washi, and the cut through it.
 *
 * Two flaps rather than one sheet with a hole, from the first frame. They are
 * built from the *same* torn baseline and the same seed, so while `open` is 0
 * their edges are the identical polyline and they tile the viewport with no
 * visible seam; as `open` grows each is pushed along the edge's own normal and
 * the tear widens into a lens — pointed at both ends, widest in the middle,
 * which is the shape a blade leaves and the shape the storyboard's ninth frame
 * draws.
 *
 * They are HTML, not SVG. `clip-path: path()` takes the same path data either
 * way, but only an HTML element can carry the washi utility's own texture, a
 * real 3D transform for the peel, and the curl shading — and the reveal has to
 * be genuinely transparent, because what shows through the tear is the live
 * Hero underneath, not a picture of it.
 */
export default function Paper({ layout, open, peel, id, sceneProgress, logoOpacity = 0, logoScale = 1 }) {
    const { W, H, cut } = layout;

    const p0 = [0, cut.leftY];
    const p1 = [W, cut.rightY];

    /**
     * The gap in CSS pixels, eased so the tear rips fast and then eases wide,
     * the way paper actually fails once it has started.
     *
     * `SEAM` is subtracted from it throughout, which makes the value negative
     * while the sheet is whole: the flaps then overlap by a pixel instead of
     * meeting exactly. Meeting exactly is not seamless — two clip paths
     * anti-aliasing against transparency along the same line each contribute
     * about half a pixel of coverage, and the join shows as a hairline
     * scratch running corner to corner. It also keeps the very tips of the
     * tear shut once it opens, which is what makes the opening a lens rather
     * than a slot.
     */
    const SEAM = 1;
    /* A slit, with the scene just visible through it. The split is what
       opens the rest; letting the tear itself go most of the way leaves the
       split with nothing to do and the two motions fight each other. */
    const openness = Easing.out(Easing.cubic)(clamp01(open)) * Math.min(W, H) * 0.17 - SEAM;

    const edgeUp = tornEdge({ from: p0, to: p1, seed: 7, steps: 54, jitter: 10, openness, side: -1, bow: -cut.bow });
    const edgeDown = tornEdge({ from: p0, to: p1, seed: 7, steps: 54, jitter: 10, openness, side: 1, bow: -cut.bow });

    /* Upper flap: the top two corners, down the right edge to the tear, back
       along the tear to the left edge. */
    const upper = `${polyPath([[0, 0], [W, 0], [W, edgeUp[edgeUp.length - 1][1]]])} L${[...edgeUp]
        .reverse()
        .map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`)
        .join(' L')} Z`;

    /* Lower flap: along the tear, then down the right edge and back along the
       bottom. */
    const lower = `${polyPath(edgeDown)} L${W} ${H} L0 ${H} Z`;

    /**
     * The split. The sheet comes apart along the cut and the two halves leave
     * the frame the way they were parted — the top half up, the bottom half
     * down.
     *
     * `transform-origin` is the *outer* edge of each half, so the small
     * `rotateX` swings the torn edge towards the viewer as it goes: the paper
     * opens outward rather than sliding flat, which is the only thing here
     * that says "sheet" rather than "two rectangles". It is deliberately
     * slight — past about twelve degrees the perspective on a full-viewport
     * element starts to shear the printed scene visibly.
     *
     * Eased so it leaves gently and accelerates away. A symmetric ease makes
     * the halves appear to stop at the edge of the frame; this keeps them
     * moving right out of it.
     */
    const e = Easing.bezier(0.5, 0, 0.35, 1)(clamp01(peel));
    const flap = (dir) => ({
        transform: [
            `translate3d(0, ${dir * e * H * 1.08}px, 0)`,
            `rotateX(${dir * -e * 9}deg)`,
        ].join(' '),
        transformOrigin: dir < 0 ? 'center top' : 'center bottom',
    });

    const sheet = {
        position: 'absolute',
        inset: 0,
        backgroundColor: 'var(--washi)',
        willChange: peel > 0 ? 'transform' : 'auto',
        backfaceVisibility: 'hidden',
    };

    /**
     * The lit curl along the torn edge.
     *
     * A ribbon that follows the edge, not a gradient across the sheet. It was
     * a CSS `linear-gradient` on the flap first, angled to match the cut —
     * but a linear-gradient's stops are measured from a *corner of the box*,
     * so `0px` landed in the corner of the screen and the band swept across
     * the opening instead of hugging the tear. Offsetting the edge's own
     * points inward is the only way to be sure the shading is where the paper
     * actually bends.
     */
    const curlBand = (edge, dir) => {
        const inner = edge.map(([px, py], i) => {
            const [ax, ay] = edge[Math.max(0, i - 1)];
            const [bx, by] = edge[Math.min(edge.length - 1, i + 1)];
            const tx = bx - ax;
            const ty = by - ay;
            const l = Math.hypot(tx, ty) || 1;
            const depth = Math.sin((Math.PI * i) / (edge.length - 1)) ** 0.6 * Math.min(W, H) * 0.075;
            return [px + (ty / l) * depth * dir, py - (tx / l) * depth * dir];
        });
        return `${polyPath(edge)} L${[...inner]
            .reverse()
            .map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`)
            .join(' L')} Z`;
    };

    return (
        <>
            {[-1, 1].map((dir) => (
                <div
                    key={dir}
                    className="washi"
                    style={{
                        ...sheet,
                        clipPath: `path('${dir < 0 ? upper : lower}')`,
                        WebkitClipPath: `path('${dir < 0 ? upper : lower}')`,
                        ...flap(dir),
                    }}
                >
                    {/* The mark, printed on the paper behind everything else.

                        It opens the sequence at full strength and then sits
                        back as a watermark for the rest of it, in the same
                        place and at the same size the whole way through - so
                        the opening beat does not end, it recedes. Being a
                        child of the flap is the whole point: the blade goes
                        through it, and each half carries its own piece of the
                        mark off the screen.

                        First child, so the sun and the hills paint over it. */}
                    {logoOpacity > 0.001 && (
                        <div
                            style={{
                                position: 'absolute',
                                inset: 0,
                                display: 'grid',
                                placeItems: 'center',
                                opacity: logoOpacity,
                                transform: `scale(${logoScale})`,
                            }}
                        >
                            <IntroMark scale={Math.min(W, H) / 900} />
                        </div>
                    )}

                    {/* Printed on the paper, so the cut goes through the
                        picture and not around it. Rendered per flap because
                        each one is clipped separately — it is the same handful
                        of nodes twice, and it is the detail that stops the two
                        halves reading as blank rectangles that happened to be
                        covering something. */}
                    <svg
                        width={W}
                        height={H}
                        viewBox={`0 0 ${W} ${H}`}
                        style={{ position: 'absolute', inset: 0 }}
                        aria-hidden="true"
                    >
                        <Sky layout={layout} progress={sceneProgress} id={`${id}-${dir < 0 ? 'u' : 'l'}`} />

                        <defs>
                            {/* Straight up or straight down from the tear —
                                the shading runs across the fold, not along
                                it, so the gradient axis has to be the cut's
                                normal. */}
                            <linearGradient
                                id={`${id}-curl-${dir < 0 ? 'u' : 'l'}`}
                                gradientUnits="userSpaceOnUse"
                                x1={0} y1={cut.leftY} x2={0} y2={cut.leftY + dir * H * 0.14}
                            >
                                <stop offset="0%" stopColor="oklch(1 0 0)" stopOpacity="0.55" />
                                <stop offset="18%" stopColor="oklch(1 0 0)" stopOpacity="0.1" />
                                <stop offset="55%" stopColor="oklch(0.3 0.02 60)" stopOpacity="0.13" />
                                <stop offset="100%" stopColor="oklch(0.3 0.02 60)" stopOpacity="0" />
                            </linearGradient>
                        </defs>
                        <path
                            d={curlBand(dir < 0 ? edgeUp : edgeDown, dir)}
                            fill={`url(#${id}-curl-${dir < 0 ? 'u' : 'l'})`}
                            opacity={interpolate(clamp01(Math.max(open, peel)), [0, 0.2, 1], [0, 0.9, 1])}
                        />
                    </svg>
                </div>
            ))}
        </>
    );
}
