import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ROOM_ENDPOINTS,
  RoomDesignerState,
  RoomEngineeringReport,
  RoomThemeMode,
  TableFinish,
} from '../lib/room-designer-catalog';
import {
  buildCeilingMicTile3D,
  buildOemEndpoint3D,
  buildOemMicPod3D,
  buildOemTouchController3D,
} from '../lib/room-designer-hardware-3d';

export type CameraPresetKey = 'iso' | 'front' | 'top' | 'seat';

export interface RoomOverlayFlags {
  showCameraFov: boolean;
  showMicZones: boolean;
  showSpeakerSpl: boolean;
  showViewingZone: boolean;
  showSeatStatus: boolean;
  showCeiling: boolean;
}

export interface ConferenceRoom3DHandle {
  setCameraPreset: (preset: CameraPresetKey) => void;
  captureSnapshot: () => string | null;
}

interface ConferenceRoom3DCanvasProps {
  state: RoomDesignerState;
  report: RoomEngineeringReport;
  overlays: RoomOverlayFlags;
  theme: RoomThemeMode;
  cameraPreset: CameraPresetKey;
  presetNonce: number;
  onWebglFallback?: () => void;
}

const FINISH_PALETTE: Record<TableFinish, { hex: number; grainDark: string; grainLight: string; roughness: number }> = {
  oak: { hex: 0xc89d6c, grainDark: '#9e7242', grainLight: '#d9b282', roughness: 0.40 },
  walnut: { hex: 0x5d3d28, grainDark: '#3b2213', grainLight: '#734d34', roughness: 0.34 },
  birch: { hex: 0xe3cfb2, grainDark: '#c5ab86', grainLight: '#f0e2ca', roughness: 0.44 },
  charcoal: { hex: 0x2b303a, grainDark: '#1b1f27', grainLight: '#3a414f', roughness: 0.36 },
};

interface ThemePalette {
  bgHex: number;
  fogNear: number;
  fogFar: number;
  exposure: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: number;
  fillIntensity: number;
  rimColor: number;
  rimIntensity: number;
  carpetBase: string;
  carpetAlt: string;
  carpetLine: string;
  plinthHex: number;
  frontWallHex: number;
  frontWallSlatBackHex: number;
  sideWallHex: number;
  slatWoodHex: number;
  credenzaHex: number;
  glassTint: number;
  glassOpacity: number;
  trofferGlowHex: number;
  ceilingHex: number;
}

