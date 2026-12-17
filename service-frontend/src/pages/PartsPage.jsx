import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Search, ShoppingCart } from 'lucide-react';
import { PART_CATEGORIES } from '../data/parts';
import { useCart } from '../hooks/useCart';
import { productsApi } from '../services/api';
import { getStockNumber } from '../utils/productHelpers';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SkeletonCard } from '../components/ui/Loader';
import { Modal } from '../components/ui/Modal';
import { ProductGallery } from '../components/ui/ProductGallery';
import { ProductPhoto } from '../components/ui/ProductPhoto';
import { Section } from '../components/ui/Section';

const CATEGORY_LABEL_MAP = Object.fromEntries(PART_CATEGORIES.map((c) => [c.id, c.label]));

export function PartsPage() {
  const [searchParams] = useSearchParams();
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedPart, setSelectedPart] = useState(null);
  const [addedId, setAddedId] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const list = await productsApi.getProducts();
      if (active) {
        setParts(list);
        setLoading(false);
        const itemParam = searchParams.get('item');
        if (itemParam) {
          const found = list.find((p) => String(p.id) === String(itemParam));
          if (found) setSelectedPart(found);
        }
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const categoryOptions = useMemo(() => {
    const seen = new Set();
    const opts = [{ id: 'all', label: 'All Parts' }];
    for (const p of parts) {
      if (p.category && !seen.has(p.category)) {
        seen.add(p.category);
        opts.push({
          id: p.category,
          label: CATEGORY_LABEL_MAP[p.category] || p.category,
        });
      }
    }
    return opts;
  }, [parts]);

  const filteredParts = useMemo(() => {
    let list = [...parts];
    if (category !== 'all') {
      list = list.filter((p) => p.category === category);
    }
    if (inStockOnly) {
      list = list.filter((p) => getStockNumber(p) > 0);
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q) ||
          String(p.compatibility || '').toLowerCase().includes(q) ||
          String(p.description || '').toLowerCase().includes(q) ||
          String(p.sku || '').toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      const aOut = getStockNumber(a) <= 0 ? 1 : 0;
      const bOut = getStockNumber(b) <= 0 ? 1 : 0;
      if (aOut !== bOut) return aOut - bOut;

      if (sortBy === 'price-asc') {
        return Number(a.price) - Number(b.price);
      }
      if (sortBy === 'price-desc') {
        return Number(b.price) - Number(a.price);
      }
      if (sortBy === 'name') {
        return String(a.name || '').localeCompare(String(b.name || ''));
      }
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });

    return list;
  }, [parts, category, inStockOnly, query, sortBy]);

  const handleAdd = (part) => {
    if (getStockNumber(part) <= 0) return;
    addToCart(part, 1);
    setAddedId(part.id);
    setTimeout(() => setAddedId((curr) => (curr === part.id ? null : curr)), 1500);
  };

  const selectedStock = selectedPart ? getStockNumber(selectedPart) : 0;
  const selectedOutOfStock = selectedStock <= 0;

  return (
    <Section
      eyebrow="Genuine Spare Parts Store"
      title="AC, Washing Machine & Fridge Spare Parts"
      subtitle="Delivered anywhere in India with Cash on Delivery."
    >
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {categoryOptions.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[44px] rounded-xl px-4 text-sm font-bold transition cursor-pointer ${
                category === cat.id
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setInStockOnly((v) => !v)}
            aria-pressed={inStockOnly}
            className={`min-h-[44px] rounded-xl border px-4 text-sm font-bold transition cursor-pointer ${
              inStockOnly
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:text-emerald-700'
            }`}
          >
            In stock only
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search capacitors, remotes..."
              aria-label="Search spare parts"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm sm:w-64"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort spare parts"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
          >
            <option value="featured">Featured First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : filteredParts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">No matching spare parts found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or adjusting filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredParts.map((part) => {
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
                className={`flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition ${
                  outOfStock ? 'opacity-90' : 'hover:border-sky-300 hover:shadow-md'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedPart(part)}
                  className="block w-full text-left cursor-pointer"
                >
                  <ProductPhoto product={part} outOfStock={outOfStock} />
                </button>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5">
                  <Badge tone="sky">{part.brand || part.category || 'Genuine Part'}</Badge>
                  {outOfStock ? (
                    <Badge tone="slate">Out of stock</Badge>
                  ) : lowStock ? (
                    <Badge tone="orange">Only {stock} left</Badge>
                  ) : discount > 0 ? (
                    <span className="text-xs font-bold text-emerald-700">{discount}% OFF</span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPart(part)}
                  className="mt-2.5 text-left text-base font-bold text-slate-900 hover:text-sky-700 cursor-pointer"
                >
                  {part.name}
                </button>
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
      )}

      <Modal
        open={Boolean(selectedPart)}
        onClose={() => setSelectedPart(null)}
        title={selectedPart?.name}
      >
        {selectedPart && (
          <div className="space-y-4">
            <ProductGallery
              key={selectedPart.id}
              product={selectedPart}
              outOfStock={selectedOutOfStock}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="sky">{selectedPart.brand || selectedPart.category || 'Genuine Part'}</Badge>
              {selectedOutOfStock ? (
                <Badge tone="slate">Out of stock</Badge>
              ) : selectedStock <= 5 ? (
                <Badge tone="orange">Only {selectedStock} left</Badge>
              ) : null}
            </div>

            {selectedPart.description && (
              <p className="text-sm leading-relaxed text-slate-600">{selectedPart.description}</p>
            )}

            {selectedPart.compatibility && (
              <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                <p className="font-bold text-slate-800">Compatibility</p>
                <p className="mt-1 text-slate-600">{selectedPart.compatibility}</p>
              </div>
            )}

            {selectedPart.specs && Object.keys(selectedPart.specs).length > 0 && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                {Object.entries(selectedPart.specs).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-slate-200 p-2.5">
                    <span className="block text-slate-500">{k}</span>
                    <span className="font-bold text-slate-900">{v}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-slate-900">
                  ₹{Number(selectedPart.price) || 0}
                </span>
                {Number(selectedPart.mrp) > Number(selectedPart.price) && (
                  <span className="text-xs text-slate-400 line-through">₹{selectedPart.mrp}</span>
                )}
              </div>

              {selectedOutOfStock ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  tabIndex={-1}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-400 cursor-not-allowed select-none"
                >
                  Out of stock
                </button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    handleAdd(selectedPart);
                    setSelectedPart(null);
                  }}
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </Section>
  );
}
