import { useEffect, useRef, useState } from 'react';

export default function ShimmerImage({
  src,
  alt,
  className = '',
  wrapperClassName = 'relative h-full w-full overflow-hidden rounded-xl',
  shimmerClassName = 'rounded-xl',
  loading = 'lazy',
  decoding = 'async',
}) {
  const imgRef = useRef(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const isLoaded = loadedSrc === src;

  useEffect(() => {
    const el = imgRef.current;
    if (!el || !el.complete || el.naturalWidth <= 0) return undefined;
    const frameId = window.requestAnimationFrame(() => setLoadedSrc(src));
    return () => window.cancelAnimationFrame(frameId);
  }, [src]);

  return (
    <div className={wrapperClassName}>
      {!isLoaded && (
        <div
          aria-hidden="true"
          className={`shimmer-porcelain pointer-events-none absolute inset-0 ${shimmerClassName}`}
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setLoadedSrc(src)}
        className={`${className} transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
