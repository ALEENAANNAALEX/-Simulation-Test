/**
 * Loads an image from a source (URL or File object).
 * @param {string|File} src 
 * @returns {Promise<HTMLImageElement>}
 */
export async function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(e);

        if (src instanceof File) {
            const reader = new FileReader();
            reader.onload = (e) => (img.src = e.target.result);
            reader.readAsDataURL(src);
        } else {
            img.src = src;
        }
    });
}

/**
 * Sets the canvas internal resolution to match the media.
 * Visual size is handled by CSS (width: 100%, height: 100%, object-fit: contain).
 * @param {HTMLCanvasElement} canvas 
 * @param {HTMLImageElement|HTMLVideoElement} media 
 */
export function resizeCanvasToDisplaySize(canvas, media) {
    canvas.width = media.videoWidth || media.width;
    canvas.height = media.videoHeight || media.height;
}
