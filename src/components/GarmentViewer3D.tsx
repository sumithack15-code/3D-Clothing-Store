import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCw, RotateCcw } from 'lucide-react';
import type { FabricSwatch, GarmentId } from '../data/catalog';
import { createProceduralTextures } from '../three/fabricTextures';
import { buildGarmentModel, type BuiltGarment } from '../three/garmentBuilder';

export type CameraPreset = 'front' | 'profile' | 'back' | 'detail';

interface CameraSpec {
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<CameraPreset, CameraSpec> = {
  front: { pos: [0.42, 1.56, 4.35], target: [0, 1.02, 0] },
  profile: { pos: [3.9, 1.44, 0.85], target: [0, 1.02, 0] },
  back: { pos: [-0.48, 1.56, -4.2], target: [0, 1.02, 0] },
  detail: { pos: [0.44, 2.02, 1.75], target: [0, 1.68, 0.05] },
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface SceneContentProps {
  garmentId: GarmentId;
  swatch: FabricSwatch;
  preset: CameraPreset;
  presetNonce: number;
  autoRotate: boolean;
  isSoftwareGl: boolean;
}

const _targetColor = new THREE.Color();
const _targetSheen = new THREE.Color();
const _targetLining = new THREE.Color();
const _targetButton = new THREE.Color();

function SceneContent({
  garmentId,
  swatch,
  preset,
  presetNonce,
  autoRotate,
  isSoftwareGl,
}: SceneContentProps) {
  const { gl, scene, camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);
  const builtRef = useRef<BuiltGarment | null>(null);
  const mountGroupRef = useRef<THREE.Group | null>(null);
  const transitionActiveRef = useRef(false);
  const colorLerpActiveRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.front.pos));
  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.front.target));

  // Procedural studio environment (RoomEnvironment) + background fog
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.65;
    scene.background = new THREE.Color('#EAE5DC');
    scene.fog = new THREE.Fog('#EAE5DC', 8.5, 18);
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);

  // Procedural fabric & stone textures created once
  const textures = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy?.() ?? 4;
    return createProceduralTextures(maxAniso);
  }, [gl]);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  // Mount OrbitControls once
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.45;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.autoRotate = !isSoftwareGl && autoRotate;
    controls.autoRotateSpeed = 0.7;
    controls.target.set(...CAMERA_PRESETS.front.target);
    controls.update();

    const handleChange = () => invalidate();
    const handleStart = () => {
      // Cancel any scripted camera transition the instant user drags/zooms
      transitionActiveRef.current = false;
    };

    controls.addEventListener('change', handleChange);
    controls.addEventListener('start', handleStart);
    controlsRef.current = controls;
    invalidate();

    return () => {
      controls.removeEventListener('change', handleChange);
      controls.removeEventListener('start', handleStart);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, isSoftwareGl, invalidate]);

  // Sync autoRotate toggle
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = !isSoftwareGl && autoRotate;
      invalidate();
    }
  }, [autoRotate, isSoftwareGl, invalidate]);

  // Rebuild garment geometry only when silhouette changes
  useEffect(() => {
    const container = mountGroupRef.current;
    if (!container) return;

    if (builtRef.current) {
      container.remove(builtRef.current.group);
      builtRef.current.dispose();
      builtRef.current = null;
    }

    const built = buildGarmentModel(garmentId, swatch, textures);
    builtRef.current = built;
    container.add(built.group);
    colorLerpActiveRef.current = false;
    invalidate();

    return () => {
      if (builtRef.current) {
        container.remove(builtRef.current.group);
        builtRef.current.dispose();
        builtRef.current = null;
      }
    };
    // Intentionally omit swatch so dye switches update materials in-place without rebuilding geometry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garmentId, textures, invalidate]);

  // Trigger smooth material dye transition on color switch
  useEffect(() => {
    const built = builtRef.current;
    if (!built) return;

    _targetColor.set(swatch.hex);
    _targetSheen.set(swatch.sheenHex);
    _targetLining.set(swatch.liningHex);
    _targetButton.set(swatch.buttonHex);

    if (isSoftwareGl) {
      // Snap cleanly on software WebGL for deterministic instant frame captures
      built.materials.fabric.color.copy(_targetColor);
      built.materials.fabric.sheenColor.copy(_targetSheen);
      built.materials.lining.color.copy(_targetLining);
      built.materials.button.color.copy(_targetButton);
      colorLerpActiveRef.current = false;
    } else {
      colorLerpActiveRef.current = true;
    }
    invalidate();
  }, [swatch, isSoftwareGl, invalidate]);

  // Trigger camera preset transition
  useEffect(() => {
    const spec = CAMERA_PRESETS[preset];
    desiredPosRef.current.set(...spec.pos);
    desiredTargetRef.current.set(...spec.target);

    if (isSoftwareGl && controlsRef.current) {
      camera.position.copy(desiredPosRef.current);
      controlsRef.current.target.copy(desiredTargetRef.current);
      controlsRef.current.update();
      transitionActiveRef.current = false;
    } else {
      transitionActiveRef.current = true;
    }
    invalidate();
  }, [preset, presetNonce, isSoftwareGl, camera, invalidate]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    let keepDrawing = false;

    const controls = controlsRef.current;
    if (transitionActiveRef.current && controls) {
      const k = 7.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPosRef.current.x, k, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPosRef.current.y, k, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPosRef.current.z, k, delta);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetRef.current.x, k, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetRef.current.y, k, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetRef.current.z, k, delta);

      const posDist = camera.position.distanceTo(desiredPosRef.current);
      const tgtDist = controls.target.distanceTo(desiredTargetRef.current);
      if (posDist < 0.01 && tgtDist < 0.01) {
        camera.position.copy(desiredPosRef.current);
        controls.target.copy(desiredTargetRef.current);
        transitionActiveRef.current = false;
      } else {
        keepDrawing = true;
      }
      controls.update();
    } else if (controls && (controls.autoRotate || controls.enableDamping)) {
      controls.update();
      if (!isSoftwareGl && autoRotate) {
        keepDrawing = true;
      }
    }

    const built = builtRef.current;
    if (colorLerpActiveRef.current && built) {
      const alpha = 1 - Math.exp(-9 * delta);
      built.materials.fabric.color.lerp(_targetColor, alpha);
      built.materials.fabric.sheenColor.lerp(_targetSheen, alpha);
      built.materials.lining.color.lerp(_targetLining, alpha);
      built.materials.button.color.lerp(_targetButton, alpha);

      const diff =
        Math.abs(built.materials.fabric.color.r - _targetColor.r) +
        Math.abs(built.materials.fabric.color.g - _targetColor.g) +
        Math.abs(built.materials.fabric.color.b - _targetColor.b);

      if (diff < 0.004) {
        built.materials.fabric.color.copy(_targetColor);
        built.materials.fabric.sheenColor.copy(_targetSheen);
        built.materials.lining.color.copy(_targetLining);
        built.materials.button.color.copy(_targetButton);
        colorLerpActiveRef.current = false;
      } else {
        keepDrawing = true;
      }
    }

    if (keepDrawing) {
      invalidate();
    }
  });

  return (
    <>
      {/* Balanced warm/cool gallery studio 3-point lighting rig */}
      <hemisphereLight args={['#F2F4F8', '#B8A995', 0.55]} />
      <directionalLight
        position={[3.8, 5.4, 4.6]}
        intensity={1.55}
        color="#FFF0D6"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-0.5}
        shadow-camera-near={1}
        shadow-camera-far={12}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3.6, 2.8, 2.2]} intensity={0.48} color="#C9D7EC" />
      <directionalLight position={[0.5, 4.0, -4.4]} intensity={0.78} color="#FFF6E6" />

      {/* Ground studio floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#DFD8CC" roughness={0.96} metalness={0} envMapIntensity={0.18} />
      </mesh>

      {/* Garment mount point */}
      <group ref={mountGroupRef} />
    </>
  );
}

