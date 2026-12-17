const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_LONGEST_SIDE = 1280;
const JPEG_QUALITY = 0.8;

export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  const mime = String(file.type || '').toLowerCase();
  const hasValidMime = mime ? ALLOWED_MIME_TYPES.has(mime) : false;
  const hasValidExt = ALLOWED_EXT_RE.test(file.name || '');

  if (!hasValidMime && !hasValidExt) {
    return `"${file.name}" is not supported. Only JPG, PNG, and WebP images are allowed.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `"${file.name}" exceeds the 5 MB size limit.`;
  }
  return null;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image "${file.name}".`));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to compress image.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

export async function compressImageFile(file) {
  let source = null;
  let srcWidth = 0;
  let srcHeight = 0;
  let cleanup = () => {};

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      source = bitmap;
      srcWidth = bitmap.width;
      srcHeight = bitmap.height;
      cleanup = () => bitmap.close?.();
    } catch {
      source = null;
    }
  }

  if (!source) {
    const img = await loadImageElement(file);
    source = img;
    srcWidth = img.naturalWidth || img.width;
    srcHeight = img.naturalHeight || img.height;
  }

  try {
    const longest = Math.max(srcWidth, srcHeight);
    const scale = longest > MAX_LONGEST_SIDE ? MAX_LONGEST_SIDE / longest : 1;
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is not available.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    const blob = await canvasToBlob(canvas, JPEG_QUALITY);
    const baseName = String(file.name || 'photo').replace(/\.[^.]+$/, '') || 'photo';
    return new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } finally {
    cleanup();
  }
}
