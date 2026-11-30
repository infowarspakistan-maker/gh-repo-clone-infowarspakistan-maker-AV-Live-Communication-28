import * as THREE from 'three';
import {
  OemControllerProfile,
  OemMicPodProfile,
  RoomEndpointDevice,
} from './room-designer-catalog';

/**
 * Generates a fine procedural acoustic fabric grille texture (HP Poly / Cisco / Logitech weave)
 */
function createAcousticFabricTexture(baseHex: string, weaveHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = weaveHex;
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 256; x += 4) {
        if (((x + y) / 4) % 2 === 0) {
          ctx.globalAlpha = 0.28;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Creates a rounded-pill / racetrack extruded housing scaled to true OEM millimeter dimensions
 */
function createRoundedChassisGeometry(widthM: number, heightM: number, depthM: number, cornerRadius?: number): THREE.BufferGeometry {
  const hw = widthM / 2;
  const hh = heightM / 2;
  const r = Math.min(cornerRadius ?? heightM * 0.44, hw * 0.48, hh * 0.96);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(hw, hh - r);
  shape.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-hw + r, hh);
  shape.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-hw, -hh + r);
  shape.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depthM - 0.012),
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 16,
  });
  extrude.center();
  return extrude;
}

function buildOpticalLens(radius: number, depth: number, ringMat: THREE.Material, glassMat: THREE.Material, irisMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.24, depth, 20), ringMat);
  bezel.rotation.x = Math.PI / 2;

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth + 0.003, 20), glassMat);
  glass.rotation.x = Math.PI / 2;

  const glint = new THREE.Mesh(new THREE.RingGeometry(radius * 0.42, radius * 0.58, 20), irisMat);
  glint.position.z = depth / 2 + 0.0025;

  g.add(bezel, glass, glint);
  return g;
}

/**
 * Builds a brand-accurate multi-part 3D hardware assembly scaled to OEM datasheet dimensions.
 * Returns { mainBar, credenzaCodec? } so modular codecs (Cisco EQ/Plus, Poly G7500/Group 500)
 * render their separate rack/credenza hardware unit neatly below the display.
 */
