import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_PRODUCTS } from '../../data/seedData';
import publishedStore from '../../data/publishedStore.json';
import { idbSet } from '../../utils/idbStore';
import {
  loadVersionedStorage,
  saveToStorage,
  STORAGE_KEYS,
} from '../../utils/localStorage';

const publishedProducts = Array.isArray(publishedStore?.products)
  ? publishedStore.products
  : DEFAULT_PRODUCTS;

const initialProducts = loadVersionedStorage(
  STORAGE_KEYS.PRODUCTS,
  'sunriseCatalogVersion',
  '4',
  publishedProducts
);

function normalizePrice(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return !Number.isNaN(num) && num > 0 ? num : null;
}

function persistProducts(items) {
  // Always persist to IndexedDB (supports large .glb / photos cleanly) and mirror to LocalStorage when small
  void idbSet(STORAGE_KEYS.PRODUCTS, items);
  saveToStorage(STORAGE_KEYS.PRODUCTS, items);
}

const productsSlice = createSlice({
  name: 'products',
  initialState: {
    items: Array.isArray(initialProducts) ? initialProducts : [],
    selectedCategory: 'All',
    searchQuery: '',
    storageError: null,
  },
  reducers: {
    hydrateProducts(state, action) {
      if (Array.isArray(action.payload)) {
        state.items = action.payload;
        state.storageError = null;
      }
    },
    setProducts(state, action) {
      state.items = Array.isArray(action.payload) ? action.payload : [];
      persistProducts(state.items);
      state.storageError = null;
    },
    addProduct(state, action) {
      const incoming = action.payload;
      const slug = (incoming.name || 'product')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const cleanModelUrl = (incoming.model3dUrl || '').trim();
      const cleanImage3dUrl = (incoming.image3dUrl || '').trim();
      const newProduct = {
        ...incoming,
        id: incoming.id || `${slug}-${Date.now().toString(36)}`,
        price: normalizePrice(incoming.price),
        featured: Boolean(incoming.featured),
        inStock: incoming.inStock !== false,
        images: Array.isArray(incoming.images) ? incoming.images : [],
        model3dType: cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none',
        model3dUrl: cleanModelUrl,
        image3dUrl: cleanImage3dUrl,
      };
      const nextItems = [newProduct, ...state.items];
      state.items = nextItems;
      state.storageError = null;
      persistProducts(nextItems);
    },
    updateProduct(state, action) {
      const updated = action.payload;
      const idx = state.items.findIndex((p) => p.id === updated.id);
      if (idx !== -1) {
        const nextItems = [...state.items];
        const cleanModelUrl = (
          updated.model3dUrl !== undefined ? updated.model3dUrl : nextItems[idx].model3dUrl || ''
        ).trim();
        const cleanImage3dUrl = (
          updated.image3dUrl !== undefined ? updated.image3dUrl : nextItems[idx].image3dUrl || ''
        ).trim();
        nextItems[idx] = {
          ...nextItems[idx],
          ...updated,
          price: normalizePrice(updated.price !== undefined ? updated.price : nextItems[idx].price),
          model3dType: cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none',
          model3dUrl: cleanModelUrl,
          image3dUrl: cleanImage3dUrl,
        };
        state.items = nextItems;
        state.storageError = null;
        persistProducts(nextItems);
      }
    },
    deleteProduct(state, action) {
      state.items = state.items.filter((p) => p.id !== action.payload);
      persistProducts(state.items);
      state.storageError = null;
    },
    setSelectedCategory(state, action) {
      state.selectedCategory = action.payload;
    },
    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },
    clearAllProducts(state) {
      state.items = [];
      persistProducts([]);
      state.storageError = null;
    },
    clearProductStorageError(state) {
      state.storageError = null;
    },
  },
});

export const {
  hydrateProducts,
  setProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  setSelectedCategory,
  setSearchQuery,
  clearAllProducts,
  clearProductStorageError,
} = productsSlice.actions;

export default productsSlice.reducer;
