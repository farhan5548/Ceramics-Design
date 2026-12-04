import { config } from '../config/env.js';
import {
  loadPersistedStore,
  saveDataUrlIfNeeded,
  savePersistedStore,
} from './storageService.js';

const DEFAULT_STORE = {
  products: [],
  meetings: [],
  inquiries: [],
  settings: {
    companyName: config.companyInfo.name,
    tagline: config.companyInfo.tagline,
    heroHeadline: 'Sculptural Stoneware Fired by Morning Light',
    heroSubheadline:
      'Small-batch architectural vases, heirloom tableware, and bespoke ceramic installations handcrafted in our Lahore kiln studio.',
    storyIntro:
      'Founded in 2014 in Lahore, Sunrise Ceramics began with two kick wheels, locally sourced Salt Range and Multan clay, and a belief that everyday vessels should hold warmth and permanence.',
    storyExtended:
      'Every collection moves through seven pairs of hands—from raw clay wedging and wheel throwing to mineral glaze formulation and a 36-hour high-fire kiln cycle.',
    email: config.companyInfo.email,
    phone: config.companyInfo.phone,
    whatsapp: config.companyInfo.whatsapp,
    address: config.companyInfo.address,
    hours: config.companyInfo.hours,
    ceoName: 'Studio Founder',
    ceoTitle: 'Founder & Master Ceramicist',
    ceoQuote:
      'Clay remembers every touch. When you hold a handcrafted vessel, you feel the patience of the wheel and the stillness of fire.',
    ceoVideoUrl: '',
    ceoPosterUrl: '',
    heroSlides: [],
    heroSlideIntervalSec: 4,
  },
};

const store = loadPersistedStore(DEFAULT_STORE);

function normalizePrice(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return !Number.isNaN(num) && num > 0 ? num : null;
}

function normalizeProductMedia(payload, fallbackName = 'product') {
  const images = Array.isArray(payload.images)
    ? payload.images.map((img, i) => saveDataUrlIfNeeded(img, `${fallbackName}-photo-${i + 1}`, 'images'))
    : undefined;
  const model3dUrl =
    payload.model3dUrl !== undefined
      ? saveDataUrlIfNeeded(payload.model3dUrl, `${fallbackName}-model`, 'models')
      : undefined;
  const image3dUrl =
    payload.image3dUrl !== undefined
      ? saveDataUrlIfNeeded(payload.image3dUrl, `${fallbackName}-3d-img`, 'images')
      : undefined;

  return {
    ...(images !== undefined ? { images } : {}),
    ...(model3dUrl !== undefined ? { model3dUrl } : {}),
    ...(image3dUrl !== undefined ? { image3dUrl } : {}),
  };
}

function normalizeSettingsMedia(payload) {
  const next = { ...payload };
  if (next.ceoVideoUrl) {
    next.ceoVideoUrl = saveDataUrlIfNeeded(next.ceoVideoUrl, 'ceo-video', 'videos');
  }
  if (next.ceoPosterUrl) {
    next.ceoPosterUrl = saveDataUrlIfNeeded(next.ceoPosterUrl, 'ceo-photo', 'images');
  }
  if (Array.isArray(next.heroSlides)) {
    next.heroSlides = next.heroSlides.map((slide, idx) => ({
      ...slide,
      image: slide.image ? saveDataUrlIfNeeded(slide.image, `hero-img-${idx + 1}`, 'images') : '',
      model3dUrl: slide.model3dUrl
        ? saveDataUrlIfNeeded(slide.model3dUrl, `hero-model-${idx + 1}`, 'models')
        : '',
    }));
  }
  return next;
}

