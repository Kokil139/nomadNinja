/**
 * Brand mark pipeline.
 *
 * The NomadNinja logo arrives as one 1254px PNG on a flat white ground: the
 * badge, the wordmark under it, and the "TRAVEL. EXPLORE. CONQUER." rule under
 * that. The site needs three different things out of that one file, and none
 * of them is the file itself:
 *
 *   - the badge on its own, for the header and the icons,
 *   - the whole lockup with a real alpha channel, for light grounds,
 *   - the same lockup knocked out to a flat paper stencil, for the footer
 *     watermark, where the band is deep crimson and every stroke of the
 *     artwork is near-black ink.
 *
 * All three are cut from the original artwork. Nothing here redraws it.
 *
 * ## Getting the white out
 *
 * Thresholding on "is this pixel bright" would punch holes in the sun
 * (#fcedd0) and the highlight sliver inside the badge. The background is
 * instead found the way it is actually defined — the white region connected
 * to the border — with a flood fill, so anything enclosed by the artwork
 * stays opaque however pale it is.
 *
 * Edge pixels are the other half of the problem. The artwork was flattened
 * onto white, so its antialiased fringe is a blend *towards* white; kept as
 * is, every letterform would carry a white halo on the black curtain. Those
 * pixels are treated as premultiplied against white and un-premultiplied,
 * which is what turns the halo back into partial alpha.
 *
 * Run with `npm run logo`. Outputs are committed, and the script exits
 * quietly when the source is absent — `assets-source/` is gitignored, same
 * arrangement as the photography in generate-media.mjs.
 */
import sharp from 'sharp';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const SRC = 'assets-source/nomadninja-logo.png';
const OUT = 'public/brand';
const MODULE = 'src/lib/brand-logo.js';

/** Mirrors `--paper` in src/index.css. The knockout has to land on a site
    colour, not on #fff — nothing else on this site is pure white. */
const PAPER = [244, 236, 224];

/**
 * How far from the artwork's own ground colour a pixel may sit and still be
 * background, if it is also connected to the border.
 *
 * A *tolerance*, not a brightness cutoff. The previous artwork was flattened
 * onto near-white and this was written as `>= 246 in every channel`; the
 * current one is printed on a textured washi ground that runs 229-243, so
 * nothing on the border qualified, the flood fill never started, every pixel
 * came out opaque, and the tier-splitting step then failed with `no gap found
 * between the badge and the wordmark` — which reads like a problem with the
 * layout of the artwork rather than with the colour of its paper.
 *
 * 26 is comfortably wider than the grain (about ±7 per channel) and far
 * narrower than the gap to the palest thing inside the mark.
 */
const GROUND_TOLERANCE = 26;

/** Where the fringe starts, as a distance from the ground: pixels closer than
    this to the paper are un-premultiplied, everything further keeps its exact
    authored colour. */
const FRINGE_DISTANCE = 34;

/** Chroma below which a pixel counts as the wordmark's ink rather than the
    brand red. `NOMAD` and the rule run under 6; `NINJA` and the sun disc run
    well past 100. */
const NEUTRAL = 30;

/**
 * Only what the page actually asks for. `public/` is copied verbatim into
 * `dist/`, so an unused width is shipped bytes — the same rule the photography
 * pipeline follows.
 *
 * `mark` tops out at 256: it renders into a 36px slot, so even a 4x display
 * resolves to 144. `lockup-light` tops out at 960: the intro curtain asks for
 * 352px (704 at 2x) and the footer watermark for 640px, and offering a 1440
 * to a decoration sitting at 0.16 opacity cost 169kB for a sharpness nobody
 * can see. The straight `lockup` is cut but not emitted — nothing on a light
 * ground uses it today, and the header sets the name in type beside the badge.
 */
