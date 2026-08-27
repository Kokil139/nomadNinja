import { lerp, polyPath, quadPoints, rand, rotate, taperedPath } from './geom';

/**
 * The ninja, as an articulated figure rather than a set of drawings.
 *
 * The storyboard shows him in five distinct attitudes — ready, mid-strike,
 * standing on the pole, kneeling after the final cut, and running along the
 * tear. Drawing five silhouettes and swapping between them would pop on every
 * change and give nothing in between; a skeleton with named poses gives the
 * in-betweens for free, which is most of what makes a strike read as a strike
 * rather than as two stills.
 *
 * Poses are joint *positions* in the figure's own frame — origin between the
 * feet, y negative upwards, about 100 units tall — and are interpolated
 * componentwise. That is not IK: a bone can shorten by a few per cent at the
 * midpoint of a blend. At the size this is seen, and at the speed a sword
 * moves, it is invisible, and it avoids an angle solver that would be an
 * order of magnitude more code for a silhouette.
 */

const JOINTS = [
    'hip', 'chest', 'head',
    'shoulderR', 'elbowR', 'handR',
    'shoulderL', 'elbowL', 'handL',
    'hipR', 'kneeR', 'footR',
    'hipL', 'kneeL', 'footL',
];

/** Sword angle is carried with the pose: the blade is part of the attitude. */
export const POSES = {
    /* Frame 2: low, coiled, blade drawn out and held back. */
    ready: {
        hip: [-6, -44], chest: [2, -66], head: [10, -84],
        shoulderR: [8, -68], elbowR: [26, -62], handR: [40, -56],
        shoulderL: [-4, -66], elbowL: [-18, -58], handL: [-26, -46],
        hipR: [-2, -44], kneeR: [22, -26], footR: [34, 0],
        hipL: [-10, -44], kneeL: [-24, -22], footL: [-40, 0],
        blade: 14, lean: 0.35,
    },
    /* Frame 3 / 6: the lunge. Long stance, blade thrown through the cut. */
    strike: {
        hip: [0, -40], chest: [10, -62], head: [20, -80],
        shoulderR: [16, -64], elbowR: [38, -58], handR: [56, -52],
        shoulderL: [4, -62], elbowL: [-8, -52], handL: [-2, -40],
        hipR: [4, -40], kneeR: [34, -24], footR: [52, 0],
        hipL: [-4, -40], kneeL: [-30, -18], footL: [-52, 0],
        blade: -8, lean: 0.9,
    },
    /* The wind-up the lunge comes out of — blade cocked high and back. */
    windup: {
        hip: [-4, -46], chest: [0, -68], head: [6, -86],
        shoulderR: [4, -70], elbowR: [-12, -78], handR: [-26, -86],
        shoulderL: [-8, -68], elbowL: [-20, -60], handL: [-24, -50],
        hipR: [0, -46], kneeR: [18, -26], footR: [28, 0],
        hipL: [-8, -46], kneeL: [-26, -24], footL: [-44, 0],
        blade: 74, lean: -0.4,
    },
    /* Frame 7: upright on the pole, blade at rest. */
    stand: {
        hip: [0, -50], chest: [0, -72], head: [2, -92],
        shoulderR: [7, -74], elbowR: [13, -60], handR: [15, -46],
        shoulderL: [-7, -74], elbowL: [-13, -60], handL: [-15, -46],
        hipR: [4, -50], kneeR: [9, -26], footR: [11, 0],
        hipL: [-4, -50], kneeL: [-9, -26], footL: [-11, 0],
        blade: 62, lean: 0,
    },
    /* Frame 8: down on the back knee, blade run out low along the cut. */
    kneel: {
        hip: [-4, -38], chest: [2, -60], head: [10, -78],
        shoulderR: [8, -62], elbowR: [26, -54], handR: [42, -44],
        shoulderL: [-4, -60], elbowL: [-16, -50], handL: [-10, -38],
        hipR: [0, -38], kneeR: [24, -18], footR: [36, 0],
        hipL: [-8, -38], kneeL: [-22, -2], footL: [-40, -2],
        blade: -18, lean: 0.6,
    },
    /* Frame 9: running the length of the tear. */
    dash: {
        hip: [-2, -46], chest: [8, -66], head: [20, -82],
        shoulderR: [14, -68], elbowR: [34, -64], handR: [52, -60],
        shoulderL: [2, -66], elbowL: [-14, -60], handL: [-24, -68],
        hipR: [2, -46], kneeR: [26, -32], footR: [16, -10],
        hipL: [-6, -46], kneeL: [-26, -38], footL: [-44, -30],
        blade: -26, lean: 1,
    },
};

/** Blend two named poses. `t` is 0 at `a`, 1 at `b`. */
export function blendPose(a, b, t) {
    const A = POSES[a];
    const B = POSES[b];
    const out = {};
    for (const j of JOINTS) {
        out[j] = [lerp(A[j][0], B[j][0], t), lerp(A[j][1], B[j][1], t)];
    }
    out.blade = lerp(A.blade, B.blade, t);
    out.lean = lerp(A.lean, B.lean, t);
    return out;
}

