import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { clamp01, smooth } from './lib/geom';
import { blendPose } from './lib/ninja';
import { Bamboo, CulmGradient } from './scene/Bamboo';
import { BigStroke, Chips, InkBurst, LeafBurst, SwordArc } from './scene/Ink';
import Ninja from './scene/Ninja';
import Paper from './scene/Paper';
import Tally from './scene/Tally';

/* ==========================================================================
   THE TWELVE BEATS

   `assets-source/Animation.png`, in order. The frame numbers are the
   storyboard's; the values are this composition's, at 60fps.

     1      logo       LOGO    a hold on the mark, on paper
     2      approach   SCENE   sun, hills, ground; the culm grows; he enters
     3-6    the cuts   CUT×3   wind up, lunge, ink, a section thrown clear
     7      the tally  TALLY   the sections lay themselves out as a bar
     8      the strike SLASH   down on a knee, one stroke across the frame
     9      the tear   TEAR    the paper opens along it, onto the Hero
     10-11  the peel   PEEL    both flaps curl and go, to the left
     12     done

   Beats overlap by design — the tear starts before the stroke has finished
   landing, the peel before the tear is fully open — because each one is
   *caused* by the one before it. Cut them apart and the sequence reads as
   eight separate animations played in a row.
   ========================================================================== */

export const BEATS = {
    LOGO: [0, 30],
    SCENE: [22, 56],
    CUT1: [56, 92],
    CUT2: [92, 126],
    CUT3: [126, 162],
    TALLY: [162, 202],
    SLASH: [202, 240],
    TEAR: [236, 278],
    PEEL: [272, 340],
};

export const INTRO_DURATION = 340;
export const INTRO_FPS = 60;
/** The frame the Hero first shows through the tear — what the page waits for. */
export const REVEAL_FRAME = BEATS.TEAR[0];

/** 0 before the beat, 1 after it, eased in between. */
const beat = (frame, [from, to], ease = (t) => t) =>
    ease(clamp01((frame - from) / (to - from)));

/**
 * Where everything sits, for this viewport.
 *
 * Two arrangements, not one scaled arrangement. The storyboard is a wide
 * frame with the figure at the left and the culm at the right, and squeezing
 * that into a phone leaves both of them off the edges. On a portrait viewport
 * the camera comes in, the ground rises, and the two move towards each other.
 */
export function layoutFor(W, H) {
    const portrait = W / H < 0.9;
    const base = portrait
        ? Math.min(Math.max(W / 520, 0.45), 1.15)
        : Math.min(Math.max(Math.min(W / 1280, H / 760), 0.5), 1.3);

    /**
     * The figure and the bamboo are scaled separately, and both well past the
     * scene's own scale.
     *
     * In the storyboard the ninja fills something like two fifths of the frame
     * height. Drawn at the scene's scale he came out at an eighth of it, which
     * turns a detailed silhouette into a stick figure and loses the pose
     * entirely — and the pose is the animation. The bamboo is scaled less than
     * the figure so it stays a stalk beside him rather than a column he is
     * standing in front of.
     */
    const scale = base;
    const figScale = base * (portrait ? 2.6 : 3.0);
    const bambooScale = base * (portrait ? 1.2 : 2.2);

    /**
     * Where the stroke meets each edge, as a fraction of height. Every part of
     * the finale is built from these two numbers — the stroke, the tear, the
     * ninja's run along it, and the two halves that carry it away — so moving
     * the cut moves all four together and they cannot come apart.
     *
     * Level, and across the middle: the sheet splits in half, the top half
     * rises and the bottom half falls. `bow` keeps it from being a ruler; a
     * dead straight edge does not read as a blade through paper, and both
     * halves take the same sag so they stay interlocked while it is closed.
     */
    const cut = {
        leftY: H * 0.5,
        rightY: H * 0.5,
        bow: H * 0.022,
    };
    cut.angle = -(Math.atan2(cut.leftY - cut.rightY, W) * 180) / Math.PI;

    return {
        W,
        H,
        portrait,
        scale,
        figScale,
        bambooScale,
        groundY: H * (portrait ? 0.76 : 0.84),
        culmTopY: H * (portrait ? 0.12 : 0.09),
        ninjaX: W * (portrait ? 0.30 : 0.25),
        culmX: W * (portrait ? 0.72 : 0.70),
        culmX2: W * (portrait ? 0.90 : 0.85),
        sun: {
            x: W * (portrait ? 0.68 : 0.585),
            y: H * (portrait ? 0.30 : 0.36),
            r: Math.min(W, H) * (portrait ? 0.135 : 0.115),
        },
        cut,
    };
}