const THEME_PALETTES: Record<RoomThemeMode, ThemePalette> = {
  studio: {
    bgHex: 0xedeae4,
    fogNear: 20,
    fogFar: 46,
    exposure: 1.06,
    hemiSky: 0xfff8f0,
    hemiGround: 0xb8b2a8,
    hemiIntensity: 0.85,
    keyColor: 0xfff2e0,
    keyIntensity: 1.55,
    keyPos: [6.5, 9.5, 7.5],
    fillColor: 0xdbeafe,
    fillIntensity: 0.55,
    rimColor: 0xffedd5,
    rimIntensity: 0.35,
    carpetBase: '#d8dce2',
    carpetAlt: '#cbd1da',
    carpetLine: '#b7c0cc',
    plinthHex: 0xc8c3ba,
    frontWallHex: 0xded9d0,
    frontWallSlatBackHex: 0x1e2532,
    sideWallHex: 0xf4f1ec,
    slatWoodHex: 0xb28658,
    credenzaHex: 0x2f3542,
    glassTint: 0xdbeafe,
    glassOpacity: 0.22,
    trofferGlowHex: 0xfff7ed,
    ceilingHex: 0xf5f3ef,
  },
  daylight: {
    bgHex: 0xeef5fc,
    fogNear: 22,
    fogFar: 48,
    exposure: 1.12,
    hemiSky: 0xf0f9ff,
    hemiGround: 0xcbd5e1,
    hemiIntensity: 0.95,
    keyColor: 0xffffff,
    keyIntensity: 1.75,
    keyPos: [9.0, 8.8, 5.5],
    fillColor: 0xe0f2fe,
    fillIntensity: 0.65,
    rimColor: 0xf8fafc,
    rimIntensity: 0.3,
    carpetBase: '#e4e9f0',
    carpetAlt: '#d7dfe9',
    carpetLine: '#c2ccd9',
    plinthHex: 0xcbd5e1,
    frontWallHex: 0xe2e8f0,
    frontWallSlatBackHex: 0x243044,
    sideWallHex: 0xf8fafc,
    slatWoodHex: 0xc49a6c,
    credenzaHex: 0x3b4454,
    glassTint: 0xbae6fd,
    glassOpacity: 0.19,
    trofferGlowHex: 0xffffff,
    ceilingHex: 0xf8fafc,
  },
  broadcast: {
    bgHex: 0x0d1424,
    fogNear: 18,
    fogFar: 42,
    exposure: 0.96,
    hemiSky: 0x334155,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.72,
    keyColor: 0xe0f2fe,
    keyIntensity: 1.35,
    keyPos: [5.5, 8.5, 6.5],
    fillColor: 0x38bdf8,
    fillIntensity: 0.42,
    rimColor: 0xf59e0b,
    rimIntensity: 0.45,
    carpetBase: '#1d2536',
    carpetAlt: '#171e2d',
    carpetLine: '#2a354b',
    plinthHex: 0x111827,
    frontWallHex: 0x161f32,
    frontWallSlatBackHex: 0x0b1120,
    sideWallHex: 0x1b2436,
    slatWoodHex: 0x87623d,
    credenzaHex: 0x111827,
    glassTint: 0x38bdf8,
    glassOpacity: 0.16,
    trofferGlowHex: 0xe0f2fe,
    ceilingHex: 0x161e2e,
  },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
let _targetFov = 45;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function createWoodTexture(lightHex: string, darkHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = lightHex;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = darkHex;
    for (let i = 0; i < 110; i++) {
      ctx.globalAlpha = 0.07 + (i % 5) * 0.032;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      const y = (i / 110) * 512;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + ((i % 7) - 3) * 4.5, 340, y - ((i % 5) - 2) * 4.5, 512, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCarpetFloorTexture(
  widthM: number,
  lengthM: number,
  palette: ThemePalette,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = palette.carpetBase;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = palette.carpetAlt;
    for (let x = 0; x < 512; x += 64) {
      for (let y = 0; y < 512; y += 64) {
        if (((x + y) / 64) % 2 === 0) {
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x, y, 64, 64);
        }
      }
    }
    // Fine woven noise micro-grain
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = palette.carpetLine;
    ctx.lineWidth = 1.2;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(2, Math.round(widthM / 1.8)), Math.max(2, Math.round(lengthM / 1.8)));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createMeetingScreenTexture(
  mode: 'video' | 'content' | 'smd',
  endpointLabel: string,
  smdCols?: number,
  smdRows?: number,
  maxAniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 576);
    grad.addColorStop(0, '#0d1930');
    grad.addColorStop(1, '#1a2d50');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 576);

    // Top UC bar chrome
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, 1024, 48);
    ctx.fillStyle = '#00b4d8';
    ctx.fillRect(28, 16, 16, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(mode === 'smd' ? 'AV LIVE · SEAMLESS SMD LED STAGE' : `AV LIVE · ${endpointLabel}`, 58, 31);

    if (mode === 'content') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(48, 82, 928, 444);
      ctx.fillStyle = '#1a2b4c';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('Pakistan Enterprise AV Deployment · Islamabad & Lahore', 86, 138);
      ctx.fillStyle = '#00b4d8';
      ctx.fillRect(86, 156, 210, 6);

      const bars = [175, 235, 205, 290, 345, 315];
      bars.forEach((h, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#1a2b4c' : '#00b4d8';
        ctx.fillRect(100 + i * 115, 480 - h, 72, h);
      });

      ctx.fillStyle = '#64748b';
      ctx.font = '18px sans-serif';
      ctx.fillText('Lahore HQ · Islamabad Blue Area · Karachi Clifton', 86, 510);
    } else {
      const tiles = [
        { x: 40, y: 76, w: 460, h: 224, name: 'Islamabad Blue Area Hub', bg: '#1e3a5f', accent: '#00b4d8' },
        { x: 524, y: 76, w: 460, h: 224, name: 'Lahore Gulberg Boardroom', bg: '#203654', accent: '#10b981' },
        { x: 40, y: 318, w: 460, h: 214, name: 'Karachi Clifton HQ', bg: '#243b59', accent: '#38bdf8' },
        { x: 524, y: 318, w: 460, h: 214, name: 'DirectorAI Active Speaker', bg: '#162944', accent: '#f59e0b' },
      ];
      tiles.forEach((t, idx) => {
        ctx.fillStyle = t.bg;
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.strokeStyle = idx === 3 ? '#00b4d8' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = idx === 3 ? 4 : 2;
        ctx.strokeRect(t.x, t.y, t.w, t.h);

        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.arc(t.x + t.w / 2, t.y + t.h * 0.42, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(t.x + t.w / 2, t.y + t.h * 0.85, 62, 46, 0, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = 'rgba(0,0,0,0.58)';
        ctx.fillRect(t.x + 12, t.y + t.h - 38, 260, 26);
        ctx.fillStyle = t.accent;
        ctx.fillRect(t.x + 12, t.y + t.h - 38, 5, 26);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(t.name, t.x + 26, t.y + t.h - 20);
      });
    }

    if (mode === 'smd' && smdCols && smdRows) {
      ctx.strokeStyle = 'rgba(0, 180, 216, 0.28)';
      ctx.lineWidth = 1.5;
      for (let c = 1; c < smdCols; c++) {
        const x = (c / smdCols) * 1024;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 576);
        ctx.stroke();
      }
      for (let r = 1; r < smdRows; r++) {
        const y = (r / smdRows) * 576;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildTableGeometry(shapeType: RoomDesignerState['tableShape'], widthM: number, lengthM: number): THREE.BufferGeometry {
  const hw = widthM / 2;
  const hl = lengthM / 2;
  const shape = new THREE.Shape();

  if (shapeType === 'oval') {
    shape.absellipse(0, 0, hw, hl, 0, Math.PI * 2, false, 0);
  } else if (shapeType === 'boat') {
    const endW = hw * 0.72;
    shape.moveTo(-endW, -hl);
    shape.quadraticCurveTo(-hw * 1.08, 0, -endW, hl);
    shape.quadraticCurveTo(0, hl + 0.08, endW, hl);
    shape.quadraticCurveTo(hw * 1.08, 0, endW, -hl);
    shape.quadraticCurveTo(0, -hl - 0.08, -endW, -hl);
  } else if (shapeType === 'u-shape') {
    const armThick = Math.min(0.85, widthM * 0.26);
    const bridgeThick = Math.min(0.9, lengthM * 0.24);
    shape.moveTo(-hw, -hl);
    shape.lineTo(-hw + armThick, -hl);
    shape.lineTo(-hw + armThick, hl - bridgeThick);
    shape.lineTo(hw - armThick, hl - bridgeThick);
    shape.lineTo(hw - armThick, -hl);
    shape.lineTo(hw, -hl);
    shape.lineTo(hw, hl);
    shape.lineTo(-hw, hl);
    shape.closePath();
  } else {
    const r = Math.min(0.14, hw * 0.2, hl * 0.2);
    shape.moveTo(-hw + r, -hl);
    shape.lineTo(hw - r, -hl);
    shape.quadraticCurveTo(hw, -hl, hw, -hl + r);
    shape.lineTo(hw, hl - r);
    shape.quadraticCurveTo(hw, hl, hw - r, hl);
    shape.lineTo(-hw + r, hl);
    shape.quadraticCurveTo(-hw, hl, -hw, hl - r);
    shape.lineTo(-hw, -hl + r);
    shape.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
  }

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 24,
  });
  extrude.rotateX(Math.PI / 2);
  return extrude;
}

function buildErgonomicChair(
  seatMat: THREE.Material,
  meshBackMat: THREE.Material,
  frameMat: THREE.Material,
  chromeMat: THREE.Material,
  statusColorHex?: number
): THREE.Group {
  const chair = new THREE.Group();

  // Optional status ring grounded slightly above floor
  if (statusColorHex !== undefined) {
    const ringGeo = new THREE.RingGeometry(0.28, 0.34, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: statusColorHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.008;
    chair.add(ring);
  }

  // 5-star polished aluminum base hub, legs & twin-wheel casters
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.058, 12), chromeMat);
  hub.position.y = 0.068;
  chair.add(hub);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.25), chromeMat);
    spoke.position.set(Math.sin(a) * 0.125, 0.052, Math.cos(a) * 0.125);
    spoke.rotation.y = a;
    chair.add(spoke);

    const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10), frameMat);
    caster.rotation.z = Math.PI / 2;
    caster.position.set(Math.sin(a) * 0.24, 0.024, Math.cos(a) * 0.24);
    chair.add(caster);
  }

  // Pneumatic column + tilt mechanism
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.35, 12), frameMat);
  stem.position.y = 0.26;
  chair.add(stem);

  // Sculpted seat cushion
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.072, 0.45), seatMat);
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  // Ergonomic lumbar spine + contoured frame + mesh backrest
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.49, 0.034), chromeMat);
  spine.position.set(0, 0.70, -0.225);
  spine.rotation.x = -0.11;
  chair.add(spine);

  const backrestFrame = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.042), frameMat);
  backrestFrame.position.set(0, 0.79, -0.205);
  backrestFrame.rotation.x = -0.1;
  backrestFrame.castShadow = true;
  chair.add(backrestFrame);

  const backrestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.42, 0.048), meshBackMat);
  backrestMesh.position.set(0, 0.79, -0.203);
  backrestMesh.rotation.x = -0.1;
  chair.add(backrestMesh);

  // Subtle executive headrest bar
  const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.095, 0.045), seatMat);
  headrest.position.set(0, 1.075, -0.228);
  headrest.rotation.x = -0.06;
  chair.add(headrest);

  // T-armrests
  [-0.255, 0.255].forEach((ax) => {
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.19, 0.034), chromeMat);
    armPost.position.set(ax, 0.56, -0.04);
    chair.add(armPost);
    const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.024, 0.27), frameMat);
    armPad.position.set(ax, 0.655, 0.02);
    chair.add(armPad);
  });

  return chair;
}

