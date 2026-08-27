import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import Photo from '@/components/motion/Photo';
import Reveal from '@/components/motion/Reveal';
import WordReveal from '@/components/motion/WordReveal';
import InkReveal from '@/components/motion/InkReveal';
import SectionLabel from '@/components/SectionLabel';
import { MANIFESTO } from '@/lib/site';
import { cn } from '@/lib/utils';

/* ==========================================================================
   THE PLATES

   Three photographs, three different ways of arriving. They used to share one
   `clipPath` inset reveal, and three identical curtains in a row read as a
   template — the eye learns the move on the first plate and stops looking at
   the other two. Each one now has its own idea:

     1  the brush     an ink stroke crosses the frame and uncovers it
     2  the shutter   a band opens vertically, the plate settling out of depth
     3  the sleeve    the picture is drawn upward from behind its own edge

   All three are scroll-linked, so nothing moves unless the reader does, and
   all three end at rest. Under reduced motion every one of them renders at
   its final state — not a slower version of the move.
   ========================================================================== */

/**
 * Plate 2 — the shutter.
 *
 * A horizontal band opens to full height while the plate comes forward out of
 * a slight `rotateX`. The perspective is on the wrapper, not the moving
 * element: a perspective set on the thing being transformed does nothing.
 */
function ShutterPhoto({ name, alt, sizes, ratio, className, parallax = 0 }) {
    const ref = useRef(null);
    const reduced = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start 0.95', 'center 0.6'],
    });

    const clipPath = useTransform(scrollYProgress, [0, 1], [
        'inset(44% 0% 44% 0% round 1rem)',
        'inset(0% 0% 0% 0% round 1rem)',
    ]);
    const rotateX = useTransform(scrollYProgress, [0, 1], [11, 0]);
    const scale = useTransform(scrollYProgress, [0, 1], [1.12, 1]);

    if (reduced) {
        return (
            <div className={cn('overflow-hidden rounded-2xl', className)}>
                <Photo name={name} alt={alt} sizes={sizes} ratio={ratio} />
            </div>
        );
    }

    return (
        <div ref={ref} className={cn('[perspective:1100px]', className)}>
            <motion.div
                className="overflow-hidden rounded-2xl"
                style={{ clipPath, rotateX, scale, transformOrigin: 'center 70%', willChange: 'transform, clip-path' }}
            >
                <Photo name={name} alt={alt} sizes={sizes} ratio={ratio} parallax={parallax} />
            </motion.div>
        </div>
    );
}

/**
 * Plate 3 — the sleeve.
 *
 * The picture is drawn up from behind its own bottom edge, with a touch of
 * skew that resolves as it lands, the way a card leaves a wallet. The outer
 * box owns the aspect ratio so nothing below it moves while the inner element
 * travels — this is the pattern that most easily causes layout shift, and the
 * fixed box is what prevents it.
 */
function SleevePhoto({ name, alt, sizes, ratio, className }) {
    const ref = useRef(null);
    const reduced = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start 0.95', 'center 0.65'],
    });

    const y = useTransform(scrollYProgress, [0, 1], ['46%', '0%']);
    const skewY = useTransform(scrollYProgress, [0, 1], [3.2, 0]);
    const scale = useTransform(scrollYProgress, [0, 1], [1.14, 1]);
    /* The shadow the picture casts on the sleeve it is leaving. */
    const shade = useTransform(scrollYProgress, [0, 0.75], [0.5, 0]);

    if (reduced) {
        return (
            <div className={cn('overflow-hidden rounded-2xl', className)}>
                <Photo name={name} alt={alt} sizes={sizes} ratio={ratio} />
            </div>
        );
    }

    return (
        <div ref={ref} className={cn('relative overflow-hidden rounded-2xl bg-shell', className)}>
            <motion.div style={{ y, skewY, scale, willChange: 'transform' }}>
                <Photo name={name} alt={alt} sizes={sizes} ratio={ratio} />
            </motion.div>
            <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink to-transparent"
                style={{ opacity: shade }}
            />
        </div>
    );
}