const widths = {
    mark: [128, 256],
    /* The straight lockup is cut but not emitted. It was briefly, on the
       assumption the intro would open on the artwork; the intro draws its own
       scene instead, so nothing on the site asks for it and the two files were
       574kB of shipped bytes with no consumer. Give it widths again the moment
       something on a light ground actually renders it. */
    lockup: [],
    'lockup-light': [480, 960],
};

/**
 * Encoder settings per cut, because the two have completely different jobs.
 *
 * `mark` is the header logo at a hard edge and gets the good settings.
 * `lockup-light` is a flat single-colour stencil behind the footer's type at
 * 0.16 opacity — there is no colour detail in it to preserve, and its weight
 * is almost entirely the alpha channel carrying the brush texture. Dropping
 * both roughly halves it for a difference nobody can see at that opacity.
 */
const encode = {
    mark: { quality: 92, alphaQuality: 100 },
    lockup: { quality: 92, alphaQuality: 100 },
    'lockup-light': { quality: 70, alphaQuality: 86 },
};

if (!existsSync(SRC)) {
    console.log(`logo: ${SRC} not present — using the committed ${OUT} and manifest`);
    process.exit(0);
}

await fs.mkdir(OUT, { recursive: true });

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H, channels: C } = info;

/* ---------------------------------------------------------------- alpha */

/**
 * The ground, read off the artwork rather than assumed.
 *
 * The median of the border ring, per channel: a median rather than a mean so
 * that artwork bleeding to an edge cannot drag it, and the border rather than
 * a single corner so paper grain averages out.
 */
const border = [[], [], []];
const pushBorder = (x, y) => {
    const i = (y * W + x) * C;
    border[0].push(data[i]); border[1].push(data[i + 1]); border[2].push(data[i + 2]);
};
for (let x = 0; x < W; x++) { pushBorder(x, 0); pushBorder(x, H - 1); }
for (let y = 0; y < H; y++) { pushBorder(0, y); pushBorder(W - 1, y); }
const GROUND = border.map((ch) => {
    ch.sort((a, b) => a - b);
    return ch[ch.length >> 1];
});

/** Euclidean distance from the ground colour, in RGB. */
const fromGround = (i) =>
    Math.hypot(data[i] - GROUND[0], data[i + 1] - GROUND[1], data[i + 2] - GROUND[2]);

/* Flood fill the background in from every border pixel. An explicit stack
   rather than recursion: this is 1.5M pixels and V8's call stack is not. */
const isBg = new Uint8Array(W * H);
const stack = [];

const consider = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const p = y * W + x;
    if (isBg[p]) return;
    if (fromGround(p * C) > GROUND_TOLERANCE) return;
    isBg[p] = 1;
    stack.push(x, y);
};

for (let x = 0; x < W; x++) { consider(x, 0); consider(x, H - 1); }
for (let y = 0; y < H; y++) { consider(0, y); consider(W - 1, y); }

while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    consider(x + 1, y);
    consider(x - 1, y);
    consider(x, y + 1);
    consider(x, y - 1);
}

const rgba = Buffer.alloc(W * H * 4);

for (let p = 0; p < W * H; p++) {
    const i = p * C;
    const o = p * 4;

    if (isBg[p]) continue; // left at 0,0,0,0

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const distance = fromGround(i);

    if (distance >= FRINGE_DISTANCE) {
        rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
        continue;
    }

    /* Fringe: solve `authored * a + ground * (1 - a) = observed` for a, then
       recover the authored colour from it. Against the *ground*, not against
       white — the artwork was flattened onto its paper, so its antialiased
       edge is a blend towards that paper, and un-premultiplying against white
       would leave every letterform wearing a halo the colour of the
       difference between the two. */
    const a = Math.round((distance / FRINGE_DISTANCE) * 255);
    if (a === 0) continue;

    const un = (c, ground) =>
        Math.max(0, Math.min(255, Math.round(((c - ground) * 255) / a + ground)));
    rgba[o] = un(r, GROUND[0]);
    rgba[o + 1] = un(g, GROUND[1]);
    rgba[o + 2] = un(b, GROUND[2]);
    rgba[o + 3] = a;
}