/**
 * Builds a true 3D volumetric camera optical frustum (4 triangular/trapezoidal optical planes + wireframe rays)
 * originating from the exact mounted camera lens and respecting horizontal FOV, vertical FOV, and pitch tilt.
 */
function build3DOpticalFrustum(
  originX: number,
  originY: number,
  originZ: number,
  hfovDeg: number,
  vfovDeg: number,
  tiltDeg: number,
  reachM: number,
  roomHalfWidth: number,
  roomHeight: number,
  fillColorHex: number,
  edgeColorHex: number,
  fillOpacity: number,
  edgeOpacity: number
): THREE.Group {
  const group = new THREE.Group();
  const halfH = THREE.MathUtils.degToRad(hfovDeg / 2);
  const halfV = THREE.MathUtils.degToRad(vfovDeg / 2);
  const tiltRad = THREE.MathUtils.degToRad(tiltDeg);

  const farZ = originZ + reachM;
  const farHalfW = Math.min(roomHalfWidth + 0.15, Math.tan(halfH) * reachM);
  const farCenterY = originY + Math.tan(tiltRad) * reachM;
  const farHalfH = Math.tan(halfV) * reachM;

  const topY = Math.min(roomHeight - 0.05, farCenterY + farHalfH);
  const botY = Math.max(0.03, farCenterY - farHalfH);

  const apex = new THREE.Vector3(originX, originY, originZ);
  const tl = new THREE.Vector3(-farHalfW, topY, farZ);
  const tr = new THREE.Vector3(farHalfW, topY, farZ);
  const br = new THREE.Vector3(farHalfW, botY, farZ);
  const bl = new THREE.Vector3(-farHalfW, botY, farZ);

  // 4 side planes + far viewing plane
  const positions = new Float32Array([
    // Left plane
    apex.x, apex.y, apex.z, bl.x, bl.y, bl.z, tl.x, tl.y, tl.z,
    // Right plane
    apex.x, apex.y, apex.z, tr.x, tr.y, tr.z, br.x, br.y, br.z,
    // Top plane
    apex.x, apex.y, apex.z, tl.x, tl.y, tl.z, tr.x, tr.y, tr.z,
    // Bottom plane
    apex.x, apex.y, apex.z, br.x, br.y, br.z, bl.x, bl.y, bl.z,
  ]);
  const frustumGeo = new THREE.BufferGeometry();
  frustumGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  frustumGeo.computeVertexNormals();

  const frustumMat = new THREE.MeshBasicMaterial({
    color: fillColorHex,
    transparent: true,
    opacity: fillOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(frustumGeo, frustumMat));

  // Crisp optical ray wireframe edges
  const rayPts = [
    apex, tl,
    apex, tr,
    apex, br,
    apex, bl,
    tl, tr,
    tr, br,
    br, bl,
    bl, tl,
  ];
  const rayGeo = new THREE.BufferGeometry().setFromPoints(rayPts);
  const rayMat = new THREE.LineBasicMaterial({
    color: edgeColorHex,
    transparent: true,
    opacity: edgeOpacity,
  });
  group.add(new THREE.LineSegments(rayGeo, rayMat));

  // Subtle floor projection wedge so seated coverage is instantly legible from isometric & top views
  const floorShape = new THREE.Shape();
  floorShape.moveTo(0, 0);
  floorShape.lineTo(-farHalfW, reachM);
  floorShape.lineTo(farHalfW, reachM);
  floorShape.closePath();
  const floorGeo = new THREE.ShapeGeometry(floorShape);
  floorGeo.rotateX(Math.PI / 2);
  const floorMesh = new THREE.Mesh(
    floorGeo,
    new THREE.MeshBasicMaterial({
      color: fillColorHex,
      transparent: true,
      opacity: fillOpacity * 1.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  floorMesh.position.set(originX, 0.022, originZ);
  group.add(floorMesh);

  return group;
}

function getCameraPresetVectors(
  preset: CameraPresetKey,
  state: RoomDesignerState,
  report: RoomEngineeringReport
): { pos: [number, number, number]; target: [number, number, number]; fov: number } {
  const endpoint = ROOM_ENDPOINTS.find((e) => e.slug === state.endpointSlug) || ROOM_ENDPOINTS[3];
  const halfLen = state.roomLengthM / 2;
  const centerZ = state.tableOffsetFromWallM + state.tableLengthM * 0.42;

  switch (preset) {
    case 'top':
      return {
        pos: [0, Math.max(8.5, state.roomLengthM * 1.15), centerZ + 0.05],
        target: [0, 0.2, centerZ],
        fov: 45,
      };
    case 'front': {
      // True-Lens Camera POV matched to the selected hardware's real vertical FOV & mounting height!
      const trueVfov = Math.max(38, Math.min(72, endpoint.vfovDeg));
      const lookZ = state.tableOffsetFromWallM + state.tableLengthM * 0.72;
      const tiltRad = THREE.MathUtils.degToRad(report.cameraTiltDeg);
      const lookY = Math.max(0.75, report.cameraMountY + Math.tan(tiltRad) * Math.max(1.5, lookZ - 0.22));
      return {
        pos: [0, report.cameraMountY, 0.24],
        target: [0, lookY, lookZ],
        fov: trueVfov,
      };
    }
    case 'seat':
      return {
        pos: [0, 1.22, Math.min(state.roomLengthM - 0.35, state.tableOffsetFromWallM + state.tableLengthM + 0.45)],
        target: [0, report.displayCenterY, 0.1],
        fov: 48,
      };
    case 'iso':
    default:
      return {
        pos: [
          state.roomWidthM * 0.72,
          Math.max(4.4, state.ceilingHeightM * 1.45),
          state.roomLengthM * 0.92 + 1.8,
        ],
        target: [0, 0.95, halfLen * 0.85],
        fov: 45,
      };
  }
}

export const ConferenceRoom3DCanvas = React.forwardRef<ConferenceRoom3DHandle, ConferenceRoom3DCanvasProps>(
  function ConferenceRoom3DCanvas(
    { state, report, overlays, theme, cameraPreset, presetNonce, onWebglFallback },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);

    const sceneCtxRef = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      hemiLight: THREE.HemisphereLight;
      keyLight: THREE.DirectionalLight;
      fillLight: THREE.DirectionalLight;
      rimLight: THREE.DirectionalLight;
      dynamicRoot: THREE.Group;
      maxAniso: number;
      isSoftwareGl: boolean;
      transitionActive: boolean;
      requestRender: () => void;
    } | null>(null);

    const stateRef = useRef(state);
    const reportRef = useRef(report);
    stateRef.current = state;
    reportRef.current = report;

    useImperativeHandle(ref, () => ({
      setCameraPreset: (preset: CameraPresetKey) => {
        const ctx = sceneCtxRef.current;
        if (!ctx) return;
        const { pos, target, fov } = getCameraPresetVectors(preset, stateRef.current, reportRef.current);
        _targetPos.set(pos[0], pos[1], pos[2]);
        _targetLook.set(target[0], target[1], target[2]);
        _targetFov = fov;
        ctx.transitionActive = true;
        ctx.requestRender();
      },
      captureSnapshot: () => {
        const ctx = sceneCtxRef.current;
        if (!ctx) return null;
        try {
          ctx.renderer.render(ctx.scene, ctx.camera);
          return ctx.renderer.domElement.toDataURL('image/jpeg', 0.9);
        } catch {
          return null;
        }
      },
    }));

    // Initialize WebGL Scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
      } catch {
        setWebglUnavailable(true);
        onWebglFallback?.();
        return;
      }

      const initTheme = THEME_PALETTES[theme];

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = initTheme.exposure;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || 800, container.clientHeight || 560);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(initTheme.bgHex);
      scene.fog = new THREE.Fog(initTheme.bgHex, initTheme.fogNear, initTheme.fogFar);

      // PMREM RoomEnvironment on all devices so metals, anodized hardware, and glass read accurately
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      const initVec = getCameraPresetVectors(cameraPreset, stateRef.current, reportRef.current);
      const camera = new THREE.PerspectiveCamera(
        initVec.fov,
        (container.clientWidth || 800) / Math.max(container.clientHeight || 560, 1),
        0.1,
        120
      );
      camera.position.set(...initVec.pos);
      _targetFov = initVec.fov;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...initVec.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.maxPolarAngle = Math.PI / 2 - 0.02;
      controls.minDistance = 1.2;
      controls.maxDistance = 28;
      controls.update();

      // Architectural 4-light rig (Hemisphere + Shadow Key + Cool Fill + Accent Rim)
      const hemiLight = new THREE.HemisphereLight(
        initTheme.hemiSky,
        initTheme.hemiGround,
        initTheme.hemiIntensity
      );
      hemiLight.position.set(0, 12, 0);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(initTheme.keyColor, initTheme.keyIntensity);
      keyLight.position.set(initTheme.keyPos[0], initTheme.keyPos[1], initTheme.keyPos[2]);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 34;
        keyLight.shadow.camera.left = -11;
        keyLight.shadow.camera.right = 11;
        keyLight.shadow.camera.top = 11;
        keyLight.shadow.camera.bottom = -11;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(initTheme.fillColor, initTheme.fillIntensity);
      fillLight.position.set(-6.5, 5.2, 4.5);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(initTheme.rimColor, initTheme.rimIntensity);
      rimLight.position.set(0, 4.5, -5.0);
      scene.add(rimLight);

      const dynamicRoot = new THREE.Group();
      scene.add(dynamicRoot);

      const maxAniso = renderer.capabilities.getMaxAnisotropy?.() || 1;

      let frameId = 0;
      let disposed = false;
      let renderBusy = false;
      let renderDirty = false;
      let lastTime = performance.now();

      function afterDraw(cb: () => void) {
        if (disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext | null;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      }

      function requestRender() {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;

          const now = performance.now();
          const delta = Math.min((now - lastTime) / 1000, 0.1);
          lastTime = now;

          const ctx = sceneCtxRef.current;
          let stillAnimating = false;

          if (ctx && ctx.transitionActive) {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, delta);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, delta);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, delta);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, delta);

            if (Math.abs(camera.fov - _targetFov) > 0.1) {
              camera.fov = THREE.MathUtils.damp(camera.fov, _targetFov, lambda, delta);
              camera.updateProjectionMatrix();
            }

            if (
              camera.position.distanceTo(_targetPos) < 0.02 &&
              controls.target.distanceTo(_targetLook) < 0.02 &&
              Math.abs(camera.fov - _targetFov) <= 0.15
            ) {
              camera.position.copy(_targetPos);
              controls.target.copy(_targetLook);
              camera.fov = _targetFov;
              camera.updateProjectionMatrix();
              ctx.transitionActive = false;
            } else {
              stillAnimating = true;
            }
          }

          controls.update();
          renderer.render(scene, camera);

          const finishFrame = () => {
            renderBusy = false;
            if (renderDirty || stillAnimating) {
              requestRender();
            }
          };
          if (isSoftwareGl) afterDraw(finishFrame);
          else finishFrame();
        });
      }

      controls.addEventListener('start', () => {
        if (sceneCtxRef.current) {
          sceneCtxRef.current.transitionActive = false;
        }
      });
      controls.addEventListener('change', requestRender);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglUnavailable(true);
        onWebglFallback?.();
      };
      const handleContextRestored = () => {
        setWebglUnavailable(false);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const resizeObserver = new ResizeObserver(() => {
        if (!container || disposed) return;
        const w = container.clientWidth || 800;
        const h = Math.max(container.clientHeight || 560, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      });
      resizeObserver.observe(container);

      sceneCtxRef.current = {
        renderer,
        scene,
        camera,
        controls,
        hemiLight,
        keyLight,
        fillLight,
        rimLight,
        dynamicRoot,
        maxAniso,
        isSoftwareGl,
        transitionActive: false,
        requestRender,
      };

      requestRender();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.dispose();
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        envTex.dispose();
        renderer.dispose();
        sceneCtxRef.current = null;
      };
    }, []);

    // Live Theme Lighting & Atmosphere Transition
    useEffect(() => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return;
      const p = THEME_PALETTES[theme];
      ctx.renderer.toneMappingExposure = p.exposure;
      ctx.scene.background = new THREE.Color(p.bgHex);
      ctx.scene.fog = new THREE.Fog(p.bgHex, p.fogNear, p.fogFar);
      ctx.hemiLight.color.setHex(p.hemiSky);
      ctx.hemiLight.groundColor.setHex(p.hemiGround);
      ctx.hemiLight.intensity = p.hemiIntensity;
      ctx.keyLight.color.setHex(p.keyColor);
      ctx.keyLight.intensity = p.keyIntensity;
      ctx.keyLight.position.set(...p.keyPos);
      ctx.fillLight.color.setHex(p.fillColor);
      ctx.fillLight.intensity = p.fillIntensity;
      ctx.rimLight.color.setHex(p.rimColor);
      ctx.rimLight.intensity = p.rimIntensity;
      ctx.requestRender();
    }, [theme]);

    // Trigger smooth camera transition on preset change or endpoint change while in Camera POV
    useEffect(() => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return;
      const { pos, target, fov } = getCameraPresetVectors(cameraPreset, state, report);
      _targetPos.set(pos[0], pos[1], pos[2]);
      _targetLook.set(target[0], target[1], target[2]);
      _targetFov = fov;
      ctx.transitionActive = true;
      ctx.requestRender();
    }, [cameraPreset, presetNonce, state.endpointSlug]);

    // Rebuild procedural conference room geometry whenever configuration, theme, camera preset, or overlays change
    useEffect(() => {
      const ctx = sceneCtxRef.current;
      if (!ctx) return;
      const { dynamicRoot, maxAniso, isSoftwareGl, requestRender } = ctx;

      // Strictly dispose previous geometries, materials & textures
      dynamicRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.LineSegments).isLineSegments) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            std.bumpMap?.dispose();
            std.roughnessMap?.dispose();
            m.dispose();
          });
        }
      });
      dynamicRoot.clear();

      const palette = THEME_PALETTES[theme];
      const endpoint = ROOM_ENDPOINTS.find((e) => e.slug === state.endpointSlug) || ROOM_ENDPOINTS[3];
      const W = state.roomWidthM;
      const L = state.roomLengthM;
      const H = state.ceilingHeightM;
      const hw = W / 2;

      // 1. Floor Carpet & Architectural Plinth
      const carpetTex = createCarpetFloorTexture(W, L, palette, maxAniso);
      const floorMat = new THREE.MeshStandardMaterial({
        map: carpetTex,
        roughness: 0.9,
        metalness: 0.02,
      });
      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.08, L + 0.3), floorMat);
      floorMesh.position.set(0, -0.04, L / 2);
      floorMesh.receiveShadow = true;
      dynamicRoot.add(floorMesh);

      const plinthMat = new THREE.MeshStandardMaterial({ color: palette.plinthHex, roughness: 0.72, metalness: 0.1 });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.46, 0.06, L + 0.46), plinthMat);
      plinth.position.set(0, -0.09, L / 2);
      dynamicRoot.add(plinth);

      // 2. Architectural Walls + Baseboard Skirting
      const frontWallColor =
        state.wallStyle === 'slatted-wood' ? palette.frontWallSlatBackHex : palette.frontWallHex;
      const wallMat = new THREE.MeshStandardMaterial({
        color: frontWallColor,
        roughness: 0.78,
        metalness: 0.04,
      });
      const sideWallMat = new THREE.MeshStandardMaterial({
        color: palette.sideWallHex,
        roughness: 0.82,
        metalness: 0.02,
      });
      const skirtingMat = new THREE.MeshStandardMaterial({
        color: theme === 'broadcast' ? 0x0b1120 : 0x334155,
        roughness: 0.42,
        metalness: 0.35,
      });

      const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.24, H, 0.14), wallMat);
      frontWall.position.set(0, H / 2, -0.07);
      frontWall.receiveShadow = true;
      dynamicRoot.add(frontWall);

      // Architectural Acoustic Wood Slats on front wall
      if (state.wallStyle === 'slatted-wood') {
        const slatMat = new THREE.MeshStandardMaterial({
          color: palette.slatWoodHex,
          roughness: 0.52,
          metalness: 0.05,
        });
        const slatCount = Math.min(34, Math.floor(W / 0.18));
        const slatGeo = new THREE.BoxGeometry(0.032, H - 0.12, 0.026);
        const instSlats = new THREE.InstancedMesh(slatGeo, slatMat, slatCount);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < slatCount; i++) {
          const sx = -hw + 0.16 + (i / Math.max(slatCount - 1, 1)) * (W - 0.32);
          dummy.position.set(sx, H / 2, 0.014);
          dummy.updateMatrix();
          instSlats.setMatrixAt(i, dummy.matrix);
        }
        instSlats.computeBoundingSphere();
        dynamicRoot.add(instSlats);
      }

      // Left structural wall + baseboard skirting
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, L), sideWallMat);
      leftWall.position.set(-hw - 0.06, H / 2, L / 2);
      leftWall.receiveShadow = true;
      dynamicRoot.add(leftWall);

      const leftSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, L), skirtingMat);
      leftSkirt.position.set(-hw + 0.012, 0.05, L / 2);
      const frontSkirt = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.025), skirtingMat);
      frontSkirt.position.set(0, 0.05, 0.012);
      dynamicRoot.add(leftSkirt, frontSkirt);

      // NRC 0.85 Acoustic Wall Panels on left wall (framed felt baffles)
      if (state.includeAcousticPanels) {
        const feltMat = new THREE.MeshStandardMaterial({
          color: theme === 'broadcast' ? 0x293548 : 0x475569,
          roughness: 0.94,
          metalness: 0,
        });
        const frameTrimMat = new THREE.MeshStandardMaterial({ color: palette.slatWoodHex, roughness: 0.5, metalness: 0.08 });
        const panelCount = Math.min(6, Math.max(2, Math.floor((L - 1.6) / 1.05)));
        for (let i = 0; i < panelCount; i++) {
          const pz = 1.2 + i * 1.08;
          const backing = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.42, 0.78), frameTrimMat);
          backing.position.set(-hw + 0.018, 1.56, pz);
          const felt = new THREE.Mesh(new THREE.BoxGeometry(0.044, 1.32, 0.7), feltMat);
          felt.position.set(-hw + 0.022, 1.56, pz);
          dynamicRoot.add(backing, felt);
        }
      }

      // Entrance door on back-left wall for realistic human scale
      const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 });
      const doorLeafMat = new THREE.MeshStandardMaterial({
        color: theme === 'broadcast' ? 0x3b2c20 : 0xc8a477,
        roughness: 0.5,
        metalness: 0.05,
      });
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.88 });
      const doorZ = Math.max(1.2, L - 0.85);
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.2, 0.98), doorFrameMat);
      doorFrame.position.set(-hw + 0.02, 1.1, doorZ);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.068, 2.12, 0.88), doorLeafMat);
      doorLeaf.position.set(-hw + 0.026, 1.06, doorZ);
      const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.14), chromeMat);
      doorHandle.position.set(-hw + 0.075, 1.02, doorZ - 0.32);
      dynamicRoot.add(doorFrame, doorLeaf, doorHandle);

      // Right glazed architectural glass partition + frosted executive privacy band + top transom
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, L), sideWallMat);
      lowWall.position.set(hw + 0.05, 0.18, L / 2);
      dynamicRoot.add(lowWall);

      const glassH = Math.min(H - 0.36, 2.3);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: palette.glassTint,
        roughness: 0.06,
        metalness: 0.05,
        transparent: true,
        opacity: isSoftwareGl ? palette.glassOpacity + 0.06 : palette.glassOpacity,
        depthWrite: false,
      });
      const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.028, glassH, L - 0.16), glassMat);
      glassPane.position.set(hw + 0.05, 0.36 + glassH / 2, L / 2);
      dynamicRoot.add(glassPane);

      // Subtle frosted privacy band across mid-height of glass partition
      const frostMat = new THREE.MeshBasicMaterial({
        color: theme === 'broadcast' ? 0x64748b : 0xffffff,
        transparent: true,
        opacity: theme === 'broadcast' ? 0.1 : 0.24,
        depthWrite: false,
      });
      const frostBand = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.56, L - 0.24), frostMat);
      frostBand.position.set(hw + 0.05, 1.24, L / 2);
      dynamicRoot.add(frostBand);

      // Mullions + top aluminum transom beam
      const topTransom = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, L), doorFrameMat);
      topTransom.position.set(hw + 0.05, 0.36 + glassH, L / 2);
      dynamicRoot.add(topTransom);

      const mullionCount = Math.max(3, Math.floor(L / 1.5));
      for (let i = 0; i <= mullionCount; i++) {
        const mz = 0.08 + (i / mullionCount) * (L - 0.16);
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, glassH, 0.048), doorFrameMat);
        mullion.position.set(hw + 0.05, 0.36 + glassH / 2, mz);
        dynamicRoot.add(mullion);
      }

      // 2B. Architectural Ceiling Soffit & Recessed Linear LED Troffers
      // Auto-rendered in immersive Eye-Level / Camera POV views or when Show Ceiling is toggled on
      const renderCeiling = overlays.showCeiling || cameraPreset === 'front' || cameraPreset === 'seat';
      if (renderCeiling) {
        const ceilMat = new THREE.MeshStandardMaterial({
          color: palette.ceilingHex,
          roughness: 0.85,
          metalness: 0.04,
        });
        const ceilSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.26, 0.08, L + 0.26), ceilMat);
        ceilSlab.position.set(0, H + 0.04, L / 2);
        dynamicRoot.add(ceilSlab);

        // Recessed perimeter cove & twin linear architectural LED fixtures
        const trofferMat = new THREE.MeshBasicMaterial({ color: palette.trofferGlowHex });
        const fixtureLen = Math.max(1.8, L - 1.6);
        [-W * 0.26, W * 0.26].forEach((tx) => {
          const housing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, fixtureLen), doorFrameMat);
          housing.position.set(tx, H - 0.015, L / 2);
          const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, fixtureLen - 0.06), trofferMat);
          diffuser.position.set(tx, H - 0.03, L / 2);
          dynamicRoot.add(housing, diffuser);
        });

        // Subtle rear wall when viewing from Camera POV so the room feels enclosed
        if (cameraPreset === 'front') {
          const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.24, H, 0.12), sideWallMat);
          backWall.position.set(0, H / 2, L + 0.06);
          dynamicRoot.add(backWall);
        }
      }

      // 3. Display Wall (Single / Dual 4K Commercial Display OR 500x500mm SMD LED Video Wall)
      const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.68 });

      if (state.displayMode === 'smd-wall') {
        const smdTex = createMeetingScreenTexture(
          'smd',
          endpoint.name,
          report.smdStats.cols,
          report.smdStats.rows,
          maxAniso
        );
        const smdFrame = new THREE.Mesh(
          new THREE.BoxGeometry(report.displayWidthM + 0.09, report.displayHeightM + 0.09, 0.09),
          bezelMat
        );
        smdFrame.position.set(0, report.displayCenterY, 0.055);
        smdFrame.castShadow = true;

        const smdFace = new THREE.Mesh(
          new THREE.PlaneGeometry(report.displayWidthM, report.displayHeightM),
          new THREE.MeshBasicMaterial({ map: smdTex })
        );
        smdFace.position.set(0, report.displayCenterY, 0.105);
        dynamicRoot.add(smdFrame, smdFace);
      } else if (state.displayMode === 'dual') {
        const singleW = (report.displayWidthM - 0.06) / 2;
        const screenH = report.displayHeightM;
        const vidTex = createMeetingScreenTexture('video', endpoint.name, undefined, undefined, maxAniso);
        const slideTex = createMeetingScreenTexture('content', endpoint.name, undefined, undefined, maxAniso);

        [-1, 1].forEach((side, idx) => {
          const sx = side * (singleW / 2 + 0.03);
          const casing = new THREE.Mesh(new THREE.BoxGeometry(singleW + 0.04, screenH + 0.04, 0.052), bezelMat);
          casing.position.set(sx, report.displayCenterY, 0.05);
          casing.castShadow = true;
          const panel = new THREE.Mesh(
            new THREE.PlaneGeometry(singleW, screenH),
            new THREE.MeshBasicMaterial({ map: idx === 0 ? vidTex : slideTex })
          );
          panel.position.set(sx, report.displayCenterY, 0.079);
          dynamicRoot.add(casing, panel);
        });
      } else {
        const vidTex = createMeetingScreenTexture('video', endpoint.name, undefined, undefined, maxAniso);
        const casing = new THREE.Mesh(
          new THREE.BoxGeometry(report.displayWidthM + 0.045, report.displayHeightM + 0.045, 0.052),
          bezelMat
        );
        casing.position.set(0, report.displayCenterY, 0.05);
        casing.castShadow = true;
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(report.displayWidthM, report.displayHeightM),
          new THREE.MeshBasicMaterial({ map: vidTex })
        );
        panel.position.set(0, report.displayCenterY, 0.079);
        dynamicRoot.add(casing, panel);

        // Horion K6A magnetic bottom dual-stylus pen tray
        if (endpoint.hardwareProfile === 'horion-k6a') {
          const penTray = new THREE.Mesh(
            new THREE.BoxGeometry(report.displayWidthM * 0.72, 0.028, 0.065),
            chromeMat
          );
          penTray.position.set(0, report.displayCenterY - report.displayHeightM / 2 - 0.03, 0.088);
          dynamicRoot.add(penTray);
          [-0.22, 0.22].forEach((px) => {
            const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 10), bezelMat);
            stylus.rotation.z = Math.PI / 2;
            stylus.position.set(px, report.displayCenterY - report.displayHeightM / 2 - 0.015, 0.105);
            dynamicRoot.add(stylus);
          });
        }
      }

      // 4. Brand-Accurate Procedural 3D OEM Conferencing Hardware Assembly
      const { mainAssembly, credenzaCodec } = buildOemEndpoint3D(endpoint, maxAniso);
      mainAssembly.position.set(0, report.cameraMountY, 0.11);
      dynamicRoot.add(mainAssembly);

      // Executive Credenza / AV Equipment Cabinet beneath display wall
      const credenzaMat = new THREE.MeshStandardMaterial({
        color: palette.credenzaHex,
        roughness: 0.46,
        metalness: 0.18,
      });
      const credenzaTopMat = new THREE.MeshStandardMaterial({
        color: theme === 'broadcast' ? 0x1e293b : 0x475569,
        roughness: 0.34,
        metalness: 0.25,
      });
      const credenzaW = Math.min(W - 0.75, Math.max(1.7, report.displayWidthM * 0.76));
      const credenzaBody = new THREE.Mesh(new THREE.BoxGeometry(credenzaW, 0.44, 0.36), credenzaMat);
      credenzaBody.position.set(0, 0.32, 0.2);
      credenzaBody.castShadow = true;
      credenzaBody.receiveShadow = true;
      const credenzaTop = new THREE.Mesh(new THREE.BoxGeometry(credenzaW + 0.03, 0.025, 0.38), credenzaTopMat);
      credenzaTop.position.set(0, 0.552, 0.2);
      dynamicRoot.add(credenzaBody, credenzaTop);

      // Credenza steel legs + cabinet seam lines
      [-credenzaW / 2 + 0.12, credenzaW / 2 - 0.12].forEach((lx) => {
        [0.08, 0.32].forEach((lz) => {
          const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), chromeMat);
          cLeg.position.set(lx, 0.05, lz);
          dynamicRoot.add(cLeg);
        });
      });

      // Place separate modular Codec EQ / Codec Plus / Poly G7500 / Group 500 unit neatly on credenza top
      if (credenzaCodec) {
        credenzaCodec.position.set(0, 0.59, 0.22);
        dynamicRoot.add(credenzaCodec);
      }

      // 5. Conference Table(s) + Bases + Subtle Executive Boardroom Props
      const finish = FINISH_PALETTE[state.tableFinish];
      const woodTex = createWoodTexture(finish.grainLight, finish.grainDark, maxAniso);
      const tableMat = new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: finish.roughness,
        metalness: 0.06,
      });
      const legSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.84 });

      const tStart = state.tableOffsetFromWallM;
      const tMidZ = tStart + state.tableLengthM / 2;

      if (state.tableShape === 'classroom') {
        const rowCount = state.seats >= 18 ? 3 : state.seats >= 8 ? 2 : 1;
        const rowSpacing = Math.max(1.25, state.tableLengthM / Math.max(rowCount, 1));
        const deskW = Math.max(1.8, state.tableWidthM - 0.3);
        for (let r = 0; r < rowCount; r++) {
          const rz = tStart + r * rowSpacing + 0.15;
          const deskTop = new THREE.Mesh(new THREE.BoxGeometry(deskW, 0.045, 0.62), tableMat);
          deskTop.position.set(0, 0.74, rz);
          deskTop.castShadow = true;
          deskTop.receiveShadow = true;
          dynamicRoot.add(deskTop);
          [-deskW / 2 + 0.15, deskW / 2 - 0.15].forEach((lx) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.45), legSteelMat);
            leg.position.set(lx, 0.36, rz);
            leg.castShadow = true;
            dynamicRoot.add(leg);
          });
        }
      } else {
        const tableGeo = buildTableGeometry(state.tableShape, state.tableWidthM, state.tableLengthM);
        const tableTop = new THREE.Mesh(tableGeo, tableMat);
        tableTop.position.set(0, 0.76, tMidZ);
        tableTop.castShadow = true;
        tableTop.receiveShadow = true;
        dynamicRoot.add(tableTop);

        const pedestalPositions: [number, number][] =
          state.tableShape === 'u-shape'
            ? [
                [-state.tableWidthM * 0.37, tStart + 0.65],
                [state.tableWidthM * 0.37, tStart + 0.65],
                [-state.tableWidthM * 0.37, tStart + state.tableLengthM - 0.7],
                [state.tableWidthM * 0.37, tStart + state.tableLengthM - 0.7],
                [0, tStart + state.tableLengthM - 0.45],
              ]
            : state.tableLengthM > 3.2
            ? [
                [0, tStart + state.tableLengthM * 0.24],
                [0, tStart + state.tableLengthM * 0.76],
              ]
            : [[0, tMidZ]];

        pedestalPositions.forEach(([px, pz]) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.71, 18), legSteelMat);
          col.position.set(px, 0.355, pz);
          col.castShadow = true;
          const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.032, 22), legSteelMat);
          baseFoot.position.set(px, 0.016, pz);
          dynamicRoot.add(col, baseFoot);
        });

        // Brushed aluminum power/HDMI tabletop cubby + subtle executive laptop & notepad props
        if (state.tableShape !== 'u-shape') {
          const cubby = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.44), chromeMat);
          cubby.position.set(0, 0.768, tMidZ);
          dynamicRoot.add(cubby);

          if (state.tableLengthM >= 2.0 && state.tableWidthM >= 1.1) {
            const laptopMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
            const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.08 });
            const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.31), laptopMat);
            laptop.position.set(-state.tableWidthM * 0.3, 0.774, tStart + state.tableLengthM * 0.34);
            laptop.rotation.y = 0.08;
            const notepad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.25), padMat);
            notepad.position.set(state.tableWidthM * 0.3, 0.772, tStart + state.tableLengthM * 0.66);
            notepad.rotation.y = -0.1;
            dynamicRoot.add(laptop, notepad);
          }
        }
      }

      // Brand-Accurate Tabletop Touch Controller (Poly TC10 / Cisco Room Navigator / Logitech Tap IP)
      if (state.includeTouchController || endpoint.includesTouchController) {
        const ctrlProfile = endpoint.controllerProfile === 'none' ? 'poly-tc10' : endpoint.controllerProfile;
        const tcGroup = buildOemTouchController3D(ctrlProfile, maxAniso);
        const tcZ = state.tableShape === 'u-shape' ? tStart + state.tableLengthM - 0.45 : tStart + 0.52;
        tcGroup.position.set(0.22, 0.765, tcZ);
        dynamicRoot.add(tcGroup);
      }

      // Brand-Accurate Expansion Table Mics & Dante Ceiling Beamforming Tile
      report.micNodes.forEach((mn) => {
        if (mn.type === 'table-pod') {
          const pod = buildOemMicPod3D(endpoint.micPodProfile);
          pod.position.set(mn.x, 0.765, mn.z);
          dynamicRoot.add(pod);
        } else if (mn.type === 'ceiling-array') {
          const tile = buildCeilingMicTile3D(H, mn.mountHeightM);
          tile.position.set(mn.x, mn.mountHeightM, mn.z);
          dynamicRoot.add(tile);
        }
      });

      // 6. Contoured Executive Conference Chairs + Per-Seat Optical/Acoustic Status Markers
      const seatFabMat = new THREE.MeshStandardMaterial({
        color: theme === 'broadcast' ? 0x263142 : 0x334155,
        roughness: 0.74,
        metalness: 0.05,
      });
      const meshBackMat = new THREE.MeshStandardMaterial({
        color: theme === 'broadcast' ? 0x1a2230 : 0x1e293b,
        roughness: 0.88,
        metalness: 0.08,
      });
      const chairFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.76 });

      report.seatPoints.forEach((seat) => {
        const ringHex = overlays.showSeatStatus
          ? seat.status === 'optimal'
            ? 0x10b981
            : seat.status === 'edge'
            ? 0xf59e0b
            : 0xef4444
          : undefined;

        const chair = buildErgonomicChair(seatFabMat, meshBackMat, chairFrameMat, chromeMat, ringHex);
        chair.position.set(seat.x, 0, seat.z);
        chair.rotation.y = seat.angleRad;
        dynamicRoot.add(chair);
      });

      // 7. Engineering Spatial Overlays
      // 7A. True 3D Volumetric Camera FOV Frustum (HFOV × VFOV + Dual-Lens Telephoto Frustum)
      if (overlays.showCameraFov && cameraPreset !== 'front') {
        const wideReach = Math.min(L - 0.12, endpoint.maxOpticalDistanceM);
        const wideFrustum = build3DOpticalFrustum(
          0,
          report.cameraMountY,
          report.cameraMountZ,
          endpoint.hfovDeg,
          endpoint.vfovDeg,
          report.cameraTiltDeg,
          wideReach,
          hw,
          H,
          0x00b4d8,
          theme === 'broadcast' ? 0x38bdf8 : 0x0284c7,
          theme === 'broadcast' ? 0.11 : 0.08,
          0.78
        );
        dynamicRoot.add(wideFrustum);

        // Dual-lens / Quad-camera nested Telephoto High-Detail Frustum
        if (endpoint.dualLens && endpoint.teleHfovDeg && endpoint.teleVfovDeg) {
          const teleFrustum = build3DOpticalFrustum(
            0,
            report.cameraMountY,
            report.cameraMountZ,
            endpoint.teleHfovDeg,
            endpoint.teleVfovDeg,
            report.cameraTiltDeg,
            wideReach,
            hw,
            H,
            0x6366f1,
            theme === 'broadcast' ? 0x818cf8 : 0x4f46e5,
            theme === 'broadcast' ? 0.1 : 0.075,
            0.72
          );
          dynamicRoot.add(teleFrustum);
        }
      }

      // 7B. Calibrated Multi-Zone dB Microphone Gain Contours (Optimal >= 18dB + Usable 12-18dB)
      if (overlays.showMicZones) {
        report.micNodes.forEach((mn) => {
          const isBar = mn.type === 'bar';
          const isCeiling = mn.type === 'ceiling-array';
          const sectorRad = THREE.MathUtils.degToRad(Math.min(360, mn.beamSectorDeg));
          const startAng = isBar && mn.beamSectorDeg < 350 ? -sectorRad / 2 : 0;
          const thetaLen = isBar && mn.beamSectorDeg < 350 ? sectorRad : Math.PI * 2;

          // Extended AGC Usable Contour (12-18 dB SNR — Amber-Teal)
          const extGeo = new THREE.CircleGeometry(mn.extendedRadiusM, 44, startAng, thetaLen);
          extGeo.rotateX(-Math.PI / 2);
          if (isBar && mn.beamSectorDeg < 350) extGeo.rotateY(-Math.PI / 2);
          const extMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: theme === 'broadcast' ? 0.11 : 0.08,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const extDisc = new THREE.Mesh(extGeo, extMat);
          extDisc.position.set(mn.x, 0.802, mn.z);
          dynamicRoot.add(extDisc);

          // Extended outer arc line
          const extRingGeo = new THREE.RingGeometry(
            Math.max(0.1, mn.extendedRadiusM - 0.03),
            mn.extendedRadiusM,
            48,
            1,
            startAng,
            thetaLen
          );
          extRingGeo.rotateX(-Math.PI / 2);
          if (isBar && mn.beamSectorDeg < 350) extRingGeo.rotateY(-Math.PI / 2);
          const extRing = new THREE.Mesh(
            extRingGeo,
            new THREE.MeshBasicMaterial({
              color: 0xd97706,
              transparent: true,
              opacity: 0.55,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          extRing.position.set(mn.x, 0.805, mn.z);
          dynamicRoot.add(extRing);

          // Optimal Direct-Voice Contour (>= 18 dB SNR — Emerald Green)
          const optGeo = new THREE.CircleGeometry(mn.optimalRadiusM, 44, startAng, thetaLen);
          optGeo.rotateX(-Math.PI / 2);
          if (isBar && mn.beamSectorDeg < 350) optGeo.rotateY(-Math.PI / 2);
          const optMat = new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: theme === 'broadcast' ? 0.16 : 0.11,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const optDisc = new THREE.Mesh(optGeo, optMat);
          optDisc.position.set(mn.x, 0.808, mn.z);
          dynamicRoot.add(optDisc);

          const optRingGeo = new THREE.RingGeometry(
            Math.max(0.1, mn.optimalRadiusM - 0.032),
            mn.optimalRadiusM,
            48,
            1,
            startAng,
            thetaLen
          );
          optRingGeo.rotateX(-Math.PI / 2);
          if (isBar && mn.beamSectorDeg < 350) optRingGeo.rotateY(-Math.PI / 2);
          const optRing = new THREE.Mesh(
            optRingGeo,
            new THREE.MeshBasicMaterial({
              color: 0x059669,
              transparent: true,
              opacity: 0.72,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          optRing.position.set(mn.x, 0.812, mn.z);
          dynamicRoot.add(optRing);

          // Downward conical beamforming rays from ceiling array down to seated head height
          if (isCeiling) {
            const coneGeo = new THREE.ConeGeometry(mn.optimalRadiusM * 0.72, mn.mountHeightM - 0.82, 24, 1, true);
            const coneMat = new THREE.MeshBasicMaterial({
              color: 0x10b981,
              transparent: true,
              opacity: 0.075,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            const cone = new THREE.Mesh(coneGeo, coneMat);
            cone.position.set(mn.x, (mn.mountHeightM + 0.82) / 2, mn.z);
            dynamicRoot.add(cone);
          }
        });
      }

      // 7C. Loudspeaker SPL Dispersion Wave Isobars (78 dB / 72 dB / 68 dB SPL contours)
      if (overlays.showSpeakerSpl) {
        const spkSectorRad = THREE.MathUtils.degToRad(endpoint.speakerDispersionDeg);
        const splTargets = [
          { db: 78, color: 0xa855f7, opacity: 0.65 },
          { db: 72, color: 0x8b5cf6, opacity: 0.5 },
          { db: 68, color: 0x6366f1, opacity: 0.35 },
        ];
        splTargets.forEach(({ db, color, opacity }) => {
          const distM = Math.pow(10, (endpoint.speakerSplAt1mDb - db) / 20);
          if (distM > 0.7 && distM <= L - 0.1) {
            const waveGeo = new THREE.RingGeometry(
              distM - 0.04,
              distM,
              44,
              1,
              -spkSectorRad / 2,
              spkSectorRad
            );
            waveGeo.rotateX(-Math.PI / 2);
            waveGeo.rotateY(-Math.PI / 2);
            const waveMat = new THREE.MeshBasicMaterial({
              color,
              transparent: true,
              opacity,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            const wave = new THREE.Mesh(waveGeo, waveMat);
            wave.position.set(0, 1.15, report.cameraMountZ);
            dynamicRoot.add(wave);
          }
        });
      }

      // 7D. AVIXA Display Viewing Zone (4/6/8 Rule Corridor)
      if (overlays.showViewingZone) {
        const minD = report.minViewingDistM;
        const maxD = Math.min(L - 0.15, report.maxViewingDistM);
        if (maxD > minD) {
          const arcGeo = new THREE.RingGeometry(minD, maxD, 48, 1, -Math.PI * 0.35, Math.PI * 0.7);
          arcGeo.rotateX(-Math.PI / 2);
          arcGeo.rotateY(-Math.PI / 2);
          const arcMat = new THREE.MeshBasicMaterial({
            color: 0x6366f1,
            transparent: true,
            opacity: theme === 'broadcast' ? 0.12 : 0.08,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const arcMesh = new THREE.Mesh(arcGeo, arcMat);
          arcMesh.position.set(0, 0.014, 0.1);
          dynamicRoot.add(arcMesh);
        }
      }

      requestRender();
    }, [state, report, overlays, theme, cameraPreset]);

    if (webglUnavailable) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-[#1A2B4C] p-6 text-center">
          <p className="font-bold text-base mb-1">3D WebGL Context Unavailable</p>
          <p className="text-xs text-slate-600 max-w-md">
            Switch to the 2D CAD Floorplan mode above to inspect exact dimensions, camera FOV frustums, RT60 acoustics, and dB microphone contours.
          </p>
        </div>
      );
    }

    return <div ref={mountRef} className="w-full h-full select-none cursor-grab active:cursor-grabbing" />;
  }
);
