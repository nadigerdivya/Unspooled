import { useCallback, useEffect, useRef, useState } from "react";
import "./InfinitePhotoGallery.css";
import { fetchNaturePhotos } from "./picsum";

const PAGE_SIZE = 20;
const BACK_TO_TOP_THRESHOLD = 480;

export default function InfinitePhotoGallery() {
    const [photos, setPhotos] = useState([]);
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const [activeIndex, setActiveIndex] = useState(null);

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

    const activePhoto = isLightboxOpen ? photos[activeIndex] : null;
    const isInitialLoad = isLoading && photos.length === 0;

    return (
        <div className="gallery">
            <header className="gallery__header">
                <p className="gallery__kicker">A reel that never runs out</p>
                <div className="gallery__title-row">
                    <h1 className="gallery__title">Unspooled</h1>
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
                                    <button
                                        type="button"
                                        className="gallery__frame-button"
                                        onClick={() => openLightbox(index)}
                                        aria-label={`View photo by ${photo.name}`}
                                    >
                                        <figure className="gallery__frame-inner">
                                            <img
                                                src={photo.thumbnailUrl}
                                                alt={photo.name}
                                                loading="lazy"
                                                className="gallery__image"
                                            />
                                            <figcaption className="gallery__caption">
                                                <span className="gallery__caption-name">{photo.name}</span>
                                            </figcaption>
                                        </figure>
                                    </button>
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
                        <img src={activePhoto.fullUrl} alt={activePhoto.name} className="lightbox__image" />
                        <figcaption className="lightbox__caption">
                            <span className="lightbox__caption-name">{activePhoto.name}</span>
                            <span className="lightbox__caption-id">
                                {activeIndex + 1} of {photos.length}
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