/* --------------------------------------------- badge / wordmark / tagline */

/* The artwork is three stacked tiers — badge, wordmark, and the
   `TRAVEL. EXPLORE. CONQUER.` rule — divided by their own empty rows. Both
   divisions are read off those rows rather than off measured y values, so
   they survive the artwork being re-exported at another size. */
/**
 * A row is empty when it holds no *substantial* ink.
 *
 * Not "no pixel above alpha 8": the artwork is printed on textured paper, and
 * grain a shade off the median ground survives the flood fill as a scatter of
 * pixels at single-digit alpha. Under that test almost no row is empty, the
 * few that are fall either side of a stray speck in the margin, and the
 * widest-run heuristic below then splits the badge off in the middle of the
 * tagline.
 *
 * Two thresholds instead: a pixel counts as ink at alpha 64, and a row counts
 * as occupied at 0.2% of the width of them. Measured on the current artwork
 * that is the difference between five candidate gaps (two of them margin
 * specks) and exactly the two real ones.
 */
const INK_ALPHA = 64;
const ROW_INK = Math.max(2, Math.round(W * 0.002));

const rowEmpty = new Uint8Array(H);
for (let y = 0; y < H; y++) {
    let ink = 0;
    for (let x = 0; x < W; x++) {
        if (rgba[(y * W + x) * 4 + 3] > INK_ALPHA && ++ink > ROW_INK) break;
    }
    rowEmpty[y] = ink > ROW_INK ? 0 : 1;
}

const firstRow = rowEmpty.indexOf(0);
let lastRow = H - 1;
while (lastRow > 0 && rowEmpty[lastRow]) lastRow--;
/* What `trim()` will leave behind, so a band's position can be expressed as a
   fraction of the *trimmed* image — the only height a component ever sees. */
const contentH = lastRow - firstRow + 1;

/** Every run of empty rows enclosed by artwork, in order. */
const gaps = [];
let runStart = null;
for (let y = firstRow; y <= lastRow + 1; y++) {
    if (y <= lastRow && rowEmpty[y]) {
        if (runStart === null) runStart = y;
    } else if (runStart !== null) {
        gaps.push({ start: runStart, end: y - 1, len: y - runStart });
        runStart = null;
    }
}

/**
 * The tiers run badge, wordmark, rule, top to bottom, so the divisions are
 * the *first* and *last* real gaps — not the widest.
 *
 * Widest was the previous rule, and it held only while the badge towered over
 * everything under it. On the current artwork the two gaps are 35 and 36 rows,
 * so widest picked the tagline's and cut the mark below the wordmark. Order is
 * the thing that is actually guaranteed by the layout; relative size is not.
 *
 * `MIN_GAP` keeps a one- or two-row break inside a tier — the sort of thing an
 * antialiased crown or the bar of a letterform can leave — from counting as a
 * division. Both real gaps are over 3% of the content height.
 */
const MIN_GAP = Math.max(4, Math.round(contentH * 0.01));
const divisions = gaps.filter((g) => g.len >= MIN_GAP);
if (!divisions.length) {
    throw new Error(
        `logo: no gap found between the badge and the wordmark ` +
        `(content rows ${firstRow}-${lastRow}, ${gaps.length} candidate gaps, ` +
        `none at least ${MIN_GAP} rows)`,
    );
}
const split = divisions[0];
const splitY = Math.round((split.start + split.end) / 2);

/**
 * The last gap below the wordmark: the tagline rule sits under it.
 *
 * The intro curtain sets that line in type and animates it, so it must not
 * also be sitting inside the mark forty pixels above — the same words twice,
 * at two sizes, reads as a mistake. Rather than emit a second ladder of files
 * for what is only a crop, the position is published as a fraction and
 * <Preloader> clips to it in CSS; the curtain and the footer watermark then
 * go on sharing a single download.
 *
 * If the artwork is ever re-exported without the rule there is no such gap,
 * and 1 means "nothing to clip".
 */
