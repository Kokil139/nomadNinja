import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Menu, X } from 'lucide-react';
import Magnetic from '@/components/motion/Magnetic';
import { BRAND, CTA, NAV } from '@/lib/site';
import { logoRatio, logoSrc, logoSrcSet } from '@/lib/brand-logo';
import { cn } from '@/lib/utils';

/** Past this the header sits over paper rather than over the hero video. */
const FROST_AT = 80;

/**
 * The badge alone, not the full lockup: the artwork stacks its wordmark under
 * the badge, so the whole thing is nearly square and would shrink to nothing
 * in a 4rem bar. The name is set beside it in the UI face — the same
 * geometric sans register the drawn wordmark is in, which sits next to the
 * badge as a companion rather than as a second, slightly wrong logo.
 *
 * `Ninja` takes the brand red, as it does in the artwork — but only once the
 * bar has frosted. `shu-600` is the logo's own `NINJA` colour and is 7.0:1 on
 * paper, which is exactly right on the frosted bar and hopeless over the hero:
 * a crimson that dark on a sunrise is a smudge. Over the video the word takes
 * `gold-300` instead — the koi's bone-cream fin, light enough to read against
 * the brightest part of the sky and still visibly not paper.
 */
function Wordmark({ frosted }) {
    return (
        <>
            <img
                src={logoSrc('mark')}
                srcSet={logoSrcSet('mark')}
                sizes="36px"
                alt=""
                width={36}
                height={36}
                style={{ aspectRatio: logoRatio('mark') }}
                className="h-9 w-auto shrink-0"
                decoding="async"
                draggable={false}
            />
            <span className="font-sans text-base font-extrabold tracking-[-0.02em] sm:text-lg">
                Nomad
                <span className={frosted ? 'text-shu-600' : 'text-gold-300'}>Ninja</span>
            </span>
        </>
    );
}

