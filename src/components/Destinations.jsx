import Marquee from '@/components/Marquee';
import PlacesDeck from '@/components/PlacesDeck';
import Reveal from '@/components/motion/Reveal';
import SectionLabel from '@/components/SectionLabel';
import { DESTINATIONS } from '@/lib/site';

/**
 * Where we disappear to.
 *
 * The eight places used to be a masonry grid — every card the same object,
 * arriving the same way, differing only in how many rows it spanned. It read
 * as a catalogue, which is the opposite of what the copy above it claims:
 * *knowing a place beats collecting it*. A grid is exactly how you collect
 * places.
 *
 * They are a **deck** now: one card at a time, held, thrown away to reach the
 * next. See `PlacesDeck` for how it is driven. The section keeps its header
 * and its marquee — the interaction changed, the identity did not.
 */
export default function Destinations() {
    return (
        <section id="places" className="relative bg-paper py-24 sm:py-32">
            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <Reveal>
                            <SectionLabel index={2} jp="地">Where we disappear to</SectionLabel>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <h2 className="mt-5 max-w-2xl font-display text-[clamp(2.5rem,6vw,5.5rem)] text-ink">
                                Eight places worth the <em className="italic text-shu-600">detour</em>.
                            </h2>
                        </Reveal>
                    </div>
                    <Reveal delay={0.16}>
                        <p className="max-w-xs text-sm leading-relaxed text-ink-soft">
                            Forty-seven prefectures, and we keep going back to the
                            same handful. Knowing a place beats collecting it.
                        </p>
                    </Reveal>
                </div>
            </div>

            {/* The velocity ticker. Full-bleed, so it sits outside the
                container rather than inside it — and it scrolls the same eight
                photographs the deck below deals, which is what makes it a
                heading for the section instead of decoration. */}
            <Marquee
                images={DESTINATIONS.map((destination) => destination.image)}
                className="my-14 sm:my-16"
            />

            <div className="mx-auto max-w-[100rem] px-6 sm:px-10 lg:px-14">
                <PlacesDeck />
            </div>
        </section>
    );
}
