import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import CountUp from '@/components/motion/CountUp';
import Reveal from '@/components/motion/Reveal';
import { src as srcFor } from '@/lib/media-manifest';
import SectionLabel from '@/components/SectionLabel';
import { STATS } from '@/lib/site';

const WORD = 'VANISH';
/* The koi — which is also `assets-source/colour.png`, the image the whole
   palette was sampled from. The letterforms end up holding the exact water
   the crimson band was drawn out of. */
const FILL = 'koi-pond';

/**
 * The type cutout: one enormous word with a photograph showing through it.
 *
 * Three things this gets right that the effect usually gets wrong:
 *
 * - **The background belongs to the text's own box.** `background-clip: text`
 *   paints the background of the element it is set on, so the element has to
 *   hug the letterforms. On a block-level parent the photograph is scaled to
 *   the full content width and the letters sample a nearly flat patch of it.
 *
 * - **There is a fallback.** Without `background-clip: text` the transparent
 *   fill would leave an invisible headline, so the transparency is applied
 *   only inside `@supports`.
 *
 * - **The parallax is a transform.** Animating `background-position` would
 *   repaint a viewport-wide text element on every scroll frame; moving the
 *   whole word with `y` stays on the compositor and reads the same.
 */
export default function Cutout() {
    const ref = useRef(null);
    const reduced = useReducedMotion();

    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start end', 'end start'],
    });
    const wordY = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['14%', '-14%']);

    /* The crimson band. Full-bleed and un-contained, so it reads as a surface
       the reader passes through rather than as a card: this and the footer are
       the two places the koi's field is the page. */
    return (
        <section
            ref={ref}
            className="relative overflow-hidden bg-shu-700 py-28 grain sm:py-36"
        >
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <Reveal className="mx-auto max-w-2xl text-center">
                    <SectionLabel index={4} jp="消" tone="crimson" className="justify-center">
                        Why we bother
                    </SectionLabel>
                    <p className="mt-6 text-lg leading-relaxed text-washi/85 sm:text-xl">
                        Nobody comes home talking about the itinerary. They talk about
                        the night the typhoon closed the line and the whole group ended
                        up eating in the station master's office.
                    </p>
                </Reveal>

                <motion.p
                    style={{ y: wordY, willChange: reduced ? undefined : 'transform' }}
                    className="mt-14 flex justify-center"
                    aria-label={WORD}
                >
                    <span
                        aria-hidden="true"
                        className="cutout-word font-display text-[clamp(4rem,20vw,18rem)] leading-[0.8] tracking-[-0.02em]"
                        style={{
                            backgroundImage: `url(${srcFor(FILL)})`,
                            /* The fallback has to suit the ground, and the
                               ground is now crimson — `shu-600` on `shu-700` is
                               1.2:1, so a browser without `background-clip:
                               text` would render the headline as a rectangle
                               of nothing. Gold is 5.0:1 there. */
                            '--cutout-fallback': 'var(--gold-300)',
                        }}
                    >
                        {WORD}
                    </span>
                </motion.p>

                <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-washi/20 pt-12 lg:grid-cols-4">
                    {STATS.map((stat, i) => (
                        <Reveal key={stat.label} delay={i * 0.07} className="text-center lg:text-left">
                            <dt className="label text-washi/60!">{stat.label}</dt>
                            <dd className="mt-3 font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none text-gold-200">
                                <CountUp value={stat.value} suffix={stat.suffix} />
                            </dd>
                        </Reveal>
                    ))}
                </dl>
            </div>
        </section>
    );
}
