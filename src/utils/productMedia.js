export const MAX_PRODUCT_MEDIA = 10;

export function isGlbModelUrl(url = '') {
  const clean = String(url || '').trim();
  return /\.(glb|gltf)(\?.*)?$/i.test(clean) || clean.startsWith('data:model/gltf');
}

/**
 * Returns an ordered, deduplicated list of product media items (max 10 total across
 * images, .glb/.gltf 3D models, and 3D tilt images).
 */
export function getProductMediaList(product) {
  if (!product || typeof product !== 'object') return [];

  if (Array.isArray(product.media) && product.media.length > 0) {
    const seen = new Set();
    const list = [];
    for (let i = 0; i < product.media.length; i += 1) {
      const entry = product.media[i];
      const url = String(entry?.url || '').trim();
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const rawType = entry?.type;
      const type =
        rawType === 'glb' || rawType === 'image3d' || rawType === 'image'
          ? rawType
          : isGlbModelUrl(url)
            ? 'glb'
            : 'image';
      list.push({
        id: entry?.id || `m-${i}`,
        type,
        url,
      });
      if (list.length >= MAX_PRODUCT_MEDIA) break;
    }
    return list;
  }

  const list = [];
  const seen = new Set();

  if (Array.isArray(product.images)) {
    product.images.forEach((rawUrl, i) => {
      const url = String(rawUrl || '').trim();
      if (!url || seen.has(url) || list.length >= MAX_PRODUCT_MEDIA) return;
      seen.add(url);
      list.push({ id: `img-${i}`, type: 'image', url });
    });
  }

  const modelUrl = String(product.model3dUrl || '').trim();
  if (modelUrl && !seen.has(modelUrl) && list.length < MAX_PRODUCT_MEDIA) {
    seen.add(modelUrl);
    list.push({ id: 'model-0', type: 'glb', url: modelUrl });
  }

  const img3dUrl = String(product.image3dUrl || '').trim();
  if (img3dUrl && !seen.has(img3dUrl) && list.length < MAX_PRODUCT_MEDIA) {
    seen.add(img3dUrl);
    list.push({ id: 'img3d-0', type: 'image3d', url: img3dUrl });
  }

  return list;
}

/**
 * Derives legacy compatibility fields alongside the unified media array.
 */
export function buildProductMediaPayload(mediaItems = []) {
  const cleanMedia = getProductMediaList({ media: mediaItems });
  const images = cleanMedia.filter((m) => m.type === 'image').map((m) => m.url);
  const firstGlb = cleanMedia.find((m) => m.type === 'glb')?.url || '';
  const firstImg3d = cleanMedia.find((m) => m.type === 'image3d')?.url || '';

  return {
    media: cleanMedia,
    images,
    model3dUrl: firstGlb,
    image3dUrl: firstImg3d,
    model3dType: firstGlb ? 'glb' : firstImg3d ? 'image3d' : 'none',
  };
}
