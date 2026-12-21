"use client";

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, SMAA } from "@react-three/postprocessing";
import * as THREE from "three";
import type { SystemId } from "@/lib/content";
import { systemById } from "@/lib/content";
import type { BuildingMode } from "./BuildingModel";
import { BuildingScene } from "./BuildingScene";
import { SiteCars } from "./SiteCars";

/* Falls back to the procedural building if the GLB cannot load. */
class GlbBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    // Intentional: procedural fallback keeps the hero usable.
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
import { clamp, damp, sceneState, type Quality } from "./sceneState";

export interface HomeSceneApi {
  zoom: (factor: number) => void;
  reset: () => void;
  focus: (position: [number, number, number], target: [number, number, number]) => void;
  moveWalk: (dir: "forward" | "back" | "left" | "right") => void;
}

interface HomeSceneProps {
  activeSystem: SystemId | null;
  focusedFloor: number | null;
  exploded: boolean;
  mode: BuildingMode;
  evening: boolean;
  walk: boolean;
  quality: Quality;
  reduced: boolean;
  scrollActive: boolean;
  paused: boolean;
  apiRef: { current: HomeSceneApi | null };
  onSelect: (id: SystemId) => void;
  onClear: () => void;
  onReady: () => void;
  /** Adaptive quality tier 0..5 (see BuildingScene / HomeExperience). */
  tier: number;
  onFrameTime?: (ms: number) => void;
}

/* Camera path through the scroll story. */
const CAMERA_STORY: { at: number; position: [number, number, number]; target: [number, number, number] }[] = [
  { at: 0, position: [33, 19.5, 42], target: [0, 8.8, 0] },
  { at: 0.14, position: [14, 10.5, 18], target: [0, 8.4, 0] },
  { at: 0.3, position: [7.5, 7.5, 12], target: [0, 8.2, 0] },
  { at: 0.44, position: [3.4, 9.0, 7.5], target: [0, 8.6, 0] },
  { at: 0.6, position: [13, 15.5, 15], target: [0, 8.8, 0] },
  { at: 0.76, position: [8.4, 5.2, 10.5], target: [2.4, 3.1, 2.0] },
  { at: 0.9, position: [11, 10.5, 14], target: [0, 8.4, 0] },
  { at: 1, position: [33, 19.5, 42], target: [0, 8.8, 0] },
];

const DEFAULT_VIEW = { theta: 0.667, phi: 1.34, radius: 55, target: [0, 8.8, 0] as [number, number, number] };