const tagGap = divisions.filter((g) => g.start > splitY).pop();
const taglineTop = tagGap
    ? (((tagGap.start + tagGap.end) / 2) - firstRow) / contentH
    : 1;

/**
 * The knockout: every inked pixel recoloured to paper, alpha untouched.
 *
 * A flat stencil, not a partial recolour. `lockup-light` has exactly one
 * consumer — the footer watermark, which now sits on the deepest crimson band
 * — and the artwork is ink on paper: the enso, the ninja, Fuji and `NOMAD`
 * are all near-black, so on that ground the straight lockup is a dark shape on
 * a dark surface at 0.16 opacity, which is to say nothing at all.
 *
 * The previous rule recoloured only the neutral pixels *below* the badge,
 * because the old artwork's badge was a silhouette against a sunset and
 * inverting it destroyed the picture. This one is a brush drawing, and a brush
 * drawing knocked out to a single colour is still a brush drawing.
 *
 * `NEUTRAL` is kept for the log line below and for anyone reinstating a
 * two-tone knockout; nothing here reads it any more.
 */
const knocked = Buffer.from(rgba);
for (let p = 0; p < W * H; p++) {
    const o = p * 4;
    if (!knocked[o + 3]) continue;
    knocked[o] = PAPER[0]; knocked[o + 1] = PAPER[1]; knocked[o + 2] = PAPER[2];
}

/* ----------------------------------------------------------------- emit */

const raw = { raw: { width: W, height: H, channels: 4 } };

/* Each cut is flattened to a PNG before it is trimmed: `extract` and `trim`
   are both crops, and sharp will not resolve two of them in one pipeline. */
const sources = {
    mark: await sharp(rgba, raw)
        .extract({ left: 0, top: 0, width: W, height: splitY })
        .png()
        .toBuffer(),
    lockup: await sharp(rgba, raw).png().toBuffer(),
    'lockup-light': await sharp(knocked, raw).png().toBuffer(),
};

const manifest = {};
const trims = {};

for (const [name, image] of Object.entries(sources)) {
    /* Trim before measuring: the artwork is padded inside a square canvas, and
       a mark that carries its own margin cannot be aligned against anything. */
    const trimmed = await sharp(image).trim({ threshold: 1 }).png().toBuffer();
    trims[name] = trimmed;

    /* A cut with no emitted widths is still cut — `mark` feeds the icons from
       `trims` — but it must not reach the manifest, or `logoSrc()` hands a
       component a `/brand/nomadninja-lockup-undefined.webp`. */
    if (!widths[name].length) continue;

    const meta = await sharp(trimmed).metadata();
    manifest[name] = { width: meta.width, height: meta.height, widths: widths[name] };
    /* Only the full lockup carries the rule; `mark` is cut above it. */
    if (name.startsWith('lockup')) manifest[name].taglineTop = Number(taglineTop.toFixed(4));

    for (const w of widths[name]) {
        await sharp(trimmed)
            .resize({ width: w })
            .webp(encode[name])
            .toFile(path.join(OUT, `nomadninja-${name}-${w}.webp`));
    }
}

/* A PNG of the badge as well as the webp ladder. This is the `logo` the
   Organization JSON-LD in index.html points at, and structured-data consumers
   are the one audience that still cannot be assumed to decode webp. */
await sharp(trims.mark)
    .resize({ width: 256 })
    /* Palette, for the same reason the favicon is: flat artwork loses nothing
       to 128 colours, and 24-bit at this size is 313kB for a file only
       structured-data consumers ever fetch. Schema.org wants at least 112px. */
    .png({ palette: true, colours: 128, compressionLevel: 9 })
    .toFile(path.join(OUT, 'nomadninja-mark-256.png'));

