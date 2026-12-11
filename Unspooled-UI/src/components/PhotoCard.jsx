import { useCaption } from "./useCaption";

// Example card — merge this into your existing card component.
// `photo` is a Picsum item: { id, author, download_url }
export default function PhotoCard({ photo }) {
    // A smaller Picsum URL keeps downloads fast for the backend.
    const imageUrl = `https://picsum.photos/id/${photo.id}/600/600`;
    const { caption, loading, error, generate } = useCaption(imageUrl);

    return (
        <div className="card">
            <img src={imageUrl} alt={caption || `Photo by ${photo.author}`} />

            <div className="card-overlay">
                {caption && <p className="card-caption">{caption}</p>}
                {error && <p className="card-error">Couldn't caption: {error}</p>}
                <p className="card-author">Photo by {photo.author}</p>

                {!caption && (
                    <button onClick={generate} disabled={loading}>
                        {loading ? "Thinking…" : "Generate caption"}
                    </button>
                )}
            </div>
        </div>
    );
}