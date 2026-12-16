"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Stars } from "@react-three/drei";
import type { ModelBoundsInfo } from "./GlbProjectModel";

export interface TerlinguaLightingState {
  isNight: boolean;
  nightMix: number;
  skyZenith: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  sunPos: [number, number, number];
  sunDiscPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientIntensity: number;
  campfireStrength: number;
  interiorGlow: number;
  phaseLabel: string;
  formattedTime: string;
}

export function getTerlinguaLighting(sunHour: number): TerlinguaLightingState {
  const h = Math.max(5.0, Math.min(22.5, sunHour));

  // Daylight window roughly 6:00 -> 19:30 in West Texas
  const daySpan = (h - 6.0) / 13.5; // 0 at 6am, 1 at 7:30pm
  const clampedDay = Math.max(0, Math.min(1, daySpan));

  // Night darkness factor (0 during day, smoothly ramps 18.6->20.0 and 5.2->6.6)
  const duskRamp = smoothstep(18.5, 20.1, h);
  const dawnRamp = 1 - smoothstep(5.4, 6.7, h);
  const nightMix = Math.max(duskRamp, dawnRamp);
  const isNight = nightMix > 0.65;

  // Golden hour glow peaks around 6:30 AM and 5:00-6:45 PM
  const goldenDawn = Math.exp(-Math.pow((h - 6.6) / 1.1, 2));
  const goldenDusk = Math.exp(-Math.pow((h - 17.5) / 1.5, 2));
  const goldenMix = Math.min(1, (goldenDawn + goldenDusk) * (1 - nightMix * 0.7));

  // Sun arc from East (+X) through South (+Z) to West (-X)
  const azimuth = THREE.MathUtils.lerp(Math.PI * 0.12, Math.PI * 0.88, clampedDay);
  const elev = isNight
    ? 0.48
    : Math.max(0.1, Math.sin(clampedDay * Math.PI) * 1.08);
  const lightDist = 36;
  const sunX = Math.cos(azimuth) * Math.cos(elev) * lightDist;
  const sunY = Math.max(6, Math.sin(elev) * lightDist);
  const sunZ = Math.sin(azimuth) * Math.cos(elev) * lightDist;

  const discDist = 230;
  const discX = Math.cos(azimuth) * Math.cos(elev) * discDist;
  const discY = Math.sin(elev) * discDist - nightMix * 60;
  const discZ = Math.sin(azimuth) * Math.cos(elev) * discDist;

  const c = new THREE.Color();
  const cNoonZenith = new THREE.Color("#2e6ea6");
  const cGoldZenith = new THREE.Color("#527da8");
  const cNightZenith = new THREE.Color("#040813");
  const skyZenith = `#${c
    .copy(cNoonZenith)
    .lerp(cGoldZenith, goldenMix)
    .lerp(cNightZenith, nightMix)
    .getHexString()}`;

  const cNoonMid = new THREE.Color("#8ec1df");
  const cGoldMid = new THREE.Color("#d8b69d");
  const cNightMid = new THREE.Color("#0b1326");
  const skyMid = `#${c
    .copy(cNoonMid)
    .lerp(cGoldMid, goldenMix * 0.78)
    .lerp(cNightMid, nightMix)
    .getHexString()}`;

  const cNoonHoriz = new THREE.Color("#e8dccb");
  const cGoldHoriz = new THREE.Color("#f3be87");
  const cNightHoriz = new THREE.Color("#141e36");
  const skyHorizon = `#${c
    .copy(cNoonHoriz)
    .lerp(cGoldHoriz, goldenMix)
    .lerp(cNightHoriz, nightMix)
    .getHexString()}`;

  const fogColor = `#${c
    .copy(new THREE.Color("#e4d4be"))
    .lerp(new THREE.Color("#ebbc8d"), goldenMix * 0.65)
    .lerp(new THREE.Color("#0b1120"), nightMix)
    .getHexString()}`;

  const sunColor = `#${c
    .copy(new THREE.Color("#fff7ea"))
    .lerp(new THREE.Color("#ffc987"), goldenMix)
    .lerp(new THREE.Color("#93c5fd"), nightMix)
    .getHexString()}`;

  const sunIntensity = THREE.MathUtils.lerp(2.75, 0.58, nightMix) - goldenMix * 0.25;
  const hemiSky = isNight ? "#475569" : goldenMix > 0.45 ? "#ffdcb8" : "#cce3f8";
  const hemiGround = isNight ? "#0f172a" : "#b87a4e";
  const hemiIntensity = THREE.MathUtils.lerp(0.75, 0.34, nightMix);
  const ambientIntensity = THREE.MathUtils.lerp(0.32, 0.18, nightMix);
  const campfireStrength = smoothstep(18.0, 19.6, h) + (1 - smoothstep(5.5, 6.8, h));
  const interiorGlow = Math.min(1, campfireStrength);

  const wholeHour = Math.floor(h);
  const mins = Math.round((h - wholeHour) * 60);
  const ampm = wholeHour >= 12 && wholeHour < 24 ? "PM" : "AM";
  const hr12 = wholeHour % 12 === 0 ? 12 : wholeHour % 12;
  const formattedTime = `${hr12}:${String(mins === 60 ? 0 : mins).padStart(2, "0")} ${ampm}`;

  const phaseLabel =
    h < 7.5
      ? "Dawn"
      : h < 15.8
        ? "Midday"
        : h < 18.6
          ? "Golden Hour"
          : h < 20.0
            ? "Dusk"
            : "Dark Sky";

  return {
    isNight,
    nightMix,
    skyZenith,
    skyMid,
    skyHorizon,
    fogColor,
    sunPos: isNight ? [-14, 22, -12] : [sunX, sunY, sunZ],
    sunDiscPos: [discX, discY, discZ],
    sunColor,
    sunIntensity,
    hemiSky,
    hemiGround,
    hemiIntensity,
    ambientIntensity,
    campfireStrength: Math.min(1, campfireStrength),
    interiorGlow,
    phaseLabel,
    formattedTime,
  };
}

