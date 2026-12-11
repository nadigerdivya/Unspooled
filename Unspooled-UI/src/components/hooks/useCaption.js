import { useState } from "react";

const API_URL = "http://localhost:8000";

// Hook: gives a card a generate() function plus caption/loading/error state.
export function useCaption(imageUrl) {
    const [caption, setCaption] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    async function generate() {
        if (loading || caption) return; // don't double-request
        setLoading(true);
        setError(null);

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000); // 20s timeout

        try {
            const res = await fetch(`${API_URL}/caption`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image_url: imageUrl }),
                signal: controller.signal,
            });
            if (!res.ok) throw new Error((await res.json()).detail || res.statusText);
            const data = await res.json();
            setCaption(data.caption);
            console.log(`caption in ${data.ms}ms (cached: ${data.cached})`);
        } catch (e) {
            setError(e.name === "AbortError" ? "Timed out" : e.message);
        } finally {
            clearTimeout(timer);
            setLoading(false);
        }
    }

    return { caption, loading, error, generate };
}