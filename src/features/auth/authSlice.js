import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_ADMIN_PREFERENCES } from '../../data/seedData';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../../utils/localStorage';

const savedPrefs = loadFromStorage(STORAGE_KEYS.ADMIN_PREFERENCES, DEFAULT_ADMIN_PREFERENCES);
const savedSession = loadFromStorage('adminSession', { isAuthenticated: false, user: null, token: null });

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    isAuthenticated: Boolean(savedSession?.isAuthenticated),
    user: savedSession?.user || null,
    token: savedSession?.token || null,
    preferences: savedPrefs,
  },
  reducers: {
    loginSuccess(state, action) {
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      saveToStorage('adminSession', {
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
      });
    },
    logout(state) {
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
      saveToStorage('adminSession', { isAuthenticated: false, user: null, token: null });
    },
    updateAdminPreferences(state, action) {
      state.preferences = { ...state.preferences, ...action.payload };
      saveToStorage(STORAGE_KEYS.ADMIN_PREFERENCES, state.preferences);
    },
  },
});

export const { loginSuccess, logout, updateAdminPreferences } = authSlice.actions;
export default authSlice.reducer;
