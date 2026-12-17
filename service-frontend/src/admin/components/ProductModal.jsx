import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, RefreshCw, X } from 'lucide-react';
import { filesUrl } from '../../config';
import { adminProductsApi, getApiErrorMessage } from '../api';
import { compressImageFile, validateImageFile } from '../imageUtils';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './toastStore';

const MAX_PHOTOS = 4;

function ProductModalContent({ product, categories, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(product);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const pendingUrlsRef = useRef([]);

  const [categoryId, setCategoryId] = useState(() =>
    product
      ? String(product.category_id ?? '')
      : categories[0]?.id
        ? String(categories[0].id)
        : ''
  );
  const [name, setName] = useState(() => product?.name || '');
  const [description, setDescription] = useState(() => product?.description || '');
  const [price, setPrice] = useState(() =>
    product && product.price !== undefined && product.price !== null
      ? String(product.price)
      : ''
  );
  const [stock, setStock] = useState(() =>
    product && product.stock !== undefined && product.stock !== null
      ? String(product.stock)
      : '0'
  );
  const [isActive, setIsActive] = useState(() =>
    product ? product.is_active !== 0 && product.is_active !== false : true
  );

  const [createdProductId, setCreatedProductId] = useState(() => product?.id ?? null);
  const [existingImages, setExistingImages] = useState(() =>
    Array.isArray(product?.images) ? product.images : []
  );
  const [pendingFiles, setPendingFiles] = useState([]);
  const [compressing, setCompressing] = useState(false);

  const [uploadError, setUploadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const [deleteImageTarget, setDeleteImageTarget] = useState(null);
  const [deletingImage, setDeletingImage] = useState(false);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const totalPhotos = existingImages.length + pendingFiles.length;
  const remainingSlots = Math.max(0, MAX_PHOTOS - totalPhotos);
  const busy = saving || uploading || compressing;

  useEffect(() => {
    const urls = pendingUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy && !deleteImageTarget) {
        if (createdProductId && !isEdit) onSaved?.();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, deleteImageTarget, createdProductId, isEdit, onSaved, onClose]);

  const handleClose = () => {
    if (busy) return;
    if (createdProductId && !isEdit) {
      onSaved?.();
    }
    onClose();
  };

  const handleFilesSelected = async (fileList) => {
    const chosen = Array.from(fileList || []);
    if (chosen.length === 0) return;

    setError('');
    setUploadError('');

    if (remainingSlots <= 0) {
      toast.error(`Maximum ${MAX_PHOTOS} photos allowed per product.`);
      return;
    }

    const slice = chosen.slice(0, remainingSlots);
    if (chosen.length > remainingSlots) {
      toast.error(`Only ${remainingSlots} more photo(s) can be added (max ${MAX_PHOTOS}).`);
    }

    const validFiles = [];
    for (const file of slice) {
      const validationMsg = validateImageFile(file);
      if (validationMsg) {
        setError(validationMsg);
        toast.error(validationMsg);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) return;

    setCompressing(true);
    try {
      const compressed = [];
      for (const file of validFiles) {
        const processed = await compressImageFile(file);
        const previewUrl = URL.createObjectURL(processed);
        pendingUrlsRef.current.push(previewUrl);
        compressed.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: processed,
          previewUrl,
        });
      }
      setPendingFiles((prev) => [...prev, ...compressed].slice(0, MAX_PHOTOS - existingImages.length));
    } catch (err) {
      const msg = err?.message || 'Failed to process selected image.';
      setError(msg);
      toast.error(msg);
    } finally {
      setCompressing(false);
    }
  };

  const removePendingFile = (id) => {
    setPendingFiles((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleConfirmDeleteExisting = async () => {
    if (!deleteImageTarget || !product?.id) return;
    setDeletingImage(true);
    try {
      await adminProductsApi.deleteImage(product.id, deleteImageTarget.id);
      setExistingImages((prev) => prev.filter((img) => img.id !== deleteImageTarget.id));
      toast.success('Photo deleted');
      setDeleteImageTarget(null);
      onSaved?.();
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to delete photo.');
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setDeletingImage(false);
    }
  };

  const validate = () => {
    const parsedCat = Number(categoryId);
    if (!categoryId || !Number.isInteger(parsedCat) || parsedCat <= 0) {
      return 'Please select a category.';
    }
    if (!name.trim()) {
      return 'Product name is required.';
    }
    const parsedPrice = Number(price);
    if (price === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return 'Price must be a number greater than or equal to 0.';
    }
    const parsedStock = Number(stock);
    if (stock === '' || !Number.isInteger(parsedStock) || parsedStock < 0) {
      return 'Stock must be a whole integer greater than or equal to 0.';
    }
    return null;
  };

  const uploadPendingPhotos = async (targetProductId) => {
    if (pendingFiles.length === 0) return true;
    setUploading(true);
    setUploadProgress(0);
    setUploadError('');
    try {
      const res = await adminProductsApi.uploadImages(
        targetProductId,
        pendingFiles.map((p) => p.file),
        (pct) => setUploadProgress(pct)
      );
      setUploadProgress(100);
      if (Array.isArray(res?.images)) {
        setExistingImages(res.images);
      }
      pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPendingFiles([]);
      return true;
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Photo upload failed. Please retry.');
      setUploadError(msg);
      toast.error(msg);
      return false;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setUploadError('');
    setSaving(true);

    let targetId = createdProductId;
    try {
      const payload = {
        category_id: Number(categoryId),
        name: name.trim(),
        description: description.trim() || null,
        price: Number(price),
        stock: Number(stock),
        image_url: product?.image_url || null,
      };

      if (isEdit) {
        await adminProductsApi.update(product.id, {
          ...payload,
          is_active: isActive ? 1 : 0,
        });
        targetId = product.id;
      } else if (!targetId) {
        const created = await adminProductsApi.create(payload);
        targetId = created.id;
        setCreatedProductId(targetId);
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to save product.');
      setError(msg);
      toast.error(msg);
      setSaving(false);
      return;
    }

    setSaving(false);

    if (pendingFiles.length > 0) {
      const ok = await uploadPendingPhotos(targetId);
      if (!ok) {
        toast.success(
          isEdit
            ? 'Product details saved, but photo upload failed'
            : 'Product created, but photo upload failed'
        );
        return;
      }
    }

    toast.success(isEdit ? 'Product updated' : 'Product added');
    onSaved?.();
    onClose();
  };

  const handleRetryUpload = async () => {
    if (!createdProductId || pendingFiles.length === 0) return;
    const ok = await uploadPendingPhotos(createdProductId);
    if (ok) {
      toast.success('Photos uploaded successfully');
      onSaved?.();
      onClose();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? 'Edit Product' : 'Add Product'}
      >
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          onClick={handleClose}
        />

        <div className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              {isEdit ? `Edit Product #${product.id}` : 'Add Product'}
            </h2>
            <button
              type="button"
              disabled={busy}
              onClick={handleClose}
              aria-label="Close modal"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="prod-category" className="mb-1 block text-xs font-bold text-slate-700">
                Category *
              </label>
              <select
                id="prod-category"
                value={categoryId}
                disabled={Boolean(createdProductId && !isEdit)}
                onChange={(e) => setCategoryId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-100"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prod-name" className="mb-1 block text-xs font-bold text-slate-700">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                disabled={Boolean(createdProductId && !isEdit)}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Dual Run Capacitor 45+5 MFD"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prod-desc" className="mb-1 block text-xs font-bold text-slate-700">
                Description
              </label>
              <textarea
                id="prod-desc"
                rows={2}
                value={description}
                disabled={Boolean(createdProductId && !isEdit)}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Compatibility, brand fit, specifications..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prod-price" className="mb-1 block text-xs font-bold text-slate-700">
                  Price (Rs) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min="0"
                  step="any"
                  value={price}
                  disabled={Boolean(createdProductId && !isEdit)}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="450"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-100"
                />
              </div>

              <div>
                <label htmlFor="prod-stock" className="mb-1 block text-xs font-bold text-slate-700">
                  Stock (Integer) *
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={stock}
                  disabled={Boolean(createdProductId && !isEdit)}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="10"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-100"
                />
              </div>
            </div>

            {/* Photos Section */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-extrabold tracking-wider text-slate-800 uppercase">
                    Photos
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Add 3 or 4 clear photos from different angles (JPG, PNG, WebP, max 5MB)
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-extrabold text-slate-800">
                  {totalPhotos} / {MAX_PHOTOS}
                </span>
              </div>

              {/* Hidden file inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busy || remainingSlots <= 0}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-3 text-xs font-bold text-sky-800 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Camera className="h-4 w-4 text-sky-600" />
                  {totalPhotos > 0 ? 'Take another photo' : 'Take photo'}
                </button>
                <button
                  type="button"
                  disabled={busy || remainingSlots <= 0}
                  onClick={() => galleryInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4 text-slate-600" />
                  Choose from gallery
                </button>
              </div>

              {compressing && (
                <p className="text-xs font-semibold text-sky-700">
                  Optimizing photo size...
                </p>
              )}

              {(existingImages.length > 0 || pendingFiles.length > 0) && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {existingImages.map((img, idx) => (
                    <div
                      key={`existing-${img.id}`}
                      className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <img
                        src={filesUrl(img.url)}
                        alt={`${name || 'Product'} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Main
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteImageTarget(img)}
                        aria-label="Delete photo"
                        className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-rose-600 disabled:opacity-40 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  {pendingFiles.map((item, idx) => {
                    const isMain = existingImages.length === 0 && idx === 0;
                    return (
                      <div
                        key={item.id}
                        className="relative aspect-square overflow-hidden rounded-xl border border-sky-300 bg-white"
                      >
                        <img
                          src={item.previewUrl}
                          alt={`Selected photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-sky-700/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {isMain ? 'Main' : 'New'}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => removePendingFile(item.id)}
                          aria-label="Remove selected photo"
                          className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-rose-600 disabled:opacity-40 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {uploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-sky-800">
                    <span>Uploading photos...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-sky-100">
                    <div
                      className="h-full bg-sky-600 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {uploadError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  <span className="flex-1 break-words">{uploadError}</span>
                  {createdProductId && pendingFiles.length > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRetryUpload}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            {isEdit && (
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                <div>
                  <span className="block text-sm font-bold text-slate-900">Active in Store</span>
                  <span className="block text-xs text-slate-500">
                    Inactive products are hidden from customers
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
              </label>
            )}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={handleClose}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                {createdProductId && !isEdit ? 'Close' : 'Cancel'}
              </button>
              {!(createdProductId && !isEdit) && (
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[44px] rounded-xl bg-sky-600 px-5 text-sm font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
                >
                  {saving
                    ? 'Saving...'
                    : uploading
                      ? 'Uploading...'
                      : isEdit
                        ? 'Save Changes'
                        : 'Add Product'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteImageTarget)}
        title="Delete this photo?"
        message="This photo will be permanently removed from this product."
        confirmLabel="Delete Photo"
        cancelLabel="Cancel"
        tone="danger"
        loading={deletingImage}
        onConfirm={handleConfirmDeleteExisting}
        onCancel={() => setDeleteImageTarget(null)}
      />
    </>
  );
}

export function ProductModal({ open, product, categories, onClose, onSaved }) {
  if (!open) return null;
  return (
    <ProductModalContent
      key={product?.id ?? 'new'}
      product={product}
      categories={categories}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
