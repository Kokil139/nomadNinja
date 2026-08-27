import { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import Photo from '@/components/motion/Photo';
import Magnetic from '@/components/motion/Magnetic';
import { videoPoster, videoSrc } from '@/lib/video-manifest';
import { DESTINATIONS } from '@/lib/site';

/* The poster is emitted by `generate-video.mjs` alongside the encoded clip —
   it is that clip's own first frame, so it can never drift out of step with
   the footage the way a separately-sourced still does. */
const POSTER = videoPoster('hero');

/**
 * Full-bleed video, with the poster doing the work until it arrives.
 *
 * Two things this deliberately does not do:
 *
 * - **It never renders `<video>` under reduced motion.** An eight-second
 *   aerial push is exactly the kind of ambient movement that setting exists
 *   to stop, and a paused video is not the same as no video — it still costs
 *   the 2MB download.
 * - **It does not decode off-screen.** An IntersectionObserver pauses it once
 *   the hero has left, so scrolling the rest of the page is not competing
 *   with a video decoder for frames.
 */
function HeroVideo() {
    const ref = useRef(null);
    const reduced = useReducedMotion();

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    /* Autoplay can still be refused (a data-saver setting, an
                       iOS low-power mode); the poster stays, so there is
                       nothing to recover from. */
                    el.play().catch(() => {});
                } else {
                    el.pause();
                }
            },
            { threshold: 0.05 },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    if (reduced) {
        /* The poster as a plain image rather than through <Photo>: it is not
           in the photography manifest — it comes out of the video pipeline —
           so there is no LQIP or srcSet ladder for it, and asking <Photo> for
           one would fail on a missing entry. */
        return (
            <img
                src={POSTER}
                alt="A comet over the sea at dusk, beneath a band of lit cloud"
                className="absolute inset-0 h-full w-full object-cover"
                fetchpriority="high"
                decoding="async"
            />
        );
    }

    return (
        <video
            ref={ref}
            className="absolute inset-0 h-full w-full object-cover"
            src={videoSrc('hero')}
            poster={POSTER}
            /* iOS refuses inline autoplay without both of these, and the clip
               carries no audio track for `muted` to throw away. */
            muted
            playsInline
            loop
            autoPlay
            preload="metadata"
            aria-hidden="true"
            tabIndex={-1}
        />
    );
}

/**
 * The two cards pinned into the bottom-right corner of the frame, borrowed
 * from CoMinVi: the hero doubles as the entrance to the section below it
 * instead of pushing the reader at an undifferentiated "scroll" cue.
 */
