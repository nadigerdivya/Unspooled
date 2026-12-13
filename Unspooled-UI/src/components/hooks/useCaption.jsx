import { useEffect, useState } from "react";

const API_URL = "http://localhost:8000/caption";

// Captions already fetched in this browser tab: imageUrl -> caption.
// Lets the lightbox show a card's caption, and avoids asking twice.
const captionCache = new Map();

export function getCachedCaption(imageUrl) {
    return captionCache.get(imageUrl) ?? null;
}

// Asks the caption API for `imageUrl`, but only once `enabled` is true
// (the card sets it when it scrolls into view).
export function useCaption(imageUrl, enabled) {
    const cached = captionCache.get(imageUrl);
    const [caption, setCaption] = useState(cached ?? null);
    const [status, setStatus] = useState(cached ? "done" : "idle"); // idle | loading | done | error

    useEffect(() => {
        if (!enabled || captionCache.has(imageUrl)) return undefined;

        const controller = new AbortController();
        setStatus("loading");

        fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image_url: imageUrl }),
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) throw new Error(`Caption API returned ${res.status}`);
                return res.json();
            })
            .then((data) => {
                captionCache.set(imageUrl, data.caption);
                setCaption(data.caption);
                setStatus("done");
            })
            .catch((err) => {
                if (err.name === "AbortError") return; // card went away; not an error
                console.warn("Caption failed:", err.message);
                setStatus("error");
            });

        // If the card unmounts before the answer arrives, cancel the request.
        return () => controller.abort();
    }, [imageUrl, enabled]);

    return { caption, status };
}