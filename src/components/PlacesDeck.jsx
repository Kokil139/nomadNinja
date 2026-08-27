import { useCallback, useEffect, useRef, useState } from 'react';
import {
    AnimatePresence,
    motion,
    useMotionTemplate,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
} from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import Photo from '@/components/motion/Photo';
import { DESTINATIONS, NUMERALS } from '@/lib/site';
import { cn } from '@/lib/utils';

/* ==========================================================================
   THE DECK

   Eight places as a hand of cards rather than a grid: the top card face on,
   the rest fanned behind it and up to the right, and the whole stack tipped a
   few degrees away from the reader so it reads as something held rather than
   something laid out.

   Every way of moving through it does the same thing, because a deck that
   only answers to one input is a slideshow:

     drag / swipe   the top card, thrown left or right
     trackpad       a horizontal two-finger scroll
     keyboard       left and right arrows, once the deck has focus
     buttons        for pointers that do none of the above

   Vertical scrolling is never intercepted. A horizontal-intent check is what
   makes that safe — see `onWheel`.
   ========================================================================== */

/** How far a card must be thrown, or how fast, to actually deal it. */
const COMMIT_DISTANCE = 90;
const COMMIT_VELOCITY = 420;
/** Cards further back than this are not rendered at all. */
const DEPTH = 3;

/** Weight, not bounce. A card is paper with some mass, not a rubber ball. */
const DEAL_SPRING = { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 };

/**
 * Where a card sits, given how far it is from the top of the deck.
 *
 * Behind the active card the fan opens up and to the right, each step a
 * little smaller, a little more turned and a little further back. Negative
 * offsets are cards already dealt: they leave to the left, turning as they go.
 */
function slot(offset) {
    if (offset < 0) {
        return { x: '-124%', y: -34, rotate: -17, scale: 0.9, opacity: 0, zIndex: 0 };
    }
    return {
        x: offset * 30,
        y: offset * -16,
        rotate: offset * 3.6,
        scale: 1 - offset * 0.055,
        opacity: offset > DEPTH ? 0 : 1 - offset * 0.16,
        zIndex: 40 - offset,
    };
}

/* Depth here is carried by scale, offset, rotation and opacity, all of which
   are composited. The obvious addition is a blur on the cards behind, and it
   is the one thing in this file that would actually cost: an *animating*
   `filter` re-rasterises its layer on every frame of the spring, four cards
   at a time, on the one interaction people flick through quickly. The fan
   reads as depth without it. */

