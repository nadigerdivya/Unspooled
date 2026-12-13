import { useEffect, useRef, useState } from "react";
import { useCaption } from "./hooks/useCaption";

const CAPTION_TEXT = {
    idle: "",
    loading: "Writing caption…",
    error: "Caption unavailable.",
};

export default function PhotoCard({ photo, onOpen, onHover }) {
    const cardRef = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    // Ask for a caption only once the card actually scrolls into view.
    useEffect(() => {
        const node = cardRef.current;
        if (!node) return undefined;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect(); // only need to know once
                }
            },
            { rootMargin: "100px" } // start a little before it's on screen
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    // Send the small thumbnail: faster to download, and BLIP resizes to 384px anyway.
    const { caption, status } = useCaption(photo.thumbnailUrl, isVisible);
    const captionText = status === "done" ? caption : CAPTION_TEXT[status];

    return (
        <button
            ref={cardRef}
            type="button"
            className="card"
            onClick={onOpen}
            onMouseEnter={onHover}
            onFocus={onHover}
            aria-label={`View ${photo.name}`}
        >
            {/* title and AI caption, top-left */}
            <div className="card__text">
                <h2 className="card__title">{photo.name}</h2>
                <p
                    className={`card__caption card__caption--${status}`}
                    aria-live="polite"
                >
                    {captionText}
                </p>
            </div>

            {/* the photo, fully visible */}
            <div className="card__media">
                <img
                    src={photo.thumbnailUrl}
                    alt={caption || photo.name}
                    loading="lazy"
                    className="card__image"
                />
            </div>

            {/* Picsum id, shown only in development (npm run dev) */}
            {import.meta.env.DEV && <span className="card__id">#{photo.id}</span>}

            <span className="card__arrow" aria-hidden="true">→</span>
        </button>
    );
}