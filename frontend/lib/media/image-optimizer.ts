/**
 * Client-side Image Optimization Pipeline
 * Automatically downscales and compresses photos (JPEG/PNG/WebP) before upload
 * to save network bandwidth in the field and prevent VPS disk bloat.
 */

export interface CompressionOptions {
  maxDimension?: number;
  quality?: number;
  mimeType?: string;
}

export async function compressImageFile(
  file: File,
  options: CompressionOptions = {}
): Promise<File> {
  const {
    maxDimension = 1600,
    quality = 0.8,
    mimeType = 'image/jpeg',
  } = options;

  // Non-images (e.g., PDF) or non-browser environments pass through untouched
  if (!file || !file.type.startsWith('image/') || typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  // Already tiny files (< 300KB) don't need heavy compression unless very large dimensions
  if (file.size <= 300 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onerror = () => resolve(file);
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(file);
        img.onload = () => {
          let { width, height } = img;

          // Compute aspect ratio scaling
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(file);
            return;
          }

          // Fill white background in case of transparent PNG converted to JPEG
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (!blob || blob.size >= file.size) {
                // If compressed blob is somehow larger or failed, keep original
                resolve(file);
                return;
              }

              const newFileName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
              const compressedFile = new File([blob], newFileName, {
                type: mimeType,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            },
            mimeType,
            quality
          );
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    } catch {
      resolve(file);
    }
  });
}