/**
 * A plate that leans a few degrees as it crosses the viewport.
 *
 * Not a reveal — a *presence*. It runs for the whole time the plate is on
 * screen and never settles, which is what stops the row going dead once all
 * three reveals have fired. Kept to a couple of degrees and a few per cent:
 * past that it stops reading as depth and starts reading as a wobble.
 */
function Drift({ children, className, amount = 2.4, rise = 26 }) {
    const ref = useRef(null);
    const reduced = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start end', 'end start'],
    });

    const rotate = useTransform(scrollYProgress, [0, 1], [amount, -amount]);
    const y = useTransform(scrollYProgress, [0, 1], [rise, -rise]);

    if (reduced) return <div className={className}>{children}</div>;

    return (
        <div ref={ref} className={className}>
            <motion.div style={{ rotate, y, willChange: 'transform' }}>{children}</motion.div>
        </div>
    );
}

export default function Manifesto() {
    return (
        <section id="code" className="relative bg-paper py-24 sm:py-32 lg:py-40">
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
                    <div className="lg:col-span-3">
                        <Reveal>
                            <SectionLabel index={1} jp="掟">The Code</SectionLabel>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <p className="mt-6 max-w-xs text-sm leading-relaxed text-ink-soft">
                                It started with four of us, a rail pass and a wrong
                                turn out of Kii-Tanabe. The company grew. The groups
                                did not.
                            </p>
                        </Reveal>
                    </div>

                    <div className="lg:col-span-9">
                        {MANIFESTO.map((line, i) => (
                            <WordReveal
                                key={line}
                                text={line}
                                className={
                                    i === 0
                                        ? 'font-display text-[clamp(2rem,5.5vw,4.75rem)] text-ink'
                                        : 'mt-8 max-w-3xl text-lg leading-relaxed text-ink-soft sm:text-xl'
                                }
                            />
                        ))}
                    </div>
                </div>

                {/* Three plates at three heights, three parallax rates and
                    three different arrivals, so the row reads as a composition
                    rather than a filmstrip. */}
                <div className="mt-20 grid grid-cols-2 items-start gap-4 sm:gap-6 lg:mt-28 lg:grid-cols-12">
                    <Drift className="lg:col-span-4" amount={2.6}>
                        <InkReveal
                            seed={7}
                            tilt={18}
                            lift={34}
                            rotate={-1.6}
                            scaleFrom={1.05}
                            className="rounded-2xl"
                        >
                            <Photo
                                name="cafe-sakura"
                                alt="Coffee, pastries and sunglasses on a table under falling cherry blossom"
                                sizes="(min-width: 1024px) 33vw, 50vw"
                                ratio="4 / 5"
                                parallax={7}
                            />
                        </InkReveal>
                    </Drift>

                    <Drift className="lg:col-span-5 lg:mt-20" amount={-1.8} rise={34}>
                        <ShutterPhoto
                            name="breakfast-plate"
                            alt="A plate of English breakfast with a bacon and grilled mushrooms"
                            sizes="(min-width: 1024px) 30vw, 50vw"
                            ratio="4 / 5"
                            parallax={10}
                        />
                    </Drift>

                    {/* The third column is the narrowest, so its photograph
                        finishes well short of the other two. The caption is
                        what makes that a composition rather than a hole. */}
                    <div className="col-span-2 flex flex-col gap-5 lg:col-span-3 lg:mt-8">
                        <Drift amount={2} rise={18}>
                            <SleevePhoto
                                name="steamed-buns"
                                alt="Steamed buns in a bamboo basket"
                                sizes="(min-width: 1024px) 25vw, 100vw"
                                ratio="3 / 4"
                            />
                        </Drift>
                        <Reveal delay={0.1}>
                            <p className="max-w-xs text-sm leading-relaxed text-ink-soft">
                                One guide, one local specialist who lives in the
                                prefecture, and a group small enough that the plan can
                                change over breakfast.
                                <span className="mt-3 block label">Nine people, on average</span>
                            </p>
                        </Reveal>
                    </div>
                </div>
            </div>
        </section>
    );
}
