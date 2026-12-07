import { config } from '../config/env.js';
import {
  getStoreFileMtimeMs,
  loadPersistedStore,
  removeUploadedFileIfUnused,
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

let store = loadPersistedStore(DEFAULT_STORE);
let lastLoadedMtime = getStoreFileMtimeMs();

function getStore() {
  const currentMtime = getStoreFileMtimeMs();
  if (currentMtime && currentMtime !== lastLoadedMtime) {
    store = loadPersistedStore(DEFAULT_STORE);
    lastLoadedMtime = currentMtime;
  }
  return store;
}

function persistStore() {
  savePersistedStore(store);
  lastLoadedMtime = getStoreFileMtimeMs();
}

function normalizePrice(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return !Number.isNaN(num) && num > 0 ? num : null;
}

function normalizeProductMedia(payload, fallbackName = 'product') {
  if (Array.isArray(payload.media)) {
    const media = payload.media
      .filter((m) => m && typeof m.url === 'string' && m.url.trim())
      .slice(0, 12)
      .map((m, i) => {
        const type = m.type === 'glb' || m.type === 'image3d' ? m.type : 'image';
        const folder = type === 'glb' ? 'models' : 'images';
        const url = saveDataUrlIfNeeded(m.url, `${fallbackName}-${type}-${i + 1}`, folder);
        return { id: m.id || `m-${i}`, type, url };
      });
    const images = media.filter((m) => m.type === 'image').map((m) => m.url);
    const model3dUrl = media.find((m) => m.type === 'glb')?.url || '';
    const image3dUrl = media.find((m) => m.type === 'image3d')?.url || '';
    return {
      media,
      images,
      model3dUrl,
      image3dUrl,
      model3dType: model3dUrl ? 'glb' : image3dUrl ? 'image3d' : 'none',
    };
  }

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

function generateUniqueMeetingId(existingMeetings = []) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const existingIds = new Set(
    existingMeetings.map((m) => String(m.trackingId || m.id || '').toUpperCase())
  );
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = 'MTG-';
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existingIds.has(code)) return code;
  }
  return `MTG-${Date.now().toString(36).toUpperCase()}`;
}

