import { useCallback, useEffect, useRef, useState } from "react";
import "@fontsource/shrikhand"; // retro display font for the title
import "./InfinitePhotoGallery.css";
import { fetchNaturePhotos } from "./picsum";
import PhotoCard from "./PhotoCard";
import { getCachedCaption } from "./hooks/useCaption";

const PAGE_SIZE = 20;
const BACK_TO_TOP_THRESHOLD = 480;

// Start downloading a big image before it's needed (on hover, or for the
// next/previous photo in the lightbox), so it's already cached when shown.
const preloaded = new Set();   // downloads we've started
const loadedUrls = new Set();  // downloads that have finished
function preloadImage(url) {
    if (!url || preloaded.has(url)) return;
    preloaded.add(url);
    const img = new Image();
    img.onload = () => loadedUrls.add(url);
    img.src = url;
}

// Retro cassette logo (inline SVG, no image file needed).
// Olive shell, cream label with 70s stripes, brown tape wound on the reels.
// The hubs have the class "cassette__reel" so CSS can spin them.
function CassetteIcon() {
    const OLIVE = "#484812";
    const DARK = "#26260a";
    const CREAM = "#f1f1de";

    // a reel hub with 6 teeth
    const hub = (cx, cy) => (
        <g className="cassette__reel">
            <circle cx={cx} cy={cy} r="2.9" fill={CREAM} />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
                <rect
                    key={deg}
                    x={cx - 0.45}
                    y={cy - 2.9}
                    width="0.9"
                    height="1.2"
                    fill={DARK}
                    transform={`rotate(${deg} ${cx} ${cy})`}
                />
            ))}
            <circle cx={cx} cy={cy} r="0.9" fill={DARK} />
        </g>
    );

    return (
        <svg className="cassette" viewBox="0 0 64 42" aria-hidden="true">
            {/* shell */}
            <rect x="1" y="1" width="62" height="40" rx="5" fill={OLIVE} stroke={DARK} strokeWidth="1.5" />
            {/* corner screws */}
            {[[5, 5], [59, 5], [5, 37], [59, 37]].map(([x, y]) => (
                <g key={`${x}-${y}`}>
                    <circle cx={x} cy={y} r="1.4" fill="#d9d9bf" />
                    <line x1={x - 0.8} y1={y} x2={x + 0.8} y2={y} stroke={DARK} strokeWidth="0.5" />
                </g>
            ))}
            {/* label */}
            <rect x="7" y="4.5" width="50" height="23" rx="2.5" fill={CREAM} />
            {/* handwritten title squiggle + "A" side marker */}
            <path
                d="M15 8.2 q1.5 -1.8 3 0 t3 0 t3 0 t3 0 t3 0 t3 0"
                fill="none"
                stroke={OLIVE}
                strokeWidth="0.9"
                strokeLinecap="round"
            />
            <circle cx="11" cy="8" r="2" fill="#d9682b" />
            <path d="M10.2 9 L11 6.9 L11.8 9 M10.5 8.3 H11.5" fill="none" stroke={CREAM} strokeWidth="0.55" />
            {/* tape window */}
            <rect x="15" y="10.5" width="34" height="11" rx="5.5" fill={DARK} />
            {/* wound tape: more on the left reel */}
            <circle cx="23" cy="16" r="4.9" fill="#7a4a22" />
            <circle cx="41" cy="16" r="3.7" fill="#7a4a22" />
            {hub(23, 16)}
            {hub(41, 16)}
            {/* 70s stripes */}
            <rect x="7" y="22.6" width="50" height="1.6" fill="#e8a33d" />
            <rect x="7" y="24.6" width="50" height="1.6" fill="#d9682b" />
            {/* bottom guide with holes */}
            <path d="M17 41 L20.5 31 H43.5 L47 41 Z" fill="#3a3a0e" stroke={DARK} strokeWidth="1" />
            <circle cx="26" cy="36" r="1.5" fill="#d9d9bf" />
            <circle cx="38" cy="36" r="1.5" fill="#d9d9bf" />
            <rect x="30.8" y="34.2" width="2.4" height="2.4" rx="0.4" fill="#d9d9bf" />
        </svg>
    );
}

