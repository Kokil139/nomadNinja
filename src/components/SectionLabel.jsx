import { NUMERALS } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * The caption that opens every band of the page.
 *
 * Seven sections, counted once in `NUMERALS` rather than seven times in seven
 * files — the old markup hardcoded `(01)`, `(02)` and so on, which is fine
 * until a section is reordered and the numbers quietly stop agreeing with the
 * page.
 *
 * The numeral is set in the accent and the kanji beside the label in the body
 * colour: a carved number and a title, the way a chapter is marked on a
 * scroll. Both glyph spans are `aria-hidden` — the English label is the
 * accessible name, and a screen reader announcing "one dash the code okite" is
 * noise. That is the same rule the whole site follows for Japanese: it sits
 * beside the English, never instead of it.
 *
 * `tone` exists because the page has two grounds. On washi the accent is the
 * brand crimson; on a crimson band there is no red left to accent *with*, so
 * the numeral takes the koi's bone-cream instead — `gold-300` is 5.0:1 on
 * `shu-700` where `shu-600` is 1.2:1, which is to say invisible.
 */
export default function SectionLabel({ index, jp, children, tone = 'ink', className }) {
    const onCrimson = tone === 'crimson';

    return (
        <p
            className={cn(
                'label flex items-center gap-3',
                onCrimson && 'text-washi/70!',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn('kanji', onCrimson ? 'text-gold-300' : 'text-shu-600')}
            >
                {NUMERALS[index]}
            </span>
            <span>{children}</span>
            {jp && (
                <span aria-hidden="true" className="kanji opacity-70">
                    {jp}
                </span>
            )}
        </p>
    );
}
