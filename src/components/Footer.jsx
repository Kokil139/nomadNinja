import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Instagram, Mail } from 'lucide-react';
import Reveal from '@/components/motion/Reveal';
import { BRAND, CTA, NAV } from '@/lib/site';
import { logoRatio, logoSrc, logoSrcSet } from '@/lib/brand-logo';

/**
 * The mark sits *inside* the footer as a watermark rather than under it as a
 * sign-off: centred on the whole block, so it reads through the gap between
 * the tagline and the links on desktop and behind the stack on mobile.
 *
 * It is the knocked-out cut of the lockup — `Nomad` and the rule under it
 * lifted to paper, `Ninja` and the badge left exactly as drawn. The straight
 * artwork would be near-invisible here: two thirds of it is ink on a ground
 * that is also ink, and dropping the opacity of that is dropping the opacity
 * of nothing.
 *
 * Three things keep it a watermark rather than an obstruction:
 *
 * - The opacity is low enough that it never competes with the type, but it is
 *   set higher than a vector mark would need — a photographic badge at 0.10
 *   on ink is a smudge, where a line drawing at 0.10 is still a line drawing.
 * - It is `aria-hidden` and `pointer-events-none`, and every content layer
 *   above it is explicitly stacked, so nothing it sits under can lose a click
 *   or be read out twice — the footer already carries the brand name in text.
 * - It fades and settles once, on scroll-in, and then holds. An infinite
 *   animation parked at the bottom of a long page keeps a compositor layer
 *   alive for as long as the tab is open, in exchange for motion nobody is
 *   watching.
 */
export default function Footer() {
    const year = new Date().getFullYear();
    const markRef = useRef(null);
    const reduced = useReducedMotion();
    /* A low `amount`: the watermark is wider than the footer's middle and
       bleeds past both edges, so it is never 60% on screen and a stricter
       threshold would simply never fire. */
    const inView = useInView(markRef, { once: true, amount: 0.25 });

    /* The deepest step of the ramp, and the last thing on the page: the band
       the site closes on. Washi on it measures 13.3:1. */
    return (
        <footer ref={markRef} className="relative overflow-hidden bg-shu-800 text-washi">
            {/* The watermark. Centred on the footer as a whole so it falls in
                the empty middle columns of the grid above and behind the rule
                below — between the content, not under it. */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center"
            >
                <motion.img
                    src={logoSrc('lockup-light')}
                    srcSet={logoSrcSet('lockup-light')}
                    sizes="(min-width: 75rem) 40rem, 80vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    style={{ aspectRatio: logoRatio('lockup-light') }}
                    /* Sized off the footer's height, not its width. The
                       lockup is close to square — badge stacked over
                       wordmark — so a width-driven clamp that looks right on
                       desktop is taller than the footer and gets cropped
                       through the middle of the word, which reads as a
                       mistake rather than as a bleed. `max-w` is what catches
                       the opposite case: on a phone the footer is tall and
                       narrow, and height-driven sizing would run the mark off
                       both edges. */
                    className="h-full max-h-[74%] w-auto max-w-[88%] object-contain"
                    /* Reduced motion gets the settled watermark, not a slower
                       arrival at it. */
                    initial={reduced ? false : { opacity: 0, scale: 1.06 }}
                    animate={inView || reduced ? { opacity: 0.16, scale: 1 } : undefined}
                    transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
                />
            </div>

            <div className="relative z-10 mx-auto max-w-[100rem] px-6 pt-20 sm:px-10 sm:pt-24 lg:px-14">
                <div className="grid gap-10 border-b border-washi/15 pb-14 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                        <Reveal>
                            <p className="font-display text-3xl sm:text-4xl">
                                {BRAND.tagline}
                            </p>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <a
                                    href={`mailto:${BRAND.email}`}
                                    className="inline-flex items-center gap-2 rounded-full bg-washi px-5 py-2.5 text-sm font-semibold text-ink transition-colors duration-300 hover:bg-gold-300"
                                >
                                    <Mail className="size-4" />
                                    {BRAND.email}
                                </a>
                                <a
                                    href={BRAND.instagram}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    aria-label="Instagram"
                                    className="grid size-10 place-items-center rounded-full border border-washi/25 transition-colors duration-300 hover:bg-washi/10"
                                >
                                    <Instagram className="size-4" />
                                </a>
                            </div>
                        </Reveal>
                    </div>

                    <nav className="lg:col-span-4 lg:col-start-9">
                        <p className="label text-washi/45!">Sections</p>
                        <ul className="mt-5 grid grid-cols-2 gap-y-3">
                            {NAV.concat(CTA).map((item) => (
                                <li key={item.href}>
                                    <a
                                        href={item.href}
                                        className="flex items-baseline gap-2 text-sm text-washi/70 transition-colors duration-300 hover:text-washi"
                                    >
                                        {item.label}
                                        {/* Gold, not a step of the red ramp:
                                            the footer *is* crimson now, and
                                            `shu-300` on `shu-800` is 4.5:1
                                            against gold's 9.5:1. A red accent
                                            on a red ground is not an accent. */}
                                        <span aria-hidden="true" className="kanji text-xs text-gold-300">
                                            {item.jp}
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pb-14 pt-8 sm:pb-20">
                    <p className="label flex items-center gap-3 text-washi/45!">
                        <span aria-hidden="true" className="kanji text-gold-300">
                            {BRAND.seal}
                        </span>
                        © {year} {BRAND.name}
                    </p>
                    {/* Not the mark's own line: the watermark behind this
                        row already carries "Travel. Work. Freedom.", and the
                        two land within a few hundred pixels of each other. */}
                    <p className="label text-washi/45!">Twelve people, maximum</p>
                </div>
            </div>
        </footer>
    );
}
