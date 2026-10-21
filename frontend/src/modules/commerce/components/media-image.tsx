"use client";
import { ProgressiveImage } from "@/components/catalog/progressive-image";
// API media is normalized WebP already; keep authenticated and retained URLs intact.
export function MediaImage({
  src,
  alt,
  className,
  width = 1200,
  height = 900,
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
}) {
  return (
    <ProgressiveImage
      src={src}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={loading}
      unoptimized
    />
  );
}
