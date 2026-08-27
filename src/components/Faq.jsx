import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus } from 'lucide-react';
import Reveal from '@/components/motion/Reveal';
import SectionLabel from '@/components/SectionLabel';
import { FAQS } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * The questions people actually send before booking.
 *
 * The copy lives in `src/lib/site.js` because `scripts/generate-faq-schema.mjs`
 * reads that array and rewrites the FAQPage JSON-LD in index.html. Structured
 * data that disagrees with the visible page is a rich-result violation, and
 * two hand-maintained copies always diverge eventually — so the array is the
 * source of truth and the markup is a build artefact.
 *
 * One panel is open at a time. The height animation uses `height: auto`,
 * which Motion measures for you; under reduced motion the panel simply
 * appears, since a 400ms height ramp is exactly the kind of movement that
 * setting is asking us to drop.
 */
export default function Faq() {
    const [open, setOpen] = useState(0);
    const reduced = useReducedMotion();
    const baseId = useId().replace(/:/g, '');

    return (
        <section id="questions" className="relative bg-paper py-24 sm:py-32">
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
                    <div className="lg:col-span-4">
                        <Reveal>
                            <SectionLabel index={6} jp="問">Before you book</SectionLabel>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <h2 className="mt-5 font-display text-[clamp(2.25rem,5vw,4rem)] text-ink">
                                The things people <em className="italic text-shu-600">ask</em>.
                            </h2>
                        </Reveal>
                        <Reveal delay={0.16}>
                            <p className="mt-6 max-w-xs text-sm leading-relaxed text-ink-soft">
                                Anything not covered here, write to us. A person answers,
                                usually the same day.
                            </p>
                        </Reveal>
                    </div>

                    <dl className="lg:col-span-8">
                        {FAQS.map((faq, i) => {
                            const isOpen = open === i;
                            const panelId = `${baseId}-panel-${i}`;
                            const buttonId = `${baseId}-button-${i}`;

                            return (
                                <Reveal key={faq.q} delay={Math.min(i, 4) * 0.05}>
                                    <div className="border-b border-border">
                                        <dt>
                                            <button
                                                type="button"
                                                id={buttonId}
                                                aria-expanded={isOpen}
                                                aria-controls={panelId}
                                                onClick={() => setOpen(isOpen ? null : i)}
                                                className="flex w-full items-center justify-between gap-6 py-6 text-left"
                                            >
                                                <span
                                                    className={cn(
                                                        'text-lg font-medium transition-colors duration-300 sm:text-xl',
                                                        isOpen ? 'text-ink' : 'text-ink-soft',
                                                    )}
                                                >
                                                    {faq.q}
                                                </span>
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        'grid size-8 shrink-0 place-items-center rounded-full border border-border transition-[transform,background-color,color] duration-400 ease-[var(--ease-drift)]',
                                                        isOpen
                                                            ? 'rotate-45 bg-ink text-paper'
                                                            : 'text-ink-soft',
                                                    )}
                                                >
                                                    <Plus className="size-4" />
                                                </span>
                                            </button>
                                        </dt>

                                        <AnimatePresence initial={false}>
                                            {isOpen && (
                                                <motion.dd
                                                    id={panelId}
                                                    aria-labelledby={buttonId}
                                                    initial={reduced ? false : { height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={reduced ? undefined : { height: 0, opacity: 0 }}
                                                    transition={{
                                                        height: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
                                                        opacity: { duration: 0.28 },
                                                    }}
                                                    className="overflow-hidden"
                                                >
                                                    <p className="max-w-2xl pb-7 text-base leading-relaxed text-ink-soft">
                                                        {faq.a}
                                                    </p>
                                                </motion.dd>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </Reveal>
                            );
                        })}
                    </dl>
                </div>
            </div>
        </section>
    );
}
