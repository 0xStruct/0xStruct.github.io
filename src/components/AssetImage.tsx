import React, { useEffect, useState } from 'react';

interface AssetImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  /** Optional explicit fallback URL. Defaults to swapping .webp/.png/.jpg -> .svg */
  fallbackSrc?: string;
}

export function deriveSvgFallback(url: string): string | null {
  if (/\.(webp|png|jpe?g)$/i.test(url)) {
    return url.replace(/\.(webp|png|jpe?g)$/i, '.svg');
  }
  return null;
}

/**
 * Progressive raster-first image with automatic SVG fallback.
 * - Tries the primary WebP/PNG asset first.
 * - If the raster file is missing or fails to load, seamlessly falls back to its .svg twin.
 */
export const AssetImage: React.FC<AssetImageProps> = ({
  src,
  fallbackSrc,
  onError,
  onLoad,
  className = '',
  ...rest
}) => {
  const computedFallback = fallbackSrc ?? deriveSvgFallback(src);
  const [activeSrc, setActiveSrc] = useState(src);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setActiveSrc(src);
    setLoaded(false);
  }, [src]);

  return (
    <img
      {...rest}
      src={activeSrc}
      className={`${className} transition-opacity duration-300 ${
        loaded ? '' : 'opacity-0'
      }`}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        if (computedFallback && activeSrc !== computedFallback) {
          setActiveSrc(computedFallback);
        } else {
          setLoaded(true);
        }
        onError?.(e);
      }}
    />
  );
};
