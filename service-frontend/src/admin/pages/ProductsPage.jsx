import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Edit3,
  EyeOff,
  FolderPlus,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getProductMainPhoto } from '../../utils/productHelpers';
import { adminCategoriesApi, adminProductsApi, getApiErrorMessage } from '../api';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProductModal } from '../components/ProductModal';
import { ListSkeleton } from '../components/Skeletons';
import { useToast } from '../components/toastStore';
import { formatRupees } from '../utils';

function StockQuickControls({ product, busy, onUpdateStock }) {
  const [addValue, setAddValue] = useState('');
  const [exactValue, setExactValue] = useState('');
  const toast = useToast();

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const num = Number(addValue);
    if (addValue === '' || !Number.isInteger(num) || num === 0) {
      toast.error('Enter a non-zero integer to add or subtract stock.');
      return;
    }
    onUpdateStock(product.id, { add: num }, () => setAddValue(''));
  };

  const handleExactSubmit = (e) => {
    e.preventDefault();
    const num = Number(exactValue);
    if (exactValue === '' || !Number.isInteger(num) || num < 0) {
      toast.error('Exact stock must be a whole integer ≥ 0.');
      return;
    }
    onUpdateStock(product.id, { stock: num }, () => setExactValue(''));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={busy || Number(product.stock) <= 0}
          onClick={() => onUpdateStock(product.id, { add: -1 })}
          aria-label={`Decrease stock for ${product.name}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>

        <span className="min-w-[3.25rem] text-center text-sm font-extrabold text-slate-900">
          {product.stock}
        </span>

        <button
          type="button"
          disabled={busy}
          onClick={() => onUpdateStock(product.id, { add: 1 })}
          aria-label={`Increase stock for ${product.name}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <form onSubmit={handleAddSubmit} className="flex items-center gap-1">
          <input
            type="number"
            step="1"
            value={addValue}
            onChange={(e) => setAddValue(e.target.value)}
            placeholder="+/-"
            aria-label={`Add stock for ${product.name}`}
            className="h-9 w-16 rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-9 rounded-lg bg-slate-900 px-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            Add
          </button>
        </form>

        <form onSubmit={handleExactSubmit} className="flex items-center gap-1">
          <input
            type="number"
            min="0"
            step="1"
            value={exactValue}
            onChange={(e) => setExactValue(e.target.value)}
            placeholder="Exact"
            aria-label={`Set exact stock for ${product.name}`}
            className="h-9 w-16 rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-9 rounded-lg border border-sky-300 bg-sky-50 px-2.5 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-50 cursor-pointer"
          >
            Set
          </button>
        </form>
      </div>
    </div>
  );
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyProductId, setBusyProductId] = useState(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const lowStockOnly = searchParams.get('filter') === 'low_stock';

  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [hideTarget, setHideTarget] = useState(null);
  const [hiding, setHiding] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([adminProductsApi.list(), adminCategoriesApi.list()])
      .then(([prods, cats]) => {
        if (!active) return;
        setProducts(prods);
        setCategories(cats);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(getApiErrorMessage(err, 'Failed to load products.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, toast]);

  const toggleLowStockFilter = () => {
    if (lowStockOnly) {
      setSearchParams({});
    } else {
      setSearchParams({ filter: 'low_stock' });
    }
  };

  const handleUpdateStock = async (productId, payload, onDone) => {
    setBusyProductId(productId);
    try {
      const updated = await adminProductsApi.updateStock(productId, payload);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: updated.stock } : p))
      );
      toast.success(`Stock updated to ${updated.stock}`);
      onDone?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update stock.'));
    } finally {
      setBusyProductId(null);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      toast.error('Please enter a category name.');
      return;
    }
    setAddingCategory(true);
    try {
      const created = await adminCategoriesApi.create(trimmed);
      setCategories((prev) =>
        [...prev, created].sort((a, b) => String(a.name).localeCompare(String(b.name)))
      );
      setNewCategoryName('');
      toast.success(`Category "${created.name}" added`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not create category.'));
    } finally {
      setAddingCategory(false);
    }
  };

  const handleConfirmHide = async () => {
    if (!hideTarget) return;
    setHiding(true);
    try {
      await adminProductsApi.hide(hideTarget.id);
      setProducts((prev) =>
        prev.map((p) => (p.id === hideTarget.id ? { ...p, is_active: 0 } : p))
      );
      toast.success(`"${hideTarget.name}" hidden from store`);
      setHideTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not hide product.'));
    } finally {
      setHiding(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (lowStockOnly && (Number(p.stock) > 5 || p.is_active === 0 || p.is_active === false)) {
        return false;
      }
      if (categoryFilter !== 'all' && String(p.category_id) !== String(categoryFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, lowStockOnly]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Products &amp; Stock
          </h1>
          <p className="text-sm text-slate-500">
            Manage spare parts inventory, pricing, visibility, and categories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerReload}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-2xs hover:border-sky-300 hover:text-sky-700 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-bold text-white shadow-xs hover:bg-sky-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters + Add Category */}
      <div className="grid gap-3 lg:grid-cols-12">
        <div className="flex flex-col gap-2 sm:flex-row lg:col-span-8">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 focus:border-sky-500 focus:outline-none sm:w-48"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggleLowStockFilter}
            className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              lowStockOnly
                ? 'border-rose-500 bg-rose-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700'
            }`}
          >
            Low stock (≤ 5)
          </button>
        </div>

        {/* Add Category small form */}
        <form
          onSubmit={handleAddCategory}
          className="flex items-center gap-2 lg:col-span-4"
        >
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New category name"
            aria-label="New category name"
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingCategory}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:border-sky-400 hover:text-sky-700 disabled:opacity-50 cursor-pointer"
          >
            <FolderPlus className="h-4 w-4 text-sky-600" />
            {addingCategory ? 'Adding...' : 'Add category'}
          </button>
        </form>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">
            No products match the current filters.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Stock Controls</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => {
                  const isActive = p.is_active !== 0 && p.is_active !== false;
                  const isLowStock = Number(p.stock) <= 5;
                  const thumbUrl = getProductMainPhoto(p);
                  return (
                    <tr key={p.id} className={!isActive ? 'bg-slate-50/80 opacity-80' : ''}>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={p.name}
                                width={48}
                                height={48}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">{p.name}</p>
                            {p.description && (
                              <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">
                                {p.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{p.category}</td>
                      <td className="px-4 py-3.5 font-extrabold text-slate-900">
                        {formatRupees(p.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                              isActive
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-300 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isActive ? 'Active' : 'Hidden'}
                          </span>
                          {isLowStock && (
                            <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                              Low stock
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StockQuickControls
                          product={p}
                          busy={busyProductId === p.id}
                          onUpdateStock={handleUpdateStock}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(p);
                              setModalOpen(true);
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:border-sky-400 hover:text-sky-700 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => setHideTarget(p)}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="space-y-3 lg:hidden">
            {filteredProducts.map((p) => {
              const isActive = p.is_active !== 0 && p.is_active !== false;
              const isLowStock = Number(p.stock) <= 5;
              const thumbUrl = getProductMainPhoto(p);
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl border p-4 shadow-2xs space-y-3 ${
                    !isActive ? 'border-slate-200 bg-slate-50/80' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={p.name}
                            width={48}
                            height={48}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-extrabold text-slate-900 break-words">
                          {p.name}
                        </p>
                        <p className="text-xs font-semibold text-slate-500">{p.category}</p>
                      </div>
                    </div>
                    <p className="text-base font-extrabold text-sky-700 shrink-0">
                      {formatRupees(p.price)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-300 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isActive ? 'Active' : 'Hidden'}
                    </span>
                    {isLowStock && (
                      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        Low stock
                      </span>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="mb-2 text-xs font-bold text-slate-500 uppercase">Stock</p>
                    <StockQuickControls
                      product={p}
                      busy={busyProductId === p.id}
                      onUpdateStock={handleUpdateStock}
                    />
                  </div>

                  <div className="flex gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(p);
                        setModalOpen(true);
                      }}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-800 hover:border-sky-400 hover:text-sky-700 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </button>
                    {isActive && (
                      <button
                        type="button"
                        onClick={() => setHideTarget(p)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-sm font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <EyeOff className="h-4 w-4" />
                        Hide
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <ProductModal
        open={modalOpen}
        product={editingProduct}
        categories={categories}
        onClose={() => setModalOpen(false)}
        onSaved={triggerReload}
      />

      <ConfirmDialog
        open={Boolean(hideTarget)}
        title={`Hide "${hideTarget?.name}"?`}
        message="This will mark the product as inactive so customers can no longer order it. Existing order history is preserved, and you can re-enable it anytime from Edit."
        confirmLabel="Hide Product"
        cancelLabel="Cancel"
        tone="danger"
        loading={hiding}
        onConfirm={handleConfirmHide}
        onCancel={() => setHideTarget(null)}
      />
    </div>
  );
}
