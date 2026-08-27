/**
 * The storyboard's first frame: the mark, the wordmark, the rule.
 *
 * Its own module, and deliberately free of any Remotion import — that is the
 * whole point of it existing separately from the composition that also uses
 * it. `<Preloader>` renders this before the player chunk has arrived, and a
 * single import of `remotion` in this file's path pulls the entire runtime
 * (95kB gzipped) into the main bundle, which is exactly the cost the split
 * exists to avoid. Measured: leaving it in the composition took the entry
 * chunk from 125kB to 192kB gzipped.
 *
 * The badge is the mark file the header already serves — 17kB, cached, and on
 * screen the instant React mounts. The wordmark is set in type rather than
 * fetched as a lockup image for the same reason.
 */
export default function IntroMark({ scale = 1 }) {
    const s = Math.max(0.42, Math.min(scale, 1.25));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 * s }}>
            <img
                src="/brand/nomadninja-mark-256.webp"
                srcSet="/brand/nomadninja-mark-128.webp 128w, /brand/nomadninja-mark-256.webp 256w"
                sizes={`${Math.round(230 * s)}px`}
                alt=""
                width={Math.round(230 * s)}
                height={Math.round(222 * s)}
                style={{ width: 230 * s, height: 'auto' }}
                decoding="async"
                draggable={false}
            />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 * s }}>
                <span
                    style={{
                        fontWeight: 800,
                        fontSize: 40 * s,
                        letterSpacing: '0.03em',
                        color: 'var(--ink)',
                        lineHeight: 1,
                    }}
                >
                    NOMAD<span style={{ color: 'var(--shu-600)' }}>NINJA</span>
                </span>
                <span
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12 * s,
                        fontSize: 11 * s,
                        letterSpacing: '0.28em',
                        color: 'var(--ink-soft)',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                    }}
                >
                    <Rule s={s} />
                    TRAVEL. EXPLORE. CONQUER.
                    <Rule s={s} flip />
                </span>
            </div>
        </div>
    );
}

/** The tapered brush dashes either side of the tagline in the artwork. */
function Rule({ s, flip }) {
    return (
        <svg
            width={34 * s}
            height={6 * s}
            viewBox="0 0 34 6"
            aria-hidden="true"
            style={{ transform: flip ? 'scaleX(-1)' : undefined, flexShrink: 0 }}
        >
            <path d="M0 3 Q 10 1.6 22 2.6 L34 3 L22 3.6 Q 10 4.4 0 3 Z" fill="var(--ink)" opacity="0.55" />
        </svg>
    );
}
