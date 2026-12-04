import { createSlice } from '@reduxjs/toolkit';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../../utils/localStorage';

const initialFavorites = loadFromStorage(STORAGE_KEYS.FAVORITES, []);

const favoritesSlice = createSlice({
  name: 'favorites',
  initialState: {
    ids: Array.isArray(initialFavorites) ? initialFavorites : [],
  },
  reducers: {
    toggleFavorite(state, action) {
      const productId = action.payload;
      if (state.ids.includes(productId)) {
        state.ids = state.ids.filter((id) => id !== productId);
      } else {
        state.ids.push(productId);
      }
      saveToStorage(STORAGE_KEYS.FAVORITES, state.ids);
    },
    clearFavorites(state) {
      state.ids = [];
      saveToStorage(STORAGE_KEYS.FAVORITES, []);
    },
  },
});

export const { toggleFavorite, clearFavorites } = favoritesSlice.actions;
export default favoritesSlice.reducer;