/* ========================================================================
   DRAWING

   The first version bowed each limb into one long curve and drew the head as
   a lozenge. At the size the figure is actually seen - about two fifths of
   the frame height, as the storyboard has it - that reads as a stick figure
   with a lump on top. Everything below is built to survive that scale: two
   segments per limb with a real joint, a hood with a point at the back, tabi
   on the feet, and ribbons thin enough to be cloth.
   ======================================================================== */

/**
 * A limb, as upper and fore segments meeting at a joint.
 *
 * Not one bowed curve through the elbow: a curve has no joint, so an arm bent
 * at ninety degrees comes out as a banana. Two tapered segments overlapped at
 * the joint read as a limb at any angle, and a disc at the joint hides the
 * seam where their normals disagree.
 */
function limb(a, b, c, w0, w1, w2) {
    return [
        taperedPath(
            quadPoints(a, [lerp(a[0], b[0], 0.55), lerp(a[1], b[1], 0.55)], b, 8),
            (t) => lerp(w0, w1, t),
        ),
        taperedPath(
            quadPoints(b, [lerp(b[0], c[0], 0.45), lerp(b[1], c[1], 0.45)], c, 8),
            (t) => lerp(w1, w2, t),
        ),
    ];
}

/** A soft rounded joint, so the two segments of a limb do not show a notch. */
const joint = (p, r) =>
    `M${p[0] - r} ${p[1]} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`;

/** A tabi boot: a wedge along the ground under the ankle. */
function foot(ankle, knee) {
    const dx = ankle[0] - knee[0];
    const dir = Math.abs(dx) < 0.5 ? 1 : Math.sign(dx);
    return polyPath(
        [
            [ankle[0] - dir * 4, ankle[1] - 3.5],
            [ankle[0] + dir * 9, ankle[1] - 1.5],
            [ankle[0] + dir * 10, ankle[1] + 1.5],
            [ankle[0] - dir * 6, ankle[1] + 1.5],
        ],
        true,
    );
}

/**
 * Every path that makes up the figure, back to front.
 *
 * Returned as data rather than JSX so the same description can be measured or
 * reused at another scale - the tally beat stands a third-size copy of him on
 * the finished pole - without the component tree knowing anything about
 * anatomy.
 */