/* The favicon. An SVG wrapper around the badge rather than a redrawn glyph:
   at 16px the ninja is a dark blot on a sunset disc either way, and a traced
   approximation would be a second, subtly wrong mark to keep in sync. */
const favicon = await sharp(trims.mark)
    .resize({ width: 128 })
    /* Palette, because the whole file is inlined into favicon.svg as base64
       and a 24-bit badge lands at 80kB — larger than the JS bundle asks for
       to draw a 16px square. Flat artwork loses nothing to 128 colours. */
    .png({ palette: true, colours: 128, compressionLevel: 9 })
    .toBuffer();

const fav = await sharp(favicon).metadata();
await fs.writeFile(
    'public/favicon.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `viewBox="0 0 ${fav.width} ${fav.height}" role="img" aria-label="NomadNinja">\n` +
    `  <image width="${fav.width}" height="${fav.height}" ` +
    `xlink:href="data:image/png;base64,${favicon.toString('base64')}"/>\n</svg>\n`,
);

await fs.writeFile(
    MODULE,
    `/**\n` +
    ` * GENERATED by scripts/generate-logo.mjs — do not edit.\n` +
    ` *\n` +
    ` * Intrinsic sizes for each emitted cut of the NomadNinja mark, so a\n` +
    ` * component can reserve the right box before the file arrives.\n` +
    ` *\n` +
    ` * \`mark\` is the enso badge alone, for the header and the icons.\n` +
    ` * \`lockup-light\` is the whole artwork knocked out to a flat paper\n` +
    ` * stencil, for the footer watermark on the crimson band. The straight\n` +
    ` * \`lockup\` is cut but not emitted - nothing renders it today.\n` +
    ` */\n` +
    `export const LOGO = ${JSON.stringify(manifest, null, 4)};\n\n` +
    `/** \`srcSet\` for one cut, widest last. */\n` +
    `export function logoSrcSet(name) {\n` +
    `    return LOGO[name].widths\n` +
    `        .map((w) => \`/brand/nomadninja-\${name}-\${w}.webp \${w}w\`)\n` +
    `        .join(', ');\n` +
    `}\n\n` +
    `/** The largest file for one cut — the \`src\` a srcSet falls back to. */\n` +
    `export function logoSrc(name) {\n` +
    `    const widths = LOGO[name].widths;\n` +
    `    return \`/brand/nomadninja-\${name}-\${widths[widths.length - 1]}.webp\`;\n` +
    `}\n\n` +
    `/** \`width / height\`, for an aspect-ratio box that cannot shift. */\n` +
    `export function logoRatio(name) {\n` +
    `    return \`\${LOGO[name].width} / \${LOGO[name].height}\`;\n` +
    `}\n\n` +
    `/**\n` +
    ` * The same ratio with the \`TRAVEL. EXPLORE. CONQUER.\` rule clipped off\n` +
    ` * the bottom. Put it on an \`overflow-hidden\` wrapper around the full\n` +
    ` * bottom. Put it on an \`overflow-hidden\` wrapper around the full image:\n` +
    ` * image: the file itself is unchanged, so it stays the one the footer\n` +
    ` * watermark has already fetched.\n` +
    ` */\n` +
    `export function logoRatioAboveTagline(name) {\n` +
    `    const logo = LOGO[name];\n` +
    `    return \`\${logo.width} / \${Math.round(logo.height * logo.taglineTop)}\`;\n` +
    `}\n`,
);

console.log(
    `logo: split at y=${splitY}, tagline at ${(taglineTop * 100).toFixed(1)}%; ` +
    Object.entries(manifest)
        .map(([k, v]) => `${k} ${v.width}x${v.height} (${v.widths.join('/')})`)
        .join(', ') +
    `; favicon.svg ${(favicon.length / 1024).toFixed(1)}kB`,
);
