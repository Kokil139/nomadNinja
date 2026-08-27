# NomadNinja — file map

What every source file is for, and which picture or clip ends up in which one.

Companion to `CLAUDE.md`, which covers *why* things are built the way they
are. This one is the index: use it to find the file that owns a thing.

Two rules that explain most of the layout below:

- **No component names an asset directly if the content model can.** Copy and
  asset references live in `src/lib/site.js`; components read from it. The
  exceptions are noted in the tables and each has a reason.
- **Nothing in `assets-source/` ever reaches the browser.** The build reads it
  and writes `public/media`, `public/video` and `public/brand`. Sources are
  84 MB; the site ships 8.9 MB.

---

## 1. Components

### Page shell

| File | Purpose |
|---|---|
| `src/App.jsx` | Mounts the page. Owns the intro → Hero hand-off (`introDone`) and holds `BelowTheFold` back until the Hero has had the main thread. |
| `src/main.jsx` | React entry. |
| `src/components/Navbar.jsx` | Fixed header. Frosts past 80px of scroll, carries its own scrim over the hero, and owns the mobile drawer. |
| `src/components/BelowTheFold.jsx` | The section order, in one place. Lazily loaded as a single chunk. |
| `src/components/Footer.jsx` | Crimson closing band with the stencil watermark. |

### The intro

| File | Purpose |
|---|---|
| `src/components/Preloader.jsx` | The shell around the intro: whether it runs (once per session, never under reduced motion), the opening beat, the lazy player, the hand-off, and the escape hatches (`?intro=1`, `replayIntro()`, fast-forward on input). |
| `src/components/IntroMark.jsx` | The storyboard's first frame — badge, wordmark, rule. **Deliberately free of any Remotion import**; see `CLAUDE.md`. |
| `src/components/IntroPlayer.jsx` | The lazy `@remotion/player` wrapper. The whole ~92 kB Remotion chunk hangs off this one dynamic import. |
| `src/remotion/IntroComposition.jsx` | The twelve beats and the per-viewport layout. |
| `src/remotion/Root.jsx`, `index.js` | Registration for the Remotion CLI only — the site never loads these. |
| `src/remotion/studio.css` | The design tokens again, for Studio and `remotion render`, which have no `src/index.css`. |
| `src/remotion/lib/geom.js` | `taperedPath`, `tornEdge`, seeded `rand`. All pure — Remotion renders frames out of order. |
| `src/remotion/lib/ninja.js` | The figure: joint poses, blending, and the drawing. |
| `src/remotion/scene/Sky.jsx` | Sun, ink-wash range, ground stroke; `LeafSprig` and `Grass`. |
| `src/remotion/scene/Bamboo.jsx` | A standing culm and the sections the blade takes off it. |
| `src/remotion/scene/Ink.jsx` | `InkBurst`, `SwordArc`, `BigStroke`, `Chips`, `LeafBurst`. |
| `src/remotion/scene/Ninja.jsx` | Places the figure on the stage. |
| `src/remotion/scene/Tally.jsx` | Frame 7 — the cut sections laid out as a bar. |
| `src/remotion/scene/Paper.jsx` | The washi sheet, the torn edge, and the split. Carries the logo and the printed scene so the cut goes through them. |

### Sections, in page order

| File | Section | Anchor |
|---|---|---|
| `src/components/Hero.jsx` | Full-bleed hero video, headline, two teaser cards | `#top` |
| `src/components/Journey.jsx` | **The story.** Eight clips, one per chapter, on a sticky stage. Exports `JourneyArrival`, the full-bleed band that closes it | `#journey` |
| `src/components/Manifesto.jsx` | "The Code" — the three-line manifesto and three plates | `#code` |
| `src/components/Destinations.jsx` | The eight-card place grid | `#places` |
| `src/components/Marquee.jsx` | The velocity-driven ticker inside `Destinations` (not a section of its own) | — |
| `src/components/Routes.jsx` | The numbered route index with the cursor-following preview | `#routes` |
| `src/components/Cutout.jsx` | Crimson band: the `VANISH` type cutout and the stats | — |
| `src/components/Voices.jsx` | Two pull quotes | — |
| `src/components/Faq.jsx` | The accordion. Its copy is also the source for the FAQ JSON-LD | `#questions` |
| `src/components/Contact.jsx` | The enquiry form (composes a `mailto:`, no backend) | `#contact` |

### Shared parts

| File | Purpose |
|---|---|
| `src/components/SectionLabel.jsx` | The numeral + label + kanji every band opens on. `tone="crimson"` for the bands. |
| `src/components/motion/Photo.jsx` | **The only way to put an image on the page.** srcSet, reserved aspect box, blur-up from the LQIP, optional parallax. |
| `src/components/motion/Reveal.jsx` | Scroll entrance. Renders the final state under reduced motion. |
| `src/components/motion/WordReveal.jsx` | Word-by-word scroll-linked reveal (the manifesto). |
| `src/components/motion/TiltCard.jsx` | Pointer tilt + glare for the place cards. |
| `src/components/motion/Magnetic.jsx` | Buttons that lean toward the cursor. |
| `src/components/motion/CountUp.jsx` | The stat figures. |
| `src/components/motion/ScrollProgress.jsx` | The gold → vermilion → crimson bar at the top of the viewport. |
| `src/components/motion/useScrollVelocityFactor.js` | Scroll velocity, for the marquee. |