export const dataService = {
  getProducts: () => getStore().products,
  getProductById: (id) => getStore().products.find((item) => item.id === id) || null,
  replaceAllProducts: (items) => {
    const s = getStore();
    const list = Array.isArray(items) ? items : [];
    s.products = list.map((p, idx) => {
      const rest = { ...p };
      delete rest.featured;
      return {
        ...rest,
        ...normalizeProductMedia(p, p.id || `product-${idx + 1}`),
        price: normalizePrice(p.price),
        inStock: p.inStock !== false,
      };
    });
    persistStore();
    return s.products;
  },
  clearProducts: () => {
    const s = getStore();
    const removedUrls = s.products.flatMap((p) => [
      ...(Array.isArray(p.images) ? p.images : []),
      ...(Array.isArray(p.media) ? p.media.map((m) => m?.url) : []),
      p.model3dUrl,
      p.image3dUrl,
    ]);
    s.products = [];
    persistStore();
    removedUrls.forEach((url) => removeUploadedFileIfUnused(url, s));
    return [];
  },
  createProduct: (payload) => {
    const s = getStore();
    const slug = (payload.name || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = payload.id || `${slug}-${Date.now().toString(36)}`;
    const media = normalizeProductMedia(payload, slug || 'product');
    const cleanModelUrl = (media.model3dUrl ?? payload.model3dUrl ?? '').trim();
    const cleanImage3dUrl = (media.image3dUrl ?? payload.image3dUrl ?? '').trim();
    const restPayload = { ...payload };
    delete restPayload.featured;
    const newProduct = {
      ...restPayload,
      ...media,
      id,
      price: normalizePrice(payload.price),
      inStock: payload.inStock !== false,
      images: media.images || [],
      model3dType: cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none',
      model3dUrl: cleanModelUrl,
      image3dUrl: cleanImage3dUrl,
    };
    s.products = [newProduct, ...s.products];
    persistStore();
    return newProduct;
  },
  updateProduct: (id, payload) => {
    const s = getStore();
    const index = s.products.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const prevProduct = s.products[index];
    const prevUrls = [
      ...(Array.isArray(prevProduct.images) ? prevProduct.images : []),
      ...(Array.isArray(prevProduct.media) ? prevProduct.media.map((m) => m?.url) : []),
      prevProduct.model3dUrl,
      prevProduct.image3dUrl,
    ];
    const media = normalizeProductMedia(payload, id);
    const merged = {
      ...prevProduct,
      ...payload,
      ...media,
      id,
      price:
        payload.price !== undefined
          ? normalizePrice(payload.price)
          : prevProduct.price,
    };
    delete merged.featured;
    const cleanModelUrl = (merged.model3dUrl || '').trim();
    const cleanImage3dUrl = (merged.image3dUrl || '').trim();
    merged.model3dType = cleanModelUrl ? 'glb' : cleanImage3dUrl ? 'image3d' : 'none';
    merged.model3dUrl = cleanModelUrl;
    merged.image3dUrl = cleanImage3dUrl;
    s.products[index] = merged;
    persistStore();
    prevUrls.forEach((url) => removeUploadedFileIfUnused(url, s));
    return s.products[index];
  },
  deleteProduct: (id) => {
    const s = getStore();
    const target = s.products.find((item) => item.id === id);
    if (!target) return false;
    const candidateUrls = [
      ...(Array.isArray(target.images) ? target.images : []),
      ...(Array.isArray(target.media) ? target.media.map((m) => m?.url) : []),
      target.model3dUrl,
      target.image3dUrl,
    ];
    s.products = s.products.filter((item) => item.id !== id);
    persistStore();
    candidateUrls.forEach((url) => removeUploadedFileIfUnused(url, s));
    return true;
  },
  getMeetings: () => getStore().meetings,
  getMeetingByTrackingId: (rawId) => {
    const clean = String(rawId || '').trim().toUpperCase();
    if (!clean) return null;
    return (
      getStore().meetings.find(
        (m) =>
          String(m.id || '').trim().toUpperCase() === clean ||
          String(m.trackingId || '').trim().toUpperCase() === clean
      ) || null
    );
  },
  findActiveMeetingByCredentials: (email, phone) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').replace(/[^\d]/g, '');
    if (!cleanEmail || cleanPhone.length < 6) return null;
    return (
      getStore().meetings.find((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false;
        const mEmail = String(m.email || '').trim().toLowerCase();
        const mPhone = String(m.phone || '').replace(/[^\d]/g, '');
        return mEmail === cleanEmail && mPhone === cleanPhone;
      }) || null
    );
  },
  findActiveMeetingBySlot: (preferredDate, preferredTime) => {
    const cleanDate = String(preferredDate || '').trim();
    const cleanTime = String(preferredTime || '').trim();
    if (!cleanDate || !cleanTime) return null;
    return (
      getStore().meetings.find((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false;
        return (
          String(m.preferredDate || '').trim() === cleanDate &&
          String(m.preferredTime || '').trim() === cleanTime
        );
      }) || null
    );
  },
  createMeeting: (payload) => {
    const s = getStore();
    const trackingId = generateUniqueMeetingId(s.meetings);
    const record = {
      id: trackingId,
      trackingId,
      customerName: payload.customerName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      preferredDate: payload.preferredDate,
      preferredTime: payload.preferredTime || '',
      productInterest: payload.productInterest || 'General Studio Consultation',
      message: payload.message ? payload.message.trim() : '',
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    s.meetings = [record, ...s.meetings];
    persistStore();
    return record;
  },
  updateMeetingStatus: (id, status) => {
    const s = getStore();
    const item = s.meetings.find((m) => m.id === id);
    if (!item) return null;
    item.status = status;
    persistStore();
    return item;
  },
  deleteMeeting: (id) => {
    const s = getStore();
    const before = s.meetings.length;
    s.meetings = s.meetings.filter((m) => m.id !== id);
    if (s.meetings.length < before) {
      persistStore();
      return true;
    }
    return false;
  },
  getInquiries: () => getStore().inquiries,
  createInquiry: (payload) => {
    const s = getStore();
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
    s.inquiries = [inquiry, ...s.inquiries];
    persistStore();
    return inquiry;
  },
  deleteInquiry: (id) => {
    const s = getStore();
    const before = s.inquiries.length;
    s.inquiries = s.inquiries.filter((item) => item.id !== id);
    if (s.inquiries.length < before) {
      persistStore();
      return true;
    }
    return false;
  },
  getSettings: () => getStore().settings,
  updateSettings: (payload) => {
    const s = getStore();
    const prevSettings = s.settings || {};
    const prevUrls = [
      prevSettings.ceoVideoUrl,
      prevSettings.ceoPosterUrl,
      ...(Array.isArray(prevSettings.heroSlides)
        ? prevSettings.heroSlides.flatMap((slide) => [slide?.image, slide?.model3dUrl])
        : []),
    ];
    const normalized = normalizeSettingsMedia(payload);
    s.settings = { ...prevSettings, ...normalized };
    persistStore();
    prevUrls.forEach((url) => removeUploadedFileIfUnused(url, s));
    return s.settings;
  },
};
