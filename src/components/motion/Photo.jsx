import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { MEDIA, srcSet, src as srcFor } from '@/lib/media-manifest';
import { cn } from '@/lib/utils';

/**
 * A photograph, with the three things every photograph on this site needs.
 *
 * 1. **Blur-up.** The 20px LQIP from the manifest is painted as a scaled
 *    background behind the real file, so a slow connection sees the shape and
 *    colour of the image immediately rather than a grey hole. It is a
 *    background rather than a second `<img>` because a background needs no
 *    layout and cannot be mistaken for content by a screen reader.
 *
 * 2. **A reserved box.** The wrapper carries the intrinsic aspect ratio from
 *    the manifest, so nothing reflows when the file lands. `object-cover`
 *    then crops to whatever the caller asked for.
 *
 * 3. **Optional parallax.** `parallax` drifts the image inside its own frame
 *    against the page scroll. The image is deliberately over-scaled by
 *    `1 + parallax/50` so the drift can never expose an edge — the usual bug
 *    with this effect is a sliver of background at the top or bottom of the
 *    travel.
 *
 * Under reduced motion the parallax is not slowed, it is skipped: no scroll
 * link is created at all.
 */
export default function Photo({
    name,
    alt,
    className,
    imgClassName,
    sizes = '100vw',
    priority = false,
    /* Overrides the lazy default without dragging `fetchPriority: high` and
       synchronous decoding along with it — which is what a marquee needs: its
       second copy sits far off-screen, so a lazy image there never loads until
       it scrolls in, and then pops. */
    loading,
    parallax = 0,
    ratio,
    children,
    ...rest
}) {
    const ref = useRef(null);
    const imgRef = useRef(null);
    const reduced = useReducedMotion();
    const [loaded, setLoaded] = useState(false);
    const entry = MEDIA[name];

    /**
     * An image that is already in the cache when React attaches its listener
     * never fires `load`, and the component would sit on its LQIP forever.
     * That is not an edge case here: the hero poster is `<link rel=preload>`ed
     * from index.html precisely so it arrives early, and every image is cached
     * on a second visit.
     *
     * `complete` is the synchronous answer to "did I miss it", so check it on
     * mount and whenever the source changes.
     */
    const markLoaded = useCallback(() => setLoaded(true), []);
    useEffect(() => {
        if (imgRef.current?.complete) setLoaded(true);
    }, [name]);

    /* Hooks cannot sit behind a flag, so the scroll link is always created
       and the *output range* is what collapses when it is not wanted. */
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start end', 'end start'],
    });
    const travel = reduced ? 0 : parallax;
    const y = useTransform(scrollYProgress, [0, 1], [`${-travel}%`, `${travel}%`]);

    if (!entry) {
        if (import.meta.env.DEV) {
            console.warn(`Photo: "${name}" is not in the media manifest. Run \`npm run media\`.`);
        }
        return null;
    }

    const overscan = 1 + travel / 50;

    return (
        <div
            ref={ref}
            className={cn('relative overflow-hidden', className)}
            style={{
                aspectRatio: ratio ?? `${entry.w} / ${entry.h}`,
                /* Held behind the image until it decodes, then irrelevant —
                   but it also fills the letterbox if the caller's ratio is
                   wider than the source. */
                backgroundImage: `url(${entry.lqip})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
            }}
            {...rest}
        >
            <motion.img
                src={srcFor(name)}
                srcSet={srcSet(name)}
                sizes={sizes}
                alt={alt}
                width={entry.w}
                height={entry.h}
                loading={loading ?? (priority ? 'eager' : 'lazy')}
                /* Lowercase. React 18 does not know `fetchPriority` as a DOM
                   property and warns on every render of every priority
                   photograph; the lowercase attribute is passed straight
                   through and is what the HTML spec calls it anyway. */
                fetchpriority={priority ? 'high' : 'auto'}
                decoding={priority ? 'sync' : 'async'}
                ref={imgRef}
                onLoad={markLoaded}
                style={{
                    y,
                    scale: overscan,
                    willChange: travel ? 'transform' : undefined,
                }}
                className={cn(
                    'absolute inset-0 h-full w-full object-cover',
                    /* Cross-fade from the LQIP. Opacity only — a scale here
                       would fight the parallax transform. */
                    'transition-opacity duration-700 ease-[var(--ease-drift)]',
                    loaded ? 'opacity-100' : 'opacity-0',
                    imgClassName,
                )}
            />
            {children}
        </div>
    );
}
