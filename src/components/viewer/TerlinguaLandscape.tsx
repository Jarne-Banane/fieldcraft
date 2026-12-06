"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Stars } from "@react-three/drei";
import type { ModelBoundsInfo } from "./GlbProjectModel";

interface TerlinguaLandscapeProps {
  bounds: ModelBoundsInfo;
  nightMode: boolean;
}

// Deterministic seeded PRNG (zero Math.random for SSR/client consistency)
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise2D(x * freq, z * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return val;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Gently curving West Texas two-track caliche ranch road from pad out toward +Z/+X */
function getRoadDistance(x: number, z: number, padRadius: number): number {
  if (z < padRadius * 0.7) return 999;
  const roadCenterX = Math.sin((z - padRadius) * 0.042) * 9.5 + (z - padRadius) * 0.24;
  return Math.abs(x - roadCenterX);
}

/** Continuous 4-zone Terlingua terrain elevation function */
function sampleTerrainHeight(x: number, z: number, siteRadius: number): {
  height: number;
  mesaFactor: number;
  arroyoFactor: number;
  roadFactor: number;
  padFactor: number;
} {
  const r = Math.hypot(x, z);
  const padEdge = siteRadius * 1.05;
  const apronEdge = siteRadius * 1.65;

  const padBlend = smoothstep(padEdge, apronEdge, r);
  const padFactor = 1 - smoothstep(padEdge * 0.92, padEdge * 1.18, r);

  // Rolling Chihuahuan basin & dry creek arroyo
  const basinRaw = (fbm2D(x * 0.025 + 11.4, z * 0.025 + 4.8, 4) - 0.45) * 3.8;
  const arroyoWave = Math.abs(Math.sin(x * 0.028 + z * 0.019 + fbm2D(x * 0.04, z * 0.04, 2) * 2.2));
  const arroyoFactor = 1 - smoothstep(0.0, 0.28, arroyoWave);
  const arroyoCut = -0.75 * arroyoFactor;

  // Flat-topped Terlingua mesas & Chisos rim mountains outside ~90m
  const mesaDist = smoothstep(78, 128, r);
  const mesaNoise = fbm2D(x * 0.014 + 31.2, z * 0.014 + 19.7, 4);
  const peakSpike = fbm2D(x * 0.028 + 3.1, z * 0.028 + 8.4, 3);
  // Sedimentary terrace stepping for classic Big Bend flat-top plateaus
  const plateauRaw = Math.max(0, mesaNoise - 0.36) * 68;
  const terraced = Math.min(34, plateauRaw);
  const strataStep = Math.floor(terraced / 7.5) * 7.5 + smoothstep(0.15, 0.85, (terraced % 7.5) / 7.5) * 7.5;
  const chisosPeak = smoothstep(138, 195, r) * Math.max(0, peakSpike - 0.42) * 42;
  const mesaHeight = mesaDist * (strataStep + chisosPeak);
  const mesaFactor = Math.min(1, mesaHeight / 26);

  // Gentle ranch road depression
  const roadDist = getRoadDistance(x, z, siteRadius);
  const roadFactor = padBlend * (1 - smoothstep(1.3, 2.5, roadDist)) * (1 - mesaDist);
  const tireGroove =
    roadFactor *
    (Math.exp(-Math.pow(roadDist - 0.72, 2) / 0.08) +
      Math.exp(-Math.pow(roadDist + 0.72, 2) / 0.08)) *
    -0.06;

  // Level caliche pad sits at Y = -0.015m so shelter piers meet solid earth without clipping
  const naturalHeight = basinRaw + arroyoCut + mesaHeight + tireGroove;
  const height = -0.015 * (1 - padBlend) + naturalHeight * padBlend;

  return { height, mesaFactor, arroyoFactor, roadFactor, padFactor };
}

/** Generate seamless procedural sandstone/caliche grit texture */
function createSandBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#efeae0";
    ctx.fillRect(0, 0, size, size);
    const rand = mulberry32(79852);
    for (let i = 0; i < 16000; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const rad = 0.6 + rand() * 1.9;
      const shade = Math.floor(195 + rand() * 55);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.beginPath();
      ctx.arc(gx, gy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Larger desert caliche gravel pebbles
    for (let i = 0; i < 950; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const rad = 1.6 + rand() * 2.8;
      const warm = rand() > 0.5;
      ctx.fillStyle = warm ? "rgba(182,150,118,0.45)" : "rgba(255,250,242,0.55)";
      ctx.beginPath();
      ctx.arc(gx, gy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(40, 40);
  tex.needsUpdate = true;
  return tex;
}

export function TerlinguaLandscape({ bounds, nightMode }: TerlinguaLandscapeProps) {
  const siteRadius = Math.max(8, bounds.radius * 1.45);

  const sandTexture = useMemo(() => createSandBumpTexture(), []);

  useEffect(() => {
    return () => {
      sandTexture.dispose();
    };
  }, [sandTexture]);

  // 1. Sculpted 4-zone Terlingua Desert Terrain Geometry with Layered Sedimentary Vertex Colors
  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(420, 420, 128, 128);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cCaliche = new THREE.Color("#dfd2bc");
    const cApron = new THREE.Color("#c9a074");
    const cRedOchre = new THREE.Color("#b87c54");
    const cArroyoSand = new THREE.Color("#c8a986");
    const cMesaTalus = new THREE.Color("#a35f3e");
    const cMesaLimestone = new THREE.Color("#c4ae92");
    const cChisosPurple = new THREE.Color("#8f726c");
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const { height, mesaFactor, arroyoFactor, roadFactor, padFactor } = sampleTerrainHeight(
        x,
        z,
        siteRadius
      );
      pos.setY(i, height);

      // Blend West Texas geologic colors
      const soilMix = fbm2D(x * 0.08 + 5.2, z * 0.08 + 9.1, 2);
      tmp.copy(cRedOchre).lerp(cApron, soilMix * 0.75);

      if (arroyoFactor > 0.01) {
        tmp.lerp(cArroyoSand, arroyoFactor * 0.85);
      }
      if (roadFactor > 0.01) {
        tmp.lerp(cCaliche, roadFactor * 0.72);
      }
      if (padFactor > 0.01) {
        tmp.lerp(cCaliche, padFactor);
      }
      if (mesaFactor > 0.02) {
        // Horizontal sedimentary bands up the mesa cliffs
        const band = Math.sin(height * 0.72) * 0.5 + 0.5;
        const cliffColor = cMesaTalus.clone().lerp(cMesaLimestone, band * 0.78);
        const r = Math.hypot(x, z);
        const distTint = smoothstep(125, 195, r);
        cliffColor.lerp(cChisosPurple, distTint * 0.55);
        tmp.lerp(cliffColor, smoothstep(0.05, 0.55, mesaFactor));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [siteRadius]);

  // 2. Vertex-Colored West Texas Sky Dome (Golden Hour vs Terlingua Dark-Sky Sanctuary)
  const skyGeometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(340, 32, 24);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const dayZenith = new THREE.Color("#4a82b5");
    const dayMid = new THREE.Color("#9fc4dc");
    const dayHorizon = new THREE.Color("#efd5b4");

    const nightZenith = new THREE.Color("#050914");
    const nightMid = new THREE.Color("#0c1428");
    const nightHorizon = new THREE.Color("#131c33");

    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, (y + 20) / 340));
      if (nightMode) {
        if (t < 0.25) c.copy(nightHorizon).lerp(nightMid, t / 0.25);
        else c.copy(nightMid).lerp(nightZenith, (t - 0.25) / 0.75);
      } else {
        if (t < 0.22) c.copy(dayHorizon).lerp(dayMid, t / 0.22);
        else c.copy(dayMid).lerp(dayZenith, (t - 0.22) / 0.78);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [nightMode]);

  // 3. Deterministic Desert Geology & Flora Instance Data
  const {
    boulders,
    ocotilloCanes,
    ocotilloBlooms,
    pricklyPears,
    yuccaBlades,
    scrubs,
  } = useMemo(() => {
    const rand = mulberry32(43201);
    const minFloraR = siteRadius * 1.18;

    const placeValidPoint = (minR: number, maxR: number): [number, number, number] | null => {
      for (let attempt = 0; attempt < 8; attempt++) {
        const angle = rand() * Math.PI * 2;
        const r = minR + Math.sqrt(rand()) * (maxR - minR);
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        if (getRoadDistance(x, z, siteRadius) < 3.2) continue;
        const { height, mesaFactor } = sampleTerrainHeight(x, z, siteRadius);
        if (mesaFactor > 0.45) continue;
        return [x, height, z];
      }
      return null;
    };

    const rockPalette = ["#c4b094", "#b58b67", "#9f6848", "#d2c3aa", "#8c7563"];
    const boulderList: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number]; color: string }[] = [];
    for (let i = 0; i < 155; i++) {
      const pt = placeValidPoint(minFloraR, 76);
      if (!pt) continue;
      const base = 0.25 + Math.pow(rand(), 1.8) * 1.45;
      boulderList.push({
        pos: [pt[0], pt[1] + base * 0.22, pt[2]],
        scale: [base * (0.9 + rand() * 0.8), base * (0.45 + rand() * 0.45), base * (0.85 + rand() * 0.75)],
        rot: [rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4],
        color: rockPalette[Math.floor(rand() * rockPalette.length)],
      });
    }

    // Ocotillo clusters (arching slender canes + vibrant red-orange tips)
    const caneList: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number] }[] = [];
    const bloomList: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number] }[] = [];
    for (let i = 0; i < 28; i++) {
      const pt = placeValidPoint(minFloraR + 1.5, 68);
      if (!pt) continue;
      const numCanes = 7 + Math.floor(rand() * 4);
      for (let c = 0; c < numCanes; c++) {
        const az = (c / numCanes) * Math.PI * 2 + rand() * 0.35;
        const tilt = 0.24 + rand() * 0.28;
        const len = 2.3 + rand() * 1.4;
        const dx = Math.cos(az) * Math.sin(tilt) * (len * 0.5);
        const dz = Math.sin(az) * Math.sin(tilt) * (len * 0.5);
        const dy = Math.cos(tilt) * (len * 0.5);
        const euler = new THREE.Euler(0, -az, -tilt, "YXZ");
        caneList.push({
          pos: [pt[0] + dx, pt[1] + dy - 0.08, pt[2] + dz],
          rot: [euler.x, euler.y, euler.z],
          scale: [1, len, 1],
        });
        // Bloom tip at the top end of the cane
        const tipX = pt[0] + dx * 1.98;
        const tipY = pt[1] + dy * 1.98 - 0.04;
        const tipZ = pt[2] + dz * 1.98;
        bloomList.push({
          pos: [tipX, tipY, tipZ],
          rot: [euler.x, euler.y, euler.z],
          scale: [1, 1, 1],
        });
      }
    }

    // Prickly Pear cacti clusters
    const padList: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number]; color: string }[] = [];
    const cactusGreens = ["#4f6e3f", "#5b7949", "#466238"];
    for (let i = 0; i < 45; i++) {
      const pt = placeValidPoint(minFloraR, 64);
      if (!pt) continue;
      const pads = 4 + Math.floor(rand() * 5);
      const col = cactusGreens[Math.floor(rand() * cactusGreens.length)];
      for (let p = 0; p < pads; p++) {
        const tier = p < 2 ? 0 : p < 5 ? 1 : 2;
        const spread = (rand() - 0.5) * 0.45 * (tier + 0.5);
        const spreadZ = (rand() - 0.5) * 0.45 * (tier + 0.5);
        padList.push({
          pos: [pt[0] + spread, pt[1] + 0.16 + tier * 0.24, pt[2] + spreadZ],
          rot: [(rand() - 0.5) * 0.35, rand() * Math.PI, (rand() - 0.5) * 0.45],
          scale: [0.18 + rand() * 0.06, 0.24 + rand() * 0.08, 0.055],
          color: col,
        });
      }
    }

    // Agave / Lechuguilla / Yucca Rosettes
    const bladeList: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number]; color: string }[] = [];
    const agaveColors = ["#5c7550", "#6d8360", "#4d6746"];
    for (let i = 0; i < 55; i++) {
      const pt = placeValidPoint(minFloraR, 62);
      if (!pt) continue;
      const blades = 9 + Math.floor(rand() * 4);
      const col = agaveColors[Math.floor(rand() * agaveColors.length)];
      const clusterScale = 0.75 + rand() * 0.65;
      for (let b = 0; b < blades; b++) {
        const az = (b / blades) * Math.PI * 2 + rand() * 0.2;
        const tilt = b % 2 === 0 ? 0.55 + rand() * 0.35 : 0.25 + rand() * 0.25;
        const len = (0.55 + rand() * 0.35) * clusterScale;
        const euler = new THREE.Euler(0, -az, -tilt, "YXZ");
        bladeList.push({
          pos: [
            pt[0] + Math.cos(az) * Math.sin(tilt) * len * 0.42,
            pt[1] + Math.cos(tilt) * len * 0.42 - 0.02,
            pt[2] + Math.sin(az) * Math.sin(tilt) * len * 0.42,
          ],
          rot: [euler.x, euler.y, euler.z],
          scale: [0.065 * clusterScale, len, 0.025 * clusterScale],
          color: col,
        });
      }
    }

    // Creosote & Sagebrush Scrub
    const scrubList: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number]; color: string }[] = [];
    const scrubPalette = ["#68704c", "#787d56", "#5a6342", "#86845c"];
    for (let i = 0; i < 120; i++) {
      const pt = placeValidPoint(minFloraR + 1.0, 78);
      if (!pt) continue;
      const s = 0.45 + rand() * 0.85;
      scrubList.push({
        pos: [pt[0], pt[1] + s * 0.24, pt[2]],
        scale: [s * (0.9 + rand() * 0.5), s * (0.55 + rand() * 0.35), s * (0.9 + rand() * 0.5)],
        rot: [rand() * 0.25, rand() * Math.PI * 2, rand() * 0.25],
        color: scrubPalette[Math.floor(rand() * scrubPalette.length)],
      });
    }

    return {
      boulders: boulderList,
      ocotilloCanes: caneList,
      ocotilloBlooms: bloomList,
      pricklyPears: padList,
      yuccaBlades: bladeList,
      scrubs: scrubList,
    };
  }, [siteRadius]);

  // Helper refs to populate InstancedMeshes cleanly without re-creating objects per frame
  const boulderRef = useRef<THREE.InstancedMesh>(null);
  const caneRef = useRef<THREE.InstancedMesh>(null);
  const bloomRef = useRef<THREE.InstancedMesh>(null);
  const padRef = useRef<THREE.InstancedMesh>(null);
  const bladeRef = useRef<THREE.InstancedMesh>(null);
  const scrubRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (boulderRef.current) {
      boulders.forEach((b, i) => {
        dummy.position.set(...b.pos);
        dummy.rotation.set(...b.rot);
        dummy.scale.set(...b.scale);
        dummy.updateMatrix();
        boulderRef.current!.setMatrixAt(i, dummy.matrix);
        boulderRef.current!.setColorAt(i, color.set(b.color));
      });
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
    }

    if (caneRef.current) {
      ocotilloCanes.forEach((c, i) => {
        dummy.position.set(...c.pos);
        dummy.rotation.set(...c.rot);
        dummy.scale.set(...c.scale);
        dummy.updateMatrix();
        caneRef.current!.setMatrixAt(i, dummy.matrix);
      });
      caneRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bloomRef.current) {
      ocotilloBlooms.forEach((b, i) => {
        dummy.position.set(...b.pos);
        dummy.rotation.set(...b.rot);
        dummy.scale.set(...b.scale);
        dummy.updateMatrix();
        bloomRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bloomRef.current.instanceMatrix.needsUpdate = true;
    }

    if (padRef.current) {
      pricklyPears.forEach((p, i) => {
        dummy.position.set(...p.pos);
        dummy.rotation.set(...p.rot);
        dummy.scale.set(...p.scale);
        dummy.updateMatrix();
        padRef.current!.setMatrixAt(i, dummy.matrix);
        padRef.current!.setColorAt(i, color.set(p.color));
      });
      padRef.current.instanceMatrix.needsUpdate = true;
      if (padRef.current.instanceColor) padRef.current.instanceColor.needsUpdate = true;
    }

    if (bladeRef.current) {
      yuccaBlades.forEach((b, i) => {
        dummy.position.set(...b.pos);
        dummy.rotation.set(...b.rot);
        dummy.scale.set(...b.scale);
        dummy.updateMatrix();
        bladeRef.current!.setMatrixAt(i, dummy.matrix);
        bladeRef.current!.setColorAt(i, color.set(b.color));
      });
      bladeRef.current.instanceMatrix.needsUpdate = true;
      if (bladeRef.current.instanceColor) bladeRef.current.instanceColor.needsUpdate = true;
    }

    if (scrubRef.current) {
      scrubs.forEach((s, i) => {
        dummy.position.set(...s.pos);
        dummy.rotation.set(...s.rot);
        dummy.scale.set(...s.scale);
        dummy.updateMatrix();
        scrubRef.current!.setMatrixAt(i, dummy.matrix);
        scrubRef.current!.setColorAt(i, color.set(s.color));
      });
      scrubRef.current.instanceMatrix.needsUpdate = true;
      if (scrubRef.current.instanceColor) scrubRef.current.instanceColor.needsUpdate = true;
    }
  }, [boulders, ocotilloCanes, ocotilloBlooms, pricklyPears, yuccaBlades, scrubs]);

  return (
    <group name="terlingua_desert_landscape">
      {/* Desert Horizon Fog */}
      <fog attach="fog" args={[nightMode ? "#0c1222" : "#e8d5bd", 65, 295]} />

      {/* West Texas Sky Dome */}
      <mesh geometry={skyGeometry}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
      </mesh>

      {/* Golden Sun Disc or Terlingua Dark-Sky Starfield + Moon */}
      {nightMode ? (
        <>
          <Stars radius={175} depth={60} count={2800} factor={4.2} saturation={0.18} fade speed={0.35} />
          <group position={[-85, 96, -68]}>
            <mesh>
              <sphereGeometry args={[4.2, 20, 20]} />
              <meshBasicMaterial color="#dbeafe" fog={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[9.5, 20, 20]} />
              <meshBasicMaterial color="#60a5fa" transparent opacity={0.12} fog={false} />
            </mesh>
          </group>
        </>
      ) : (
        <group position={[125, 62, 88]}>
          <mesh>
            <sphereGeometry args={[6.2, 20, 20]} />
            <meshBasicMaterial color="#fff7e2" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[15, 20, 20]} />
            <meshBasicMaterial color="#fbd38d" transparent opacity={0.22} fog={false} />
          </mesh>
        </group>
      )}

      {/* Sculpted Chihuahuan Desert Terrain Mesh */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={sandTexture}
          bumpMap={sandTexture}
          bumpScale={0.08}
          roughness={0.96}
          metalness={0.0}
        />
      </mesh>

      {/* Instanced Limestone Boulders & Outcrops */}
      {boulders.length > 0 && (
        <instancedMesh
          ref={boulderRef}
          args={[undefined, undefined, boulders.length]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial roughness={0.92} metalness={0.04} />
        </instancedMesh>
      )}

      {/* Instanced Ocotillo Canes */}
      {ocotilloCanes.length > 0 && (
        <instancedMesh
          ref={caneRef}
          args={[undefined, undefined, ocotilloCanes.length]}
          castShadow
        >
          <cylinderGeometry args={[0.016, 0.028, 1, 5]} />
          <meshStandardMaterial color="#58543d" roughness={0.9} />
        </instancedMesh>
      )}

      {/* Instanced Ocotillo Vermilion Desert Blooms */}
      {ocotilloBlooms.length > 0 && (
        <instancedMesh ref={bloomRef} args={[undefined, undefined, ocotilloBlooms.length]}>
          <coneGeometry args={[0.042, 0.22, 5]} />
          <meshStandardMaterial color="#dc4c1f" emissive="#9a2e0e" emissiveIntensity={0.25} roughness={0.75} />
        </instancedMesh>
      )}

      {/* Instanced Prickly Pear Cacti Pads */}
      {pricklyPears.length > 0 && (
        <instancedMesh
          ref={padRef}
          args={[undefined, undefined, pricklyPears.length]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[1, 8, 7]} />
          <meshStandardMaterial roughness={0.86} />
        </instancedMesh>
      )}

      {/* Instanced Agave & Yucca Rosette Blades */}
      {yuccaBlades.length > 0 && (
        <instancedMesh
          ref={bladeRef}
          args={[undefined, undefined, yuccaBlades.length]}
          castShadow
        >
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial roughness={0.82} />
        </instancedMesh>
      )}

      {/* Instanced Creosote & Desert Sagebrush */}
      {scrubs.length > 0 && (
        <instancedMesh
          ref={scrubRef}
          args={[undefined, undefined, scrubs.length]}
          castShadow
          receiveShadow
        >
          <icosahedronGeometry args={[0.55, 1]} />
          <meshStandardMaterial roughness={0.95} />
        </instancedMesh>
      )}
    </group>
  );
}