/**
 * The intro.
 *
 * Rendered by `<Player>` on the site at the viewport's own size, and by the
 * Remotion CLI at 1920x1080 for review — the same component either way, which
 * is the point of building it here rather than as a pile of CSS keyframes.
 */
export default function IntroComposition({ width, height }) {
    const frame = useCurrentFrame();
    const L = layoutFor(width, height);
    const { W, H, scale, figScale, bambooScale, groundY, culmTopY, ninjaX, culmX, culmX2 } = L;

    /* ---------------------------------------------------------- the beats */
    const logo = beat(frame, BEATS.LOGO);
    const scene = beat(frame, BEATS.SCENE, smooth);
    const cuts = [
        beat(frame, BEATS.CUT1),
        beat(frame, BEATS.CUT2),
        beat(frame, BEATS.CUT3),
    ];
    const tally = beat(frame, BEATS.TALLY);

    /**
     * The mark does not leave, it recedes.
     *
     * Full strength for the opening beat, then back to a watermark for the
     * rest of the run. It is drawn inside the two halves of the sheet rather
     * than above them, which is what puts it under the blade.
     *
     * It also settles *larger* as it recedes, and that is geometry rather than
     * taste: at its opening size the whole lockup is about 310px tall and the
     * tear opens to about 306px, so the cut ate the entire mark before the
     * halves had moved and there was nothing left to split. Grown past the
     * opening, the crown of the enso rides up with the top half and the
     * wordmark rides down with the bottom, which is the thing that was asked
     * for. Keep `logoScale` comfortably ahead of `openness * 2` in Paper.
     */
    const logoOpacity = interpolate(logo, [0, 1], [1, 0.12], { extrapolateRight: 'clamp' });
    const logoScale = interpolate(logo, [0, 1], [1, 1.95], { extrapolateRight: 'clamp' });
    const slash = beat(frame, BEATS.SLASH);
    const tear = beat(frame, BEATS.TEAR);
    const peel = beat(frame, BEATS.PEEL);

    /* ------------------------------------------------------ the character */
    /* One timeline for the figure, read as a chain of "which two poses, and
       how far between them". Written out rather than computed so the whole
       performance can be read in one place. */
    const pose = (() => {
        if (peel > 0.2) return { pose: blendPose('dash', 'dash', 0), o: 0 };
        if (tear > 0.05) return { pose: blendPose('dash', 'dash', 0), o: 1 };
        if (slash > 0) {
            /* Gathers out of the stance, then leaves the ground: the cut is
               level and across the middle of the screen, so he has to be up
               there to make it. He kneeled here while the cut was a diagonal
               rising from his feet; against a horizontal one that put the
               stroke a third of a screen above his blade, arriving from
               nowhere. */
            const t = clamp01(slash / 0.34);
            return slash < 0.34
                ? { pose: blendPose('stand', 'windup', smooth(t)), o: 1 }
                : { pose: blendPose('windup', 'dash', smooth(clamp01((slash - 0.34) / 0.32))), o: 1 };
        }
        if (tally > 0) return { pose: blendPose('strike', 'stand', smooth(clamp01(tally / 0.5))), o: 1 };

        /* Each cut is wind-up → lunge → recover. */
        for (let i = 2; i >= 0; i--) {
            const c = cuts[i];
            if (c > 0) {
                if (c < 0.34) return { pose: blendPose('ready', 'windup', smooth(c / 0.34)), o: 1 };
                if (c < 0.52) return { pose: blendPose('windup', 'strike', Easing.out(Easing.cubic)((c - 0.34) / 0.18)), o: 1 };
                return { pose: blendPose('strike', 'ready', smooth(clamp01((c - 0.72) / 0.28))), o: 1 };
            }
        }
        return { pose: blendPose('ready', 'ready', 0), o: scene };
    })();

    /* He walks in from off the left edge and gains a little ground on each
       strike, so the fight moves towards the bamboo instead of happening on
       the spot. */
    const advance = (cuts[0] + cuts[1] + cuts[2]) / 3;
    const enterX = interpolate(scene, [0, 1], [-W * 0.18, ninjaX], { extrapolateRight: 'clamp' });
    const figX = enterX + advance * W * 0.06;

    /**
     * The finale: he leaves the ground on the strike, and runs the length of
     * the cut as the paper opens along it.
     *
     * One continuous move across two beats rather than a leap and then a
     * separate dash — the rise is driven by `slash` and the run by `tear`, and
     * because the two beats overlap he is already travelling when the paper
     * starts to give.
     */
    const leap = smooth(clamp01((slash - 0.34) / 0.66));
    /* He finishes his run at seven tenths of the tear, not at the end of it.
       Pinned to the whole beat he sat in the middle of the opening at full
       size, occluding the reveal he had just made — the blade should lead the
       cut and be gone by the time there is anything to look at through it. */
    const run = smooth(clamp01(tear / 0.7));
    const figFinaleX = figX + W * 0.14 * leap + W * 0.78 * run;
    const figFinaleY = groundY + (L.cut.leftY - groundY) * leap;
    /* And he is travelling away from the reader as he goes. */
    const figFinaleScale = figScale * (1 - 0.28 * run);

    /* ---------------------------------------------------------- the camera */
    /* The storyboard pushes in for the close cuts and pulls back out for the
       wide one. Applied to the action layer only: the paper does not move,
       because the paper is the screen. */
    const push =
        interpolate(cuts[1], [0, 0.4, 1], [0, 1, 1], { extrapolateRight: 'clamp' }) *
        (1 - clamp01(cuts[2] / 0.5));
    const camScale = 1 + push * 0.34;
    const camX = -push * W * 0.1;
    const camY = -push * H * 0.06;

    /* --------------------------------------------------------- the bamboo */
    const culmSections = 5;
    /* The stalk reaches from the ground to near the top of the frame, as it
       does in every one of the storyboard's cutting frames. */
    const culmH = groundY - culmTopY;
    const secH = culmH / culmSections;

    /* Strike i takes the topmost section still standing. The third takes two
       — the storyboard's sixth frame has both culms opened at once. */
    const culmACuts = {
        4: cuts[0] > 0.5 ? clamp01((cuts[0] - 0.5) / 0.5 + (cuts[1] + cuts[2])) : 0,
        3: cuts[1] > 0.5 ? clamp01((cuts[1] - 0.5) / 0.5 + cuts[2]) : 0,
        2: cuts[2] > 0.5 ? clamp01((cuts[2] - 0.5) / 0.5) : 0,
    };
    const culmBCuts = { 3: cuts[2] > 0.55 ? clamp01((cuts[2] - 0.55) / 0.45) : 0 };

    const cutY = (i) => groundY - (i + 1) * secH;
    const strikeY = [cutY(4), cutY(3), cutY(2)];

    /**
     * The action leaves when the paper starts to come apart, not when it first
     * gives.
     *
     * Keyed to `tear` this faded him out at the exact moment he was supposed
     * to be running the length of the cut: the tear opens, and the figure
     * making it disappears. `peel` is the right trigger — he is on screen for
     * the whole opening and clears the frame under his own power just as the
     * two halves start to leave. */
    const actionOut = 1 - clamp01((peel - 0.04) / 0.3);
    const sceneAlive = 1 - clamp01(tally / 0.35);

    return (
        <AbsoluteFill style={{ perspective: '1800px', pointerEvents: 'none' }}>
            {/* The sheet. Whole until the tear, and carrying the mark, the sun
                and the hills so the cut goes through all three. */}
            <Paper
                layout={L}
                open={tear}
                peel={peel}
                id="nn-intro"
                sceneProgress={scene}
                logoOpacity={logoOpacity}
                logoScale={logoScale}
            />

            {/* Everything that happens *on* the paper. */}
            <AbsoluteFill style={{ opacity: actionOut }}>
                <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                    <defs>
                        <CulmGradient />
                    </defs>

                    <g transform={`translate(${camX} ${camY}) scale(${camScale}) translate(${(1 - camScale) * W * 0.28} ${(1 - camScale) * H * 0.3})`}>
                        {/* --- the standing bamboo */}
                        <g opacity={sceneAlive}>
                            <Bamboo
                                x={culmX} groundY={groundY} scale={bambooScale}
                                height={culmH / bambooScale}
                                sections={culmSections} growth={scene} cuts={culmACuts} seed={3}
                            />
                            <Bamboo
                                x={culmX2} groundY={groundY} scale={bambooScale * 0.72}
                                height={(culmH * 0.86) / (bambooScale * 0.72)}
                                sections={4} growth={clamp01((scene - 0.35) / 0.5)} cuts={culmBCuts} seed={19}
                            />
                        </g>

                        {/* --- the blade's arc, and what it throws off */}
                        {cuts.map((c, i) => {
                            if (c <= 0.3 || c >= 1) return null;
                            const y = strikeY[i];
                            const t = clamp01((c - 0.34) / 0.66);
                            return (
                                <g key={i}>
                                    <SwordArc
                                        from={[figX + 40 * figScale, y + 40 * figScale]}
                                        to={[culmX + 120 * bambooScale, y - 40 * bambooScale]}
                                        bow={70} progress={t} width={13} scale={figScale * 0.5}
                                    />
                                    <InkBurst
                                        x={culmX} y={y} progress={t}
                                        count={30} spread={230} scale={bambooScale * 0.8} seed={i * 31 + 5}
                                    />
                                    <Chips x={culmX} y={y} progress={t} scale={bambooScale * 0.7} seed={i * 17 + 9} />
                                    <LeafBurst
                                        x={culmX} y={y - 20 * bambooScale} progress={t}
                                        scale={bambooScale * 0.9} seed={i * 23 + 3}
                                    />
                                </g>
                            );
                        })}

                        {/* --- the tally: the sections laid out as a bar */}
                        {tally > 0 && (
                            <g opacity={1 - clamp01((slash - 0.15) / 0.3)}>
                                <Tally
                                    x={W * (L.portrait ? 0.1 : 0.16)}
                                    y={groundY - 8 * bambooScale * 0.8}
                                    width={W * (L.portrait ? 0.66 : 0.56)}
                                    sections={culmSections}
                                    progress={tally}
                                    scale={bambooScale * 0.8}
                                    from={[4, 3, 2, 1, 0].map((i) => [culmX, cutY(i)])}
                                />
                            </g>
                        )}

                        {/* --- the final stroke */}
                        {slash > 0.3 && (
                            <g opacity={1 - clamp01((tear - 0.05) / 0.4)}>
                                {/* Level with the cut, and run out past both
                                    edges so the stroke arrives from off-screen
                                    and leaves the same way — a mark that
                                    starts and stops inside the frame reads as
                                    a shape, not as a blade passing through. */}
                                <BigStroke
                                    from={[-W * 0.06, L.cut.leftY]}
                                    to={[W * 1.06, L.cut.rightY]}
                                    bow={-L.cut.bow}
                                    progress={clamp01((slash - 0.3) / 0.7)}
                                    width={Math.min(W, H) * 0.019}
                                />
                            </g>
                        )}

                        {/* --- the figure */}
                        {pose.o > 0 && (
                            <Ninja
                                pose={pose.pose}
                                x={
                                    tally > 0.35 && slash < 0.2
                                        ? W * (L.portrait ? 0.1 : 0.16) + W * (L.portrait ? 0.66 : 0.56) * 0.86
                                        : figFinaleX
                                }
                                y={
                                    tally > 0.35 && slash < 0.2
                                        ? groundY - 8 * bambooScale * 0.8 - 14 * bambooScale * 0.8
                                        : figFinaleY
                                }
                                scale={
                                    tally > 0.35 && slash < 0.2
                                        ? figScale * 0.3
                                        : figFinaleScale
                                }
                                frame={frame}
                                /* Airborne from the strike onward: a scuff
                                   under a foot that is nowhere near the ground
                                   is worse than no scuff. */
                                dust={slash < 0.34}
                                opacity={pose.o}
                            />
                        )}
                    </g>
                </svg>
            </AbsoluteFill>

        </AbsoluteFill>
    );
}