### Data and generated modules

| File | Purpose |
|---|---|
| `src/lib/site.js` | **All copy and asset references.** `BRAND`, `NAV`, `CTA`, `NUMERALS`, `JOURNEY`, `DESTINATIONS`, `ROUTES`, `STATS`, `VOICES`, `FAQS`, `MANIFESTO`. |
| `src/lib/media-manifest.js` | GENERATED by `generate-media.mjs`. Intrinsic size, available widths, and a 20px LQIP per image. |
| `src/lib/video-manifest.js` | GENERATED by `generate-video.mjs`. Encoded size and duration per clip, plus `videoSrc` / `videoPoster` / `videoRatio`. |
| `src/lib/brand-logo.js` | GENERATED by `generate-logo.mjs`. Intrinsic sizes of the logo cuts. |
| `src/lib/motion.js` | Shared springs and viewport config. |
| `src/lib/utils.js` | `cn()`, `clamp01()`. |
| `src/lib/use-media-query.js` | `useMediaQuery()`, `COARSE_POINTER`. |
| `src/index.css` | The design system: tokens, `@theme inline`, `@utility`, the compositing budget. |

### Build scripts

| File | Reads | Writes |
|---|---|---|
| `scripts/generate-media.mjs` | `assets-source/images/*` | `public/media/<name>-{480,960,1600}.webp` + `src/lib/media-manifest.js` |
| `scripts/generate-video.mjs` | `assets-source/hero2.mp4`, `assets-source/videos/*` | `public/video/*.mp4`, `public/media/*-poster.webp` + `src/lib/video-manifest.js` |
| `scripts/generate-logo.mjs` | `assets-source/nomadninja-logo.png` | `public/brand/*`, `public/favicon.svg` + `src/lib/brand-logo.js` |
| `scripts/generate-assets.mjs` | `public/brand`, `assets-source/images/hero-still.jpg` | `og-image.png`, `apple-touch-icon.png`, `favicon-32.png` |
| `scripts/generate-faq-schema.mjs` | `FAQS` in `src/lib/site.js` | the FAQPage JSON-LD block in `index.html` |

---

## 2. Video → where it is used

Sources are 47 MB across nine files; the site ships **4.2 MB**. Every clip has
a matching `-poster.webp` written by the same pass, which is that clip's own
first frame.

| Source | Encoded | Poster | Used by | As |
|---|---|---|---|---|
| `assets-source/hero2.mp4` | `public/video/hero.mp4` (1280×718, 1.5 MB) | `hero-poster.webp` | `Hero.jsx` | The full-bleed hero loop, and the reduced-motion still |
| `assets-source/videos/Coffee.mp4` | `video/coffee.mp4` | `coffee-poster.webp` | `Journey.jsx` via `JOURNEY[0]` | 序 **Before** |
| `assets-source/videos/bus.mp4` | `video/bus.mp4` | `bus-poster.webp` | `JOURNEY[1]` | 発 **The 05:40** |
| `assets-source/videos/Train.mp4` | `video/train.mp4` | `train-poster.webp` | `JOURNEY[2]` | 海 **The coast line** |
| `assets-source/videos/bus2.mp4` | `video/bus2.mp4` | `bus2-poster.webp` | `JOURNEY[3]` | 田 **The village** |
| `assets-source/videos/ship.mp4` | `video/ship.mp4` | `ship-poster.webp` | `JOURNEY[4]` | 渡 **The crossing** |
| `assets-source/videos/bus3.mp4` | `video/bus3.mp4` | `bus3-poster.webp` | `JOURNEY[5]` | 迴 **The detour** |
| `assets-source/videos/bicycle.mp4` | `video/bicycle.mp4` | `bicycle-poster.webp` | `JOURNEY[6]` | 路 **The last mile** |
| `assets-source/videos/sunflower.mp4` | `video/sunflower.mp4` | `sunflower-poster.webp` | `JOURNEY[7]` | 返 **What you keep** |

