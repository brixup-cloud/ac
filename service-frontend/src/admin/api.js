import axios from 'axios';

export const ADMIN_TOKEN_KEY = 'admin_token';
export const ADMIN_USER_KEY = 'admin_user';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
  return () => {
    if (unauthorizedHandler === fn) {
      unauthorizedHandler = null;
    }
  };
}

export function clearAdminStorage() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  } catch {
    // ignore storage errors
  }
}

export const adminClient = axios.create({
  baseURL: BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

adminClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

adminClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      clearAdminStorage();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export const adminAuthApi = {
  login: async ({ phone, password }) => {
    const { data } = await adminClient.post('/auth/login', { phone, password });
    return data;
  },
};

export const adminStatsApi = {
  getStats: async () => {
    const { data } = await adminClient.get('/admin/stats');
    return data;
  },
};

export const adminBookingsApi = {
  list: async (status) => {
    const params = status && status !== 'all' ? { status } : undefined;
    const { data } = await adminClient.get('/admin/bookings', { params });
    return Array.isArray(data) ? data : data?.bookings || [];
  },
  updateStatus: async (id, status) => {
    const { data } = await adminClient.patch(`/admin/bookings/${id}`, { status });
    return data;
  },
};

export const adminOrdersApi = {
  list: async (status) => {
    const params = status && status !== 'all' ? { status } : undefined;
    const { data } = await adminClient.get('/admin/orders', { params });
    return Array.isArray(data) ? data : data?.orders || [];
  },
  getById: async (id) => {
    const { data } = await adminClient.get(`/admin/orders/${id}`);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await adminClient.patch(`/admin/orders/${id}`, payload);
    return data;
  },
};

export const adminCategoriesApi = {
  list: async () => {
    const { data } = await adminClient.get('/categories');
    return Array.isArray(data) ? data : data?.categories || [];
  },
  create: async (name) => {
    const { data } = await adminClient.post('/admin/categories', { name });
    return data;
  },
};

export const adminProductsApi = {
  list: async () => {
    const { data } = await adminClient.get('/admin/products');
    return Array.isArray(data) ? data : data?.products || [];
  },
  create: async (payload) => {
    const { data } = await adminClient.post('/admin/products', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await adminClient.put(`/admin/products/${id}`, payload);
    return data;
  },
  updateStock: async (id, payload) => {
    const { data } = await adminClient.patch(`/admin/products/${id}/stock`, payload);
    return data;
  },
  hide: async (id) => {
    const { data } = await adminClient.delete(`/admin/products/${id}`);
    return data;
  },
  uploadImages: async (id, files, onProgress) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    const { data } = await adminClient.post(`/admin/products/${id}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000,
      onUploadProgress: (evt) => {
        if (typeof onProgress === 'function' && evt.total) {
          const pct = Math.min(100, Math.round((evt.loaded * 100) / evt.total));
          onProgress(pct);
        }
      },
    });
    return data;
  },
  deleteImage: async (productId, imageId) => {
    const { data } = await adminClient.delete(`/admin/products/${productId}/images/${imageId}`);
    return data;
  },
};

export const adminSettingsApi = {
  get: async () => {
    const { data } = await adminClient.get('/settings');
    return {
      shipping_charge: Number(data?.shipping_charge ?? 0),
      free_shipping_above: Number(data?.free_shipping_above ?? 0),
    };
  },
  update: async (payload) => {
    const { data } = await adminClient.put('/admin/settings', payload);
    return {
      shipping_charge: Number(data?.shipping_charge ?? payload.shipping_charge ?? 0),
      free_shipping_above: Number(data?.free_shipping_above ?? payload.free_shipping_above ?? 0),
    };
  },
};