function CameraRig({
  activeSystem,
  focusedFloor,
  reduced,
  scrollActive,
  walk,
  apiRef,
  onClear,
}: {
  activeSystem: SystemId | null;
  focusedFloor: number | null;
  reduced: boolean;
  scrollActive: boolean;
  walk: boolean;
  apiRef: { current: HomeSceneApi | null };
  onClear: () => void;
}) {
  const walkRef = useRef({ x: 0, z: 4.2, yaw: Math.PI, pitch: 0, active: false });
  const floorY = focusedFloor !== null && focusedFloor < 6 ? focusedFloor * 3.2 : 0;
  const floorYRef = useRef(floorY);
  useEffect(() => {
    floorYRef.current = floorY;
  }, [floorY]);
  const { camera, gl, size } = useThree();
  const mobile = size.width < 760;

  const view = useRef({
    theta: DEFAULT_VIEW.theta,
    phi: DEFAULT_VIEW.phi,
    radius: mobile ? 70 : DEFAULT_VIEW.radius,
    target: new THREE.Vector3(...DEFAULT_VIEW.target),
  });
  const goal = useRef({
    theta: DEFAULT_VIEW.theta,
    phi: DEFAULT_VIEW.phi,
    radius: mobile ? 70 : DEFAULT_VIEW.radius,
    target: new THREE.Vector3(...DEFAULT_VIEW.target),
  });
  const mode = useRef<"idle" | "focus" | "drag" | "scroll">("idle");
  const lastInteract = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; radius: number } | null>(null);
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const story = useRef({ position: new THREE.Vector3(), target: new THREE.Vector3() });

  const defaults = useMemo(
    () => ({
      theta: DEFAULT_VIEW.theta,
      phi: DEFAULT_VIEW.phi,
      radius: mobile ? 70 : DEFAULT_VIEW.radius,
      target: new THREE.Vector3(...DEFAULT_VIEW.target),
    }),
    [mobile],
  );

  const setFromCamera = (position: [number, number, number], target: [number, number, number]) => {
    const t = new THREE.Vector3(...target);
    const offset = new THREE.Vector3(...position).sub(t);
    const radius = offset.length();
    const phi = Math.acos(clamp(offset.y / radius, -1, 1));
    const theta = Math.atan2(offset.x, offset.z);
    goal.current = { theta, phi, radius, target: t };
    mode.current = "focus";
    lastInteract.current = Date.now();
  };

  useEffect(() => {
    sceneState.scrollActive = scrollActive;
  }, [scrollActive]);

  /* Walkthrough start / end. */
  useEffect(() => {
    walkRef.current.active = walk;
    if (walk) {
      walkRef.current.x = -3.4;
      walkRef.current.z = 4.4;
      walkRef.current.yaw = 1.72;
      walkRef.current.pitch = -0.02;
      mode.current = "focus";
      const startY = (focusedFloor !== null && focusedFloor < 6 ? focusedFloor * 3.2 : 0) + 1.6;
      camera.position.set(-3.4, startY, 4.4);
      camera.lookAt(3, startY - 0.25, 3.2);
    } else {
      goal.current = {
        theta: defaults.theta,
        phi: defaults.phi,
        radius: defaults.radius,
        target: defaults.target.clone(),
      };
      mode.current = "focus";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walk]);

  /* React to a system or floor request. */
  useEffect(() => {
    if (walk || scrollActive) return;
    if (activeSystem) {
      const system = systemById(activeSystem);
      setFromCamera(system.camera, system.focus);
      return;
    }
    if (focusedFloor !== null) {
      const y = focusedFloor >= 6 ? 19.2 : focusedFloor * 3.2;
      setFromCamera([14.5, y + 7.5, 16], [0, y + 1.5, 0]);
      return;
    }
    goal.current = {
      theta: defaults.theta,
      phi: defaults.phi,
      radius: defaults.radius,
      target: defaults.target.clone(),
    };
    mode.current = "focus";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSystem, focusedFloor, scrollActive, walk]);

  useEffect(() => {
    view.current = {
      theta: defaults.theta,
      phi: defaults.phi,
      radius: defaults.radius,
      target: defaults.target.clone(),
    };
    goal.current = {
      theta: defaults.theta,
      phi: defaults.phi,
      radius: defaults.radius,
      target: defaults.target.clone(),
    };
  }, [defaults]);

  /* Pointer, wheel, pinch and keyboard controls. */
  useEffect(() => {
    const el = gl.domElement;

    const onPointerDown = (event: PointerEvent) => {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      last.current = { x: event.clientX, y: event.clientY };
      lastInteract.current = Date.now();
      if (pointers.current.size === 2) {
        const pts = Array.from(pointers.current.values());
        pinch.current = {
          distance: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          radius: goal.current.radius,
        };
        dragging.current = false;
      } else {
        dragging.current = true;
        mode.current = "drag";
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.current.has(event.pointerId)) return;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.current.size === 2 && pinch.current) {
        const pts = Array.from(pointers.current.values());
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinch.current.distance > 0) {
          goal.current.radius = clamp(
            pinch.current.radius * (pinch.current.distance / distance),
            mobile ? 26 : 19,
            82,
          );
        }
        return;
      }

      if (!dragging.current || scrollActive) return;
      const dx = event.clientX - last.current.x;
      const dy = event.clientY - last.current.y;
      if (walkRef.current.active) {
        walkRef.current.yaw -= dx * 0.004;
        walkRef.current.pitch = clamp(walkRef.current.pitch - dy * 0.003, -0.85, 0.85);
        last.current = { x: event.clientX, y: event.clientY };
        lastInteract.current = Date.now();
        return;
      }
      const touch = event.pointerType !== "mouse";
      if (touch && Math.abs(dy) > Math.abs(dx) * 1.5) {
        last.current = { x: event.clientX, y: event.clientY };
        return;
      }
      goal.current.theta -= dx * (touch ? 0.006 : 0.005);
      goal.current.phi = clamp(goal.current.phi - dy * 0.004, 0.7, 1.46);
      last.current = { x: event.clientX, y: event.clientY };
      lastInteract.current = Date.now();
      mode.current = "drag";
    };

    const onPointerUp = (event: PointerEvent) => {
      pointers.current.delete(event.pointerId);
      if (pointers.current.size < 2) pinch.current = null;
      if (pointers.current.size === 0) {
        dragging.current = false;
        mode.current = "idle";
      }
      lastInteract.current = Date.now();
    };

    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      goal.current.radius = clamp(goal.current.radius * (1 + event.deltaY * 0.0015), mobile ? 26 : 19, 82);
      lastInteract.current = Date.now();
    };

    const onKey = (event: KeyboardEvent) => {
      if (walkRef.current.active) {
        const w = walkRef.current;
        const step = 0.55;
        const fx = Math.sin(w.yaw);
        const fz = Math.cos(w.yaw);
        const move = (dx: number, dz: number) => {
          w.x = clamp(w.x + dx, -7.1, 7.1);
          w.z = clamp(w.z + dz, -4.6, 4.6);
        };
        let handledWalk = true;
        const key = event.key.toLowerCase();
        if (key === "w" || event.key === "ArrowUp") move(fx * step, fz * step);
        else if (key === "s" || event.key === "ArrowDown") move(-fx * step, -fz * step);
        else if (key === "a" || event.key === "ArrowLeft") move(-fz * step, fx * step);
        else if (key === "d" || event.key === "ArrowRight") move(fz * step, -fx * step);
        else handledWalk = false;
        if (handledWalk) {
          event.preventDefault();
          lastInteract.current = Date.now();
        }
        return;
      }
      if (scrollActive) return;
      let handled = true;
      if (event.key === "ArrowLeft") goal.current.theta -= 0.1;
      else if (event.key === "ArrowRight") goal.current.theta += 0.1;
      else if (event.key === "ArrowUp") goal.current.phi = clamp(goal.current.phi - 0.07, 0.7, 1.46);
      else if (event.key === "ArrowDown") goal.current.phi = clamp(goal.current.phi + 0.07, 0.7, 1.46);
      else if (event.key === "+" || event.key === "=") goal.current.radius = clamp(goal.current.radius * 0.9, 19, 82);
      else if (event.key === "-") goal.current.radius = clamp(goal.current.radius * 1.1, 19, 82);
      else if (event.key === "r" || event.key === "R") {
        onClear();
        goal.current = {
          theta: defaults.theta,
          phi: defaults.phi,
          radius: defaults.radius,
          target: defaults.target.clone(),
        };
      } else handled = false;
      if (handled) {
        event.preventDefault();
        lastInteract.current = Date.now();
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("keydown", onKey);

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, mobile, scrollActive, defaults]);

  useEffect(() => {
    apiRef.current = {
      zoom: (factor: number) => {
        goal.current.radius = clamp(goal.current.radius * factor, mobile ? 26 : 19, 82);
        lastInteract.current = Date.now();
      },
      focus: (position: [number, number, number], target: [number, number, number]) => {
        setFromCamera(position, target);
      },
      moveWalk: (dir: "forward" | "back" | "left" | "right") => {
        const w = walkRef.current;
        const step = 0.85;
        const fx = Math.sin(w.yaw);
        const fz = Math.cos(w.yaw);
        if (dir === "forward") { w.x = clamp(w.x + fx * step, -7.1, 7.1); w.z = clamp(w.z + fz * step, -4.6, 4.6); }
        else if (dir === "back") { w.x = clamp(w.x - fx * step, -7.1, 7.1); w.z = clamp(w.z - fz * step, -4.6, 4.6); }
        else if (dir === "left") { w.x = clamp(w.x - fz * step, -7.1, 7.1); w.z = clamp(w.z + fx * step, -4.6, 4.6); }
        else { w.x = clamp(w.x + fz * step, -7.1, 7.1); w.z = clamp(w.z - fx * step, -4.6, 4.6); }
        lastInteract.current = Date.now();
      },
      reset: () => {
        onClear();
        goal.current = {
          theta: defaults.theta,
          phi: defaults.phi,
          radius: defaults.radius,
          target: defaults.target.clone(),
        };
        mode.current = "focus";
        lastInteract.current = Date.now();
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, defaults, mobile, onClear]);

  useFrame((_, dt) => {
    const p = sceneState.progress;

    if (walkRef.current.active) {
      const w = walkRef.current;
      const eyeY = floorYRef.current + 1.6;
      camera.position.set(
        damp(camera.position.x, w.x, 7, dt),
        damp(camera.position.y, eyeY, 7, dt),
        damp(camera.position.z, w.z, 7, dt),
      );
      const dir = new THREE.Vector3(
        Math.sin(w.yaw) * Math.cos(w.pitch),
        Math.sin(w.pitch),
        Math.cos(w.yaw) * Math.cos(w.pitch),
      );
      camera.lookAt(camera.position.clone().add(dir));
      return;
    }

    if (scrollActive) {
      let i = 0;
      while (i < CAMERA_STORY.length - 2 && p > CAMERA_STORY[i + 1].at) i += 1;
      const a = CAMERA_STORY[i];
      const b = CAMERA_STORY[i + 1];
      const t = clamp((p - a.at) / (b.at - a.at), 0, 1);
      const ease = t * t * (3 - 2 * t);
      story.current.position.set(
        a.position[0] + (b.position[0] - a.position[0]) * ease,
        a.position[1] + (b.position[1] - a.position[1]) * ease,
        a.position[2] + (b.position[2] - a.position[2]) * ease,
      );
      story.current.target.set(
        a.target[0] + (b.target[0] - a.target[0]) * ease,
        a.target[1] + (b.target[1] - a.target[1]) * ease,
        a.target[2] + (b.target[2] - a.target[2]) * ease,
      );
      const offset = story.current.position.clone().sub(story.current.target);
      const radius = offset.length() * (mobile ? 1.28 : 1);
      goal.current.target.copy(story.current.target);
      goal.current.radius = radius;
      goal.current.phi = Math.acos(clamp(offset.y / offset.length(), -1, 1));
      goal.current.theta = Math.atan2(offset.x, offset.z);
      mode.current = "scroll";
    }

    if (!reduced && !scrollActive && mode.current !== "focus" && Date.now() - lastInteract.current > 5000) {
      goal.current.theta += dt * 0.055;
    }

    const lambda = mode.current === "scroll" ? 5.5 : mode.current === "drag" ? 11 : 3.2;
    const cur = view.current;
    cur.theta = damp(cur.theta, goal.current.theta, lambda, dt);
    cur.phi = damp(cur.phi, goal.current.phi, lambda, dt);
    cur.radius = damp(cur.radius, goal.current.radius, lambda, dt);
    cur.target.x = damp(cur.target.x, goal.current.target.x, lambda, dt);
    cur.target.y = damp(cur.target.y, goal.current.target.y, lambda, dt);
    cur.target.z = damp(cur.target.z, goal.current.target.z, lambda, dt);

    const sinPhi = Math.sin(cur.phi);
    camera.position.set(
      cur.target.x + cur.radius * sinPhi * Math.sin(cur.theta),
      cur.target.y + cur.radius * Math.cos(cur.phi),
      cur.target.z + cur.radius * sinPhi * Math.cos(cur.theta),
    );
    camera.lookAt(cur.target);
  });

  return null;
}

function Exposure({ evening }: { evening: boolean }) {
  const { gl } = useThree();
  useEffect(() => {
    // Intentional: exposure is a renderer-level setting, not React state.
    // eslint-disable-next-line react-hooks/immutability
    gl.toneMappingExposure = evening ? 1.08 : 1.14;
  }, [gl, evening]);
  return null;
}

function Scene({
  activeSystem,
  focusedFloor,
  exploded,
  mode,
  evening,
  walk,
  quality,
  reduced,
  scrollActive,
  apiRef,
  onSelect,
  onClear,
  onReady,
  tier,
  onFrameTime,
}: Omit<HomeSceneProps, "paused">) {
  const light = useRef<THREE.DirectionalLight>(null);
  const shadows = quality === "high" && tier < 2;
  const shadowRes = tier === 0 ? 4096 : 2048;

  return (
    <>
      {/* Keep atmospheric depth subtle so the architecture reads clearly (no haze washout). */}
      <fog attach="fog" args={[evening ? "#3f4d57" : "#d6dde0", 420, 980]} />
      <ambientLight intensity={evening ? 0.16 : 0.22} color={evening ? "#8fa3b8" : "#f4efe4"} />
      <hemisphereLight args={[evening ? "#6b7c8f" : "#edf3f6", evening ? "#4a4238" : "#b9b09f", evening ? 0.28 : 0.38]} />
      <directionalLight
        ref={light}
        position={[18, 26, 16]}
        intensity={evening ? 0.9 : 2.35}
        color={evening ? "#ffbe8a" : "#fff6e6"}
        castShadow={shadows}
        shadow-mapSize-width={shadows ? shadowRes : 512}
        shadow-mapSize-height={shadows ? shadowRes : 512}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={26}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={3}
      />
      <directionalLight position={[-16, 10, -12]} intensity={evening ? 0.25 : 0.55} color="#bcd0d6" />
      <pointLight position={[0, 2, 5]} intensity={evening ? 42 : 12} distance={16} color="#ffe4b8" />
      {evening && (
        <>
          <pointLight position={[0, 3.2, 9.5]} intensity={55} distance={22} color="#ffb87a" />
          <pointLight position={[0, 10, 2]} intensity={26} distance={20} color="#ffca8f" />
        </>
      )}
      <Exposure evening={evening} />

      {/* Far ground so the HDRI lower hemisphere does not read as a black void. */}
      {mode !== "underground" && mode !== "xray" && mode !== "exploded" && !exploded && (
        <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[260, 64]} />
          <meshStandardMaterial color={evening ? "#6f6e66" : "#b8b1a2"} roughness={1} />
        </mesh>
      )}

      {/* HDRI environment is applied by BuildingScene (PMREM from CC0 puresky). */}
      {/* No procedural fallback: poster (in HomeExperience) shows if GLB fails. */}
      <GlbBoundary fallback={null}>
        <BuildingScene
          active={activeSystem}
          focusedFloor={focusedFloor}
          exploded={exploded}
          quality={quality}
          onSelect={onSelect}
          mode={mode}
          tier={tier}
          onFrameTime={onFrameTime}
          motion={!reduced}
        />
      </GlbBoundary>
      <GlbBoundary fallback={null}>
        <SiteCars shadows={shadows} />
      </GlbBoundary>
      <ContactShadows
        position={[0, 0.03, 1.2]}
        opacity={evening ? 0.28 : 0.16}
        scale={46}
        blur={2.6}
        far={7}
        resolution={tier === 0 ? 1024 : 512}
        color="#2e2a22"
      />

      {tier < 3 && quality === "high" && (
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={1.0} aoSamples={10} denoiseSamples={4} denoiseRadius={10} intensity={0.38} distanceFalloff={1.2} />
          <Bloom intensity={0.08} luminanceThreshold={0.92} luminanceSmoothing={0.25} mipmapBlur />
          <SMAA />
        </EffectComposer>
      )}

      <CameraRig
        activeSystem={activeSystem}
        focusedFloor={focusedFloor}
        reduced={reduced}
        scrollActive={scrollActive}
        walk={walk}
        apiRef={apiRef}
        onClear={onClear}
      />

      <ReadySignal onReady={onReady} />
    </>
  );
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onReady, 60);
    return () => window.clearTimeout(t);
  }, [onReady]);
  return null;
}

export default function HomeScene(props: HomeSceneProps) {
  const { paused, quality, onClear, tier } = props;
  const mobile = typeof window !== "undefined" && window.innerWidth < 760;
  const dpr: [number, number] =
    tier === 0 ? [1, 2] : tier === 1 ? [1, 1.5] : tier === 2 ? [1, 1.25] : [1, 1];

  return (
    <Canvas
      shadows={quality === "high" && tier < 2}
      dpr={dpr}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: mobile ? 46 : 35, near: 0.1, far: 220, position: [33, 19.5, 42] }}
      frameloop={paused ? "never" : "always"}
      onPointerMissed={onClear}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.02;
        gl.shadowMap.type = THREE.PCFShadowMap;
        const el = gl.domElement;
        el.style.touchAction = "pan-y";
        el.tabIndex = 0;
        el.setAttribute("role", "application");
        el.setAttribute(
          "aria-label",
          "Interactive 3D architectural model. Drag to orbit, use arrow keys to rotate and plus or minus to zoom.",
        );
      }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  );
}
