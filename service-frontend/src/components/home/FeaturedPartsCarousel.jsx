import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, ShoppingCart } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { productsApi } from '../../services/api';
import { getStockNumber } from '../../utils/productHelpers';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ProductPhoto } from '../ui/ProductPhoto';
import { Section } from '../ui/Section';

export function FeaturedPartsCarousel() {
  const scrollerRef = useRef(null);
  const { addToCart } = useCart();
  const [parts, setParts] = useState([]);
  const [addedId, setAddedId] = useState(null);

  useEffect(() => {
    let active = true;
    productsApi.getProducts().then((list) => {
      if (!active) return;
      const featured = list.some((p) => p.featured) ? list.filter((p) => p.featured) : list;
      const sorted = [...featured].sort((a, b) => {
        const aOut = getStockNumber(a) <= 0 ? 1 : 0;
        const bOut = getStockNumber(b) <= 0 ? 1 : 0;
        return aOut - bOut;
      });
      setParts(sorted.slice(0, 8));
    });
    return () => {
      active = false;
    };
  }, []);

  const scrollByAmount = (direction) => {
    if (!scrollerRef.current) return;
    const width = scrollerRef.current.clientWidth;
    scrollerRef.current.scrollBy({
      left: direction * Math.max(280, width * 0.75),
      behavior: 'smooth',
    });
  };

  const handleAdd = (part) => {
    if (getStockNumber(part) <= 0) return;
    addToCart(part, 1);
    setAddedId(part.id);
    setTimeout(() => {
      setAddedId((curr) => (curr === part.id ? null : curr));
    }, 1500);
  };

  return (
    <Section
      id="featured-parts"
      eyebrow="Genuine Spare Parts"
      title="Featured Spare Parts"
      subtitle="Tested AC, washing machine, and refrigerator components shipped across India with Cash on Delivery."
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Scroll parts left"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Scroll parts right"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <Button to="/spare-parts" variant="outline" className="hidden sm:inline-flex">
            All Parts
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      }
      className="bg-slate-100/70"
    >
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {parts.map((part) => {
          const stock = getStockNumber(part);
          const outOfStock = stock <= 0;
          const lowStock = stock >= 1 && stock <= 5;
          const isAdded = addedId === part.id;
          const price = Number(part.price) || 0;
          const mrp = Number(part.mrp) || 0;
          const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

          return (
            <article
              key={part.id}
              className="flex w-[280px] shrink-0 snap-start flex-col rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-sky-300 hover:shadow-lg sm:w-[310px]"
            >
              <Link to={`/spare-parts?item=${part.id}`} className="block">
                <ProductPhoto product={part} outOfStock={outOfStock} />
              </Link>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5">
                <Badge tone="sky">{part.brand || part.category || 'Genuine Part'}</Badge>
                {outOfStock ? (
                  <Badge tone="slate">Out of stock</Badge>
                ) : lowStock ? (
                  <Badge tone="orange">Only {stock} left</Badge>
                ) : discount > 0 ? (
                  <span className="text-xs font-bold text-emerald-600">{discount}% OFF</span>
                ) : null}
              </div>

              <Link
                to={`/spare-parts?item=${part.id}`}
                className="mt-2.5 line-clamp-2 text-base font-bold text-slate-900 hover:text-sky-700"
              >
                {part.name}
              </Link>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                {part.compatibility || part.description}
              </p>

              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg font-extrabold text-slate-900">₹{price}</span>
                  {mrp > price && (
                    <span className="text-xs text-slate-400 line-through">₹{mrp}</span>
                  )}
                </div>

                {outOfStock ? (
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    tabIndex={-1}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-400 cursor-not-allowed select-none"
                  >
                    Out of stock
                  </button>
                ) : (
                  <Button
                    size="sm"
                    variant={isAdded ? 'dark' : 'primary'}
                    onClick={() => handleAdd(part)}
                    className="min-h-[44px]"
                  >
                    {isAdded ? (
                      <>
                        <Check className="h-4 w-4" />
                        Added
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="h-4 w-4" />
                        Add
                      </>
                    )}
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-4 sm:hidden">
        <Button to="/spare-parts" variant="outline" className="w-full">
          Browse All Spare Parts
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Section>
  );
}
