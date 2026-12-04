import { configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice';
import favoritesReducer from '../features/favorites/favoritesSlice';
import meetingsReducer from '../features/meetings/meetingsSlice';
import authReducer from '../features/auth/authSlice';
import uiReducer from '../features/ui/uiSlice';
import { sunriseApi } from '../services/api';

export const store = configureStore({
  reducer: {
    products: productsReducer,
    favorites: favoritesReducer,
    meetings: meetingsReducer,
    auth: authReducer,
    ui: uiReducer,
    [sunriseApi.reducerPath]: sunriseApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(sunriseApi.middleware),
});