**`assets-source/hero.mp4` is not shipped.** It arrived alongside `hero2.mp4`
and either could have been the hero, but it is a 3.5-second *montage*: it cuts
between two shots and the frame on the cut is a motion-blurred smear. Behind a
headline, on loop, that reads as a glitch every three and a half seconds.
`hero2.mp4` is one continuous twelve-second drift past a torii — and the gate
is the brand's own crimson. To swap them, change `SRC_HERO` in
`scripts/generate-video.mjs` (and drop the `CROP` entry, which exists only to
strip `hero2`'s letterbox).

---

## 3. Images → where they are used

Referenced through `src/lib/site.js` unless the table says otherwise. Every
name is a key in `src/lib/media-manifest.js`; `<Photo name="…">` resolves the
rest.

### Places — `DESTINATIONS`, drawn by `Destinations.jsx` and `Marquee.jsx`

| Image | Place |
|---|---|
| `lake-island` | Kamikōchi 上高地 |
| `stone-steps` | Shirakawa-gō 白川郷 |
| `green-hill` | Yakushima 屋久島 |
| `pine-beach` | Naoshima 直島 |
| `cloud-shop` | Kyoto 京都 |
| `harbour-houses` | Kanazawa 金沢 |
| `house-red-sun` | Hakone 箱根 |
| `rapeseed-road` | Biei 美瑛 |

The marquee scrolls these same eight, deliberately — it is a heading for the
grid below it, not decoration.

### Routes — `ROUTES`, drawn by `Routes.jsx` (hover preview) and `Contact.jsx` (the select)

| Image | Route |
|---|---|
| `field-road` | The Old Road 熊野古道 |
| `misty-peak` | The Spine 北アルプス |
| `coast-road` | Snow Country 雪国 |
| `sail-cove` | The Inland Sea 瀬戸内 |
| `coast-lookout` | The Vine Bridges 祖谷 |
| `lotus-sky` | The Cedar Island 屋久島 |

### Named directly in a component

| Image | File | Why it is not in `site.js` |
|---|---|---|
| `cafe-sakura`, `ramen`, `steamed-buns` | `Manifesto.jsx` | Three plates that are a composition, not a list — their sizes, ratios and parallax rates all differ and are part of the layout |
| `koi-pond` | `Cutout.jsx` (`FILL`) | The image the `VANISH` letterforms are cut from. It is also `assets-source/colour.png`, the reference the whole palette was sampled from |
| `set-meal` | `Contact.jsx` | The single plate beside the form |
| `journey-arrival` | `Journey.jsx` (`JourneyArrival`) | From `assets-source/Hero.png` — the storyboard's twelfth frame, the scene the intro's paper is torn away to reveal |
| `nomadninja-mark-*` | `Navbar.jsx`, `IntroMark.jsx` | Comes from the logo pipeline, not the photography one |
| `nomadninja-lockup-light-*` | `Footer.jsx` | The flat stencil watermark |

### Encoded but not placed

Ten sources are in `assets-source/images` and therefore encoded and shipped
(~0.8 MB), but nothing renders them:

`breakfast-plate`, `eggs-on-toast`, `flower-market`, `grilled-corn`,
`grilled-squid`, `island-alley`, `pancakes`, `patisserie`, `sushi-platter`,
`yakitori`

They are mostly food, and there is a good section waiting to be written around
them. Until there is: either place them, or move them out of
`assets-source/images` and re-run `npm run media` — the pipeline encodes
everything it finds, and `public/` is copied verbatim into `dist/`.

Note `island-alley` is a Cycladic street and does not belong on a site about
Japan at all.

### Design references — read by humans and by one script, never shipped

| File | What it settles |
|---|---|
| `assets-source/nomadninja-logo.png` | The mark. Read by `generate-logo.mjs` |
| `assets-source/colour.png` | The palette — a koi on a crimson field. Every token in `src/index.css` was sampled from it |
| `assets-source/Animation.png` | The intro's twelve-frame storyboard |
| `assets-source/Hero.png` | The arrival scene. Copied into `images/journey-arrival.png` so the media pipeline picks it up |
| `assets-source/hero.mp4` | The unused hero montage — see above |

---

## 4. What ships

| | Size | |
|---|---|---|
| `dist/video` | 4.2 MB | 9 clips, from 47 MB of source |
| `dist/media` | 3.3 MB | 30 images × up to 3 widths, plus 9 posters |
| `dist/assets` | 0.9 MB | JS, CSS, fonts |
| `dist/brand` | 0.3 MB | Logo cuts and icons |
| **Total** | **8.9 MB** | |

JS: **121 kB gzipped** entry, plus a **92 kB** Remotion chunk that is fetched
only during the intro — never on a repeat visit, and never under reduced
motion.

---

## 5. Commands

```
npm run dev            # vite dev server
npm run build          # prebuild (media + logo + video + faq schema) then vite build

npm run media          # re-encode public/media from assets-source/images
npm run video          # re-encode public/video from assets-source (real time — see CLAUDE.md)
npm run logo           # re-cut public/brand + favicon.svg
npm run assets         # all of the above plus og-image and icons

npm run intro:studio   # open the intro in Remotion Studio and scrub it
npm run intro:render   # render the intro to out/intro.mp4
```

`/?intro=1` forces the intro past its once-per-session gate;
`replayIntro()` (exported from `Preloader.jsx`) restarts it from anywhere.

Every pipeline skips files whose outputs are newer than their source, so a
rebuild is free. Delete the output to force a re-encode.