interface TerlinguaLandscapeProps {
  bounds: ModelBoundsInfo;
  sunHour?: number;
  showScaleFigure?: boolean;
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

  // Far basin rise toward Santa Elena / Chisos foothills
  const mesaDist = smoothstep(82, 134, r);
  const mesaNoise = fbm2D(x * 0.014 + 31.2, z * 0.014 + 19.7, 4);
  const peakSpike = fbm2D(x * 0.028 + 3.1, z * 0.028 + 8.4, 3);
  const plateauRaw = Math.max(0, mesaNoise - 0.36) * 58;
  const terraced = Math.min(30, plateauRaw);
  const strataStep =
    Math.floor(terraced / 7.5) * 7.5 +
    smoothstep(0.15, 0.85, (terraced % 7.5) / 7.5) * 7.5;
  const chisosPeak = smoothstep(138, 195, r) * Math.max(0, peakSpike - 0.42) * 38;
  const mesaHeight = mesaDist * (strataStep + chisosPeak);
  const mesaFactor = Math.min(1, mesaHeight / 24);

  const roadDist = getRoadDistance(x, z, siteRadius);
  const roadFactor = padBlend * (1 - smoothstep(1.3, 2.5, roadDist)) * (1 - mesaDist);
  const tireGroove =
    roadFactor *
    (Math.exp(-Math.pow(roadDist - 0.72, 2) / 0.08) +
      Math.exp(-Math.pow(roadDist + 0.72, 2) / 0.08)) *
    -0.06;

  const naturalHeight = basinRaw + arroyoCut + mesaHeight + tireGroove;
  const height = -0.015 * (1 - padBlend) + naturalHeight * padBlend;

  return { height, mesaFactor, arroyoFactor, roadFactor, padFactor };
}

