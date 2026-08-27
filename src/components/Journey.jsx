import { useRef, useState } from 'react';
import {
    AnimatePresence,
    motion,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useTransform,
} from 'motion/react';
import Photo from '@/components/motion/Photo';
import Reveal from '@/components/motion/Reveal';
import SectionLabel from '@/components/SectionLabel';
import { videoPoster, videoRatio, videoSrc } from '@/lib/video-manifest';
import { JOURNEY, NUMERALS } from '@/lib/site';
import { cn } from '@/lib/utils';

/** How much scroll each chapter owns. Under one screen, so the reader is
    always moving rather than waiting for the next one to arrive. */
const CHAPTER_VH = 76;

/**
 * The journey — the page's centrepiece, and the one section that is a story
 * rather than a list.
 *
 * Eight clips in the order the trip happens: the notebook, the bad bus, the
 * coast line, the village, the crossing, the detour, the last mile, and the
 * thing you keep. The argument the section makes is that almost none of a
 * route is the summit photograph, and it makes it by simply showing the
 * minutes in between.
 *
 * ## How it is built
 *
 * A tall section with a `sticky` stage inside it. Scroll position picks the
 * chapter; nothing is scroll-*jacked*, so the wheel, the scrollbar, the
 * keyboard and a trackpad fling all behave exactly as they do everywhere else
 * on the page. Jacking this would be the obvious way to build it and would
 * break every one of those.
 *
 * **Only the active clip is mounted and playing.** Eight `<video>` elements
 * on one page is eight decoders competing for frames, and the seven nobody is
 * looking at cost exactly as much as the one they are. The outgoing chapter
 * stays mounted for the length of the cross-fade and no longer.
 */