export function buildOemEndpoint3D(
  endpoint: RoomEndpointDevice,
  maxAniso: number
): { mainAssembly: THREE.Group; credenzaCodec?: THREE.Group } {
  const group = new THREE.Group();
  const W = endpoint.chassisWidthM;
  const H = endpoint.chassisHeightM;
  const D = endpoint.chassisDepthM;

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.72 });
  const brushedAlum = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.84 });
  const polyIceShell = new THREE.MeshStandardMaterial({ color: 0xe9edf2, roughness: 0.42, metalness: 0.08 });
  const ciscoSilver = new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.34, metalness: 0.62 });
  const graphiteBody = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.45, metalness: 0.28 });
  const lensGlass = new THREE.MeshStandardMaterial({ color: 0x030712, roughness: 0.05, metalness: 0.94 });
  const lensIris = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
  const ledCyan = new THREE.MeshBasicMaterial({ color: 0x00b4d8 });
  const ledWhite = new THREE.MeshBasicMaterial({ color: 0xe2f8ff });

  const profile = endpoint.hardwareProfile;

  // 1. HP Poly Studio X32 / X52 / X72 (Signature ice-white pill chassis + heather fabric + dark optic bridge)
  if (profile === 'poly-x32' || profile === 'poly-x52' || profile === 'poly-x72') {
    const isDual = profile === 'poly-x72';
    const fabricTex = createAcousticFabricTexture('#b8c0ca', '#8a94a2', maxAniso);
    const fabricMat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.88, metalness: 0.02 });

    const shell = new THREE.Mesh(createRoundedChassisGeometry(W, H, D, H * 0.46), polyIceShell);
    shell.castShadow = true;
    group.add(shell);

    // Front acoustic cloth grille recessed into pill shell
    const grille = new THREE.Mesh(
      createRoundedChassisGeometry(W - 0.026, H - 0.022, 0.012, (H - 0.022) * 0.44),
      fabricMat
    );
    grille.position.z = D / 2 - 0.002;
    group.add(grille);

    // Center obsidian optics island
    const islandW = isDual ? 0.19 : 0.115;
    const island = new THREE.Mesh(
      createRoundedChassisGeometry(islandW, H - 0.028, 0.016, 0.018),
      darkMetal
    );
    island.position.set(0, 0, D / 2 + 0.002);
    group.add(island);

    if (isDual) {
      // Poly X72 dual 20MP wide + telephoto asymmetric lenses + electronic privacy shutters
      const wideLens = buildOpticalLens(0.022, 0.014, brushedAlum, lensGlass, lensIris);
      wideLens.position.set(-0.044, 0.004, D / 2 + 0.008);
      const teleLens = buildOpticalLens(0.025, 0.016, brushedAlum, lensGlass, lensIris);
      teleLens.position.set(0.044, 0.004, D / 2 + 0.009);
      const centerSensor = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.006), brushedAlum);
      centerSensor.position.set(0, 0.004, D / 2 + 0.009);
      group.add(wideLens, teleLens, centerSensor);
    } else {
      const mainLens = buildOpticalLens(0.021, 0.014, brushedAlum, lensGlass, lensIris);
      mainLens.position.set(0, 0.003, D / 2 + 0.008);
      group.add(mainLens);
    }

    // Subtle Poly status light bar beneath optics
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(islandW * 0.65, 0.005, 0.006), ledCyan);
    ledBar.position.set(0, -H / 2 + 0.014, D / 2 + 0.009);
    group.add(ledBar);

    return { mainAssembly: group };
  }

  // 2. HP Poly Studio USB (Sleek matte black pill bar + silver optics ring)
  if (profile === 'poly-usb') {
    const fabricTex = createAcousticFabricTexture('#1f242c', '#363f4c', maxAniso);
    const fabricMat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.86, metalness: 0.04 });

    const shell = new THREE.Mesh(createRoundedChassisGeometry(W, H, D, H * 0.45), graphiteBody);
    shell.castShadow = true;
    const grille = new THREE.Mesh(createRoundedChassisGeometry(W - 0.024, H - 0.02, 0.01, (H - 0.02) * 0.45), fabricMat);
    grille.position.z = D / 2 - 0.001;
    const lens = buildOpticalLens(0.02, 0.015, brushedAlum, lensGlass, lensIris);
    lens.position.set(0, 0.003, D / 2 + 0.006);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.0045, 0.005), ledWhite);
    led.position.set(0, -H / 2 + 0.016, D / 2 + 0.006);

    group.add(shell, grille, lens, led);
    return { mainAssembly: group };
  }

  // 3. Cisco Room Bar / Room Kit / Quad Camera Plus & EQ
  if (
    profile === 'cisco-room-bar' ||
    profile === 'cisco-room-kit' ||
    profile === 'cisco-quad-plus' ||
    profile === 'cisco-quad-eq'
  ) {
    const isQuad = profile === 'cisco-quad-plus' || profile === 'cisco-quad-eq';
    const fabricTex = createAcousticFabricTexture('#8e96a1', '#6b7280', maxAniso);
    const fabricMat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.86, metalness: 0.05 });

    // Signature anodized aluminum architectural outer frame
    const chassis = new THREE.Mesh(createRoundedChassisGeometry(W, H, D, 0.014), ciscoSilver);
    chassis.castShadow = true;
    group.add(chassis);

    // Lower acoustic fabric grille across full width
    const grilleH = isQuad ? H * 0.52 : H * 0.56;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(W - 0.024, grilleH, 0.012), fabricMat);
    grille.position.set(0, -H * 0.18, D / 2 - 0.001);
    group.add(grille);

    // Upper full-width obsidian glass camera visor
    const visorH = isQuad ? H * 0.34 : H * 0.32;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.024, visorH, 0.014), darkMetal);
    visor.position.set(0, H * 0.26, D / 2);
    group.add(visor);

    if (isQuad) {
      // Iconic 4-lens Cisco Quad Camera array (1 wide + 3 telephoto optical apertures)
      const xs = [-0.14, -0.048, 0.048, 0.14];
      xs.forEach((lx, i) => {
        const lens = buildOpticalLens(i === 1 ? 0.018 : 0.015, 0.012, brushedAlum, lensGlass, lensIris);
        lens.position.set(lx, H * 0.26, D / 2 + 0.006);
        group.add(lens);
      });
    } else {
      const mainLens = buildOpticalLens(0.018, 0.012, brushedAlum, lensGlass, lensIris);
      mainLens.position.set(0, H * 0.26, D / 2 + 0.006);
      group.add(mainLens);
    }

    // Subtle horizontal Cisco status LED strip
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.004, 0.006), ledCyan);
    led.position.set(0, 0.005, D / 2 + 0.007);
    group.add(led);

    // Modular Codec EQ / Codec Plus unit placed neatly on credenza below
    if (isQuad) {
      const codecGroup = new THREE.Group();
      const codecW = profile === 'cisco-quad-eq' ? 0.44 : 0.36;
      const codecBody = new THREE.Mesh(new THREE.BoxGeometry(codecW, 0.044, 0.22), darkMetal);
      codecBody.castShadow = true;
      const codecTrim = new THREE.Mesh(new THREE.BoxGeometry(codecW - 0.01, 0.006, 0.224), ciscoSilver);
      codecTrim.position.y = 0.021;
      const codecLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.005, 0.004), ledCyan);
      codecLed.position.set(-codecW / 2 + 0.05, 0, 0.111);
      codecGroup.add(codecBody, codecTrim, codecLed);
      return { mainAssembly: group, credenzaCodec: codecGroup };
    }

    return { mainAssembly: group };
  }

  // 4. Logitech Rally Bar & Rally Bar Mini (Racetrack graphite chassis + recessed motorized PTZ dome + AI Viewfinder)
  if (profile === 'logitech-rally-bar' || profile === 'logitech-rally-mini') {
    const isFull = profile === 'logitech-rally-bar';
    const fabricTex = createAcousticFabricTexture('#2c323b', '#3f4754', maxAniso);
    const fabricMat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.9, metalness: 0.03 });

    const shell = new THREE.Mesh(createRoundedChassisGeometry(W, H, D, H * 0.44), graphiteBody);
    shell.castShadow = true;
    const face = new THREE.Mesh(createRoundedChassisGeometry(W - 0.03, H - 0.024, 0.01, (H - 0.024) * 0.44), fabricMat);
    face.position.z = D / 2 - 0.001;

    // Deep recessed circular gimbal housing
    const domeR = isFull ? H * 0.38 : H * 0.34;
    const recess = new THREE.Mesh(new THREE.CylinderGeometry(domeR * 1.15, domeR * 1.15, 0.018, 24), darkMetal);
    recess.rotation.x = Math.PI / 2;
    recess.position.set(0, 0, D / 2 + 0.001);

    // Motorized spherical PTZ camera barrel inside recess
    const ptzSphere = new THREE.Mesh(new THREE.SphereGeometry(domeR * 0.95, 20, 16), darkMetal);
    ptzSphere.position.set(0, 0, D / 2 + 0.002);

    const ptzLens = buildOpticalLens(domeR * 0.56, 0.016, brushedAlum, lensGlass, lensIris);
    ptzLens.position.set(0, 0, D / 2 + domeR * 0.72);

    // Offset secondary AI Viewfinder camera lens
    const aiViewfinder = buildOpticalLens(0.011, 0.01, brushedAlum, lensGlass, lensIris);
    aiViewfinder.position.set(domeR * 1.85, 0, D / 2 + 0.006);

    const statusDot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.005, 0.006), ledWhite);
    statusDot.position.set(0, -H / 2 + 0.014, D / 2 + 0.007);

    group.add(shell, face, recess, ptzSphere, ptzLens, aiViewfinder, statusDot);
    return { mainAssembly: group };
  }

  // 5. Polycom Group 500 & Poly G7500 (Wall shelf + articulated EagleEye IV PTZ / Studio E70 dual camera + credenza codec)
  if (profile === 'poly-group500' || profile === 'poly-g7500') {
    const isE70 = profile === 'poly-g7500';
    // Wall mount shelf
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.16), darkMetal);
    shelf.position.set(0, -0.055, -0.01);
    group.add(shelf);

    if (isE70) {
      // Poly Studio E70 dual-20MP modular camera unit on shelf
      const e70Body = new THREE.Mesh(createRoundedChassisGeometry(0.32, 0.088, 0.095, 0.02), polyIceShell);
      e70Body.castShadow = true;
      const e70Visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.012), darkMetal);
      e70Visor.position.z = 0.046;
      const lensL = buildOpticalLens(0.02, 0.014, brushedAlum, lensGlass, lensIris);
      lensL.position.set(-0.068, 0, 0.052);
      const lensR = buildOpticalLens(0.022, 0.016, brushedAlum, lensGlass, lensIris);
      lensR.position.set(0.068, 0, 0.053);
      group.add(e70Body, e70Visor, lensL, lensR);
    } else {
      // EagleEye IV 12x motorized pan-tilt PTZ camera
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.032, 20), graphiteBody);
      base.position.set(0, -0.032, 0);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.06), graphiteBody);
      yoke.position.set(0, 0.012, -0.01);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.068, 0.115), darkMetal);
      head.position.set(0, 0.036, 0.01);
      head.castShadow = true;
      const barrel = buildOpticalLens(0.026, 0.035, brushedAlum, lensGlass, lensIris);
      barrel.position.set(0, 0.036, 0.072);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.005, 0.006), ledCyan);
      led.position.set(0, -0.028, 0.075);
      group.add(base, yoke, head, barrel, led);
    }

    // Separate rack/credenza codec box
    const codecGroup = new THREE.Group();
    const codecBody = new THREE.Mesh(new THREE.BoxGeometry(W, H + 0.012, D), darkMetal);
    codecBody.castShadow = true;
    const frontAccent = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, 0.006, 0.004), brushedAlum);
    frontAccent.position.set(0, 0.01, D / 2 + 0.002);
    const codecLed = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.004), ledCyan);
    codecLed.position.set(-W / 2 + 0.04, -0.004, D / 2 + 0.002);
    codecGroup.add(codecBody, frontAccent, codecLed);
    return { mainAssembly: group, credenzaCodec: codecGroup };
  }

  // 6. Horion K6A 65" Smart Board top-integrated 48MP AI camera & 8-mic bar
  const topBar = new THREE.Mesh(createRoundedChassisGeometry(0.42, 0.046, 0.055, 0.014), darkMetal);
  const topLens = buildOpticalLens(0.016, 0.012, brushedAlum, lensGlass, lensIris);
  topLens.position.set(0, 0, 0.028);
  const micStrip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.005, 0.005), brushedAlum);
  micStrip.position.set(0, -0.013, 0.029);
  const horionLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.005), ledCyan);
  horionLed.position.set(0.055, 0, 0.029);
  group.add(topBar, topLens, micStrip, horionLed);
  return { mainAssembly: group };
}

