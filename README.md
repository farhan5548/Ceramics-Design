# Sunrise Ceramics

A responsive Progressive Web App (PWA) ceramic studio storefront and admin dashboard built with **React**, **Tailwind CSS**, **Redux Toolkit + RTK Query**, **React Router**, **Three.js**, **Node.js**, and **Browser LocalStorage**.

## How the Code Works (Simple Overview)

### 1. Frontend (`src/`)
- **`src/app/store.js`**: Central Redux store combining all state slices + RTK Query API cache.
- **`src/features/`**:
  - `productsSlice.js` — Product catalog (saved in `localStorage` under `products`).
  - `favoritesSlice.js` — Saved customer items (saved under `favorites`).
  - `meetingsSlice.js` — Booked studio consultations (saved under `meetings`).
  - `authSlice.js` — Admin login session & preferences (`adminPreferences`).
  - `uiSlice.js` — Company details, CEO info, contact info (`siteSettings`), chatbot open state, and toast notifications.
- **`src/services/api.js`**: RTK Query endpoints calling `/api/*` (proxied to `http://localhost:5000`).
- **`src/pages/`**: Customer pages (`Home`, `Products`, `ProductDetails`, `About`, `BookMeeting`) and hidden Admin pages (`Admin/*`).
- **`public/manifest.webmanifest` & `public/sw.js`**: PWA manifest, app icons, and offline service worker.

### 2. Backend (`backend/`)
Pure Node.js HTTP server (`backend/server.js`) with zero external backend dependencies:
1. **`server.js`** starts an HTTP server on port `5000`, handles CORS headers, and forwards requests to `routes/apiRoutes.js`.
2. **`routes/apiRoutes.js`** matches URLs like `/api/products`, `/api/meetings`, `/api/chat`, and `/api/auth/login`.
3. **`controllers/`** parse JSON bodies, validate fields via `middleware/validation.js`, and call `services/`.
4. **`services/dataService.js`** manages the in-memory store for products, meetings, inquiries, and settings, while **`services/chatbotService.js`** generates replies for the AI Guide.

## Accessing the Admin Panel
The Admin button is hidden from the public navbar and footer. To open the Admin Panel, navigate directly to:
- **`/admin`** or **`/admin/login`**
- Sign in using your configured admin credentials.

## Running Locally

1. Start the Node.js backend (port `5000`):
   ```bash
   npm run backend
   ```
2. Start the Vite React frontend (port `5173`, proxies `/api` to `http://localhost:5000`):
   ```bash
   npm run dev
   ```
3. Build & preview the production PWA:
   ```bash
   npm run build
   npm run preview
   ```
