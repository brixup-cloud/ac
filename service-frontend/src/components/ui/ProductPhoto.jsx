import { useState } from 'react';
import { Package } from 'lucide-react';
import { getProductMainPhoto } from '../../utils/productHelpers';

export function ProductPhoto({ product, outOfStock = false, className = '' }) {
  const src = getProductMainPhoto(product);
  const [failedSrc, setFailedSrc] = useState('');
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100 ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={product?.name || 'Spare part'}
          width={400}
          height={300}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className={`h-full w-full object-cover transition duration-300 ${
            outOfStock ? 'grayscale opacity-55' : ''
          }`}
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400 ${
            outOfStock ? 'opacity-55' : ''
          }`}
        >
          <Package className="h-10 w-10" />
          <span className="text-[11px] font-semibold">No photo</span>
        </div>
      )}

      {outOfStock && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/20 p-2">
          <span className="rounded-full bg-slate-900/90 px-3 py-1 text-xs font-extrabold tracking-wide text-white shadow-sm">
            Out of stock
          </span>
        </div>
      )}
    </div>
  );
}