function TeaserCard({ destination, delay, ready }) {
    return (
        <motion.a
            href="#places"
            className="group relative block w-36 overflow-hidden rounded-xl frost sm:w-44"
            initial={{ opacity: 0, y: 24 }}
            animate={ready ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
        >
            <Photo
                name={destination.image}
                alt=""
                sizes="176px"
                ratio="4 / 3"
                className="w-full"
                imgClassName="transition-transform duration-700 ease-[var(--ease-drift)] group-hover:scale-[1.08]"
            />
            <span className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-ink">
                <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate">{destination.name}</span>
                    <span aria-hidden="true" className="kanji text-[0.6rem] leading-none text-ink-faint">
                        {destination.jp}
                    </span>
                </span>
                <ArrowUpRight className="size-3.5 shrink-0 text-ink-faint transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
        </motion.a>
    );
}

export default function Hero({ ready = true }) {
    const ref = useRef(null);
    const reduced = useReducedMotion();

    /* The hero is pinned and the page slides over it. `end start` rather than
       `end end`, so the travel is measured across the section leaving the
       viewport, which is the only part the reader sees. */
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start start', 'end start'],
    });

    const contentY = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '38%']);
    const contentOpacity = useTransform(scrollYProgress, [0, 0.65], [1, reduced ? 1 : 0]);
    const frameScale = useTransform(scrollYProgress, [0, 1], [1, reduced ? 1 : 1.14]);

    /* Entrance timings, shared so the stagger reads as one gesture. */
    const rise = (delay) => ({
        initial: { opacity: 0, y: 26 },
        animate: ready ? { opacity: 1, y: 0 } : undefined,
        transition: { duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] },
    });

    return (
        <section
            ref={ref}
            className="relative h-[100svh] min-h-[36rem] w-full overflow-hidden bg-shell"
        >
            <motion.div style={{ scale: frameScale }} className="absolute inset-0">
                <HeroVideo />
            </motion.div>

            {/* Scrim. Warm rather than neutral, and heaviest at the bottom
                where the type sits — a flat overlay would grey out the sky
                that is the reason for using this footage at all. */}
            {/* The type's ground.
                Retuned for the current footage. The previous clip was a
                bright sunrise and paper on it measured 2.2:1 on desktop and
                1.4:1 on a phone, which needed a heavy pair of scrims. This one
                is a comet over a dark sea: the same scrims took the ground to
                0.06 relative luminance and 8:1, which is not a contrast
                problem, it is a picture nobody can see. These are set to leave
                the headline near 4.5:1 and give the footage back the rest.

                Two scrims rather than one heavy one. The vertical scrim runs
                strong on phones, where the hero is mostly words and there is
                nothing to protect, and is eased off at `lg` where the second
                one takes over. That second scrim is horizontal and left-anchored
                — the content column is left-aligned, so darkening the left two
                thirds puts the weight exactly where the type is and leaves the
                sun and the cloud line, which are the reason for using this
                footage, untouched. */}
            <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-shu-800/86 via-shu-800/34 to-transparent lg:via-shu-800/14"
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 hidden bg-gradient-to-r from-shu-800/52 via-shu-800/12 to-transparent lg:block"
            />
            {/* A second, shallow one at the top. The header and the eyebrow
                are paper-white and the sky behind them is at its brightest
                exactly there, so without this they sit at roughly 1.6:1.
                Deliberately still shallow: <Navbar> carries a second scrim of
                its own across the 112px the bar actually occupies, which is
                what lifts the links to 5.6:1. Doing that from here instead
                would need ~75% ink over 224px, and the cloudscape is the
                reason for using this footage at all. */}
            <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-ink/45 to-transparent"
            />
            {/* The hand-off into the page: the cloud dissolves into paper, so
                the section boundary is never a visible seam. */}
            <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper to-transparent"
            />

            <motion.div
                style={{ y: contentY, opacity: contentOpacity }}
                className="relative flex h-full flex-col justify-between px-6 pb-10 pt-24 sm:px-10 sm:pb-14 lg:px-14"
            >
                {/* The eyebrow carries its own ground rather than borrowing
                    the hero's.

                    It sits at 96px, below the 112px the header's scrim covers
                    and inside the shallow top gradient — which measured about
                    1.7:1 over the brightest sky in the frame. Deepening the
                    hero gradient enough to fix that flattens the cloudscape
                    the footage exists for, so the line takes an ink chip
                    instead: at 85% ink the composite sits near 0.13 relative
                    luminance whatever the sky behind it is doing, which puts
                    paper on it at roughly 5.5:1. No blur — a backdrop-filter
                    here is switched off on touch anyway (see the compositing
                    budget), and a chip that loses its blur also loses its
                    contrast. */}
                <motion.p {...rise(0.1)} className="self-start">
                    <span className="label inline-flex items-center gap-2.5 rounded-full bg-ink/85 px-4 py-2 text-paper!">
                        <span aria-hidden="true" className="kanji text-gold-300">忍</span>
                        {/* The date is the first thing to go on a narrow
                            screen: with it the chip wraps to two lines and
                            stops reading as a stamp. */}
                        <span className="hidden sm:inline">Est. 2019 — </span>
                        Twelve people, one country
                    </span>
                </motion.p>

                <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl">
                        <motion.h1
                            {...rise(0.2)}
                            className="font-display text-paper text-[clamp(3rem,10vw,8.5rem)]"
                        >
                            Go where the
                            <br />
                            bullet train <em className="italic text-gold-200">doesn't</em>.
                        </motion.h1>

                        <motion.p
                            {...rise(0.35)}
                            className="mt-6 max-w-lg text-base text-paper/85 sm:text-lg"
                        >
                            Twelve people, a guide who has lived in the prefecture
                            long enough to have opinions about it, and enough
                            unscheduled hours that something unplanned can find you.
                        </motion.p>

                        <motion.div {...rise(0.45)} className="mt-8 flex flex-wrap items-center gap-3">
                            <Magnetic>
                                <a
                                    href="#routes"
                                    className="inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3 text-sm font-semibold text-ink transition-colors duration-300 hover:bg-gold-300"
                                >
                                    See the routes
                                    <ArrowUpRight className="size-4" />
                                </a>
                            </Magnetic>
                            <a
                                href="#code"
                                className="inline-flex items-center gap-2 rounded-full border border-paper/40 px-6 py-3 text-sm font-semibold text-paper transition-colors duration-300 hover:bg-paper/10"
                            >
                                How we move
                            </a>
                        </motion.div>
                    </div>

                    <div className="flex items-end gap-3">
                        <TeaserCard destination={DESTINATIONS[0]} delay={0.55} ready={ready} />
                        <TeaserCard destination={DESTINATIONS[1]} delay={0.65} ready={ready} />
                    </div>
                </div>
            </motion.div>

            {/* 静かに動く — "move quietly", set the way a maker's line runs
                down the edge of a print. Decorative and `aria-hidden`: the
                same idea is in the manifesto in English a screen below. It is
                pinned outside the content column, so it never collides with
                the headline's own wrapping. */}
            <motion.span
                {...rise(0.7)}
                aria-hidden="true"
                className="tategaki kanji absolute right-4 top-1/2 hidden -translate-y-1/2 text-xs text-paper/70 xl:block"
            >
                静かに動く
            </motion.span>

            <motion.a
                href="#code"
                {...rise(0.8)}
                className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-paper/70 transition-colors hover:text-paper lg:block"
                aria-label="Scroll to the next section"
            >
                <ArrowDown className="size-5 animate-sink" />
            </motion.a>
        </section>
    );
}
