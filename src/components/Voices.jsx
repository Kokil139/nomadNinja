import Reveal from '@/components/motion/Reveal';
import SectionLabel from '@/components/SectionLabel';
import { VOICES } from '@/lib/site';

/**
 * Two testimonials, set as pull quotes rather than cards.
 *
 * A quote in a bordered box with a five-star row reads as marketing furniture;
 * the same words at display size, attributed underneath, read as something a
 * person said. The portraits are small on purpose — they are attribution, not
 * the subject.
 */
export default function Voices() {
    return (
        <section className="relative bg-shell py-24 sm:py-32">
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <Reveal>
                    <SectionLabel index={5} jp="声">In their words</SectionLabel>
                </Reveal>

                <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-20">
                    {VOICES.map((voice, i) => (
                        <Reveal key={voice.name} delay={i * 0.1}>
                            <figure className="flex h-full flex-col justify-between gap-8">
                                <blockquote className="font-display text-[clamp(1.6rem,3.2vw,2.75rem)] text-ink">
                                    {/* 「」 rather than curly quotes: the marks a
                                        Japanese page would set. They sit on the
                                        baseline instead of hanging, so the pull
                                        quote's first line stays optically
                                        aligned with the label above it. */}
                                    <span aria-hidden="true" className="kanji text-shu-600">「</span>
                                    {voice.quote}
                                    <span aria-hidden="true" className="kanji text-shu-600">」</span>
                                </blockquote>

                                {/* Attribution in type, with a rule instead of
                                    a portrait. The artwork library has no
                                    people in it, and a cropped landscape in a
                                    56px circle beside a name does not read as a
                                    person — it reads as an avatar that failed
                                    to load. */}
                                <figcaption className="flex items-center gap-4 border-t border-border pt-5">
                                    <span aria-hidden="true" className="kanji text-lg text-shu-600">
                                        声
                                    </span>
                                    <span className="flex flex-col gap-1">
                                        <span className="text-sm font-semibold text-ink">{voice.name}</span>
                                        <span className="label">{voice.trip}</span>
                                    </span>
                                </figcaption>
                            </figure>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
