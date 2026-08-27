import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import Photo from '@/components/motion/Photo';
import Reveal from '@/components/motion/Reveal';
import { inkEnds } from '@/components/motion/InkReveal';
import { srcAtLeast } from '@/lib/media-manifest';
import { useMediaQuery, COARSE_POINTER } from '@/lib/use-media-query';
import SectionLabel from '@/components/SectionLabel';
import { NUMERALS, ROUTES } from '@/lib/site';
import { cn } from '@/lib/utils';

/* ==========================================================================
   THE ROUTE INDEX

   Six rows and one photograph. The photograph used to follow the cursor around
   the viewport, which was a nice trick and the wrong one: it turned a route
   index into a mouse toy, it could not exist at all on a touch screen, and it
   never told you *which* row it belonged to — it belonged to the pointer.

   It belongs to the row now. The card lives in a column beside the list and
   springs vertically to sit level with whichever route is active, so it reads
   as that route's photograph rising off the page next to its name. Arriving,
   it is uncovered by a brush stroke — `inkEnds`, the same seeded edge the
   intro's ink is drawn with, so the two are one piece of art direction rather
   than two.

   Everything activates it, and activation is sticky: the last route you
   touched stays lit rather than the column emptying the moment you leave.

     pointer      hovering a row
     keyboard     tabbing onto one
     scroll       on coarse pointers, the row crossing the middle of the screen

   The column is not rendered below `lg`, on a coarse pointer, or under reduced
   motion; those readers get the photograph inside the row instead. Neither
   arrangement moves anything as it activates, so there is no shift either way.
   ========================================================================== */

/** 20rem column, 4:5 card. Both are needed in JS to centre the card on a row. */
const PREVIEW_H = 400;

/** Paper with mass. Fast enough to keep up with a pointer running the list. */
const TRAVEL = { stiffness: 210, damping: 28, mass: 0.9 };
const POP = { type: 'spring', stiffness: 300, damping: 26, mass: 0.8 };

const INK = inkEnds({ seed: 5, tilt: 15 });

