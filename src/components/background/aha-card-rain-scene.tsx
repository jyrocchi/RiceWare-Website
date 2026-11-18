"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, TextureLoader } from "three";
import type { Group, Texture } from "three";
import { AhaCard3D, CARD_HEIGHT, CARD_THICKNESS, CARD_WIDTH, createCardGeometries } from "./aha-card-3d";
import { AHA_CARD_RAIN_CONFIG as config, AHA_CARD_TEXTURES } from "./aha-card-rain-config";

const CAMERA_Z = 16;
const FOV = 38;
const FRUSTUM_SLOPE = 2 * Math.tan(FOV * Math.PI / 360);
const CARD_RADIUS = Math.hypot(CARD_WIDTH, CARD_HEIGHT, CARD_THICKNESS) / 2;
const FRONT_COUNT = AHA_CARD_TEXTURES.length - 1;

function range(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function createFlight(index: number, count: number) {
  const depth = ((index + Math.floor(index / FRONT_COUNT) + 1) % config.depthLayers)
    / Math.max(1, config.depthLayers - 1);
  return {
    z: -3 + 7 * depth,
    scale: range(0.88, 1.12),
    lane: (index + 0.5) / count,
    entryOffset: range(-0.035, 0.035),
    drift: range(0.08, 0.16),
    progress: 0,
    travel: config.minTravelSeconds + (config.maxTravelSeconds - config.minTravelSeconds)
      * (1 - depth * 0.68 - range(0, 0.32)),
    age: 0,
    spinX: range(-0.48, 0.48),
    spinY: (index % 4 === 2 ? Math.PI : 0) + range(-0.88, 0.88),
    spinZ: range(-0.49, 0.49),
    speedX: range(0.13, 0.31) * (index % 2 ? -1 : 1),
    speedY: range(0.44, 0.77) * (index % 2 ? 1 : -1),
    speedZ: range(0.035, 0.15) * (index % 3 ? -1 : 1),
  };
}

function createFlights(count: number) {
  // Shuffle height slots independently of the lanes: no diagonal rows or synchronized entry.
  const slots = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(range(0, i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots.map((slot, index) => ({ ...createFlight(index, count), progress: (slot + range(0.18, 0.82)) / count }));
}

type Resources = { textures: Texture[]; shapes: ReturnType<typeof createCardGeometries> };

function Rain({ resources, mobile, paused }: { resources: Resources; mobile: boolean; paused: boolean }) {
  const count = mobile ? config.mobileCount : config.desktopCount;
  const flights = useMemo(() => createFlights(count), [count]);
  const groups = useRef<(Group | null)[]>([]);

  useFrame(({ size }, delta) => {
    if (paused || document.hidden) return;
    const step = Math.min(delta, 1 / 30);
    const aspect = size.width / size.height;
    const sizeFactor = mobile ? config.mobileScale * Math.min(1, aspect / 0.46) : config.desktopScale;
    for (let i = 0; i < flights.length; i++) {
      const group = groups.current[i];
      if (!group) continue;
      const flight = flights[i];
      const distance = CAMERA_Z - flight.z;
      const height = distance * FRUSTUM_SLOPE;
      const scale = flight.scale * sizeFactor;
      const radius = CARD_RADIUS * scale;
      // Bound the full rotating card, including the near side's perspective enlargement.
      const pad = 1.05 * radius / ((distance - radius) * FRUSTUM_SLOPE) + 0.025;
      flight.age += step;
      flight.progress += step / (flight.travel * (1 + 2 * pad));
      if (flight.progress >= 1) {
        flight.progress -= 1;
        flight.entryOffset = range(-0.045, 0.045);
        flight.drift = range(0.08, 0.16);
      }

      const { age, progress } = flight;
      const flutter = Math.sin(age * 0.47 + flight.spinX);
      const x = flight.lane + flight.entryOffset + flight.drift * (0.6 - progress) + flutter * 0.016;
      const y = 0.5 + pad - progress * (1 + 2 * pad);
      const spin = age * config.rotationScale;
      group.position.set((x - 0.5) * height * aspect, y * height, flight.z);
      group.rotation.set(flight.spinX + spin * flight.speedX + flutter * 0.16,
        flight.spinY + spin * flight.speedY, flight.spinZ + spin * flight.speedZ + flutter * 0.21);
      group.scale.setScalar(scale);
      group.visible = true;
    }
  });

  return flights.map((_, index) => (
    <AhaCard3D key={index} ref={(group) => { groups.current[index] = group; }} shapes={resources.shapes}
      front={resources.textures[index % FRONT_COUNT]} back={resources.textures[FRONT_COUNT]} />
  ));
}

function Scene({ mobile, paused, onFailure }: { mobile: boolean; paused: boolean; onFailure: () => void }) {
  const [resources, setResources] = useState<Resources>();
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    if (!resources) return;
    // Start the reveal when the cards can render, not when the empty canvas mounts.
    gl.domElement.dataset.ahaRainReady = "";
    return () => { delete gl.domElement.dataset.ahaRainReady; };
  }, [gl, resources]);

  useEffect(() => {
    let cancelled = false;
    let remaining = AHA_CARD_TEXTURES.length;
    const shapes = createCardGeometries();
    const loader = new TextureLoader();
    const anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
    const fail = () => { if (!cancelled) onFailure(); };
    const onLoad = () => {
      if (!cancelled && --remaining === 0) setResources({ textures, shapes });
    };
    const textures = AHA_CARD_TEXTURES.map((url) => {
      const texture = loader.load(url, onLoad, undefined, fail);
      texture.colorSpace = SRGBColorSpace;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.magFilter = LinearFilter;
      texture.anisotropy = anisotropy;
      return texture;
    });
    gl.domElement.addEventListener("webglcontextlost", fail);
    return () => {
      cancelled = true;
      gl.domElement.removeEventListener("webglcontextlost", fail);
      textures.forEach((texture) => texture.dispose());
      shapes.face.dispose();
      shapes.edge.dispose();
    };
  }, [gl, onFailure]);

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[2, 4, 5]} intensity={1.25} />
      {resources && <Rain resources={resources} mobile={mobile} paused={paused} />}
    </>
  );
}

export default function AhaCardRainScene({ mobile, paused, onFailure }: { mobile: boolean; paused: boolean; onFailure: () => void }) {
  return (
    <Canvas flat fallback={<div />} dpr={[1, mobile ? config.mobileMaxDpr : config.maxDpr]}
      camera={{ fov: FOV, position: [0, 0, CAMERA_Z], near: 0.1, far: 36 }}
      frameloop={paused ? "never" : "always"} resize={{ scroll: false }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}>
      <Scene mobile={mobile} paused={paused} onFailure={onFailure} />
    </Canvas>
  );
}
