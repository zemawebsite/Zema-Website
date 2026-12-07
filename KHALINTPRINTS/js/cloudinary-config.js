/**
 * KHALINT MEDIA & PRINTS - CLOUDINARY UPLOAD CONTROLLER (cloudinary-config.js)
 * 
 * Handles client-side high-DPI artwork and media uploads directly to Cloudinary CDN.
 */

const CLOUDINARY_CONFIG = {
    cloudName: "dhosly6r",
    uploadPreset: "khalint_artwork"
};

/**
 * Upload a file directly to Cloudinary
 * @param {File} file - The file object from <input type="file">
 * @param {Function} onProgress - Optional callback for upload progress percentage (0-100)
 * @returns {Promise<Object>} Returns Cloudinary response metadata (secure_url, publicId, format, sizeBytes, originalFilename)
 */
async function uploadToCloudinary(file, onProgress = null) {
    if (!CLOUDINARY_CONFIG.cloudName || CLOUDINARY_CONFIG.cloudName === "YOUR_CLOUD_NAME") {
        console.warn("Cloudinary Notice: Please set your Cloud Name and Unsigned Upload Preset in js/cloudinary-config.js");
    }

    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/auto/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', url);

        if (onProgress && xhr.upload) {
            xhr.upload.onprogress = (e) => {
                if (e.lengthComputable) {
                    const percentComplete = Math.round((e.loaded / e.total) * 100);
                    onProgress(percentComplete);
                }
            };
        }

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                const response = JSON.parse(xhr.responseText);
                resolve({
                    url: response.secure_url,
                    publicId: response.public_id,
                    format: response.format,
                    sizeBytes: response.bytes,
                    originalFilename: response.original_filename
                });
            } else {
                reject(new Error(`Cloudinary upload failed: ${xhr.statusText}`));
            }
        };

        xhr.onerror = () => reject(new Error('Network error during Cloudinary upload'));
        xhr.send(formData);
    });
}