/**
 * Procedural tabletop touch controller screen UI texture
 */
function createTouchControllerTexture(profile: OemControllerProfile, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = profile === 'cisco-navigator' ? '#06b6d4' : profile === 'logitech-tap' ? '#6366f1' : '#00b4d8';
    ctx.fillRect(14, 16, 110, 56);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(134, 16, 108, 56);
    ctx.fillRect(14, 82, 72, 60);
    ctx.fillRect(94, 82, 72, 60);
    ctx.fillRect(174, 82, 68, 60);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('JOIN', 48, 50);
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('SHARE', 166, 48);
    ctx.fillText('CAM', 36, 116);
    ctx.fillText('MIC', 118, 116);
    ctx.fillText('CALL', 193, 116);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildOemTouchController3D(profile: OemControllerProfile, maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const isPolyWhite = profile === 'poly-tc10';
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isPolyWhite ? 0xe5e9f0 : 0x1e293b,
    roughness: 0.36,
    metalness: isPolyWhite ? 0.15 : 0.6,
  });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.22, metalness: 0.5 });
  const uiTex = createTouchControllerTexture(profile, maxAniso);
  const screenMat = new THREE.MeshBasicMaterial({ map: uiTex });

  // Weighted base wedge
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.16), bodyMat);
  base.position.y = 0.011;
  base.castShadow = true;

  // Angled 10.1" tablet frame
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.014, 0.165), bezelMat);
  tablet.position.set(0, 0.056, -0.012);
  tablet.rotation.x = 0.52;
  tablet.castShadow = true;

  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.215, 0.135), screenMat);
  display.position.set(0, 0.064, -0.008);
  display.rotation.x = -Math.PI / 2 + 0.52;

  g.add(base, tablet, display);
  return g;
}

