import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { getProductPhotos } from '../../utils/productHelpers';

export function ProductGallery({ product, outOfStock = false }) {
  const photos = getProductPhotos(product);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState({});
  const touchStartX = useRef(null);

  const safeIndex = activeIndex < photos.length ? activeIndex : 0;
  const activeUrl = photos[safeIndex];
  const hasMultiple = photos.length > 1;

  const goPrev = () => {
    if (!hasMultiple) return;
    setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    setActiveIndex((idx) => (idx + 1) % photos.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || !hasMultiple) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX !== 'number') return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 select-none"
      >
        {activeUrl && !failedUrls[activeUrl] ? (
          <img
            src={activeUrl}
            alt={product?.name || 'Spare part'}
            width={640}
            height={480}
            loading="lazy"
            onError={() => setFailedUrls((prev) => ({ ...prev, [activeUrl]: true }))}
            className={`h-full w-full object-cover ${outOfStock ? 'grayscale opacity-55' : ''}`}
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400 ${
              outOfStock ? 'opacity-55' : ''
            }`}
          >
            <Package className="h-12 w-12" />
            <span className="text-xs font-semibold">No photo available</span>
          </div>
        )}

        {outOfStock && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-900/20">
            <span className="rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm">
              Out of stock
            </span>
          </div>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute top-1/2 left-2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-bold text-white">
              {safeIndex + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="grid grid-cols-4 gap-2">
          {photos.map((url, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={url}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View photo ${idx + 1} of ${product?.name || 'product'}`}
                aria-pressed={active}
                className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                  active
                    ? 'border-sky-600 ring-2 ring-sky-200'
                    : 'border-slate-200 opacity-75 hover:opacity-100'
                }`}
              >
                {!failedUrls[url] ? (
                  <img
                    src={url}
                    alt={`${product?.name || 'Product'} thumbnail ${idx + 1}`}
                    width={160}
                    height={120}
                    loading="lazy"
                    onError={() => setFailedUrls((prev) => ({ ...prev, [url]: true }))}
                    className={`h-full w-full object-cover ${outOfStock ? 'grayscale' : ''}`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
                    <Package className="h-4 w-4" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