interface GarmentViewer3DProps {
  garmentId: GarmentId;
  garmentName: string;
  fallbackImageUrl: string;
  fallbackImageAlt: string;
  swatch: FabricSwatch;
}

const PRESET_LABELS: { id: CameraPreset; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'profile', label: 'Profile' },
  { id: 'back', label: 'Back' },
  { id: 'detail', label: 'Collar' },
];

export function GarmentViewer3D({
  garmentId,
  garmentName,
  fallbackImageUrl,
  fallbackImageAlt,
  swatch,
}: GarmentViewer3DProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const [preset, setPreset] = useState<CameraPreset>('front');
  const [presetNonce, setPresetNonce] = useState(0);
  const [autoRotate, setAutoRotate] = useState(!isSoftwareGl);
  const [contextLost, setContextLost] = useState(false);

  const handleSelectPreset = (next: CameraPreset) => {
    setPreset(next);
    setPresetNonce((n) => n + 1);
  };

  const handleReset = () => {
    setPreset('front');
    setPresetNonce((n) => n + 1);
  };

  return (
    <div
      data-testid="garment-viewer-stage"
      data-garment={garmentId}
      data-color={swatch.id}
      data-camera={preset}
      className="relative flex flex-col w-full h-[540px] sm:h-[620px] lg:h-[calc(100vh-64px)] lg:min-h-[600px] lg:max-h-[836px] bg-[#EAE5DC] overflow-hidden"
    >
      {/* Top quiet caption (no pills, no blocking overlay) */}
      <div className="pointer-events-none absolute top-5 left-6 right-6 z-10 flex items-center justify-between text-xs text-ink-muted">
        <span>360° Atelier View</span>
        <span>Drag to orbit · Scroll to zoom</span>
      </div>

      {/* 3D Canvas or graceful fallback image if WebGL context is unavailable */}
      {contextLost ? (
        <div className="flex-1 flex items-center justify-center p-8">
          <img
            src={fallbackImageUrl}
            alt={fallbackImageAlt}
            referrerPolicy="no-referrer"
            className="max-h-full w-auto object-contain"
          />
        </div>
      ) : (
        <div className="flex-1 w-full h-full cursor-grab active:cursor-grabbing">
          <Canvas
            frameloop="demand"
            dpr={isSoftwareGl ? 1 : [1, 2]}
            shadows={!isSoftwareGl ? 'soft' : false}
            camera={{ fov: 36, near: 0.1, far: 40, position: CAMERA_PRESETS.front.pos }}
            gl={{
              antialias: !isSoftwareGl,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.94,
            }}
            aria-label={`Interactive 3D viewer for ${garmentName} in ${swatch.name}`}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => setContextLost(false);
              canvas.addEventListener('webglcontextlost', onLost, false);
              canvas.addEventListener('webglcontextrestored', onRestored, false);
            }}
          >
            <SceneContent
              garmentId={garmentId}
              swatch={swatch}
              preset={preset}
              presetNonce={presetNonce}
              autoRotate={autoRotate}
              isSoftwareGl={isSoftwareGl}
            />
          </Canvas>
        </div>
      )}

      {/* Compact single-row bottom camera bar — opaque warm surface (no backdrop-blur over WebGL) */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 px-2 py-1.5 bg-[#F6F4F0]/95 border border-[rgba(20,20,19,0.12)] max-w-[calc(100%-24px)]">
        <div role="tablist" aria-label="Camera angles" className="flex items-center gap-0.5">
          {PRESET_LABELS.map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPreset(item.id)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  active
                    ? 'bg-ink text-canvas'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <span className="w-px h-4 bg-[rgba(20,20,19,0.14)] mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          aria-pressed={autoRotate}
          aria-label="Toggle auto-rotate"
          title="Toggle auto-rotate"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
            autoRotate ? 'text-ink' : 'text-ink-muted hover:text-ink'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{autoRotate ? 'Spinning' : 'Rotate'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset camera view"
          title="Reset camera view"
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    </div>
  );
}