export default function Routes() {
    /* Starts on the first route rather than on nothing: an empty 20rem column
       beside a list is a hole, and the section should look composed before it
       has been touched. */
    const [active, setActive] = useState(0);
    const coarse = useMediaQuery(COARSE_POINTER);
    const reduced = useReducedMotion();
    const floating = !coarse && !reduced;

    const rows = useRef([]);
    const stage = useRef(null);
    const listRef = useRef(null);

    /* Where the card sits, and where the rule beside the list sits. Both are
       MotionValues driven by a spring, so changing row does not re-render the
       list — only `active` is state, and it changes once per row rather than
       once per frame. */
    const y = useMotionValue(0);
    const markY = useMotionValue(0);
    const markH = useMotionValue(1);
    const sy = useSpring(y, TRAVEL);
    const smy = useSpring(markY, TRAVEL);
    /* The rule is a 1px bar scaled to the row's height. Animating `height`
       would lay the list out again on every step of the spring; `scaleY` is
       composited. */
    const smh = useSpring(markH, TRAVEL);

    /**
     * Point the card and the rule at a row.
     *
     * Three `getBoundingClientRect` reads per activation — once when a pointer
     * lands on a row, never during a pointermove — which is the whole
     * difference between this and the version that followed the cursor.
     */
    const aim = useCallback((index, jump = false) => {
        const row = rows.current[index];
        const list = listRef.current;
        if (!row || !list) return;

        const r = row.getBoundingClientRect();
        const l = list.getBoundingClientRect();

        markY[jump ? 'jump' : 'set'](r.top - l.top);
        markH[jump ? 'jump' : 'set'](Math.max(1, r.height));

        const box = stage.current;
        if (box) {
            const b = box.getBoundingClientRect();
            const centred = r.top + r.height / 2 - b.top - PREVIEW_H / 2;
            /* Clamped inside the column, so the card can never hang above the
               first row or below the last. */
            y[jump ? 'jump' : 'set'](Math.max(0, Math.min(b.height - PREVIEW_H, centred)));
        }
    }, [markH, markY, y]);

    const select = useCallback((index) => {
        setActive(index);
        aim(index);
    }, [aim]);

    /* Place everything before the first paint rather than letting it spring in
       from zero, and place it again whenever the list reflows. */
    const place = useCallback(() => aim(active, true), [aim, active]);

    useLayoutEffect(() => {
        place();
    }, [place, floating]);

    useEffect(() => {
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [place]);

    /**
     * Scroll activation, for the pointers that cannot hover.
     *
     * The band is the middle tenth of the viewport, so the lit route is
     * whichever one is actually being read. An observer rather than a scroll
     * handler: the browser does the intersection maths itself and nothing of
     * ours runs during a fling.
     */
    useEffect(() => {
        if (floating || reduced) return undefined;
        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    const i = rows.current.indexOf(entry.target);
                    if (i !== -1) setActive(i);
                }
            },
            { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
        );
        rows.current.forEach((row) => row && io.observe(row));
        return () => io.disconnect();
    }, [floating, reduced]);

    const route = ROUTES[active];

    return (
        <section id="routes" className="relative bg-sand py-24 sm:py-32">
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Reveal>
                            <SectionLabel index={3} jp="道">The routes</SectionLabel>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <h2 className="mt-5 max-w-2xl font-display text-[clamp(2.5rem,6vw,5.5rem)] text-ink">
                                Six routes, run <em className="italic text-shu-600">slowly</em>.
                            </h2>
                        </Reveal>
                    </div>
                    <Reveal delay={0.16}>
                        <p className="max-w-xs text-sm leading-relaxed text-ink-soft">
                            Each one runs a handful of times a year, in the weeks the
                            place is at its best rather than the weeks it is easiest to
                            sell. Japan gives you about ten of those, and they move.
                        </p>
                    </Reveal>
                </div>

                <div
                    className={cn(
                        'mt-14',
                        floating && 'lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14',
                    )}
                >
                    {/* -------------------------------------------------- list */}
                    <div ref={listRef} className="relative">
                        {/* The "you are here" rule. One element for the whole
                            list, sprung to the active row — six per-row borders
                            fading in and out would be six style writes and no
                            sense of travel. */}
                        {floating && (
                            <motion.span
                                aria-hidden="true"
                                className="absolute -left-4 top-0 z-10 h-px w-[2px] origin-top bg-shu-600"
                                style={{ y: smy, scaleY: smh, willChange: 'transform' }}
                            />
                        )}

                        <ul className="border-t border-border">
                            {ROUTES.map((r, i) => (
                                <Reveal as="li" key={r.title} delay={Math.min(i, 4) * 0.05}>
                                    <a
                                        ref={(el) => { rows.current[i] = el; }}
                                        href="#contact"
                                        aria-current={i === active ? 'true' : undefined}
                                        className={cn(
                                            'group grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-3 border-b border-border py-7 transition-opacity duration-500',
                                            'sm:gap-x-8 sm:py-9 lg:grid-cols-[auto_1fr_auto] lg:items-center',
                                            /* The lit row is not brighter — the
                                               others are quieter. Dimming rather
                                               than tinting keeps six rows from
                                               becoming six different colours. */
                                            floating && i !== active && 'opacity-60',
                                        )}
                                        onPointerEnter={floating ? () => select(i) : undefined}
                                        onFocus={() => select(i)}
                                    >
                                        {/* Counted in kanji rather than as `01`.
                                            Every numeral from 一 to 六 is one em
                                            wide, so the `auto` column stays a
                                            fixed width and the six titles still
                                            start on one line — which `01`
                                            through `06` also managed and a
                                            proportional numeral would not. */}
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'kanji pt-1 text-2xl leading-none transition-colors duration-300 lg:pt-0',
                                                i === active ? 'text-shu-600' : 'text-ink-faint',
                                            )}
                                        >
                                            {NUMERALS[i]}
                                        </span>

                                        <span className="min-w-0">
                                            <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                                                {/* The same cutout treatment the
                                                    <Cutout> section gives
                                                    VANISH: the route's own
                                                    photograph shows through its
                                                    name. `--cutout-veil` is
                                                    layered over the picture in
                                                    the background stack so the
                                                    letterforms hold their
                                                    contrast whatever that
                                                    particular photograph is
                                                    doing — a bright sky behind
                                                    thin serif strokes is
                                                    otherwise unreadable. A 640px
                                                    file, not the 1600: the box
                                                    is a few hundred pixels wide
                                                    and CSS has no srcSet to
                                                    choose from. */}
                                                <span
                                                    className={cn(
                                                        'cutout-word font-display text-[clamp(2.1rem,5vw,4.25rem)] leading-[0.95] tracking-[-0.01em]',
                                                        'transition-transform duration-500 ease-[var(--ease-drift)]',
                                                        i === active ? 'translate-x-2' : 'translate-x-0',
                                                    )}
                                                    style={{
                                                        backgroundImage:
                                                            `linear-gradient(var(--cutout-veil), var(--cutout-veil)), `
                                                            + `url(${srcAtLeast(r.image, 640)})`,
                                                        /* Low in the frame on
                                                           purpose. These are
                                                           landscapes: the top
                                                           third is sky, which is
                                                           both the palest part
                                                           and the least
                                                           interesting thing to
                                                           see inside a
                                                           letterform. */
                                                        backgroundPosition: 'center 72%',
                                                    }}
                                                >
                                                    {r.title}
                                                </span>
                                                <span className="flex items-baseline gap-2 text-sm font-medium text-ink-faint">
                                                    <span aria-hidden="true" className="kanji text-shu-600">
                                                        {r.jp}
                                                    </span>
                                                    {r.place}
                                                </span>
                                            </span>
                                            <span className="mt-2 block max-w-xl text-sm leading-relaxed text-ink-soft">
                                                {r.summary}
                                            </span>

                                            {/* No column to put it in, so the
                                                photograph goes in the row. It is
                                                always present and always the
                                                same size — the alternative,
                                                opening it on tap, moves every
                                                route below it down the page. */}
                                            {!floating && (
                                                <Photo
                                                    name={r.image}
                                                    alt=""
                                                    sizes="(min-width: 640px) 40vw, 90vw"
                                                    ratio="16 / 9"
                                                    className={cn(
                                                        'mt-4 w-full rounded-xl transition-[transform,filter] duration-700 ease-[var(--ease-drift)]',
                                                        !reduced && (i === active
                                                            ? 'scale-100 saturate-100'
                                                            : 'scale-[0.965] saturate-[0.55]'),
                                                    )}
                                                />
                                            )}
                                        </span>

                                        <span className="col-start-2 flex items-center gap-4 lg:col-start-3 lg:justify-end">
                                            <span className="rounded-full bg-elevate px-3 py-1 text-xs font-medium text-ink-soft">
                                                {r.days}
                                            </span>
                                            <span className="label">{r.months}</span>
                                            <ArrowUpRight
                                                className={cn(
                                                    'size-5 transition-transform duration-300',
                                                    i === active
                                                        ? '-translate-y-0.5 translate-x-0.5 text-shu-600'
                                                        : 'text-ink-faint',
                                                )}
                                            />
                                        </span>
                                    </a>
                                </Reveal>
                            ))}
                        </ul>
                    </div>

                    {/* ----------------------------------------------- preview */}
                    {floating && (
                        <div ref={stage} className="relative hidden lg:block" aria-hidden="true">
                            {/* No rounding, shadow or background on this
                                wrapper. It is mounted for the whole section so
                                the spring keeps its position between rows, and
                                anything visual on it paints an empty card
                                whenever the photograph inside is mid-swap. */}
                            <motion.div
                                className="absolute left-0 top-0 w-full"
                                style={{
                                    y: sy,
                                    height: PREVIEW_H,
                                    /* The card is tipped away from the reader so
                                       it can rise *out* of the page rather than
                                       merely fade onto it. Perspective belongs
                                       on the parent: set on the element being
                                       transformed it does nothing at all. */
                                    perspective: '1200px',
                                    willChange: 'transform',
                                }}
                            >
                                <AnimatePresence initial={false}>
                                    <motion.div
                                        key={route.image}
                                        className="absolute inset-0 overflow-hidden rounded-2xl bg-shell lift"
                                        initial={{
                                            opacity: 0,
                                            scale: 0.88,
                                            rotate: -5,
                                            rotateX: 14,
                                            y: 30,
                                            clipPath: INK.hidden,
                                        }}
                                        animate={{
                                            opacity: 1,
                                            scale: 1,
                                            rotate: -1.4,
                                            rotateX: 0,
                                            y: 0,
                                            clipPath: INK.shown,
                                        }}
                                        exit={{ opacity: 0, scale: 0.95, rotate: 2.5, y: -16 }}
                                        transition={{
                                            ...POP,
                                            /* The brush is a stroke, not a
                                               bounce. A spring on the polygon
                                               carries the edge past the frame
                                               and drags it back. */
                                            clipPath: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
                                            opacity: { duration: 0.3 },
                                        }}
                                    >
                                        <Photo
                                            name={route.image}
                                            alt=""
                                            /* Not `320px`. The frame is portrait
                                               and every source here is
                                               landscape, so `object-cover`
                                               scales to *height* — a 480w file
                                               lands at 270 tall and is upscaled
                                               by 1.5 to fill 400. Asking for the
                                               960 keeps it sharp. */
                                            sizes="720px"
                                            ratio="auto"
                                            className="h-full w-full"
                                        />
                                        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/80 to-transparent" />
                                        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1 p-5">
                                            <span className="label text-paper/70!">{route.place}</span>
                                            <span className="font-display text-2xl text-paper">
                                                {route.title}
                                            </span>
                                            <span className="mt-1 text-xs text-gold-300/90">
                                                {route.days} · {route.months}
                                            </span>
                                        </span>
                                    </motion.div>
                                </AnimatePresence>
                            </motion.div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
