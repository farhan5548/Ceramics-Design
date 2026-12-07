import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import Scene3DLoader from './Scene3DLoader';

let sharedDracoLoader = null;
const glbBufferCache = new Map();
const MAX_CACHED_MODELS = 12;

function cacheGlbBuffer(url, buffer) {
  if (glbBufferCache.has(url)) {
    glbBufferCache.delete(url);
  } else if (glbBufferCache.size >= MAX_CACHED_MODELS) {
    const oldestKey = glbBufferCache.keys().next().value;
    glbBufferCache.delete(oldestKey);
  }
  glbBufferCache.set(url, buffer);
}

function getResourceBasePath(url) {
  const idx = url.lastIndexOf('/');
  return idx !== -1 ? url.slice(0, idx + 1) : '';
}

function createConfiguredGltfLoader() {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/draco/');
  }
  const loader = new GLTFLoader();
  loader.setDRACOLoader(sharedDracoLoader);
  loader.setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

function decodeDataUrlToArrayBuffer(dataUrl) {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Invalid 3D model data URL.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  if (header.includes(';base64')) {
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  return new TextEncoder().encode(decodeURIComponent(body)).buffer;
}

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || '',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-porcelain p-6 text-center text-cobalt-ink-muted">
            <p className="font-serif text-xl text-cobalt-ink">3D Studio Preview</p>
            <p className="mt-1 max-w-xs text-xs">
              {this.state.message || 'Could not load 3D view. Ensure WebGL is enabled or check the 3D asset.'}
            </p>
          </div>
        )
      );
    }
    return this.props.children;
  }
}

function getVesselProfile(shape = 'amphora') {
  switch (shape) {
    case 'bowl':
      return [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.5, 0.02),
        new THREE.Vector2(0.62, 0.14),
        new THREE.Vector2(0.98, 0.48),
        new THREE.Vector2(1.12, 0.82),
        new THREE.Vector2(1.07, 0.85),
        new THREE.Vector2(0.88, 0.45),
        new THREE.Vector2(0.42, 0.12),
        new THREE.Vector2(0.001, 0.1),
      ];
    case 'plate':
      return [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.88, 0.02),
        new THREE.Vector2(1.26, 0.14),
        new THREE.Vector2(1.34, 0.24),
        new THREE.Vector2(1.26, 0.26),
        new THREE.Vector2(0.85, 0.1),
        new THREE.Vector2(0.001, 0.08),
      ];
    case 'planter':
      return [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.7, 0.02),
        new THREE.Vector2(0.86, 0.52),
        new THREE.Vector2(0.92, 1.08),
        new THREE.Vector2(0.84, 1.08),
        new THREE.Vector2(0.76, 0.15),
        new THREE.Vector2(0.001, 0.12),
      ];
    case 'teapot':
      return [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.52, 0.03),
        new THREE.Vector2(0.88, 0.34),
        new THREE.Vector2(0.9, 0.68),
        new THREE.Vector2(0.64, 0.98),
        new THREE.Vector2(0.39, 1.06),
        new THREE.Vector2(0.33, 1.06),
        new THREE.Vector2(0.001, 1.02),
      ];
    case 'amphora':
    default:
      return [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.45, 0.02),
        new THREE.Vector2(0.72, 0.42),
        new THREE.Vector2(0.78, 0.82),
        new THREE.Vector2(0.52, 1.2),
        new THREE.Vector2(0.33, 1.46),
        new THREE.Vector2(0.4, 1.66),
        new THREE.Vector2(0.34, 1.66),
        new THREE.Vector2(0.27, 1.44),
        new THREE.Vector2(0.001, 0.24),
      ];
  }
}

