const API_BASE = import.meta.env.VITE_API_URL || '/api';

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read media blob.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

async function tryUploadToBackend(blobOrFile, folder, fileName, mimeType) {
  try {
    const params = new URLSearchParams({
      folder,
      name: fileName || 'upload',
    });
    const res = await fetch(`${API_BASE}/upload?${params.toString()}`, {
      method: 'POST',
      headers: {
        'Content-Type': mimeType || blobOrFile.type || 'application/octet-stream',
        'X-File-Name': fileName || 'upload',
      },
      body: blobOrFile,
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.url || null;
  } catch {
    return null;
  }
}

function compressImageToBlob(file, maxWidth = 1080, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        const supportsAlpha = file.type === 'image/png' || file.type === 'image/webp';
        const outputType = supportsAlpha ? 'image/webp' : 'image/jpeg';

        if (!supportsAlpha) {
          ctx.fillStyle = '#F4F3EF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to process image.'));
              return;
            }
            resolve({ blob, outputType });
          },
          outputType,
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an uploaded image and saves it to backend/uploads/images/ when the Node
 * backend is running (falling back to Data URL in IndexedDB if offline).
 */
export async function compressImageToDataUrl(file, maxWidth = 1080, quality = 0.82) {
  const { blob, outputType } = await compressImageToBlob(file, maxWidth, quality);
  const ext = outputType === 'image/webp' ? '.webp' : '.jpg';
  const baseName = (file.name || 'image').replace(/\.[^/.]+$/, '');
  const uploadedUrl = await tryUploadToBackend(blob, 'images', `${baseName}${ext}`, outputType);
  if (uploadedUrl) return uploadedUrl;
  return await blobToDataUrl(blob);
}

/**
 * Validates and uploads a .glb / .gltf 3D model to backend/uploads/models/
 * (falling back to Data URL in IndexedDB if offline).
 */
export async function read3dModelToDataUrl(file, maxBytes = 25 * 1024 * 1024) {
  const name = (file?.name || '').toLowerCase();
  if (!file || (!name.endsWith('.glb') && !name.endsWith('.gltf'))) {
    throw new Error('Please select a valid .glb or .gltf 3D model file.');
  }

  if (file.size > maxBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `3D model is ${sizeMb} MB (max 25 MB). Please optimize the file or paste a hosted .glb/.gltf URL.`
    );
  }

  if (name.endsWith('.gltf')) {
    const text = await file.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Invalid .gltf JSON file.');
    }
    const externalRefs = [
      ...(Array.isArray(parsed.buffers) ? parsed.buffers : []),
      ...(Array.isArray(parsed.images) ? parsed.images : []),
    ].filter((entry) => entry?.uri && !String(entry.uri).startsWith('data:'));

    if (externalRefs.length > 0) {
      throw new Error(
        'This .gltf file depends on separate .bin or texture files. Please export it as a single self-contained .glb file.'
      );
    }
  }

  const mime = name.endsWith('.gltf') ? 'model/gltf+json' : 'model/gltf-binary';
  const uploadedUrl = await tryUploadToBackend(file, 'models', file.name, mime);
  if (uploadedUrl) return uploadedUrl;

  const dataUrl = await blobToDataUrl(file);
  const base64Part = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
  return `data:${mime};base64,${base64Part}`;
}

/**
 * Validates and uploads a CEO/studio video to backend/uploads/videos/
 * (falling back to Data URL in IndexedDB if offline).
 */
export async function readVideoToDataUrl(file, maxBytes = 50 * 1024 * 1024) {
  if (!file || !file.type.startsWith('video/')) {
    throw new Error('Please select a valid MP4 or WebM video file.');
  }

  if (file.size > maxBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Video is ${sizeMb} MB (max 50 MB). Please compress it or paste an MP4/WebM URL.`
    );
  }

  const uploadedUrl = await tryUploadToBackend(file, 'videos', file.name, file.type);
  if (uploadedUrl) return uploadedUrl;

  return await blobToDataUrl(file);
}