export const dataService = {
  getProducts: () => store.products,
  getProductById: (id) => store.products.find((item) => item.id === id) || null,
  replaceAllProducts: (items) => {
    const list = Array.isArray(items) ? items : [];
    store.products = list.map((p, idx) => ({
      ...p,
      ...normalizeProductMedia(p, p.id || `product-${idx + 1}`),
      price: normalizePrice(p.price),
      featured: Boolean(p.featured),
      inStock: p.inStock !== false,
    }));
    savePersistedStore(store);
    return store.products;
  },
  clearProducts: () => {
    store.products = [];
    savePersistedStore(store);
    return [];
  },
  createProduct: (payload) => {
    const slug = (payload.name || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = payload.id || `${slug}-${Date.now().toString(36)}`;
    const media = normalizeProductMedia(payload, slug || 'product');
    const cleanModelUrl = (media.model3dUrl ?? payload.model3dUrl ?? '').trim();
    const cleanImage3dUrl = (media.image3dUrl ?? payload.image3dUrl ?? '').trim();
    const newProduct = {
      ...payload,
      ...media,
      id,
      price: normalizePrice(payload.price),
      featured: Boolean(payload.featured),
      inStock: payload.inStock !== false,
      images: media.images || [],
      model3dType: cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none',
      model3dUrl: cleanModelUrl,
      image3dUrl: cleanImage3dUrl,
    };
    store.products = [newProduct, ...store.products];
    savePersistedStore(store);
    return newProduct;
  },
  updateProduct: (id, payload) => {
    const index = store.products.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const media = normalizeProductMedia(payload, id);
    const merged = {
      ...store.products[index],
      ...payload,
      ...media,
      id,
      price:
        payload.price !== undefined
          ? normalizePrice(payload.price)
          : store.products[index].price,
    };
    const cleanModelUrl = (merged.model3dUrl || '').trim();
    const cleanImage3dUrl = (merged.image3dUrl || '').trim();
    merged.model3dType = cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none';
    merged.model3dUrl = cleanModelUrl;
    merged.image3dUrl = cleanImage3dUrl;
    store.products[index] = merged;
    savePersistedStore(store);
    return store.products[index];
  },
  deleteProduct: (id) => {
    const before = store.products.length;
    store.products = store.products.filter((item) => item.id !== id);
    if (store.products.length < before) {
      savePersistedStore(store);
      return true;
    }
    return false;
  },
  getMeetings: () => store.meetings,
  findActiveMeetingByCredentials: (email, phone) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').replace(/[^\d]/g, '');
    return (
      store.meetings.find((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false;
        const mEmail = String(m.email || '').trim().toLowerCase();
        const mPhone = String(m.phone || '').replace(/[^\d]/g, '');
        return (cleanEmail && mEmail === cleanEmail) || (cleanPhone && mPhone === cleanPhone);
      }) || null
    );
  },
  createMeeting: (payload) => {
    const record = {
      id: `mtg-${Date.now().toString(36)}`,
      customerName: payload.customerName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      preferredDate: payload.preferredDate,
      preferredTime: payload.preferredTime || '',
      productInterest: payload.productInterest || 'General Consultation',
      message: payload.message ? payload.message.trim() : '',
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    store.meetings = [record, ...store.meetings];
    savePersistedStore(store);
    return record;
  },
  updateMeetingStatus: (id, status) => {
    const item = store.meetings.find((m) => m.id === id);
    if (!item) return null;
    item.status = status;
    savePersistedStore(store);
    return item;
  },
  deleteMeeting: (id) => {
    const before = store.meetings.length;
    store.meetings = store.meetings.filter((m) => m.id !== id);
    if (store.meetings.length < before) {
      savePersistedStore(store);
      return true;
    }
    return false;
  },
  getInquiries: () => store.inquiries,
  createInquiry: (payload) => {
    const inquiry = {
      id: `inq-${Date.now().toString(36)}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      subject: payload.subject ? payload.subject.trim() : 'Product Inquiry',
      productId: payload.productId || '',
      productName: payload.productName || '',
      message: payload.message.trim(),
      createdAt: new Date().toISOString(),
    };
    store.inquiries = [inquiry, ...store.inquiries];
    savePersistedStore(store);
    return inquiry;
  },
  deleteInquiry: (id) => {
    const before = store.inquiries.length;
    store.inquiries = store.inquiries.filter((item) => item.id !== id);
    if (store.inquiries.length < before) {
      savePersistedStore(store);
      return true;
    }
    return false;
  },
  getSettings: () => store.settings,
  updateSettings: (payload) => {
    const normalized = normalizeSettingsMedia(payload);
    store.settings = { ...store.settings, ...normalized };
    savePersistedStore(store);
    return store.settings;
  },
};
