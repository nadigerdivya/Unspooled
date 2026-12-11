const PICSUM_LIST_API = "https://picsum.photos/v2/list";

/**
 * Fetches one page of photos from Picsum. Picsum has a finite but large
 * pool (~1000+ images), so past the last page it simply returns an empty
 * array — which is what naturally drives the "no more items" end state.
 */
export async function fetchNaturePhotos({ page, limit }) {
    const response = await fetch(`${PICSUM_LIST_API}?page=${page}&limit=${limit}`);
    if (!response.ok) {
        throw new Error(`Picsum request failed with status ${response.status}`);
    }
    const data = await response.json();

    const photos = data.map((photo) => ({
        id: photo.id,
        name: `Photo by ${photo.author}`,
        thumbnailUrl: `https://picsum.photos/id/${photo.id}/500/650`,
        fullUrl: `https://picsum.photos/id/${photo.id}/1400/1800`,
        sourceUrl: photo.url,
    }));

    return { photos, hasMore: data.length === limit };
}