export default function Navbar() {
    const [frosted, setFrosted] = useState(false);
    const [open, setOpen] = useState(false);
    const { scrollY } = useScroll();

    /* Read scroll from the MotionValue rather than a scroll listener, and set
       state only when the boolean actually flips — this must not re-render
       the header on every frame of every scroll. */
    useMotionValueEvent(scrollY, 'change', (v) => {
        const next = v > FROST_AT;
        setFrosted((prev) => (prev === next ? prev : next));
    });

    useEffect(() => {
        if (!open) return undefined;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
        };
    }, [open]);

    /**
     * The drawer locks the body, and React only restores `overflow` on its
     * next commit — which is after this handler returns. Letting the anchor's
     * default navigation run would therefore issue the scroll against a still
     * locked body and it would be silently dropped: every link in the mobile
     * menu would do nothing, while the same links worked on desktop.
     *
     * So: release the lock here, synchronously, and scroll on the next frame.
     */
    const handleNavigate = useCallback((event, href) => {
        event.preventDefault();
        setOpen(false);
        document.body.style.overflow = '';

        requestAnimationFrame(() => {
            document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            /* Keep the address bar honest without a second scroll. */
            window.history.replaceState(null, '', href);
        });
    }, []);

    return (
        <>
            <header
                className={cn(
                    'fixed inset-x-0 top-0 z-50 transition-colors duration-500',
                    frosted ? 'frost' : 'border-b border-transparent',
                )}
            >
                {/* The bar's own scrim, for the half of the page where it is
                    transparent and sitting on a sunrise.

                    Measured against the hero's poster frame, paper-white type
                    on the brightest ground under the bar is 2.96:1 — the links
                    and the wordmark both fail there, and the hero's own top
                    gradient cannot fix it without laying 75% ink over 224px of
                    the photograph. Confining the same weight to the 112px the
                    bar occupies takes the links to 5.6:1 and the wordmark's
                    `gold-300` to 4.4:1, and reads as a vignette rather than a
                    band. It is dropped, not just covered, once the bar frosts
                    and has a real surface of its own. */}
                <div
                    aria-hidden="true"
                    className={cn(
                        'pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/88 via-ink/38 to-transparent transition-opacity duration-500',
                        frosted ? 'opacity-0' : 'opacity-100',
                    )}
                />

                <nav className="relative mx-auto flex h-16 max-w-[100rem] items-center justify-between gap-6 px-6 sm:h-20 sm:px-10 lg:px-14">
                    <a
                        href="#top"
                        onClick={(e) => handleNavigate(e, '#top')}
                        aria-label={`${BRAND.name} — back to the top`}
                        className={cn(
                            'flex items-center gap-2.5 leading-none transition-colors duration-500',
                            frosted ? 'text-ink' : 'text-paper',
                        )}
                    >
                        <Wordmark frosted={frosted} />
                    </a>

                    <ul className="hidden items-center gap-9 lg:flex">
                        {NAV.map((item) => (
                            <li key={item.href}>
                                <a
                                    href={item.href}
                                    onClick={(e) => handleNavigate(e, item.href)}
                                    className={cn(
                                        'group relative flex items-baseline gap-2 text-sm font-medium transition-colors duration-500',
                                        frosted ? 'text-ink-soft hover:text-ink' : 'text-paper hover:text-gold-300',
                                    )}
                                >
                                    {item.label}
                                    {/* The section's own glyph, beside the
                                        label rather than under it: a second
                                        line inside a 64px bar pushes the whole
                                        row off the optical centre. Decorative,
                                        so it is hidden from the accessible
                                        name — which stays "Places", not
                                        "Places chi". */}
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'kanji text-[0.7rem] transition-opacity duration-500',
                                            frosted ? 'text-shu-600 opacity-70' : 'text-gold-300 opacity-80',
                                        )}
                                    >
                                        {item.jp}
                                    </span>
                                    {/* Underline grows from the left rather than
                                        fading in — it reads as a pointer, not a
                                        state change. */}
                                    <span
                                        aria-hidden="true"
                                        className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 ease-[var(--ease-drift)] group-hover:scale-x-100"
                                    />
                                </a>
                            </li>
                        ))}
                    </ul>

                    <div className="flex items-center gap-2">
                        <Magnetic className="hidden sm:inline-flex">
                            <a
                                href={CTA.href}
                                onClick={(e) => handleNavigate(e, CTA.href)}
                                className={cn(
                                    'rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-500',
                                    frosted
                                        ? 'bg-ink text-paper hover:bg-shu-600'
                                        : 'bg-paper text-ink hover:bg-gold-300',
                                )}
                            >
                                {CTA.label}
                            </a>
                        </Magnetic>

                        <button
                            type="button"
                            onClick={() => setOpen(true)}
                            aria-label="Open menu"
                            aria-expanded={open}
                            className={cn(
                                'grid size-10 place-items-center rounded-full transition-colors duration-500 lg:hidden',
                                frosted ? 'text-ink hover:bg-elevate' : 'text-paper hover:bg-paper/15',
                            )}
                        >
                            <Menu className="size-5" />
                        </button>
                    </div>
                </nav>
            </header>

            <AnimatePresence>
                {open && (
                    <motion.div
                        className="fixed inset-0 z-[60] bg-paper lg:hidden"
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <div className="flex h-16 items-center justify-between px-6 sm:h-20 sm:px-10">
                            <span className="flex items-center gap-2.5 leading-none text-ink">
                                <Wordmark frosted />
                            </span>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label="Close menu"
                                className="grid size-10 place-items-center rounded-full text-ink hover:bg-elevate"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <ul className="flex flex-col px-6 pt-6 sm:px-10">
                            {[...NAV, CTA].map((item, i) => (
                                <motion.li
                                    key={item.href}
                                    initial={{ opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.06 + i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                                    className="border-b border-border"
                                >
                                    <a
                                        href={item.href}
                                        onClick={(e) => handleNavigate(e, item.href)}
                                        className="flex items-baseline justify-between gap-4 py-5 font-display text-4xl text-ink"
                                    >
                                        {item.label}
                                        <span aria-hidden="true" className="kanji text-lg text-shu-600">
                                            {item.jp}
                                        </span>
                                    </a>
                                </motion.li>
                            ))}
                        </ul>

                        <p className="px-6 pt-10 label sm:px-10">{BRAND.email}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
