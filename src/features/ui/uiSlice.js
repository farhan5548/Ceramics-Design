import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_SITE_SETTINGS } from '../../data/seedData';
import publishedStore from '../../data/publishedStore.json';
import { idbSet } from '../../utils/idbStore';
import {
  loadVersionedStorage,
  saveToStorage,
  STORAGE_KEYS,
} from '../../utils/localStorage';

const baseSettings = {
  ...DEFAULT_SITE_SETTINGS,
  ...(publishedStore?.siteSettings || {}),
};

const loadedSettings = loadVersionedStorage(
  STORAGE_KEYS.SITE_SETTINGS,
  'sunriseSettingsVersion',
  '4',
  baseSettings
);

const initialSettings = { ...baseSettings, ...(loadedSettings || {}) };

function persistSettings(settings) {
  void idbSet(STORAGE_KEYS.SITE_SETTINGS, settings);
  saveToStorage(STORAGE_KEYS.SITE_SETTINGS, settings);
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    siteSettings: initialSettings,
    isChatOpen: false,
    toast: null,
    settingsError: null,
  },
  reducers: {
    hydrateSiteSettings(state, action) {
      if (action.payload && typeof action.payload === 'object') {
        state.siteSettings = { ...baseSettings, ...action.payload };
        state.settingsError = null;
      }
    },
    updateSiteSettings(state, action) {
      const next = { ...state.siteSettings, ...action.payload };
      state.siteSettings = next;
      state.settingsError = null;
      persistSettings(next);
    },
    resetSiteSettings(state) {
      state.siteSettings = DEFAULT_SITE_SETTINGS;
      state.settingsError = null;
      persistSettings(DEFAULT_SITE_SETTINGS);
    },
    setChatOpen(state, action) {
      state.isChatOpen = Boolean(action.payload);
    },
    toggleChat(state) {
      state.isChatOpen = !state.isChatOpen;
    },
    showToast(state, action) {
      state.toast = {
        id: Date.now(),
        type: action.payload.type || 'success',
        message: action.payload.message,
      };
    },
    clearToast(state) {
      state.toast = null;
    },
    clearSettingsError(state) {
      state.settingsError = null;
    },
  },
});

export const {
  hydrateSiteSettings,
  updateSiteSettings,
  resetSiteSettings,
  setChatOpen,
  toggleChat,
  showToast,
  clearToast,
  clearSettingsError,
} = uiSlice.actions;

export default uiSlice.reducer;