// Lightbox image inside a fixed-size "stage", so the frame never jumps
// between photos.
// - Already downloaded (preloaded)? Show it immediately, no placeholder.
// - Not yet? Show the blurred thumbnail, then fade the full image in on top.
function LightboxImage({ photo }) {
    const [loaded, setLoaded] = useState(() => loadedUrls.has(photo.fullUrl));
    return (
        <div className="lightbox__stage">
            {!loaded && (
                <img
                    src={photo.thumbnailUrl}
                    alt=""
                    aria-hidden="true"
                    className="lightbox__image lightbox__image--placeholder"
                />
            )}
            <img
                src={photo.fullUrl}
                alt={photo.name}
                className={`lightbox__image lightbox__image--full ${loaded ? "is-loaded" : ""}`}
                onLoad={() => {
                    loadedUrls.add(photo.fullUrl);
                    setLoaded(true);
                }}
            />
        </div>
    );
}

export default function InfinitePhotoGallery() {
    const [photos, setPhotos] = useState([]);
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const [activeIndex, setActiveIndex] = useState(null);
    const [copied, setCopied] = useState(false);

    const isFetchingRef = useRef(false);
    const lastItemRef = useRef(null);
    const observerRef = useRef(null);

    const fetchPage = useCallback(async (pageToFetch) => {
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;
        setIsLoading(true);
        setError(null);

        try {
            const { photos: newPhotos, hasMore: more } = await fetchNaturePhotos({
                page: pageToFetch,
                limit: PAGE_SIZE,
            });

            setPhotos((prev) => (pageToFetch === 1 ? newPhotos : [...prev, ...newPhotos]));
            setHasMore(more);
            setPage(pageToFetch);
        } catch (err) {
            setError(err.message || "Something went wrong while loading photos.");
        } finally {
            isFetchingRef.current = false;
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPage(1);
    }, [fetchPage]);

    useEffect(() => {
        if (!hasMore || error) return undefined;
        const node = lastItemRef.current;
        if (!node) return undefined;

        observerRef.current?.disconnect();

        const observer = new IntersectionObserver(
            (entries) => {
                const [entry] = entries;
                if (entry.isIntersecting && !isFetchingRef.current) {
                    fetchPage(page + 1);
                }
            },
            { rootMargin: "300px" }
        );

        observer.observe(node);
        observerRef.current = observer;

        return () => observer.disconnect();
    }, [photos, hasMore, error, page, fetchPage]);

    const handleRetry = () => fetchPage(page === 1 ? 1 : page + 1);

    useEffect(() => {
        let ticking = false;
        const handleScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                setShowBackToTop(window.scrollY > BACK_TO_TOP_THRESHOLD);
                ticking = false;
            });
        };
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const handleBackToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

    const isLightboxOpen = activeIndex !== null;
    const openLightbox = (index) => setActiveIndex(index);
    const closeLightbox = useCallback(() => setActiveIndex(null), []);
    const showPrev = useCallback(() => {
        setActiveIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
    }, [photos.length]);
    const showNext = useCallback(() => {
        setActiveIndex((i) => (i === null ? null : (i + 1) % photos.length));
    }, [photos.length]);

    useEffect(() => {
        if (!isLightboxOpen) return undefined;
        const handleKeyDown = (e) => {
            if (e.key === "Escape") closeLightbox();
            if (e.key === "ArrowLeft") showPrev();
            if (e.key === "ArrowRight") showNext();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isLightboxOpen, closeLightbox, showPrev, showNext]);

    useEffect(() => {
        document.body.style.overflow = isLightboxOpen ? "hidden" : "";
        return () => { document.body.style.overflow = ""; };
    }, [isLightboxOpen]);

    // While the lightbox is open, preload the previous and next photos
    // so the arrow keys feel instant.
    useEffect(() => {
        if (activeIndex === null || photos.length === 0) return;
        const n = photos.length;
        preloadImage(photos[(activeIndex + 1) % n]?.fullUrl);
        preloadImage(photos[(activeIndex - 1 + n) % n]?.fullUrl);
    }, [activeIndex, photos]);

    const activePhoto = isLightboxOpen ? photos[activeIndex] : null;
    const isInitialLoad = isLoading && photos.length === 0;

    return (
        <div className="gallery">
            <header className="gallery__header">
                <div className="gallery__header-inner">
                    {/* reels spin while photos are loading */}
                    <h1 className={`gallery__title ${isLoading ? "is-loading" : ""}`}>
                        <CassetteIcon />
                        Unspooled
                    </h1>
                    <p className="gallery__kicker">A reel that never runs out</p>
                </div>
            </header>

            <main>
                {isInitialLoad ? (
                    <div className="gallery__status" role="status" aria-live="polite">
                        <span className="gallery__spinner" aria-hidden="true" />
                        <span>Loading photos…</span>
                    </div>
                ) : (
                    <ul className="gallery__grid" data-testid="photo-grid">
                        {photos.map((photo, index) => {
                            const isLast = index === photos.length - 1;
                            return (
                                <li
                                    key={`${photo.id}-${index}`}
                                    className="gallery__item"
                                    ref={isLast ? lastItemRef : null}
                                    data-testid="photo-item"
                                >
                                    <PhotoCard
                                        photo={photo}
                                        onOpen={() => openLightbox(index)}
                                        onHover={() => preloadImage(photo.fullUrl)}
                                    />
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="gallery__footer" role="status" aria-live="polite">
                    {isLoading && !isInitialLoad && (
                        <div className="gallery__status">
                            <span className="gallery__spinner" aria-hidden="true" />
                            <span>Loading more…</span>
                        </div>
                    )}
                    {error && (
                        <div className="gallery__error">
                            <p>{error}</p>
                            <button type="button" className="gallery__retry" onClick={handleRetry}>
                                Retry
                            </button>
                        </div>
                    )}
                    {!hasMore && !error && photos.length > 0 && (
                        <p className="gallery__end">No more items</p>
                    )}
                </div>
            </main>

            {isLightboxOpen && (
                <div
                    className="lightbox"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${activePhoto.name} full view`}
                    onClick={closeLightbox}
                >
                    <button type="button" className="lightbox__close" onClick={closeLightbox} aria-label="Close">✕</button>
                    <button
                        type="button"
                        className="lightbox__nav lightbox__nav--prev"
                        onClick={(e) => { e.stopPropagation(); showPrev(); }}
                        aria-label="Previous"
                    >‹</button>
                    <figure className="lightbox__figure" onClick={(e) => e.stopPropagation()}>
                        {/* key makes React reset the loading state for each new photo */}
                        <LightboxImage key={activePhoto.id} photo={activePhoto} />
                        <figcaption className="lightbox__caption">
                            <span className="lightbox__caption-text">
                                <span className="lightbox__caption-name">{activePhoto.name}</span>
                                {getCachedCaption(activePhoto.thumbnailUrl) && (
                                    <span className="lightbox__caption-ai">
                                        {getCachedCaption(activePhoto.thumbnailUrl)}
                                    </span>
                                )}
                            </span>
                            <span className="lightbox__caption-id">
                                {/* Dev-only helper for collecting gold examples:
                                    copies "id <tab> stock caption" for a spreadsheet */}
                                {import.meta.env.DEV && (
                                    <button
                                        type="button"
                                        className="lightbox__copy"
                                        onClick={async () => {
                                            const caption = getCachedCaption(activePhoto.thumbnailUrl) ?? "";
                                            await navigator.clipboard.writeText(`${activePhoto.id}\t${caption}`);
                                            setCopied(true);
                                            setTimeout(() => setCopied(false), 1500);
                                        }}
                                    >
                                        {copied ? "Copied!" : `Copy #${activePhoto.id} + caption`}
                                    </button>
                                )}
                                <span>{activeIndex + 1} of {photos.length}</span>
                            </span>
                        </figcaption>
                    </figure>
                    <button
                        type="button"
                        className="lightbox__nav lightbox__nav--next"
                        onClick={(e) => { e.stopPropagation(); showNext(); }}
                        aria-label="Next"
                    >›</button>
                </div>
            )}

            {showBackToTop && (
                <button type="button" className="gallery__back-to-top" onClick={handleBackToTop} aria-label="Back to top">
                    ↑ Top
                </button>
            )}
        </div>
    );
}