/** Generate seamless procedural iron-ochre sandstone & caliche grit texture */
function createSandBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#efe8dc";
    ctx.fillRect(0, 0, size, size);
    const rand = mulberry32(79852);
    for (let i = 0; i < 18000; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const rad = 0.5 + rand() * 1.8;
      const shade = Math.floor(185 + rand() * 62);
      ctx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 14})`;
      ctx.beginPath();
      ctx.arc(gx, gy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Basalt & warm sandstone gravel flecks
    for (let i = 0; i < 1100; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const rad = 1.4 + rand() * 2.6;
      const pick = rand();
      ctx.fillStyle =
        pick > 0.65
          ? "rgba(165,120,86,0.45)"
          : pick > 0.25
            ? "rgba(255,248,238,0.55)"
            : "rgba(92,82,74,0.35)";
      ctx.beginPath();
      ctx.arc(gx, gy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.needsUpdate = true;
  return tex;
}

/** Create deterministically fractured angular boulder geometry (no smooth shiny balls) */
function createAngularBoulderGeometry(): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const j = 0.78 + 0.34 * hash2D(Math.round(x * 10), Math.round(z * 10));
    const flatTop = y > 0.45 ? 0.55 : y;
    pos.setXYZ(i, x * j, flatTop, z * j);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Flat-topped West Texas mesa geometry with stepped horizontal rock bench */
function createMesaEscarpmentGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.62, 1.0, 1.0, 14, 3, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const radial = 0.84 + 0.32 * hash2D(Math.round(x * 13 + y * 5), Math.round(z * 17));
    pos.setXYZ(i, x * radial, y, z * radial);
  }
  geo.computeVertexNormals();
  return geo;
}

export function TerlinguaLandscape({
  bounds,
  sunHour = 16.8,
  showScaleFigure = true,
}: TerlinguaLandscapeProps) {
  const siteRadius = Math.max(8, bounds.radius * 1.45);
  const lighting = useMemo(() => getTerlinguaLighting(sunHour), [sunHour]);

  const sandTexture = useMemo(() => createSandBumpTexture(), []);
  const boulderGeometry = useMemo(() => createAngularBoulderGeometry(), []);
  const mesaGeometry = useMemo(() => createMesaEscarpmentGeometry(), []);

  useEffect(() => {
    return () => {
      sandTexture.dispose();
      boulderGeometry.dispose();
      mesaGeometry.dispose();
    };
  }, [sandTexture, boulderGeometry, mesaGeometry]);

  // 1. Sculpted 4-zone Terlingua Desert Terrain Geometry
  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(420, 420, 128, 128);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cCaliche = new THREE.Color("#dfd2bc");
    const cApron = new THREE.Color("#c9a074");
    const cRedOchre = new THREE.Color("#b4724a");
    const cArroyoSand = new THREE.Color("#c9aa88");
    const cMesaTalus = new THREE.Color("#9c5838");
    const cMesaLimestone = new THREE.Color("#c4ae92");
    const cChisosPurple = new THREE.Color("#8a6d69");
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

      const soilMix = fbm2D(x * 0.08 + 5.2, z * 0.08 + 9.1, 2);
      tmp.copy(cRedOchre).lerp(cApron, soilMix * 0.72);

      if (arroyoFactor > 0.01) tmp.lerp(cArroyoSand, arroyoFactor * 0.85);
      if (roadFactor > 0.01) tmp.lerp(cCaliche, roadFactor * 0.75);
      if (padFactor > 0.01) tmp.lerp(cCaliche, padFactor);
      if (mesaFactor > 0.02) {
        const band = Math.sin(height * 0.72) * 0.5 + 0.5;
        const cliffColor = cMesaTalus.clone().lerp(cMesaLimestone, band * 0.78);
        const r = Math.hypot(x, z);
        cliffColor.lerp(cChisosPurple, smoothstep(125, 195, r) * 0.55);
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

  // 2. Dynamic Sun-Hour West Texas Sky Dome
  const skyGeometry = useMemo(() => {
    const geo = new THREE.SphereGeometry(340, 32, 24);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const cZenith = new THREE.Color(lighting.skyZenith);
    const cMid = new THREE.Color(lighting.skyMid);
    const cHorizon = new THREE.Color(lighting.skyHorizon);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, (y + 20) / 340));
      if (t < 0.24) c.copy(cHorizon).lerp(cMid, t / 0.24);
      else c.copy(cMid).lerp(cZenith, (t - 0.24) / 0.76);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [lighting.skyZenith, lighting.skyMid, lighting.skyHorizon]);

  // 3. Deterministic Geology, Escarpment Mesas, Flora & Campfire Pit
  const {
    mesas,
    boulders,
    screeStones,
    ocotilloCanes,
    ocotilloBlooms,
    pricklyPears,
    tunas,
    yuccaTrunks,
    yuccaStalks,
    yuccaBlades,
    scrubs,
    campfirePos,
    roadCenterNearPad,
  } = useMemo(() => {
    const rand = mulberry32(43201);
    const minFloraR = siteRadius * 1.18;

    const placeValidPoint = (minR: number, maxR: number): [number, number, number] | null => {
      for (let attempt = 0; attempt < 8; attempt++) {
        const angle = rand() * Math.PI * 2;
        const r = minR + Math.sqrt(rand()) * (maxR - minR);
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        if (getRoadDistance(x, z, siteRadius) < 3.4) continue;
        const { height, mesaFactor } = sampleTerrainHeight(x, z, siteRadius);
        if (mesaFactor > 0.45) continue;
        return [x, height, z];
      }
      return null;
    };

    // Sculpted Big Bend flat-topped sedimentary mesas & Chisos peaks along the distant horizon
    const mesaList: { pos: [number, number, number]; scale: [number, number, number]; rotY: number; color: string }[] = [];
    const mesaPalette = ["#a86240", "#b97c52", "#9e5c44", "#b4987d", "#8d6b66"];
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const dist = 138 + rand() * 48;
      const mx = Math.cos(ang) * dist;
      const mz = Math.sin(ang) * dist;
      const groundY = sampleTerrainHeight(mx, mz, siteRadius).height;
      const mh = 13 + rand() * 17;
      const mr = 14 + rand() * 15;
      mesaList.push({
        pos: [mx, groundY + mh * 0.35 - 4, mz],
        scale: [mr * (0.9 + rand() * 0.5), mh, mr * (0.75 + rand() * 0.45)],
        rotY: rand() * Math.PI * 2,
        color: mesaPalette[Math.floor(rand() * mesaPalette.length)],
      });
    }

    // Angular flat-topped sandstone & limestone boulders
    const rockPalette = ["#b79b79", "#a97751", "#936243", "#c8b599", "#7d6859"];
    const boulderList: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number]; color: string }[] = [];
    for (let i = 0; i < 155; i++) {
      const pt = placeValidPoint(minFloraR, 76);
      if (!pt) continue;
      const base = 0.28 + Math.pow(rand(), 1.7) * 1.4;
      boulderList.push({
        pos: [pt[0], pt[1] + base * 0.18, pt[2]],
        scale: [base * (0.9 + rand() * 0.8), base * (0.42 + rand() * 0.4), base * (0.85 + rand() * 0.75)],
        rot: [(rand() - 0.5) * 0.28, rand() * Math.PI * 2, (rand() - 0.5) * 0.28],
        color: rockPalette[Math.floor(rand() * rockPalette.length)],
      });
    }

    // Fine scree gravel stones ringing the caliche pad berm
    const screeList: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number]; color: string }[] = [];
    for (let i = 0; i < 180; i++) {
      const ang = rand() * Math.PI * 2;
      const r = siteRadius * (1.02 + rand() * 0.42);
      const sx = Math.cos(ang) * r;
      const sz = Math.sin(ang) * r;
      const sy = sampleTerrainHeight(sx, sz, siteRadius).height;
      const s = 0.08 + rand() * 0.14;
      screeList.push({
        pos: [sx, sy + s * 0.2, sz],
        scale: [s * 1.3, s * 0.5, s * 1.1],
        rot: [0, rand() * Math.PI * 2, 0],
        color: rockPalette[Math.floor(rand() * rockPalette.length)],
      });
    }

    // Ocotillo clusters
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
        bloomList.push({
          pos: [pt[0] + dx * 1.98, pt[1] + dy * 1.98 - 0.04, pt[2] + dz * 1.98],
          rot: [euler.x, euler.y, euler.z],
          scale: [1, 1, 1],
        });
      }
    }

    // Prickly Pear Cacti + Crimson Tunas
    const padList: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number]; color: string }[] = [];
    const tunaList: { pos: [number, number, number] }[] = [];
    const cactusGreens = ["#4f6e3f", "#5b7949", "#466238"];
    for (let i = 0; i < 45; i++) {
      const pt = placeValidPoint(minFloraR, 64);
      if (!pt) continue;
      const pads = 4 + Math.floor(rand() * 5);
      const col = cactusGreens[Math.floor(rand() * cactusGreens.length)];
      for (let p = 0; p < pads; p++) {
        const tier = p < 2 ? 0 : p < 5 ? 1 : 2;
        const spreadX = (rand() - 0.5) * 0.45 * (tier + 0.5);
        const spreadZ = (rand() - 0.5) * 0.45 * (tier + 0.5);
        const px = pt[0] + spreadX;
        const py = pt[1] + 0.16 + tier * 0.24;
        const pz = pt[2] + spreadZ;
        const hScale = 0.24 + rand() * 0.08;
        padList.push({
          pos: [px, py, pz],
          rot: [(rand() - 0.5) * 0.35, rand() * Math.PI, (rand() - 0.5) * 0.45],
          scale: [0.18 + rand() * 0.06, hScale, 0.055],
          color: col,
        });
        if (tier >= 1 && rand() > 0.5) {
          tunaList.push({ pos: [px, py + hScale + 0.02, pz] });
        }
      }
    }

    // Tall Soaptree Yuccas (Yucca elata) + Agave/Lechuguilla Rosettes
    const trunkList: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    const stalkList: { pos: [number, number, number]; scale: [number, number, number] }[] = [];
    const bladeList: { pos: [number, number, number]; rot: [number, number, number]; scale: [number, number, number]; color: string }[] = [];
    const agaveColors = ["#5c7550", "#6d8360", "#4d6746"];

    // 22 Soaptree Yuccas
    for (let i = 0; i < 22; i++) {
      const pt = placeValidPoint(minFloraR + 2.5, 62);
      if (!pt) continue;
      const trunkH = 1.0 + rand() * 1.1;
      trunkList.push({
        pos: [pt[0], pt[1] + trunkH * 0.5 - 0.05, pt[2]],
        scale: [0.14, trunkH, 0.14],
      });
      if (rand() > 0.35) {
        const stalkH = 1.4 + rand() * 0.9;
        stalkList.push({
          pos: [pt[0], pt[1] + trunkH + stalkH * 0.5, pt[2]],
          scale: [1, stalkH, 1],
        });
      }
      const crownBlades = 14;
      const col = agaveColors[Math.floor(rand() * agaveColors.length)];
      for (let b = 0; b < crownBlades; b++) {
        const az = (b / crownBlades) * Math.PI * 2 + rand() * 0.2;
        const tilt = 0.45 + rand() * 0.65;
        const len = 0.65 + rand() * 0.25;
        const euler = new THREE.Euler(0, -az, -tilt, "YXZ");
        bladeList.push({
          pos: [
            pt[0] + Math.cos(az) * Math.sin(tilt) * len * 0.42,
            pt[1] + trunkH + Math.cos(tilt) * len * 0.42 - 0.08,
            pt[2] + Math.sin(az) * Math.sin(tilt) * len * 0.42,
          ],
          rot: [euler.x, euler.y, euler.z],
          scale: [0.055, len, 0.02],
          color: col,
        });
      }
    }

    // 50 Ground Agave / Lechuguilla Rosettes
    for (let i = 0; i < 50; i++) {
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

    // Clustered Ragged Creosote & Sagebrush Scrub
    const scrubList: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number]; color: string }[] = [];
    const scrubPalette = ["#5d6741", "#6b724b", "#505939", "#787750"];
    for (let i = 0; i < 110; i++) {
      const pt = placeValidPoint(minFloraR + 0.8, 76);
      if (!pt) continue;
      const lobes = 3 + Math.floor(rand() * 2);
      const col = scrubPalette[Math.floor(rand() * scrubPalette.length)];
      for (let l = 0; l < lobes; l++) {
        const s = 0.28 + rand() * 0.55;
        scrubList.push({
          pos: [pt[0] + (rand() - 0.5) * 0.65, pt[1] + s * 0.22, pt[2] + (rand() - 0.5) * 0.65],
          scale: [s * (0.9 + rand() * 0.4), s * (0.6 + rand() * 0.35), s * (0.9 + rand() * 0.4)],
          rot: [rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4],
          color: col,
        });
      }
    }

    // Campfire pit position cleanly beside the front-right pad edge
    const cpx = siteRadius * 0.72;
    const cpz = siteRadius * 0.58;
    const cpy = sampleTerrainHeight(cpx, cpz, siteRadius).height;

    const roadZ = siteRadius * 1.18;
    const roadX = Math.sin((roadZ - siteRadius) * 0.042) * 9.5 + (roadZ - siteRadius) * 0.24;
    const roadY = sampleTerrainHeight(roadX, roadZ, siteRadius).height;

    return {
      mesas: mesaList,
      boulders: boulderList,
      screeStones: screeList,
      ocotilloCanes: caneList,
      ocotilloBlooms: bloomList,
      pricklyPears: padList,
      tunas: tunaList,
      yuccaTrunks: trunkList,
      yuccaStalks: stalkList,
      yuccaBlades: bladeList,
      scrubs: scrubList,
      campfirePos: [cpx, cpy, cpz] as [number, number, number],
      roadCenterNearPad: [roadX, roadY, roadZ] as [number, number, number],
    };
  }, [siteRadius]);

  const mesaRef = useRef<THREE.InstancedMesh>(null);
  const boulderRef = useRef<THREE.InstancedMesh>(null);
  const screeRef = useRef<THREE.InstancedMesh>(null);
  const caneRef = useRef<THREE.InstancedMesh>(null);
  const bloomRef = useRef<THREE.InstancedMesh>(null);
  const padRef = useRef<THREE.InstancedMesh>(null);
  const tunaRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const stalkRef = useRef<THREE.InstancedMesh>(null);
  const bladeRef = useRef<THREE.InstancedMesh>(null);
  const scrubRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (mesaRef.current) {
      mesas.forEach((m, i) => {
        dummy.position.set(...m.pos);
        dummy.rotation.set(0, m.rotY, 0);
        dummy.scale.set(...m.scale);
        dummy.updateMatrix();
        mesaRef.current!.setMatrixAt(i, dummy.matrix);
        mesaRef.current!.setColorAt(i, color.set(m.color));
      });
      mesaRef.current.instanceMatrix.needsUpdate = true;
      if (mesaRef.current.instanceColor) mesaRef.current.instanceColor.needsUpdate = true;
    }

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

    if (screeRef.current) {
      screeStones.forEach((s, i) => {
        dummy.position.set(...s.pos);
        dummy.rotation.set(...s.rot);
        dummy.scale.set(...s.scale);
        dummy.updateMatrix();
        screeRef.current!.setMatrixAt(i, dummy.matrix);
        screeRef.current!.setColorAt(i, color.set(s.color));
      });
      screeRef.current.instanceMatrix.needsUpdate = true;
      if (screeRef.current.instanceColor) screeRef.current.instanceColor.needsUpdate = true;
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

    if (tunaRef.current) {
      tunas.forEach((t, i) => {
        dummy.position.set(...t.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.032, 0.045, 0.032);
        dummy.updateMatrix();
        tunaRef.current!.setMatrixAt(i, dummy.matrix);
      });
      tunaRef.current.instanceMatrix.needsUpdate = true;
    }

    if (trunkRef.current) {
      yuccaTrunks.forEach((t, i) => {
        dummy.position.set(...t.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(...t.scale);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }

    if (stalkRef.current) {
      yuccaStalks.forEach((s, i) => {
        dummy.position.set(...s.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(...s.scale);
        dummy.updateMatrix();
        stalkRef.current!.setMatrixAt(i, dummy.matrix);
      });
      stalkRef.current.instanceMatrix.needsUpdate = true;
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
  }, [
    mesas,
    boulders,
    screeStones,
    ocotilloCanes,
    ocotilloBlooms,
    pricklyPears,
    tunas,
    yuccaTrunks,
    yuccaStalks,
    yuccaBlades,
    scrubs,
  ]);

  const campfireRingAngles = useMemo(() => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * Math.PI * 2), []);

  return (
    <>
      <fog attach="fog" args={[lighting.fogColor, 24, 165]} />
      <group name="terlingua_desert_landscape">

      {/* West Texas Sky Dome */}
      <mesh geometry={skyGeometry}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
      </mesh>

      {/* Daytime Cirrus Cloud Streaks */}
      {lighting.nightMix < 0.85 && (
        <group position={[0, 118, -95]} rotation={[0.08, 0.25, 0]}>
          {[-75, -22, 34, 88].map((cx, i) => (
            <mesh key={i} position={[cx, (i % 2) * 8, i * 16]} scale={[42 + i * 7, 1.4, 9]}>
              <sphereGeometry args={[1, 10, 6]} />
              <meshBasicMaterial
                color="#fff8ee"
                transparent
                opacity={(1 - lighting.nightMix) * 0.28}
                fog={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Golden Sun Disc OR Terlingua Dark-Sky Starfield + Crescent Moon */}
      {lighting.nightMix > 0.2 && (
        <Stars
          radius={175}
          depth={60}
          count={3000}
          factor={4.3}
          saturation={0.2}
          fade
          speed={0.35}
        />
      )}

      {lighting.isNight ? (
        <group position={[-85, 96, -68]}>
          <mesh>
            <sphereGeometry args={[4.2, 20, 20]} />
            <meshBasicMaterial color="#dbeafe" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[9.5, 20, 20]} />
            <meshBasicMaterial color="#60a5fa" transparent opacity={0.14} fog={false} />
          </mesh>
        </group>
      ) : (
        <group position={lighting.sunDiscPos}>
          <mesh>
            <sphereGeometry args={[6.4, 20, 20]} />
            <meshBasicMaterial color="#fff8e3" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[16, 20, 20]} />
            <meshBasicMaterial color="#fbd38d" transparent opacity={0.22} fog={false} />
          </mesh>
        </group>
      )}

      {/* Sculpted Chihuahuan Desert Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={sandTexture}
          bumpMap={sandTexture}
          bumpScale={0.085}
          roughness={0.96}
          metalness={0.0}
        />
      </mesh>

      {/* Big Bend / Terlingua Stratified Horizon Mesas */}
      <instancedMesh
        ref={mesaRef}
        args={[mesaGeometry, undefined, mesas.length]}
        receiveShadow
      >
        <meshStandardMaterial flatShading roughness={0.95} metalness={0.02} />
      </instancedMesh>

      {/* Angular Fractured Limestone & Sandstone Boulders */}
      <instancedMesh
        ref={boulderRef}
        args={[boulderGeometry, undefined, boulders.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial flatShading roughness={0.94} metalness={0.03} />
      </instancedMesh>

      {/* Caliche Pad Perimeter Scree */}
      <instancedMesh
        ref={screeRef}
        args={[boulderGeometry, undefined, screeStones.length]}
        receiveShadow
      >
        <meshStandardMaterial flatShading roughness={0.95} />
      </instancedMesh>

      {/* Soaptree Yuccas (Trunks + Flower Stalks + Radiating Crowns) */}
      {yuccaTrunks.length > 0 && (
        <instancedMesh ref={trunkRef} args={[undefined, undefined, yuccaTrunks.length]} castShadow>
          <cylinderGeometry args={[0.85, 1.0, 1, 6]} />
          <meshStandardMaterial color="#735b43" roughness={0.92} />
        </instancedMesh>
      )}
      {yuccaStalks.length > 0 && (
        <instancedMesh ref={stalkRef} args={[undefined, undefined, yuccaStalks.length]}>
          <coneGeometry args={[0.09, 1, 5]} />
          <meshStandardMaterial color="#f0e7cf" roughness={0.85} />
        </instancedMesh>
      )}

      {/* Ocotillo Canes & Vermilion Blooms */}
      <instancedMesh ref={caneRef} args={[undefined, undefined, ocotilloCanes.length]} castShadow>
        <cylinderGeometry args={[0.016, 0.028, 1, 5]} />
        <meshStandardMaterial color="#58543d" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={bloomRef} args={[undefined, undefined, ocotilloBlooms.length]}>
        <coneGeometry args={[0.042, 0.22, 5]} />
        <meshStandardMaterial color="#dc4c1f" emissive="#9a2e0e" emissiveIntensity={0.28} roughness={0.75} />
      </instancedMesh>

      {/* Prickly Pear Paddles + Crimson Tunas */}
      <instancedMesh ref={padRef} args={[undefined, undefined, pricklyPears.length]} castShadow receiveShadow>
        <sphereGeometry args={[1, 8, 7]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      {tunas.length > 0 && (
        <instancedMesh ref={tunaRef} args={[undefined, undefined, tunas.length]}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.7} />
        </instancedMesh>
      )}

      {/* Agave, Lechuguilla & Yucca Blades */}
      <instancedMesh ref={bladeRef} args={[undefined, undefined, yuccaBlades.length]} castShadow>
        <coneGeometry args={[1, 1, 4]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>

      {/* Ragged Creosote & Sagebrush Scrub */}
      <instancedMesh ref={scrubRef} args={[undefined, undefined, scrubs.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial flatShading roughness={0.95} />
      </instancedMesh>

      {/* Stone-Ring Campfire Pit beside Pad */}
      <group position={campfirePos} name="terlingua_campfire_pit">
        {campfireRingAngles.map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.44, 0.07, Math.sin(ang) * 0.44]}
            rotation={[0.2, ang, 0]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial color="#57534e" flatShading roughness={0.94} />
          </mesh>
        ))}
        {/* Crossed firewood */}
        <mesh position={[0, 0.08, 0]} rotation={[0.25, 0.4, 1.35]} castShadow>
          <cylinderGeometry args={[0.045, 0.055, 0.56, 6]} />
          <meshStandardMaterial color="#4a3525" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[-0.2, -0.5, 1.32]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 0.52, 6]} />
          <meshStandardMaterial color="#3b281a" roughness={0.95} />
        </mesh>
        {/* Glowing Ember Bed */}
        <mesh position={[0, 0.03, 0]}>
          <sphereGeometry args={[0.24, 8, 6]} />
          <meshStandardMaterial
            color="#451a03"
            emissive="#f97316"
            emissiveIntensity={0.4 + lighting.campfireStrength * 2.4}
            roughness={0.9}
          />
        </mesh>
        {lighting.campfireStrength > 0.15 && (
          <pointLight
            position={[0, 0.45, 0]}
            intensity={lighting.campfireStrength * 4.5}
            distance={12}
            color="#fb923c"
          />
        )}
      </group>

      {/* Weathered Cedar Ranch Gate Posts along Two-Track Approach */}
      <group position={roadCenterNearPad} name="terlingua_ranch_gate">
        <mesh position={[-2.15, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 1.35, 7]} />
          <meshStandardMaterial color="#6b513b" roughness={0.92} />
        </mesh>
        <mesh position={[2.15, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 1.35, 7]} />
          <meshStandardMaterial color="#6b513b" roughness={0.92} />
        </mesh>
      </group>

      {/* Architectural 5'10" (1.78m) Minimalist Human Scale Silhouette */}
      {showScaleFigure && (
        <group position={[siteRadius * 0.46, 0.0, siteRadius * 0.56]} name="scale_figure_5ft10">
          {/* Torso */}
          <mesh position={[0, 1.12, 0]} castShadow>
            <capsuleGeometry args={[0.16, 0.48, 6, 10]} />
            <meshStandardMaterial color="#3f3f46" transparent opacity={0.78} roughness={0.7} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.64, 0]} castShadow>
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial color="#3f3f46" transparent opacity={0.78} roughness={0.7} />
          </mesh>
          {/* Legs */}
          <mesh position={[-0.08, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.065, 0.68, 4, 8]} />
            <meshStandardMaterial color="#3f3f46" transparent opacity={0.78} roughness={0.7} />
          </mesh>
          <mesh position={[0.08, 0.42, 0]} castShadow>
            <capsuleGeometry args={[0.065, 0.68, 4, 8]} />
            <meshStandardMaterial color="#3f3f46" transparent opacity={0.78} roughness={0.7} />
          </mesh>
        </group>
      )}
      </group>
    </>
  );
}