function CeramicVessel({
  shape = 'amphora',
  color = '#1C99ED',
  scale = 1,
  position = [0, -0.7, 0],
  autoSpin = true,
}) {
  const groupRef = useRef(null);

  const geometry = useMemo(() => {
    const points = getVesselProfile(shape);
    const lathe = new THREE.LatheGeometry(points, 80);
    lathe.computeVertexNormals();
    return lathe;
  }, [shape]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    if (autoSpin && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.28;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.56} metalness={0.03} />
      </mesh>

      {shape === 'amphora' && (
        <>
          <mesh position={[0, 1.28, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.45, 0.028, 16, 48]} />
            <meshStandardMaterial color={color} roughness={0.62} metalness={0.03} />
          </mesh>
          <mesh position={[0.48, 1.15, 0]} rotation={[0, 0, -0.35]} castShadow>
            <torusGeometry args={[0.24, 0.04, 16, 36, Math.PI]} />
            <meshStandardMaterial color={color} roughness={0.58} metalness={0.03} />
          </mesh>
          <mesh position={[-0.48, 1.15, 0]} rotation={[0, Math.PI, -0.35]} castShadow>
            <torusGeometry args={[0.24, 0.04, 16, 36, Math.PI]} />
            <meshStandardMaterial color={color} roughness={0.58} metalness={0.03} />
          </mesh>
        </>
      )}

      {shape === 'teapot' && (
        <>
          <mesh position={[0, 1.11, 0]} castShadow>
            <sphereGeometry args={[0.13, 28, 28]} />
            <meshStandardMaterial color={color} roughness={0.56} metalness={0.03} />
          </mesh>
          <mesh position={[0.85, 0.64, 0]} rotation={[0, 0, -0.55]} castShadow>
            <cylinderGeometry args={[0.065, 0.12, 0.6, 28]} />
            <meshStandardMaterial color={color} roughness={0.56} metalness={0.03} />
          </mesh>
          <mesh position={[-0.82, 0.64, 0]} rotation={[0, 0, 0.3]} castShadow>
            <torusGeometry args={[0.3, 0.06, 16, 40, Math.PI]} />
            <meshStandardMaterial color={color} roughness={0.56} metalness={0.03} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * Renders an already-parsed glTF scene, safely auto-centered and auto-scaled to fit the frame.
 */
function ParsedModelMesh({ scene, autoSpin = true, onMeasure, displayScale = 1 }) {
  const groupRef = useRef(null);

  const { scaleFactor, centerOffset } = useMemo(() => {
    scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);

    if (box.isEmpty()) {
      return { scaleFactor: 1, centerOffset: [0, 0, 0] };
    }

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const factor = Number.isFinite(maxDim) && maxDim > 0.0001 ? 2.05 / maxDim : 1;

    const ox = Number.isFinite(center.x) ? -center.x * factor : 0;
    const oy = Number.isFinite(center.y) ? -center.y * factor + 0.06 : 0;
    const oz = Number.isFinite(center.z) ? -center.z * factor : 0;

    return {
      scaleFactor: factor,
      centerOffset: [ox, oy, oz],
      scaledHeight: Number.isFinite(size.y) ? size.y * factor : 1.5,
    };
  }, [scene]);

  useEffect(() => {
    if (onMeasure) {
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      const h = Number.isFinite(size.y) ? size.y * scaleFactor : 1.5;
      onMeasure((-h / 2 + 0.04) * displayScale);
    }
  }, [scene, scaleFactor, onMeasure, displayScale]);

  useEffect(() => {
    return () => {
      scene.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose?.();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m?.dispose?.());
          } else {
            child.material?.dispose?.();
          }
        }
      });
    };
  }, [scene]);

  useFrame((_, delta) => {
    if (autoSpin && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.32;
    }
  });

  return (
    <group ref={groupRef}>
      <group scale={displayScale}>
        <group position={centerOffset} scale={scaleFactor}>
          <primitive object={scene} />
        </group>
      </group>
    </group>
  );
}

/**
 * Interactive 3D perspective stage for uploaded showcase pictures.
 * Ensures the entire picture fits inside the frame cleanly with object-contain.
 */
