import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');

export const DATA_DIR = path.join(BACKEND_ROOT, 'data');
export const STORE_FILE = path.join(DATA_DIR, 'store.json');
export const UPLOADS_ROOT = path.join(BACKEND_ROOT, 'uploads');

export const UPLOAD_SUBFOLDERS = {
  images: path.join(UPLOADS_ROOT, 'images'),
  videos: path.join(UPLOADS_ROOT, 'videos'),
  models: path.join(UPLOADS_ROOT, 'models'),
  other: path.join(UPLOADS_ROOT, 'other'),
};

const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.json': 'application/json; charset=utf-8',
};

const EXT_BY_MIME = {
  'image/webp': '.webp',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogg',
  'model/gltf-binary': '.glb',
  'model/gltf+json': '.gltf',
};

export function ensureBackendDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  Object.values(UPLOAD_SUBFOLDERS).forEach((dir) => {
    fs.mkdirSync(dir, { recursive: true });
  });
}

export function loadPersistedStore(defaultStore) {
  ensureBackendDirectories();
  try {
    if (!fs.existsSync(STORE_FILE)) {
      fs.writeFileSync(STORE_FILE, JSON.stringify(defaultStore, null, 2), 'utf8');
      return structuredClone(defaultStore);
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      settings: {
        ...defaultStore.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
    };
  } catch {
    return structuredClone(defaultStore);
  }
}

export function getStoreFileMtimeMs() {
  try {
    return fs.existsSync(STORE_FILE) ? fs.statSync(STORE_FILE).mtimeMs : 0;
  } catch {
    return 0;
  }
}

export function savePersistedStore(store) {
  ensureBackendDirectories();
  const payload = JSON.stringify(store, null, 2);
  const tmpFile = `${STORE_FILE}.tmp`;
  try {
    fs.writeFileSync(tmpFile, payload, 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // Fallback for Windows EPERM/EBUSY file lock when antivirus/watcher inspects tmp file
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup error
    }
    fs.writeFileSync(STORE_FILE, payload, 'utf8');
  }
}

function resolveUploadFolder(requestedFolder, ext, mimeType = '') {
  const lowerExt = (ext || '').toLowerCase();
  const lowerMime = (mimeType || '').toLowerCase();

  if (lowerExt === '.glb' || lowerExt === '.gltf' || lowerMime.includes('gltf')) {
    return 'models';
  }
  if (
    lowerMime.startsWith('video/') ||
    ['.mp4', '.webm', '.mov', '.ogg', '.m4v'].includes(lowerExt)
  ) {
    return 'videos';
  }
  if (
    lowerMime.startsWith('image/') ||
    ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(lowerExt)
  ) {
    return 'images';
  }
  if (requestedFolder && UPLOAD_SUBFOLDERS[requestedFolder]) {
    return requestedFolder;
  }
  return 'other';
}

function sanitizeBaseName(fileName = 'media') {
  const base = path.basename(fileName, path.extname(fileName));
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  return clean || 'media';
}

/**
 * Saves a binary buffer into backend/uploads/{images|videos|models|other}/
 * and returns the public URL path (e.g. /uploads/images/vase-173322.webp).
 */
export function saveUploadedBuffer(buffer, { fileName = 'upload', mimeType = '', folder = '' } = {}) {
  ensureBackendDirectories();

  let ext = path.extname(fileName || '').toLowerCase();
  if (!ext && mimeType && EXT_BY_MIME[mimeType.toLowerCase()]) {
    ext = EXT_BY_MIME[mimeType.toLowerCase()];
  }
  if (!ext) ext = '.bin';

  const targetFolder = resolveUploadFolder(folder, ext, mimeType);
  const safeBase = sanitizeBaseName(fileName);
  const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const finalName = `${safeBase}-${uniqueSuffix}${ext}`;
  const fullPath = path.join(UPLOAD_SUBFOLDERS[targetFolder], finalName);

  fs.writeFileSync(fullPath, buffer);
  return `/uploads/${targetFolder}/${finalName}`;
}

/**
 * Converts any inline data: URL into a real file in backend/uploads/{folder}/.
 * Leaves normal http(s): and /uploads/ URLs untouched.
 */
export function saveDataUrlIfNeeded(value, fallbackName = 'asset', folder = '') {
  if (typeof value !== 'string' || !value.startsWith('data:')) {
    return value;
  }
  const commaIdx = value.indexOf(',');
  if (commaIdx === -1) return value;

  const header = value.slice(5, commaIdx);
  const body = value.slice(commaIdx + 1);
  const isBase64 = header.includes(';base64');
  const mimeType = header.split(';')[0] || '';
  const buffer = isBase64
    ? Buffer.from(body, 'base64')
    : Buffer.from(decodeURIComponent(body), 'utf8');

  const ext = EXT_BY_MIME[mimeType.toLowerCase()] || '';
  return saveUploadedBuffer(buffer, {
    fileName: `${fallbackName}${ext}`,
    mimeType,
    folder,
  });
}

/**
 * Serves a file from backend/uploads/* safely with MIME type & HTTP Range support for videos.
 */
export function removeUploadedFileIfUnused(urlPath, store) {
  if (typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) return;
  try {
    const serialized = JSON.stringify({
      products: store?.products || [],
      settings: store?.settings || {},
    });
    if (serialized.includes(urlPath)) return;
    const relative = decodeURIComponent(urlPath.replace(/^\/uploads\//, ''));
    const resolved = path.resolve(UPLOADS_ROOT, relative);
    if (resolved.startsWith(UPLOADS_ROOT + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // Best-effort cleanup
  }
}

export function serveUploadedFile(req, res, urlPath) {
  const relative = decodeURIComponent(urlPath.replace(/^\/uploads\//, ''));
  const resolved = path.resolve(UPLOADS_ROOT, relative);

  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return true;
  }

  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return false;
  }

  const stat = fs.statSync(resolved);
  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
  const range = req.headers.range;

  const pipeSafely = (stream) => {
    stream.on('error', (err) => {
      console.error('[Storage] File stream error:', err?.message || err);
      if (!res.headersSent) {
        res.writeHead(500);
      }
      if (!res.writableEnded) {
        res.end();
      }
    });
    res.on('close', () => {
      if (!stream.destroyed) stream.destroy();
    });
    stream.pipe(res);
  };

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = Number(match[1]);
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (start <= end && start < stat.size) {
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        });
        pipeSafely(fs.createReadStream(resolved, { start, end }));
        return true;
      }
    }
  }

  res.writeHead(200, {
    'Content-Length': stat.size,
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  pipeSafely(fs.createReadStream(resolved));
  return true;
}