export function buildOemMicPod3D(profile: OemMicPodProfile): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: profile === 'poly-ip-mic' ? 0xdbe2ea : 0x1e2530,
    roughness: 0.42,
    metalness: 0.38,
  });
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

  if (profile === 'poly-tri-mic') {
    // Classic Polycom 3-lobe delta conference mic array
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.024, 18), bodyMat);
    hub.position.y = 0.012;
    g.add(hub);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const lobe = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.02, 0.075), grilleMat);
      lobe.position.set(Math.sin(a) * 0.044, 0.01, Math.cos(a) * 0.044);
      lobe.rotation.y = a;
      g.add(lobe);
    }
    const muteDot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 14), ledMat);
    muteDot.position.y = 0.025;
    g.add(muteDot);
    return g;
  }

  // Circular architectural tabletop mic pod (Logitech Rally / Cisco Table Mic / Poly IP Mic)
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.022, 24), bodyMat);
  puck.position.y = 0.011;
  puck.castShadow = true;
  const topCloth = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.062, 0.006, 24), grilleMat);
  topCloth.position.y = 0.024;
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0035, 8, 24), ledMat);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 0.028;

  g.add(puck, topCloth, ledRing);
  return g;
}

export function buildCeilingMicTile3D(ceilingH: number, tileY: number): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.25 });
  const perfMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82, metalness: 0.1 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.036, 0.6), frameMat);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.01, 0.54), perfMat);
  grille.position.y = -0.018;
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.005, 0.56), ledMat);
  ledStrip.position.y = -0.022;
  g.add(frame, grille, ledStrip);

  const dropLen = Math.max(0.08, ceilingH - tileY);
  const offsets: [number, number][] = [
    [-0.24, -0.24],
    [0.24, -0.24],
    [-0.24, 0.24],
    [0.24, 0.24],
  ];
  offsets.forEach(([ox, oz]) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, dropLen, 6), wireMat);
    cable.position.set(ox, dropLen / 2, oz);
    g.add(cable);
  });

  return g;
}
