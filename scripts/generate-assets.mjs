/**
 * Generates the raster brand assets that have to be PNG:
 *   public/apple-touch-icon.png  (180x180)
 *   public/favicon-32.png        (32x32)
 *   public/og-image.png          (1200x630)
 *
 * Social scrapers do not render SVG and iOS ignores an SVG touch icon, so
 * these cannot simply reuse favicon.svg. Everything else on the site stays
 * vector or webp.
 *
 * All three are cut from the real mark — `npm run logo` has to have run
 * first, which is why `npm run assets` chains them in that order. Nothing
 * here redraws the logo: an approximation of a mark is a second mark, and it
 * is the one that ends up in a browser tab and a Slack unfurl.
 *
 * The share card is built on the real hero frame rather than a gradient —
 * this is a travel site, and the photograph is the argument.
 *
 * Run with: npm run assets
 */
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
/**
 * The ground for the OG card.
 *
 * `assets-source/Hero.png` — the storyboard's arrival scene, which is also
 * what the page's own journey section closes on. It replaced a frame cut from
 * the previous hero video: that still went when the footage was replaced, and
 * a card whose background is a frame of a clip that no longer exists is a
 * broken build waiting for the next `npm run assets`.
 */
const STILL = path.join(ROOT, 'assets-source/images/journey-arrival.png');
const MARK = path.join(PUBLIC, 'brand/nomadninja-mark-256.png');
const LOCKUP = path.join(PUBLIC, 'brand/nomadninja-lockup-light-960.webp');

/* Hex mirrors of the oklch tokens in src/index.css — sharp's SVG rasteriser
   (librsvg) has no oklch(), so these are converted once, here. Keep them in
   step with the ramp: these are `--washi`, `--shu-800`, `--shu-600`,
   `--gold-300` and `--gold-200`. */
const BRAND = {
    washi: '#ede5db',
    ink: '#460101',
    shu: '#9b0500',
    gold: '#dac280',
    goldPale: '#ecd7a6',
};

/**
 * The icons. The badge on paper rather than on transparency: an icon with a
 * transparent ground is composited onto whatever the OS feels like — white in
 * one launcher, near-black in another — and the badge's own rim is dark
 * enough to vanish into the second of those.
 */
const icon = async (size) => {
    const inset = Math.round(size * 0.06);
    const badge = await sharp(MARK)
        .resize({ width: size - inset * 2 })
        .toBuffer();

    return sharp({
        create: {
            width: size,
            height: size,
            channels: 4,
            background: BRAND.washi,
        },
    })
        .composite([{ input: badge, gravity: 'centre' }])
        .png({ compressionLevel: 9 })
        .toBuffer();
};

await sharp(await icon(180)).toFile(path.join(PUBLIC, 'apple-touch-icon.png'));
await sharp(await icon(32)).toFile(path.join(PUBLIC, 'favicon-32.png'));

/* ------------------------------------------------------------- share card */

const OG_W = 1200;
const OG_H = 630;

/* The knocked-out lockup, because the card's lower half is a dark scrim.
   Sized off the card rather than a fixed number so the composition survives
   the artwork being re-exported at other proportions. */
const lockup = await sharp(LOCKUP).resize({ width: 380 }).toBuffer();
const lockupMeta = await sharp(lockup).metadata();

/**
 * The scrim and the one line of copy.
 *
 * The rasteriser has no access to the site's webfonts, so this asks for a
 * generic serif and leans on scale rather than the exact brand face. The
 * name is not set in type at all — it arrives as the lockup above, which is
 * the actual artwork.
 */
/* Where the copy column starts, and how wide it is. librsvg does not wrap or
   measure text, so an over-long line silently runs off the card and the only
   place you find out is a Slack unfurl. Every string below is checked against
   TEXT_W by hand; the rule of thumb for this face is
   `chars * (fontSize * 0.6 + letterSpacing)`. */
const TEXT_X = 72 + 380 + 56;
const TEXT_W = OG_W - TEXT_X - 72;

const ogOverlay = `
<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">
  <defs>
    <linearGradient id="scrim" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="${BRAND.ink}" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="${BRAND.ink}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${BRAND.ink}" stop-opacity="0.24"/>
    </linearGradient>
  </defs>
  <rect width="${OG_W}" height="${OG_H}" fill="url(#scrim)"/>
  <text x="${TEXT_X}" y="300" font-family="Georgia, 'Times New Roman', serif" font-size="58"
        fill="${BRAND.washi}">Move quietly.</text>
  <text x="${TEXT_X}" y="368" font-family="Georgia, 'Times New Roman', serif" font-size="58"
        fill="${BRAND.washi}">Arrive early.</text>
  <text x="${TEXT_X}" y="436" font-family="Georgia, 'Times New Roman', serif" font-size="58"
        fill="${BRAND.gold}">Twelve at a time.</text>
  <!-- TEXT_W is ${TEXT_W}px and Georgia at 58 averages ~29px a character, so
       the display lines have room for about 17. "Twelve people, one country."
       is 27 and its full stop fell off the right edge of the card — the same
       way the eyebrow's old "NO CHECKLIST" ending did. Count before adding a
       word: there is no wrapping in an SVG <text>. -->
  <text x="${TEXT_X}" y="520" font-family="Helvetica, Arial, sans-serif" font-size="18"
        letter-spacing="3" fill="${BRAND.goldPale}">JAPAN &#183; TWELVE PEOPLE &#183; ONE LOCAL GUIDE</text>
</svg>`;

await sharp(STILL)
    .resize(OG_W, OG_H, { fit: 'cover', position: 'attention' })
    .composite([
        { input: Buffer.from(ogOverlay) },
        {
            input: lockup,
            left: 72,
            top: Math.round((OG_H - lockupMeta.height) / 2),
        },
    ])
    .png({ quality: 90 })
    .toFile(path.join(PUBLIC, 'og-image.png'));

console.log('assets: apple-touch-icon.png, favicon-32.png, og-image.png');