export default function PlacesDeck() {
    const [active, setActive] = useState(0);
    const [touched, setTouched] = useState(false);
    const reduced = useReducedMotion();
    const stageRef = useRef(null);
    const wheelLock = useRef(0);

    const last = DESTINATIONS.length - 1;

    const go = useCallback((delta) => {
        setActive((i) => {
            const next = Math.min(last, Math.max(0, i + delta));
            if (next !== i) setTouched(true);
            return next;
        });
    }, [last]);

    /* Trackpads report a horizontal component; mice almost never do. Acting
       only when the horizontal intent is the larger of the two is what keeps
       an ordinary vertical scroll from stepping the deck as it passes. */
    const onWheel = useCallback((e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
        const now = performance.now();
        if (now - wheelLock.current < 320) return;
        wheelLock.current = now;
        go(e.deltaX > 0 ? 1 : -1);
    }, [go]);

    const onKeyDown = useCallback((e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    }, [go]);

    if (reduced) return <PlacesList />;

    return (
        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:items-center lg:gap-6">
            {/* ------------------------------------------------------ deck */}
            <div className="lg:col-span-7 lg:col-start-1">
                <div
                    ref={stageRef}
                    role="group"
                    aria-roledescription="carousel"
                    aria-label="Places, as a deck of cards"
                    tabIndex={0}
                    onWheel={onWheel}
                    onKeyDown={onKeyDown}
                    className={cn(
                        'relative mx-auto w-[min(80vw,23rem)] select-none rounded-3xl',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shu-600/60 focus-visible:ring-offset-8 focus-visible:ring-offset-paper',
                    )}
                    style={{
                        /* The deck is tipped away from the reader, as a hand
                           of cards is. The perspective belongs here and not on
                           the cards: set on the element being transformed it
                           does nothing at all. */
                        perspective: '1400px',
                        perspectiveOrigin: '50% 120%',
                        aspectRatio: '3 / 4',
                    }}
                >
                    {DESTINATIONS.map((place, i) => {
                        const offset = i - active;
                        if (offset > DEPTH || offset < -1) return null;
                        return (
                            <DeckCard
                                key={place.name}
                                place={place}
                                offset={offset}
                                index={i}
                                onCommit={go}
                            />
                        );
                    })}

                    {/* The shadow the hand casts. It belongs to the stage, not
                        to any card, so it stays put while the deck moves. */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-6 -bottom-6 h-8 rounded-[50%] bg-ink/18 blur-xl"
                    />
                </div>
            </div>

            {/* ------------------------------------------------- the reading */}
            <div className="lg:col-span-4 lg:col-start-9">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={DESTINATIONS[active].name}
                        initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
                        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
                        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <p className="label">{DESTINATIONS[active].region}</p>
                        <p className="mt-3 flex items-baseline gap-3">
                            <span className="font-display text-[clamp(2.2rem,4.6vw,3.4rem)] text-ink">
                                {DESTINATIONS[active].name}
                            </span>
                            <span aria-hidden="true" className="kanji text-lg text-shu-600">
                                {DESTINATIONS[active].jp}
                            </span>
                        </p>
                        <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-soft">
                            {DESTINATIONS[active].note}
                        </p>
                        <a
                            href="#contact"
                            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink underline-offset-4 hover:underline"
                        >
                            Plot a route here
                            <ArrowUpRight className="size-4" />
                        </a>
                    </motion.div>
                </AnimatePresence>

                {/* Controls. Present for every pointer, and the only way in for
                    anyone who cannot drag. */}
                <div className="mt-8 flex items-center gap-3">
                    <DeckButton
                        onClick={() => go(-1)}
                        disabled={active === 0}
                        label="Previous place"
                    >
                        <ArrowLeft className="size-4" />
                    </DeckButton>
                    <DeckButton
                        onClick={() => go(1)}
                        disabled={active === last}
                        label="Next place"
                    >
                        <ArrowRight className="size-4" />
                    </DeckButton>

                    <ol className="ml-2 flex items-center gap-2" aria-hidden="true">
                        {DESTINATIONS.map((p, i) => (
                            <li
                                key={p.name}
                                className={cn(
                                    'kanji text-sm transition-colors duration-500',
                                    i === active ? 'text-shu-600' : 'text-ink-faint/40',
                                )}
                            >
                                {NUMERALS[i] ?? i + 1}
                            </li>
                        ))}
                    </ol>
                </div>

                <p className="mt-4 label" aria-live="polite">
                    {String(active + 1).padStart(2, '0')} / {String(DESTINATIONS.length).padStart(2, '0')}
                </p>
                {/* Retired the moment it has been followed. A hint that stays
                    after you have understood it is furniture. It fades rather
                    than unmounting, so nothing under it moves. */}
                <p
                    aria-hidden="true"
                    className={cn(
                        'mt-2 text-xs text-ink-faint/70 transition-opacity duration-500',
                        touched ? 'opacity-0' : 'opacity-100',
                    )}
                >
                    Drag a card, flick sideways, or use the arrows.
                </p>
            </div>
        </div>
    );
}

/**
 * One card.
 *
 * Only the top card is draggable and only the top card tracks the pointer —
 * eight cards each measuring their own rect on every pointermove is eight
 * layout reads for seven cards nobody is touching.
 */
function DeckCard({ place, offset, index, onCommit }) {
    const isTop = offset === 0;
    const target = slot(offset);

    /* Pointer tilt, on the top card only. Stored in MotionValues and sprung,
       so a pointermove never re-renders anything. */
    const px = useMotionValue(0);
    const py = useMotionValue(0);
    const sx = useSpring(px, { stiffness: 220, damping: 26, mass: 0.6 });
    const sy = useSpring(py, { stiffness: 220, damping: 26, mass: 0.6 });
    const tiltX = useTransform(sy, [-0.5, 0.5], [7, -7]);
    const tiltY = useTransform(sx, [-0.5, 0.5], [-9, 9]);
    const sheenX = useTransform(sx, [-0.5, 0.5], ['22%', '78%']);
    const sheenY = useTransform(sy, [-0.5, 0.5], ['18%', '82%']);
    /* Built unconditionally and only *used* on the top card. A hook inside a
       `{isTop && …}` branch runs on some renders and not others, which is the
       one rule React will not bend — and the same trap CLAUDE.md already
       records against TiltCard's glare. */
    const sheen = useMotionTemplate`radial-gradient(38rem circle at ${sheenX} ${sheenY}, var(--glare-ink), transparent 45%)`;

    const rect = useRef(null);
    const onEnter = (e) => { rect.current = e.currentTarget.getBoundingClientRect(); };
    const onMove = (e) => {
        const r = rect.current;
        if (!r) return;
        px.set((e.clientX - r.left) / r.width - 0.5);
        py.set((e.clientY - r.top) / r.height - 0.5);
    };
    const onLeave = () => { px.set(0); py.set(0); };

    return (
        <motion.div
            className="absolute inset-0"
            style={{ zIndex: target.zIndex, transformStyle: 'preserve-3d' }}
            initial={false}
            animate={target}
            transition={DEAL_SPRING}
            drag={isTop ? 'x' : false}
            dragElastic={0.16}
            dragMomentum={false}
            onDragEnd={(_, info) => {
                const thrown =
                    info.offset.x < -COMMIT_DISTANCE || info.velocity.x < -COMMIT_VELOCITY ? 1
                        : info.offset.x > COMMIT_DISTANCE || info.velocity.x > COMMIT_VELOCITY ? -1
                            : 0;
                if (thrown) onCommit(thrown);
            }}
            onPointerEnter={isTop ? onEnter : undefined}
            onPointerMove={isTop ? onMove : undefined}
            onPointerLeave={isTop ? onLeave : undefined}
        >
            <motion.div
                className="relative h-full w-full overflow-hidden rounded-3xl bg-shell lift"
                style={isTop ? { rotateX: tiltX, rotateY: tiltY, willChange: 'transform' } : undefined}
            >
                <Photo
                    name={place.image}
                    alt={`${place.name}, ${place.region}`}
                    sizes="(min-width: 1024px) 30vw, 80vw"
                    ratio="auto"
                    className="h-full w-full"
                />

                {/* Ink from the bottom only. A full overlay would flatten the
                    sky in every one of these frames. */}
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent"
                />

                {/* The specular sheen that sells the tilt: without it the card
                    reads as rotated rather than as lit. */}
                {isTop && (
                    <motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                        style={{ background: sheen }}
                    />
                )}

                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                    <span className="flex min-w-0 flex-col">
                        <span className="label text-paper/70!">{place.region}</span>
                        <span className="mt-1 font-display text-2xl text-paper sm:text-3xl">
                            {place.name}
                        </span>
                    </span>
                    <span aria-hidden="true" className="kanji shrink-0 text-sm text-gold-300/90">
                        {place.jp}
                    </span>
                </span>

                {/* The card's own index, printed like a playing card. */}
                <span
                    aria-hidden="true"
                    className="kanji pointer-events-none absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-washi/85 text-sm text-ink"
                >
                    {NUMERALS[index] ?? index + 1}
                </span>
            </motion.div>
        </motion.div>
    );
}

function DeckButton({ children, onClick, disabled, label }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            className={cn(
                'grid size-11 place-items-center rounded-full border border-border text-ink transition-all duration-300',
                'hover:border-shu-600 hover:text-shu-600 active:scale-95',
                'disabled:pointer-events-none disabled:opacity-30',
            )}
        >
            {children}
        </button>
    );
}

/**
 * The reduced-motion reading of the deck.
 *
 * Not a slower deck — no stack, no drag, no tilt. Every place is present at
 * once as a plain card, which is also the version that survives with
 * JavaScript throttled to nothing.
 */
function PlacesList() {
    return (
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DESTINATIONS.map((place) => (
                <li key={place.name}>
                    <a
                        href="#contact"
                        className="group relative block overflow-hidden rounded-2xl bg-shell lift"
                    >
                        <Photo
                            name={place.image}
                            alt={`${place.name}, ${place.region}`}
                            sizes="(min-width: 1024px) 25vw, 50vw"
                            ratio="3 / 4"
                            className="w-full"
                        />
                        <span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent"
                        />
                        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-5">
                            <span className="label text-paper/70!">{place.region}</span>
                            <span className="font-display text-2xl text-paper">{place.name}</span>
                            <span className="mt-1 text-sm text-paper/80">{place.note}</span>
                        </span>
                    </a>
                </li>
            ))}
        </ul>
    );
}
