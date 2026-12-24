import Image from 'next/image';

/**
 * Bundled artwork is resized and recompressed for the slot it fills; the originals are about 2 MB
 * each. Photos uploaded by shops come from the API already compressed and are shown as they are.
 */
export function Photo({
  src,
  alt,
  width,
  height,
  sizes,
  eager = false,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Rendered width of the slot; defaults to the fixed width. */
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const loading = eager ? 'eager' : 'lazy';
  return src.startsWith('/images/') ? (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes ?? `${width}px`}
      loading={loading}
      className={className}
    />
  ) : (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      className={className}
    />
  );
}