function InteractiveImage3DStage({
  imageUrl,
  altText,
  className,
  compact = false,
  showInteractionHint = true,
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 22,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      className={`${className} relative flex w-full max-w-full min-w-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-porcelain-light via-porcelain/50 to-porcelain ${compact ? 'p-2.5' : 'p-4'} select-none`}
      style={{ perspective: '1100px' }}
    >
      <div
        className="relative flex h-full w-full items-center justify-center transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.04 : 1})`,
          transformStyle: 'preserve-3d',
        }}
      >
        <img
          src={imageUrl}
          alt={altText || '3D Product Showcase'}
          draggable={false}
          className="h-full w-full rounded-xl object-contain drop-shadow-[0_18px_28px_rgba(19,38,56,0.2)]"
        />
        <div
          className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 0.35 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(247,250,252,0.75), transparent 55%)`,
          }}
        />
      </div>

      {!compact && showInteractionHint && (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-slate-rim bg-porcelain-light/95 px-3 py-1 text-[11px] font-medium text-cobalt-ink-soft shadow-sm">
          Move cursor or tap to tilt 3D view
        </div>
      )}
    </div>
  );
}

/**
 * Interactive 3D Ceramic showcase for the hero or individual product detail pages.
 */
export default function CeramicScene3D({
  mode = 'single',
  model3dType = 'procedural',
  model3dUrl = '',
  image3dUrl = '',
  productName = '',
  shape = 'amphora',
  color = '#1C99ED',
  compact = false,
  showInteractionHint = true,
  modelScale = 1,
  className = 'h-[340px] w-full',
}) {
  const canUseWebGL = useMemo(() => {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
    } catch {
      return false;
    }
  }, []);

  const trimmedModelUrl = model3dUrl?.trim() || '';
  const useUploadedGlb = mode !== 'trio' && model3dType === 'glb' && Boolean(trimmedModelUrl);

  const containerRef = useRef(null);
  const [isInViewport, setIsInViewport] = useState(true);
  const [glbState, setGlbState] = useState({ url: '', scene: null, error: '' });
  const [shadowY, setShadowY] = useState(-0.82);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(Boolean(entry?.isIntersecting));
      },
      { rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!useUploadedGlb || !canUseWebGL) return undefined;

    let cancelled = false;
    const abortController = new AbortController();

    async function loadGlb() {
      try {
        if (MeshoptDecoder?.ready) {
          await MeshoptDecoder.ready;
        }
        if (cancelled) return;

        const loader = createConfiguredGltfLoader();

        const handleLoaded = (gltf) => {
          if (cancelled) return;
          if (!gltf?.scene) {
            setGlbState({
              url: trimmedModelUrl,
              scene: null,
              error: '3D file contained no renderable scene.',
            });
            return;
          }
          setGlbState({ url: trimmedModelUrl, scene: gltf.scene, error: '' });
        };

        const handleFailure = (err) => {
          if (cancelled) return;
          const rawMsg = err?.message || String(err || '');
          const friendlyMsg =
            rawMsg.includes('Failed to fetch') || rawMsg.includes('404')
              ? 'Could not load 3D model URL. Verify the URL is accessible and supports CORS, or upload a self-contained .glb file.'
              : rawMsg || 'Failed to parse the .glb / .gltf 3D file.';
          setGlbState({ url: trimmedModelUrl, scene: null, error: friendlyMsg });
        };

        if (trimmedModelUrl.startsWith('data:')) {
          const buffer = decodeDataUrlToArrayBuffer(trimmedModelUrl);
          loader.parse(buffer, '', handleLoaded, handleFailure);
        } else {
          let buffer = glbBufferCache.get(trimmedModelUrl);
          if (!buffer) {
            const response = await fetch(trimmedModelUrl, { signal: abortController.signal });
            if (!response.ok) {
              throw new Error(`HTTP ${response.status} while loading 3D model.`);
            }
            buffer = await response.arrayBuffer();
            if (cancelled) return;
            cacheGlbBuffer(trimmedModelUrl, buffer);
          }
          loader.parse(
            buffer.slice(0),
            getResourceBasePath(trimmedModelUrl),
            handleLoaded,
            handleFailure
          );
        }
      } catch (err) {
        if (!cancelled && err?.name !== 'AbortError') {
          setGlbState({
            url: trimmedModelUrl,
            scene: null,
            error: err?.message || 'Failed to initialize 3D model loader.',
          });
        }
      }
    }

    loadGlb();

    return () => {
      cancelled = true;
      abortController.abort();
    };
  }, [useUploadedGlb, trimmedModelUrl, canUseWebGL]);

  if (mode !== 'trio' && model3dType === 'image3d' && image3dUrl) {
    return (
      <InteractiveImage3DStage
        imageUrl={image3dUrl}
        altText={`${productName || 'Ceramic'} 3D showcase`}
        compact={compact}
        showInteractionHint={showInteractionHint}
        className={className}
      />
    );
  }

  if (!canUseWebGL) {
    return (
      <div className={`${className} flex items-center justify-center rounded-2xl bg-porcelain p-6 text-center`}>
        <div>
          <p className="font-serif text-2xl text-cobalt-ink">Hand-Thrown 3D Form</p>
          <p className="mt-2 text-sm text-cobalt-ink-muted">Interactive Three.js ceramic studio preview</p>
        </div>
      </div>
    );
  }

  const activeGlbMatch = glbState.url === trimmedModelUrl ? glbState : null;
  if (useUploadedGlb && activeGlbMatch?.error) {
    return (
      <div className={`${className} flex flex-col items-center justify-center rounded-2xl bg-porcelain p-6 text-center`}>
        <p className="font-serif text-xl text-cobalt-ink">Could Not Load 3D Model</p>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-cobalt-ink-muted">
          {activeGlbMatch.error}
        </p>
      </div>
    );
  }

  const loadedScene = useUploadedGlb ? activeGlbMatch?.scene : null;
  if (useUploadedGlb && !loadedScene) {
    return (
      <Scene3DLoader
        compact={compact}
        className={className}
        label={productName ? `Loading ${productName} in 3D...` : 'Loading 3D ceramic...'}
      />
    );
  }

  const cameraConfig =
    mode === 'trio'
      ? { position: [0, 1.15, 5.2], fov: 38 }
      : compact
        ? { position: [0, 0.72, 3.35], fov: 34 }
        : { position: [0, 0.8, 3.75], fov: 36 };

  return (
    <WebGLErrorBoundary key={`${model3dType}-${trimmedModelUrl.slice(-32) || shape}`}>
      <div
        ref={containerRef}
        className={`${className} relative w-full max-w-full min-w-0 overflow-hidden rounded-2xl bg-gradient-to-b from-porcelain-light via-porcelain/40 to-porcelain`}
      >
        <Canvas
          shadows
          frameloop={isInViewport ? 'always' : 'demand'}
          dpr={compact ? [1, 1.5] : [1, 2]}
          gl={{ antialias: true, alpha: true }}
          camera={cameraConfig}
          style={{ width: '100%', height: '100%' }}
        >
          <ambientLight intensity={1.15} />
          <hemisphereLight args={['#F7FAFC', '#D3E1EC', 1.0]} />
          <directionalLight
            position={[4, 6, 5]}
            intensity={1.6}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <directionalLight position={[-4, 3, 4]} intensity={0.85} color="#EBF2F7" />
          <directionalLight position={[0, 4, -5]} intensity={0.75} color="#F7FAFC" />

          {/* Local offline studio environment lighting so metallic/glossy PBR .glb models look crisp */}
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={2.4} position={[0, 5, 2]} scale={[10, 4, 1]} color="#F7FAFC" />
            <Lightformer form="rect" intensity={1.8} position={[-5, 2, 2]} scale={[6, 6, 1]} rotation-y={Math.PI / 3} color="#EBF2F7" />
            <Lightformer form="rect" intensity={1.6} position={[5, 2, 2]} scale={[6, 6, 1]} rotation-y={-Math.PI / 3} color="#F7FAFC" />
            <Lightformer form="ring" intensity={1.2} position={[0, 2, 5]} scale={[4, 4, 1]} color="#F7FAFC" />
          </Environment>

          {mode === 'trio' ? (
            <Float speed={1.3} rotationIntensity={0.14} floatIntensity={0.2}>
              <CeramicVessel shape="amphora" color="#A8C2D6" scale={0.85} position={[0, -0.72, 0]} />
              <CeramicVessel shape="bowl" color="#EBF2F7" scale={0.62} position={[-1.22, -0.72, 0.25]} />
              <CeramicVessel shape="teapot" color="#1C99ED" scale={0.64} position={[1.22, -0.72, 0.2]} />
            </Float>
          ) : useUploadedGlb && loadedScene ? (
            <Float speed={1.1} rotationIntensity={0.08} floatIntensity={0.12}>
              <ParsedModelMesh
                scene={loadedScene}
                onMeasure={setShadowY}
                displayScale={modelScale}
              />
            </Float>
          ) : (
            <Float speed={1.4} rotationIntensity={0.16} floatIntensity={0.22}>
              <CeramicVessel shape={shape} color={color} scale={1.0} position={[0, -0.75, 0]} />
            </Float>
          )}

          <ContactShadows
            position={[0, useUploadedGlb ? shadowY : -0.82, 0]}
            opacity={0.32}
            scale={6.5}
            blur={2.2}
            far={3.5}
          />
          <OrbitControls
            makeDefault
            target={[0, 0.04, 0]}
            enableZoom={useUploadedGlb && !compact}
            enablePan={false}
            minDistance={1.5}
            maxDistance={10}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI / 2}
          />
        </Canvas>
        {!compact && showInteractionHint && (
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-slate-rim bg-porcelain-light/95 px-3 py-1 text-[11px] font-medium text-cobalt-ink-soft shadow-sm">
            {useUploadedGlb
              ? loadedScene
                ? 'Drag to rotate · Scroll to zoom 3D model'
                : 'Loading 3D model...'
              : 'Drag to rotate 3D ceramic'}
          </div>
        )}
      </div>
    </WebGLErrorBoundary>
  );
}