export function ninjaPaths(pose, { frame = 0, ink = 'var(--ink)', accent = 'var(--shu-500)' } = {}) {
    const p = pose;
    const out = [];
    const add = (d, opacity = 1, fill = ink) => out.push({ d, fill, opacity });

    /* --- the sheathed second sword, worn across the back. Drawn first so the
       body sits over it and only the grip and the tip show. */
    /* Short: only the grip over one shoulder and the tip below the far hip
       should clear the robe. Run out to full length it crosses the whole
       silhouette and reads as a spit through the body. */
    const [bx1, by1] = rotate(-20, 3, -34);
    const [bx2, by2] = rotate(18, -3, -34);
    add(
        taperedPath(
            quadPoints(
                [p.chest[0] + bx1, p.chest[1] + by1],
                [p.chest[0], p.chest[1] - 3],
                [p.chest[0] + bx2, p.chest[1] + by2],
                10,
            ),
            (t) => lerp(2.2, 1.1, t),
        ),
        0.85,
    );

    /* --- the far side of the body, a shade back so the figure has depth. */
    for (const d of limb(p.hipL, p.kneeL, p.footL, 7, 5, 3)) add(d, 0.78);
    add(joint(p.kneeL, 4.6), 0.78);
    add(foot(p.footL, p.kneeL), 0.78);
    for (const d of limb(p.shoulderL, p.elbowL, p.handL, 5, 3.8, 2.6)) add(d, 0.78);
    add(joint(p.elbowL, 3.2), 0.78);

    /* --- the robe: a shell from the shoulders to below the hips, its hem
       swung by `lean` so it trails the movement instead of hanging like a
       board. */
    const swing = p.lean * 11;
    add(
        polyPath(
            [
                [p.shoulderL[0] - 3, p.shoulderL[1] - 4],
                [p.chest[0], p.chest[1] - 7],
                [p.shoulderR[0] + 3, p.shoulderR[1] - 4],
                [p.hipR[0] + 10, p.hipR[1] - 3],
                [p.hipR[0] + 11 - swing * 0.3, p.hipR[1] + 16],
                [p.hip[0] - 3 - swing, p.hip[1] + 26],
                [p.hipL[0] - 13 - swing * 0.6, p.hipL[1] + 18],
                [p.hipL[0] - 10, p.hipL[1] - 3],
            ],
            true,
        ),
    );
    /* The obi: the one horizontal in a silhouette that is otherwise all
       diagonals, and the thing that separates torso from skirt. */
    add(
        taperedPath(
            [[p.hip[0] - 12, p.hip[1] - 2], [p.hip[0], p.hip[1]], [p.hip[0] + 12, p.hip[1] - 3]],
            (t) => 3.2 * (0.8 + Math.sin(Math.PI * t) * 0.3),
        ),
    );

    /* --- the near leg */
    for (const d of limb(p.hipR, p.kneeR, p.footR, 8, 5.6, 3.2)) add(d);
    add(joint(p.kneeR, 5));
    add(foot(p.footR, p.kneeR));

    const hx = p.head[0];
    const hy = p.head[1];

    /* --- headband tails, *before* the hood so they pass behind it. Drawn
       after, the red one crossed the mask and the eye slit, which is the one
       place on the figure the reader is looking. */
    for (let i = 0; i < 2; i++) {
        const flutter = Math.sin((frame + i * 13) * 0.19) * 4;
        const reach = 26 + i * 9;
        const tail = quadPoints(
            [hx - 8, hy - 2 + i * 4],
            [hx - reach * 0.55 - p.lean * 8, hy + 1 + i * 3 + flutter],
            [hx - reach - p.lean * 13, hy + 6 + i * 8 + flutter * 0.7],
            18,
        );
        add(
            taperedPath(tail, (t) => lerp(1.15, 0.25, t ** 0.7)),
            i === 0 ? 0.95 : 0.8,
            /* The one spot of colour on the figure, exactly as the storyboard
               has it: everything else is ink. */
            i === 0 ? accent : ink,
        );
    }

    /* --- the hood. A skull with a point drawn back off the crown, which is
       what makes it read as cloth tied round a head rather than as a ball. */
    add(
        `M${hx - 6} ${hy + 8}` +
        ` C${hx - 11} ${hy + 4} ${hx - 11} ${hy - 6} ${hx - 4} ${hy - 10}` +
        ` C${hx + 3} ${hy - 13} ${hx + 10} ${hy - 9} ${hx + 10} ${hy - 2}` +
        ` C${hx + 10} ${hy + 5} ${hx + 5} ${hy + 9} ${hx} ${hy + 9} Z`,
    );
    /* The eye slit. Small, angled and slightly rounded - a rectangle reads as
       a letterbox, and is the first thing that makes a hood look like a
       helmet. */
    add(
        `M${hx + 1.5} ${hy - 3.4} L${hx + 8.4} ${hy - 3}` +
        ` Q ${hx + 9.2} ${hy - 1.9} ${hx + 8.2} ${hy - 1.1} L${hx + 1.6} ${hy - 1.5} Z`,
        0.9,
        'var(--washi)',
    );

    /* --- sword arm and blade, over everything. */
    for (const d of limb(p.shoulderR, p.elbowR, p.handR, 6, 4.4, 3)) add(d);
    add(joint(p.elbowR, 3.6));

    const [gx, gy] = rotate(-11, 0, p.blade);
    const [tx, ty] = rotate(66, -2, p.blade);
    const [mx, my] = rotate(30, -5, p.blade);
    /* The grip, behind the hand. */
    add(
        taperedPath(
            quadPoints(
                [p.handR[0] + gx, p.handR[1] + gy],
                [p.handR[0] + gx * 0.4, p.handR[1] + gy * 0.4],
                [p.handR[0], p.handR[1]],
                6,
            ),
            () => 1.8,
        ),
    );
    /* The blade: a shallow curve, thickest at the hilt, run out to a point. */
    add(
        taperedPath(
            quadPoints(
                [p.handR[0], p.handR[1]],
                [p.handR[0] + mx, p.handR[1] + my],
                [p.handR[0] + tx, p.handR[1] + ty],
                20,
            ),
            (t) => lerp(2.2, 0.3, t ** 0.75),
        ),
    );
    /* Tsuba. Without it the blade reads as a stick growing out of a fist. */
    const [sx, sy] = rotate(4, 0, p.blade);
    const [px1, py1] = rotate(0, -4.5, p.blade);
    add(
        taperedPath(
            [
                [p.handR[0] + sx + px1, p.handR[1] + sy + py1],
                [p.handR[0] + sx, p.handR[1] + sy],
                [p.handR[0] + sx - px1, p.handR[1] + sy - py1],
            ],
            () => 1.9,
        ),
    );

    return out;
}

/**
 * The dry scuff under a planted foot.
 *
 * Broken strokes, not a soft ellipse: the storyboard's ground marks are a
 * brush skipping across the tooth of the paper, and a smooth grey shape under
 * the feet reads as a drop shadow borrowed from a different drawing.
 */
export function footDust(pose, seed = 3) {
    const marks = [];
    for (const ankle of [pose.footR, pose.footL]) {
        for (let i = 0; i < 3; i++) {
            const s = seed + ankle[0] * 0.13 + i * 7.7;
            /* Short and faint. Four long strokes at a fifth opacity each
               overlapped into a soft grey smear under every foot, which read
               as a drop shadow from a different drawing - the opposite of the
               dry broken mark this is meant to be. */
            const w = 4 + rand(s) * 7;
            const x = ankle[0] + (rand(s + 1) - 0.5) * 18;
            const y = ankle[1] + 2 + rand(s + 2) * 1.5;
            marks.push({
                d: `M${x - w} ${y} Q ${x} ${y + 0.8} ${x + w} ${y - 0.3}`,
                w: 0.5 + rand(s + 3) * 0.7,
                o: 0.1 + rand(s + 4) * 0.14,
            });
        }
    }
    return marks;
}