export default function Journey() {
    const ref = useRef(null);
    const reduced = useReducedMotion();
    const [active, setActive] = useState(0);

    const { scrollYProgress } = useScroll({
        target: ref,
        /* `start start` → `end end`: the stage is pinned for the whole
           section, so the travel to measure is the section's own length. */
        offset: ['start start', 'end end'],
    });

    /* State changes once per chapter, not once per frame. Reading the
       MotionValue and only setting state when the index actually flips is
       what keeps a scroll through this section from re-rendering eight
       components sixty times a second. */
    useMotionValueEvent(scrollYProgress, 'change', (p) => {
        const next = Math.min(
            JOURNEY.length - 1,
            Math.max(0, Math.floor(p * JOURNEY.length * 0.999)),
        );
        setActive((prev) => (prev === next ? prev : next));
    });

    /* The rail fills as the section is read. */
    const railScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

    if (reduced) return <JourneyStatic />;

    const chapter = JOURNEY[active];

    return (
        <section
            id="journey"
            ref={ref}
            className="relative bg-paper"
            style={{ height: `${JOURNEY.length * CHAPTER_VH + 30}vh` }}
        >
            <div className="sticky top-0 flex h-svh min-h-[34rem] flex-col justify-center overflow-hidden">
                <div className="mx-auto grid w-full max-w-[100rem] grid-cols-1 items-center gap-8 px-6 sm:px-10 lg:grid-cols-12 lg:gap-14 lg:px-14">
                    {/* ---------------------------------------------- copy */}
                    <div className="order-2 lg:order-1 lg:col-span-5 lg:col-start-2">
                        <SectionLabel index={0} jp="旅">
                            One route, minute by minute
                        </SectionLabel>

                        {/* Keyed on the chapter, so AnimatePresence gets a
                            genuine mount/unmount to animate rather than a
                            component whose props changed underneath it. */}
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={chapter.clip}
                                initial={{ opacity: 0, y: 22 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -18 }}
                                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                                className="mt-6"
                            >
                                <p className="flex items-baseline gap-4">
                                    <span aria-hidden="true" className="kanji text-3xl text-shu-600">
                                        {chapter.jp}
                                    </span>
                                    <span className="font-display text-[clamp(2.4rem,5.4vw,4.5rem)] text-ink">
                                        {chapter.title}
                                    </span>
                                </p>
                                <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft sm:text-lg">
                                    {chapter.body}
                                </p>
                            </motion.div>
                        </AnimatePresence>

                        {/* The rail. Eight nodes, filling as the section is
                            read — the bamboo tally from the intro, carried
                            into the page as a progress read. */}
                        <div className="mt-10 flex items-center gap-4">
                            <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-shell">
                                <motion.div
                                    className="absolute inset-0 origin-left rounded-full bg-shu-600"
                                    style={{ scaleX: railScale }}
                                />
                            </div>
                            <span className="label tabular-nums">
                                {String(active + 1).padStart(2, '0')} / {String(JOURNEY.length).padStart(2, '0')}
                            </span>
                        </div>

                        <ol className="mt-5 hidden gap-2 sm:flex" aria-hidden="true">
                            {JOURNEY.map((c, i) => (
                                <li
                                    key={c.clip}
                                    className={cn(
                                        'kanji text-sm transition-colors duration-500',
                                        i === active ? 'text-shu-600' : 'text-ink-faint/45',
                                    )}
                                >
                                    {NUMERALS[i] ?? i + 1}
                                </li>
                            ))}
                        </ol>
                    </div>

                    {/* --------------------------------------------- stage */}
                    <div className="order-1 lg:order-2 lg:col-span-5">
                        <div
                            className="relative mx-auto w-[min(78vw,20rem)] lg:w-[min(30vw,26rem)]"
                            style={{ aspectRatio: videoRatio(chapter.clip) }}
                        >
                            <AnimatePresence>
                                <ClipCard key={chapter.clip} chapter={chapter} />
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

/**
 * One chapter's clip.
 *
 * `autoPlay muted playsInline loop` is the only combination iOS will start
 * without a gesture, and the clip carries no audio track for `muted` to throw
 * away. The poster covers the first paint, so a slow connection sees the
 * frame rather than a hole.
 *
 * The slow scale is not decoration: these are short loops, and a clip that
 * restarts on a hard cut every four seconds reads as a broken GIF. A drift
 * across the whole span means the loop point never lands on the same framing
 * twice.
 */
function ClipCard({ chapter }) {
    return (
        <motion.div
            className="absolute inset-0 overflow-hidden rounded-[1.75rem] bg-shell lift"
            initial={{ opacity: 0, scale: 1.04, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -20 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        >
            <motion.video
                className="h-full w-full object-cover"
                src={videoSrc(chapter.clip)}
                poster={videoPoster(chapter.clip)}
                muted
                playsInline
                loop
                autoPlay
                preload="auto"
                aria-hidden="true"
                tabIndex={-1}
                initial={{ scale: 1.06 }}
                animate={{ scale: 1 }}
                transition={{ duration: 9, ease: 'linear' }}
            />

            {/* Ink from the bottom only. A full overlay would flatten the sky
                in every one of these frames. */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/55 to-transparent"
            />
            <span className="label absolute bottom-5 left-5 text-paper/85!">{chapter.title}</span>
        </motion.div>
    );
}

/**
 * The reduced-motion reading of the same story.
 *
 * Not a slowed-down version of the stage: no sticky, no scroll link, no
 * video. Every chapter is present at once as its own poster frame with its
 * copy beside it, which is the same argument told as a page rather than as a
 * sequence — and it is the version that also works with JavaScript throttled
 * to nothing.
 */
function JourneyStatic() {
    return (
        <section id="journey" className="relative bg-paper py-24 sm:py-32">
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <SectionLabel index={0} jp="旅">One route, minute by minute</SectionLabel>

                <ol className="mt-12 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
                    {JOURNEY.map((c, i) => (
                        <li key={c.clip}>
                            <div
                                className="overflow-hidden rounded-2xl bg-shell lift"
                                style={{ aspectRatio: videoRatio(c.clip) }}
                            >
                                <img
                                    src={videoPoster(c.clip)}
                                    alt=""
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                            <p className="mt-4 flex items-baseline gap-3">
                                <span aria-hidden="true" className="kanji text-shu-600">{c.jp}</span>
                                <span className="font-display text-2xl text-ink">{c.title}</span>
                            </p>
                            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{c.body}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

/**
 * Where the journey arrives.
 *
 * `assets-source/Hero.png` — the storyboard's twelfth frame, the scene the
 * intro's paper is torn away to reveal. It is the one piece of artwork on the
 * site big enough to carry a full-bleed band on its own, and putting it at the
 * end of the story is what makes the story land somewhere.
 */
export function JourneyArrival() {
    return (
        <section className="relative h-[62svh] min-h-[24rem] w-full overflow-hidden">
            <Photo
                name="journey-arrival"
                alt="Mount Fuji at dusk beyond a torii gate, under a red sun"
                sizes="100vw"
                ratio="auto"
                className="absolute inset-0 h-full w-full"
                parallax={10}
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-shu-800/80 via-shu-800/15 to-shu-800/35"
            />
            <div className="relative flex h-full items-end">
                <div className="mx-auto w-full max-w-[100rem] px-6 pb-12 sm:px-10 sm:pb-16 lg:px-14">
                    <Reveal>
                        <p className="max-w-2xl font-display text-[clamp(2rem,5vw,4rem)] text-washi">
                            Eleven days later, the light does this and nobody
                            reaches for a phone.
                        </p>
                    </Reveal>
                </div>
            </div>
        </section>
    );
}
