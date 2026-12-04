import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { DEFAULT_ADMIN_PREFERENCES, DEFAULT_SITE_SETTINGS } from '../../data/seedData';
import { updateAdminPreferences } from '../../features/auth/authSlice';
import { setProducts } from '../../features/products/productsSlice';
import { resetSiteSettings, showToast, updateSiteSettings } from '../../features/ui/uiSlice';
import {
  useReplaceAllProductsMutation,
  useUpdateRemoteSettingsMutation,
} from '../../services/api';
import {
  compressImageToDataUrl,
  read3dModelToDataUrl,
  readVideoToDataUrl,
} from '../../utils/mediaUpload';

export default function AdminSettingsPage() {
  const dispatch = useDispatch();
  const siteSettings = useSelector((state) => state.ui.siteSettings);
  const products = useSelector((state) => state.products.items);
  const settingsError = useSelector((state) => state.ui.settingsError);
  const adminPrefs = useSelector((state) => state.auth.preferences);
  const [updateRemoteSettings] = useUpdateRemoteSettingsMutation();
  const [replaceAllProducts] = useReplaceAllProductsMutation();

  const [form, setForm] = useState(() => ({
    ...DEFAULT_SITE_SETTINGS,
    ...siteSettings,
    heroSlides: Array.isArray(siteSettings.heroSlides) ? siteSettings.heroSlides : [],
  }));
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULT_ADMIN_PREFERENCES, ...adminPrefs }));

  const [slideTitle, setSlideTitle] = useState('');
  const [slideUrlInput, setSlideUrlInput] = useState('');
  const [busyMedia, setBusyMedia] = useState(false);

  const MAX_HERO_SLIDES = 10;

  const handleField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleCeoVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyMedia(true);
    try {
      const dataUrl = await readVideoToDataUrl(file);
      setForm((prev) => ({ ...prev, ceoVideoUrl: dataUrl }));
      dispatch(showToast({ message: 'CEO video loaded. Click "Save All Settings" to store.' }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.message }));
    } finally {
      setBusyMedia(false);
      e.target.value = '';
    }
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyMedia(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 1080, 0.8);
      setForm((prev) => ({ ...prev, ceoPosterUrl: dataUrl }));
      dispatch(showToast({ message: 'Studio photo loaded. Click "Save All Settings" to store.' }));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.message }));
    } finally {
      setBusyMedia(false);
      e.target.value = '';
    }
  };

  const handleHeroItemsUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const currentCount = (form.heroSlides || []).length;
    const remaining = MAX_HERO_SLIDES - currentCount;
    if (remaining <= 0) {
      dispatch(showToast({ type: 'error', message: `Maximum ${MAX_HERO_SLIDES} hero 3D items reached.` }));
      e.target.value = '';
      return;
    }

    const batch = files.slice(0, remaining);
    setBusyMedia(true);
    try {
      const newSlides = await Promise.all(
        batch.map(async (file, idx) => {
          const lowerName = (file.name || '').toLowerCase();
          const isModel = lowerName.endsWith('.glb') || lowerName.endsWith('.gltf');
          if (isModel) {
            const modelUrl = await read3dModelToDataUrl(file);
            return {
              id: `slide-${Date.now().toString(36)}-${idx}`,
              type: 'glb',
              title: slideTitle.trim() || file.name.replace(/\.(glb|gltf)$/i, ''),
              model3dUrl: modelUrl,
              image: '',
            };
          }
          const imgUrl = await compressImageToDataUrl(file, 960, 0.78);
          return {
            id: `slide-${Date.now().toString(36)}-${idx}`,
            type: 'image',
            title: slideTitle.trim(),
            image: imgUrl,
            model3dUrl: '',
          };
        })
      );

      setForm((prev) => ({
        ...prev,
        heroSlides: [...(prev.heroSlides || []), ...newSlides],
      }));
      setSlideTitle('');
      const skipped = files.length - batch.length;
      dispatch(
        showToast({
          message:
            skipped > 0
              ? `Added ${newSlides.length} item(s) (limit ${MAX_HERO_SLIDES}). Click "Save All Settings" to publish.`
              : `Added ${newSlides.length} hero showcase item(s). Click "Save All Settings" to publish.`,
        })
      );
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.message }));
    } finally {
      setBusyMedia(false);
      e.target.value = '';
    }
  };

  const handleAddSlideUrl = () => {
    const cleanUrl = slideUrlInput.trim();
    if (!cleanUrl) return;
    if ((form.heroSlides || []).length >= MAX_HERO_SLIDES) {
      dispatch(showToast({ type: 'error', message: `Maximum ${MAX_HERO_SLIDES} hero items allowed.` }));
      return;
    }
    const isModelUrl =
      /\.(glb|gltf)(\?.*)?$/i.test(cleanUrl) || cleanUrl.startsWith('data:model/gltf');
    const newSlide = {
      id: `slide-${Date.now().toString(36)}`,
      type: isModelUrl ? 'glb' : 'image',
      title: slideTitle.trim(),
      image: isModelUrl ? '' : cleanUrl,
      model3dUrl: isModelUrl ? cleanUrl : '',
    };
    setForm((prev) => ({ ...prev, heroSlides: [...(prev.heroSlides || []), newSlide] }));
    setSlideUrlInput('');
    setSlideTitle('');
    dispatch(showToast({ message: 'Hero 3D item added. Click "Save All Settings" to publish.' }));
  };

  const handleRemoveSlide = (slideId) => {
    setForm((prev) => ({
      ...prev,
      heroSlides: (prev.heroSlides || []).filter((s) => s.id !== slideId),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleaned = {
      ...form,
      companyName: (form.companyName || '').trim() || DEFAULT_SITE_SETTINGS.companyName,
      ceoName: (form.ceoName || '').trim() || DEFAULT_SITE_SETTINGS.ceoName,
      tagline: (form.tagline || '').trim() || DEFAULT_SITE_SETTINGS.tagline,
    };

    let savedFromServer = null;
    try {
      const res = await updateRemoteSettings(cleaned).unwrap();
      savedFromServer = res?.data;
    } catch {
      // Offline persistence remains available client-side
    }

    const finalSettings = savedFromServer || cleaned;
    setForm(finalSettings);
    dispatch(updateSiteSettings(finalSettings));
    dispatch(updateAdminPreferences(prefs));
    dispatch(showToast({ message: 'Website settings and uploaded media saved!' }));
  };

  const handleReset = async () => {
    setForm(DEFAULT_SITE_SETTINGS);
    setPrefs(DEFAULT_ADMIN_PREFERENCES);
    dispatch(resetSiteSettings());
    dispatch(updateAdminPreferences(DEFAULT_ADMIN_PREFERENCES));
    try {
      await updateRemoteSettings(DEFAULT_SITE_SETTINGS).unwrap();
    } catch {
      // Ignore if backend is offline
    }
    dispatch(showToast({ message: 'Site settings reset to clean defaults' }));
  };

  // Exports all LocalStorage products & media so it can be placed in src/data/publishedStore.json for Vercel
  const handleExportForVercel = () => {
    const bundle = {
      products,
      siteSettings: form,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'publishedStore.json';
    a.click();
    URL.revokeObjectURL(url);
    dispatch(showToast({ message: 'Exported publishedStore.json for Vercel deployment!' }));
  };

  const handleImportStore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.products)) {
        try {
          const res = await replaceAllProducts(parsed.products).unwrap();
          dispatch(setProducts(res?.data || parsed.products));
        } catch {
          dispatch(setProducts(parsed.products));
        }
      }
      if (parsed.siteSettings && typeof parsed.siteSettings === 'object') {
        const merged = { ...DEFAULT_SITE_SETTINGS, ...parsed.siteSettings };
        try {
          const res = await updateRemoteSettings(merged).unwrap();
          const finalSettings = res?.data || merged;
          setForm(finalSettings);
          dispatch(updateSiteSettings(finalSettings));
        } catch {
          setForm(merged);
          dispatch(updateSiteSettings(merged));
        }
      }
      dispatch(showToast({ message: 'Imported store products, photos, and settings!' }));
    } catch {
      dispatch(showToast({ type: 'error', message: 'Invalid publishedStore.json file.' }));
    } finally {
      e.target.value = '';
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {settingsError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          {settingsError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-oak bg-oatmeal p-4 sm:p-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-espresso">Website &amp; Media Settings</h1>
            <p className="mt-1 text-sm text-espresso-muted">
              Upload your CEO video, hero 3D showcase images/.glb models, and company info (saved in backend/uploads/ &amp; backend/data/store.json).
            </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-full border border-oak bg-oatmeal-light px-4 py-2 text-xs font-semibold text-espresso hover:border-terracotta"
        >
          Reset Defaults
        </button>
      </div>

      {/* Deploy to Vercel / Export & Import */}
      <div className="rounded-2xl border border-oak bg-oatmeal p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold text-espresso">
          Deploy Uploads to Vercel (Zero Delay)
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-espresso-muted">
          LocalStorage only saves data inside this browser. To make all your uploaded products,
          images, and videos load immediately for every visitor on Vercel, click{' '}
          <strong>Export publishedStore.json</strong>, place the downloaded file at{' '}
          <code>src/data/publishedStore.json</code>, and deploy. You can still add more items in{' '}
          <code>/admin</code> after deploying.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportForVercel}
            className="rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-oatmeal-light hover:bg-terracotta-hover"
          >
            Export publishedStore.json
          </button>
          <label className="cursor-pointer rounded-full border border-oak bg-oatmeal-light px-5 py-2 text-xs font-semibold text-espresso hover:border-terracotta">
            Import Backup JSON
            <input type="file" accept="application/json" onChange={handleImportStore} className="hidden" />
          </label>
        </div>
      </div>

      {/* Hero Right-Side 3D Images Uploader (up to 10 images) */}
      <div className="space-y-4 rounded-2xl border border-oak bg-oatmeal p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-espresso">
              Hero 3D Showcase Images ({form.heroSlides?.length || 0} / {MAX_HERO_SLIDES})
            </h2>
            <p className="mt-1 text-xs text-espresso-muted">
              Displayed on the right side of the Homepage hero section with 3D interactive tilt and automatic rotation.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-espresso" htmlFor="heroInterval">
              Switch every
            </label>
            <input
              id="heroInterval"
              type="number"
              min={2}
              max={20}
              value={form.heroSlideIntervalSec ?? 4}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  heroSlideIntervalSec: Math.max(2, Math.min(20, Number(e.target.value) || 4)),
                }))
              }
              className="w-16 rounded-xl border border-oak bg-oatmeal-light px-2.5 py-1.5 text-center text-xs font-semibold text-espresso outline-none focus:border-terracotta"
            />
            <span className="text-xs text-espresso-muted">sec</span>
          </div>
        </div>

        {form.heroSlides?.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {form.heroSlides.map((slide, idx) => {
              const isGlb =
                slide.type === 'glb' ||
                Boolean(slide.model3dUrl) ||
                /\.(glb|gltf)(\?.*)?$/i.test(slide.image || '');
              return (
                <div
                  key={slide.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-oak bg-oatmeal-light p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {isGlb ? (
                      <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg border border-oak bg-oatmeal text-xs font-bold text-terracotta">
                        3D GLB
                      </div>
                    ) : (
                      <img
                        src={slide.image}
                        alt={slide.title || `Hero showcase ${idx + 1}`}
                        className="h-16 w-20 shrink-0 rounded-lg border border-oak bg-oatmeal p-0.5 object-contain"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-espresso">
                        {slide.title || (isGlb ? `3D Model #${idx + 1}` : `3D Image #${idx + 1}`)}
                      </p>
                      <p className="text-[11px] text-espresso-muted">
                        Slot {idx + 1} · {isGlb ? '.glb / .gltf' : 'Image'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlide(slide.id)}
                    className="shrink-0 rounded-full border border-red-200 bg-oatmeal px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="space-y-3 rounded-2xl border border-oak bg-oatmeal-light p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-oatmeal-light hover:bg-terracotta-hover">
              {busyMedia ? 'Processing...' : '+ Upload Images or .GLB / .GLTF'}
              <input
                type="file"
                accept="image/*,.glb,.gltf,model/gltf-binary,model/gltf+json"
                multiple
                onChange={handleHeroItemsUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              placeholder="Optional caption / title for uploaded image(s)"
              value={slideTitle}
              onChange={(e) => setSlideTitle(e.target.value)}
              className="input-box flex-1 py-2 text-xs"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={slideUrlInput}
              onChange={(e) => setSlideUrlInput(e.target.value)}
              placeholder="Or paste an image or .glb/.gltf URL (https://...)"
              className="input-box flex-1 py-2 text-xs"
            />
            <button
              type="button"
              onClick={handleAddSlideUrl}
              className="rounded-xl border border-oak bg-oatmeal px-4 py-2 text-xs font-semibold text-espresso hover:border-terracotta"
            >
              Add URL
            </button>
          </div>
        </div>
      </div>

      {/* CEO Video & Studio Photo Upload */}
      <div className="space-y-4 rounded-2xl border border-oak bg-oatmeal p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold text-espresso">
          Company Story, CEO Video &amp; Studio Photo
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">CEO Name *</label>
            <input
              type="text"
              required
              value={form.ceoName}
              onChange={handleField('ceoName')}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">CEO Title</label>
            <input
              type="text"
              value={form.ceoTitle}
              onChange={handleField('ceoTitle')}
              className="input-box"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-oak bg-oatmeal-light p-4">
            <p className="text-xs font-semibold text-espresso">CEO Introduction Video (MP4 / WebM)</p>
            <p className="mt-1 text-[11px] text-espresso-muted">
              Upload a compressed video (under 3 MB for LocalStorage) or paste a hosted video URL below.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="cursor-pointer rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-oatmeal-light hover:bg-terracotta-hover">
                {busyMedia ? 'Reading...' : '+ Upload Video'}
                <input type="file" accept="video/*" onChange={handleCeoVideoUpload} className="hidden" />
              </label>
              {form.ceoVideoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, ceoVideoUrl: '' }))}
                  className="rounded-full border border-red-200 bg-oatmeal px-3 py-1.5 text-xs font-semibold text-red-700"
                >
                  Remove Video
                </button>
              )}
            </div>
            <input
              type="text"
              value={form.ceoVideoUrl?.startsWith('data:') ? '' : form.ceoVideoUrl}
              onChange={handleField('ceoVideoUrl')}
              placeholder={
                form.ceoVideoUrl?.startsWith('/uploads/')
                  ? `Saved on server: ${form.ceoVideoUrl}`
                  : form.ceoVideoUrl?.startsWith('data:')
                    ? 'Uploaded video stored locally'
                    : 'Or paste video URL (https://...)'
              }
              className="input-box mt-3 text-xs"
            />
            {form.ceoVideoUrl && (
              <div className="mt-3 overflow-hidden rounded-xl border border-oak bg-espresso">
                <video
                  src={form.ceoVideoUrl}
                  poster={form.ceoPosterUrl || undefined}
                  controls
                  playsInline
                  className="aspect-video w-full object-contain"
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-oak bg-oatmeal-light p-4">
            <p className="text-xs font-semibold text-espresso">CEO / Studio Photo</p>
            <p className="mt-1 text-[11px] text-espresso-muted">
              Fits automatically inside a 4:3 frame without cropping on the Homepage &amp; About page.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-oatmeal-light hover:bg-terracotta-hover">
                + Upload Photo
                <input type="file" accept="image/*" onChange={handlePosterUpload} className="hidden" />
              </label>
              {form.ceoPosterUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, ceoPosterUrl: '' }))}
                  className="rounded-full border border-red-200 bg-oatmeal px-3 py-1.5 text-xs font-semibold text-red-700"
                >
                  Remove
                </button>
              )}
            </div>
            {form.ceoPosterUrl && (
              <div className="mt-3 flex aspect-[4/3] w-full max-w-[240px] items-center justify-center overflow-hidden rounded-xl border border-oak bg-oatmeal p-1.5">
                <img
                  src={form.ceoPosterUrl}
                  alt="CEO / Studio preview"
                  className="h-full w-full rounded-lg object-contain"
                />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-espresso">CEO Quote</label>
          <input
            type="text"
            value={form.ceoQuote}
            onChange={handleField('ceoQuote')}
            className="input-box"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-espresso">Company Intro</label>
          <textarea
            rows={3}
            value={form.storyIntro}
            onChange={handleField('storyIntro')}
            className="input-box"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-espresso">Extended Story</label>
          <textarea
            rows={3}
            value={form.storyExtended}
            onChange={handleField('storyExtended')}
            className="input-box"
          />
        </div>
      </div>

      {/* Brand & Contact */}
      <div className="space-y-4 rounded-2xl border border-oak bg-oatmeal p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold text-espresso">Brand &amp; Contact Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">Company Name *</label>
            <input
              type="text"
              required
              value={form.companyName}
              onChange={handleField('companyName')}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={handleField('tagline')}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">Contact Email</label>
            <input
              type="email"
              value={form.email}
              onChange={handleField('email')}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">
              WhatsApp Number (digits with country code)
            </label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={handleField('whatsapp')}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={handleField('phone')}
              className="input-box"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-espresso">Studio Hours</label>
            <input
              type="text"
              value={form.hours}
              onChange={handleField('hours')}
              className="input-box"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-espresso">Showroom Address</label>
            <input
              type="text"
              value={form.address}
              onChange={handleField('address')}
              className="input-box"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-oak bg-oatmeal p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold text-espresso">Homepage Hero Copy</h2>
        <div>
          <label className="mb-1 block text-xs font-semibold text-espresso">Hero Headline</label>
          <input
            type="text"
            value={form.heroHeadline}
            onChange={handleField('heroHeadline')}
            className="input-box"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-espresso">Hero Subheadline</label>
          <textarea
            rows={2}
            value={form.heroSubheadline}
            onChange={handleField('heroSubheadline')}
            className="input-box"
          />
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-oak bg-oatmeal p-6">
        <h2 className="font-serif text-2xl font-semibold text-espresso">Admin UI Preferences</h2>
        <label className="flex items-center gap-2 text-sm text-espresso">
          <input
            type="checkbox"
            checked={Boolean(prefs.compactTables)}
            onChange={(e) => setPrefs((p) => ({ ...p, compactTables: e.target.checked }))}
            className="accent-terracotta"
          />
          Use compact rows in Admin product tables
        </label>
        <label className="flex items-center gap-2 text-sm text-espresso">
          <input
            type="checkbox"
            checked={prefs.showBackendBadge !== false}
            onChange={(e) => setPrefs((p) => ({ ...p, showBackendBadge: e.target.checked }))}
            className="accent-terracotta"
          />
          Show Node.js API connection status badge in Admin header
        </label>
      </div>

      <button type="submit" className="btn-primary w-full px-8 sm:w-auto">
        Save All Settings
      </button>
    </form>
  );
}
