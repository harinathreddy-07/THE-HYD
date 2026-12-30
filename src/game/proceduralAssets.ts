import * as THREE from 'three';
import type { VehicleKind } from './types';

export interface ProceduralTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRough: THREE.CanvasTexture;
  limePlasterMap: THREE.CanvasTexture;
  limePlasterBump: THREE.CanvasTexture;
  glassTowerMap: THREE.CanvasTexture;
  glassTowerRough: THREE.CanvasTexture;
  glassTowerEmissive: THREE.CanvasTexture;
  groundMap: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  waterNormalBump: THREE.CanvasTexture;
  woodGateMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  terracottaMap: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  headlightConeTex: THREE.CanvasTexture;
}

export interface SharedMaterials {
  limeCream: THREE.MeshStandardMaterial;
  limeWarm: THREE.MeshStandardMaterial;
  limePastel: THREE.MeshStandardMaterial;
  graniteDark: THREE.MeshStandardMaterial;
  curbStone: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  gateGreenWood: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  hedge: THREE.MeshStandardMaterial;
  glassTower: THREE.MeshPhysicalMaterial;
  water: THREE.MeshPhysicalMaterial;
  neonEmissives: THREE.MeshStandardMaterial[];
  lampBulbMat: THREE.MeshStandardMaterial;
  windowGlowMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  headlightBeamMat: THREE.MeshBasicMaterial;
  railSteel: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  foliageCluster: THREE.MeshStandardMaterial;
  palmFrond: THREE.MeshStandardMaterial;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTex(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTexturePack {
  const rand = seededRand(4219);

  // 1. High-res Cracked & Aggregate Asphalt (Albedo + Bump + Specular Roughness for wet puddles!)
  const [ac, actx] = makeCanvas(512);
  const [abc, abctx] = makeCanvas(512);
  const [arc, arctx] = makeCanvas(512);

  actx.fillStyle = '#2d3035';
  actx.fillRect(0, 0, 512, 512);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 512, 512);
  arctx.fillStyle = '#d4d4d4';
  arctx.fillRect(0, 0, 512, 512);

  // Subtle organic asphalt tonal variation patches (NO hard circular polka dots in roughness!)
  for (let i = 0; i < 90; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const r = 20 + rand() * 48;
    const dark = rand() > 0.45;
    const ag = actx.createRadialGradient(px, py, 2, px, py, r);
    ag.addColorStop(0, dark ? 'rgba(18,20,24,0.16)' : 'rgba(62,66,72,0.12)');
    ag.addColorStop(1, 'rgba(30,32,36,0.0)');
    actx.fillStyle = ag;
    actx.beginPath();
    actx.arc(px, py, r, 0, Math.PI * 2);
    actx.fill();
  }

  // Fine mineral aggregate speckle (crisp up close!)
  for (let i = 0; i < 18000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const g = 28 + Math.floor(rand() * 44);
    actx.fillStyle = `rgb(${g},${g},${g + 2})`;
    actx.fillRect(x, y, 1.5, 1.5);
    const bv = 92 + Math.floor(rand() * 88);
    abctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    abctx.fillRect(x, y, 1.5, 1.5);
    const rv = 198 + Math.floor(rand() * 42);
    arctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    arctx.fillRect(x, y, 2, 2);
  }

  // Tire wear lanes + edge gutter grime
  actx.fillStyle = 'rgba(12,13,16,0.28)';
  actx.fillRect(88, 0, 72, 512);
  actx.fillRect(352, 0, 72, 512);
  actx.fillStyle = 'rgba(14,15,17,0.42)';
  actx.fillRect(0, 0, 26, 512);
  actx.fillRect(486, 0, 26, 512);
  // Subtle rubber sheen in tire lanes
  arctx.fillStyle = 'rgba(145,145,145,0.35)';
  arctx.fillRect(88, 0, 72, 512);
  arctx.fillRect(352, 0, 72, 512);

  // Subtle hair cracks
  actx.strokeStyle = 'rgba(12,13,16,0.52)';
  actx.lineWidth = 1.2;
  abctx.strokeStyle = 'rgba(40,40,40,0.75)';
  abctx.lineWidth = 1.4;
  for (let c = 0; c < 6; c++) {
    let cx = rand() * 512;
    let cy = rand() * 512;
    actx.beginPath();
    abctx.beginPath();
    actx.moveTo(cx, cy);
    abctx.moveTo(cx, cy);
    for (let s = 0; s < 9; s++) {
      cx += (rand() - 0.5) * 32;
      cy += rand() * 26;
      actx.lineTo(cx, cy);
      abctx.lineTo(cx, cy);
    }
    actx.stroke();
    abctx.stroke();
  }

  // Crisp weathered shoulder white lines
  actx.fillStyle = 'rgba(225,224,214,0.82)';
  actx.fillRect(30, 0, 8, 512);
  actx.fillRect(474, 0, 8, 512);
  // Double amber-yellow Indian highway center lines
  actx.fillStyle = '#d9a938';
  actx.fillRect(243, 0, 8, 512);
  actx.fillRect(261, 0, 8, 512);
  // Subtle dashed lane dividers
  actx.fillStyle = 'rgba(224,224,214,0.55)';
  for (let y = 18; y < 512; y += 96) {
    actx.fillRect(136, y, 5, 42);
    actx.fillRect(371, y, 5, 42);
  }

  const asphaltMap = configureTex(new THREE.CanvasTexture(ac), true, maxAniso, 1, 1);
  const asphaltBump = configureTex(new THREE.CanvasTexture(abc), false, maxAniso, 1, 1);
  const asphaltRough = configureTex(new THREE.CanvasTexture(arc), false, maxAniso, 1, 1);

  // 2. Weathered Deccan Limestone Masonry / Plaster (coursing blocks + grime AO)
  const [lc, lctx] = makeCanvas(512);
  const [lbc, lbctx] = makeCanvas(512);
  lctx.fillStyle = '#dfd0b8';
  lctx.fillRect(0, 0, 512, 512);
  lbctx.fillStyle = '#888888';
  lbctx.fillRect(0, 0, 512, 512);

  // Subtle vertical weathering gradient
  const wGrad = lctx.createLinearGradient(0, 0, 0, 512);
  wGrad.addColorStop(0, 'rgba(90,74,56,0.16)');
  wGrad.addColorStop(0.18, 'rgba(255,248,236,0.0)');
  wGrad.addColorStop(0.84, 'rgba(95,78,56,0.06)');
  wGrad.addColorStop(1, 'rgba(65,52,38,0.28)');
  lctx.fillStyle = wGrad;
  lctx.fillRect(0, 0, 512, 512);

  // Ashlar stone joints
  for (let y = 0; y < 512; y += 64) {
    const offset = (y / 64) % 2 === 0 ? 0 : 64;
    lctx.fillStyle = 'rgba(85,68,48,0.14)';
    lctx.fillRect(0, y, 512, 2);
    lbctx.fillStyle = '#505050';
    lbctx.fillRect(0, y, 512, 3);
    for (let x = offset; x < 512; x += 128) {
      lctx.fillRect(x, y, 2, 64);
      lbctx.fillRect(x, y, 3, 64);
      const tone = Math.floor((rand() - 0.5) * 18);
      lctx.fillStyle = tone > 0 ? `rgba(255,248,232,${tone / 220})` : `rgba(82,66,48,${-tone / 200})`;
      lctx.fillRect(x + 2, y + 2, 124, 60);
    }
  }
  for (let i = 0; i < 6500; i++) {
    const a = 0.03 + rand() * 0.07;
    lctx.fillStyle = rand() > 0.5 ? `rgba(125,102,74,${a})` : `rgba(255,249,238,${a})`;
    lctx.fillRect(rand() * 512, rand() * 512, 3 + rand() * 6, 3 + rand() * 6);
    const bv = 104 + Math.floor(rand() * 54);
    lbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    lbctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  const limePlasterMap = configureTex(new THREE.CanvasTexture(lc), true, maxAniso, 2, 2);
  const limePlasterBump = configureTex(new THREE.CanvasTexture(lbc), false, maxAniso, 2, 2);

  // 3. HITEC City Architectural Curtain Wall (512px with diagonal sky reflection, blinds, mullions, emissive night grid!)
  const [gc, gctx] = makeCanvas(512);
  const [grfc, grfctx] = makeCanvas(512);
  const [gec, gectx] = makeCanvas(512);

  gctx.fillStyle = '#1d2d3d';
  gctx.fillRect(0, 0, 512, 512);
  grfctx.fillStyle = '#686868'; // brushed aluminum mullions rougher
  grfctx.fillRect(0, 0, 512, 512);
  gectx.fillStyle = '#000000';
  gectx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 12;
  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Structural spandrel slab band
    gctx.fillStyle = '#182432';
    gctx.fillRect(0, r * ch, 512, 8);
    grfctx.fillStyle = '#b4b4b4';
    grfctx.fillRect(0, r * ch, 512, 8);

    const floorLitBias = rand() * 0.45;
    for (let c = 0; c < cols; c++) {
      const px = c * cw + 4;
      const py = r * ch + 9;
      const pw = cw - 8;
      const ph = ch - 12;
      const skyTint = 0.25 + 0.55 * (1 - r / rows) + (rand() - 0.5) * 0.16;
      const rr = Math.round(28 + skyTint * 42);
      const gg = Math.round(58 + skyTint * 66);
      const bb = Math.round(86 + skyTint * 78);
      gctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      gctx.fillRect(px, py, pw, ph);

      // Glossy glass roughness
      grfctx.fillStyle = '#141414';
      grfctx.fillRect(px, py, pw, ph);

      // Subtle diagonal architectural reflection band across glass
      const diag = gctx.createLinearGradient(px, py, px + pw, py + ph);
      diag.addColorStop(0, 'rgba(195,228,255,0.22)');
      diag.addColorStop(0.45, 'rgba(195,228,255,0.0)');
      diag.addColorStop(1, 'rgba(20,38,56,0.25)');
      gctx.fillStyle = diag;
      gctx.fillRect(px, py, pw, ph);

      // Occasional horizontal interior office blinds
      if (rand() > 0.55) {
        gctx.fillStyle = 'rgba(218,224,230,0.22)';
        gctx.fillRect(px, py, pw, ph * (0.3 + rand() * 0.35));
      }

      // Warm/cool night lit interior office bays
      if (rand() > 0.52 - floorLitBias * 0.35) {
        const warm = rand() > 0.32;
        const glowGrad = gectx.createLinearGradient(px, py, px, py + ph);
        glowGrad.addColorStop(0, warm ? '#ffe09a' : '#a4e0ff');
        glowGrad.addColorStop(1, warm ? '#c78c40' : '#4a8ab8');
        gectx.fillStyle = glowGrad;
        gectx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
      }
    }
  }
  const glassTowerMap = configureTex(new THREE.CanvasTexture(gc), true, maxAniso, 1, 2);
  const glassTowerRough = configureTex(new THREE.CanvasTexture(grfc), false, maxAniso, 1, 2);
  const glassTowerEmissive = configureTex(new THREE.CanvasTexture(gec), true, maxAniso, 1, 2);

  // 4. Lush Natural Deccan Grass & Earth Ground (512px high-frequency organic blades — NO blurry checkerboard!)
  const [grc, grctx] = makeCanvas(512);
  const [grbc, grbctx] = makeCanvas(512);
  grctx.fillStyle = '#3c4b2d';
  grctx.fillRect(0, 0, 512, 512);
  grbctx.fillStyle = '#808080';
  grbctx.fillRect(0, 0, 512, 512);

  // Broad organic soil/meadow patches
  for (let i = 0; i < 240; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const r = 14 + rand() * 44;
    const pick = rand();
    grctx.fillStyle =
      pick > 0.68
        ? 'rgba(72,88,46,0.22)'
        : pick > 0.35
          ? 'rgba(46,58,32,0.25)'
          : 'rgba(92,84,54,0.18)';
    grctx.beginPath();
    grctx.arc(px, py, r, 0, Math.PI * 2);
    grctx.fill();
  }
  // Thousands of fine grass blades & soil specks
  for (let i = 0; i < 22000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const h = 2 + rand() * 5;
    const lean = (rand() - 0.5) * 3;
    const bright = rand();
    grctx.strokeStyle =
      bright > 0.65
        ? 'rgba(96,118,56,0.52)'
        : bright > 0.3
          ? 'rgba(54,74,34,0.55)'
          : 'rgba(116,102,64,0.42)';
    grctx.lineWidth = 1;
    grctx.beginPath();
    grctx.moveTo(x, y);
    grctx.lineTo(x + lean, y - h);
    grctx.stroke();

    const bv = 95 + Math.floor(rand() * 85);
    grbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    grbctx.fillRect(x, y, 2, 2);
  }
  const groundMap = configureTex(new THREE.CanvasTexture(grc), true, maxAniso, 36, 36);
  const groundBump = configureTex(new THREE.CanvasTexture(grbc), false, maxAniso, 36, 36);

  // 5. Realistic Interlocking Granite Sidewalk Pavers (Albedo + Bump)
  const [swc, swctx] = makeCanvas(512);
  const [swbc, swbctx] = makeCanvas(512);
  swctx.fillStyle = '#9c988e';
  swctx.fillRect(0, 0, 512, 512);
  swbctx.fillStyle = '#b4b4b4';
  swbctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    const off = (y / 64) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 512; x += 64) {
      const shade = 148 + Math.floor((rand() - 0.5) * 24);
      swctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 10})`;
      swctx.fillRect(x + off + 2, y + 2, 60, 60);
      swbctx.fillStyle = '#d4d4d4';
      swbctx.fillRect(x + off + 2, y + 2, 60, 60);
      // Recessed grout seams
      swctx.strokeStyle = 'rgba(56,54,50,0.5)';
      swctx.lineWidth = 2;
      swctx.strokeRect(x + off + 1, y + 1, 62, 62);
      swbctx.strokeStyle = '#383838';
      swbctx.lineWidth = 3;
      swbctx.strokeRect(x + off + 1, y + 1, 62, 62);
    }
  }
  for (let i = 0; i < 6000; i++) {
    const v = 110 + Math.floor(rand() * 70);
    swctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    swctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  const sidewalkMap = configureTex(new THREE.CanvasTexture(swc), true, maxAniso, 1, 4);
  const sidewalkBump = configureTex(new THREE.CanvasTexture(swbc), false, maxAniso, 1, 4);

  // 6. Water wave bump (kept for compatibility)
  const [wc, wctx] = makeCanvas(256);
  wctx.fillStyle = '#7f7f7f';
  wctx.fillRect(0, 0, 256, 256);
  const waterNormalBump = configureTex(new THREE.CanvasTexture(wc), false, maxAniso, 6, 6);

  // 7. Teak / Green Wood Compound Gate slats
  const [wdc, wdctx] = makeCanvas(256);
  wdctx.fillStyle = '#3d5238';
  wdctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    wdctx.fillStyle = x % 32 === 0 ? 'rgba(42,56,36,0.7)' : 'rgba(72,94,64,0.5)';
    wdctx.fillRect(x, 0, 13, 256);
    wdctx.fillStyle = 'rgba(20,24,18,0.6)';
    wdctx.fillRect(x + 13, 0, 3, 256);
  }
  const woodGateMap = configureTex(new THREE.CanvasTexture(wdc), true, maxAniso, 1, 1);

  // 8. Rough Neem Tree Bark texture
  const [bkc, bkctx] = makeCanvas(256);
  bkctx.fillStyle = '#473628';
  bkctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const h = 14 + rand() * 38;
    bkctx.fillStyle = rand() > 0.45 ? 'rgba(36,26,18,0.58)' : 'rgba(98,76,56,0.36)';
    bkctx.fillRect(x, y, 2 + rand() * 3, h);
  }
  const barkMap = configureTex(new THREE.CanvasTexture(bkc), true, maxAniso, 1, 2);

  // 9. Detailed Leafy Foliage Cluster Texture (gives rich leafy texture instead of smooth green spheres!)
  const [flc, flctx] = makeCanvas(256);
  flctx.fillStyle = '#2d4722';
  flctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const lx = rand() * 256;
    const ly = rand() * 256;
    const rx = 4 + rand() * 8;
    const ry = 2.5 + rand() * 4;
    const ang = rand() * Math.PI * 2;
    const tone = rand();
    flctx.save();
    flctx.translate(lx, ly);
    flctx.rotate(ang);
    flctx.fillStyle =
      tone > 0.72
        ? '#587836'
        : tone > 0.42
          ? '#3b5c28'
          : tone > 0.18
            ? '#243a1a'
            : '#182811';
    flctx.beginPath();
    flctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    flctx.fill();
    flctx.restore();
  }
  const foliageMap = configureTex(new THREE.CanvasTexture(flc), true, maxAniso, 2, 2);

  // 10. Terracotta Roof Tiles
  const [tc, tctx] = makeCanvas(256);
  tctx.fillStyle = '#8b412d';
  tctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 24) {
      const grad = tctx.createLinearGradient(x, y, x + 24, y);
      grad.addColorStop(0, '#5a2619');
      grad.addColorStop(0.5, '#b2593e');
      grad.addColorStop(1, '#5a2619');
      tctx.fillStyle = grad;
      tctx.fillRect(x, y, 24, 30);
    }
    tctx.fillStyle = 'rgba(30,12,8,0.45)';
    tctx.fillRect(0, y + 30, 256, 2);
  }
  const terracottaMap = configureTex(new THREE.CanvasTexture(tc), true, maxAniso, 3, 2);

  // 11. Deep Grounded Contact Shadow
  const [csc, csctx] = makeCanvas(128);
  const grad = csctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6,8,12,0.68)');
  grad.addColorStop(0.55, 'rgba(6,8,12,0.34)');
  grad.addColorStop(1, 'rgba(6,8,12,0)');
  csctx.fillStyle = grad;
  csctx.fillRect(0, 0, 128, 128);
  const contactShadowTex = new THREE.CanvasTexture(csc);
  contactShadowTex.needsUpdate = true;

  // 12. Headlight Volumetric Cone Texture
  const [hc, hctx] = makeCanvas(128);
  const hgrad = hctx.createLinearGradient(64, 0, 64, 128);
  hgrad.addColorStop(0, 'rgba(255,244,200,0.48)');
  hgrad.addColorStop(0.55, 'rgba(255,235,175,0.14)');
  hgrad.addColorStop(1, 'rgba(255,235,175,0.0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 128, 128);
  const headlightConeTex = new THREE.CanvasTexture(hc);
  headlightConeTex.needsUpdate = true;

  return {
    asphaltMap,
    asphaltBump,
    asphaltRough,
    limePlasterMap,
    limePlasterBump,
    glassTowerMap,
    glassTowerRough,
    glassTowerEmissive,
    groundMap,
    groundBump,
    sidewalkMap,
    sidewalkBump,
    waterNormalBump,
    woodGateMap,
    barkMap,
    foliageMap,
    terracottaMap,
    contactShadowTex,
    headlightConeTex,
  };
}

export function createSharedMaterials(tex: ProceduralTexturePack): SharedMaterials {
  const neonColors = [0xffa94d, 0x3ec5c0, 0xe86b58, 0xf2c94c];
  const neonEmissives = neonColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 1.15,
        roughness: 0.25,
        metalness: 0.2,
      }),
  );

  return {
    limeCream: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.limePlasterMap,
      bumpMap: tex.limePlasterBump,
      bumpScale: 0.14,
      roughness: 0.88,
      metalness: 0.02,
    }),
    limeWarm: new THREE.MeshStandardMaterial({
      color: 0xd9b88c,
      map: tex.limePlasterMap,
      bumpMap: tex.limePlasterBump,
      bumpScale: 0.12,
      roughness: 0.86,
      metalness: 0.02,
    }),
    limePastel: new THREE.MeshStandardMaterial({
      color: 0xbac7c2,
      map: tex.limePlasterMap,
      bumpMap: tex.limePlasterBump,
      bumpScale: 0.1,
      roughness: 0.85,
      metalness: 0.03,
    }),
    graniteDark: new THREE.MeshStandardMaterial({
      color: 0x383c42,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.08,
      roughness: 0.78,
      metalness: 0.08,
    }),
    curbStone: new THREE.MeshStandardMaterial({
      color: 0x76746d,
      bumpMap: tex.sidewalkBump,
      bumpScale: 0.06,
      roughness: 0.86,
      metalness: 0.03,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.terracottaMap,
      bumpMap: tex.terracottaMap,
      bumpScale: 0.08,
      roughness: 0.8,
      metalness: 0.04,
    }),
    teakWood: new THREE.MeshStandardMaterial({
      color: 0x4f301b,
      bumpMap: tex.barkMap,
      bumpScale: 0.06,
      roughness: 0.68,
      metalness: 0.06,
    }),
    gateGreenWood: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.woodGateMap,
      roughness: 0.78,
      metalness: 0.05,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd4a246,
      roughness: 0.24,
      metalness: 0.9,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe6eaf0,
      roughness: 0.12,
      metalness: 0.95,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.asphaltMap,
      bumpMap: tex.asphaltBump,
      bumpScale: 0.08,
      roughnessMap: tex.asphaltRough,
      roughness: 0.88,
      metalness: 0.04,
    }),
    sidewalk: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.sidewalkMap,
      bumpMap: tex.sidewalkBump,
      bumpScale: 0.07,
      roughness: 0.88,
      metalness: 0.02,
    }),
    hedge: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.foliageMap,
      bumpMap: tex.foliageMap,
      bumpScale: 0.16,
      roughness: 0.9,
      metalness: 0.0,
    }),
    glassTower: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tex.glassTowerMap,
      roughnessMap: tex.glassTowerRough,
      emissive: 0xffffff,
      emissiveMap: tex.glassTowerEmissive,
      emissiveIntensity: 0.16,
      roughness: 0.35,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: 0x164c66,
      roughness: 0.12,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
    neonEmissives,
    lampBulbMat: new THREE.MeshStandardMaterial({
      color: 0xfff2cf,
      emissive: 0xffc86b,
      emissiveIntensity: 0.55,
      roughness: 0.18,
    }),
    windowGlowMat: new THREE.MeshStandardMaterial({
      color: 0x2a3644,
      emissive: 0xffca72,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.35,
    }),
    contactShadowMat: new THREE.MeshBasicMaterial({
      map: tex.contactShadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    headlightBeamMat: new THREE.MeshBasicMaterial({
      map: tex.headlightConeTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
    railSteel: new THREE.MeshStandardMaterial({
      color: 0x7b828a,
      roughness: 0.32,
      metalness: 0.88,
    }),
    bark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.barkMap,
      bumpMap: tex.barkMap,
      bumpScale: 0.18,
      roughness: 0.94,
      metalness: 0.0,
    }),
    foliageCluster: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.foliageMap,
      bumpMap: tex.foliageMap,
      bumpScale: 0.24,
      roughness: 0.86,
      metalness: 0.0,
    }),
    palmFrond: new THREE.MeshStandardMaterial({
      color: 0x2f5324,
      bumpMap: tex.foliageMap,
      bumpScale: 0.1,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  };
}

export function addContactShadow(
  parent: THREE.Object3D,
  mat: THREE.MeshBasicMaterial,
  rx: number,
  rz = rx,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.04;
  parent.add(m);
  return m;
}

// Helper: Extruded arch wall panel (real curved Indo-Islamic archway instead of flat box!)
function createArchFacadeGeometry(width: number, height: number, archW: number, archH: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(width * 0.5, 0);
  shape.lineTo(width * 0.5, height);
  shape.lineTo(-width * 0.5, height);
  shape.closePath();

  const hole = new THREE.Path();
  const hw = archW * 0.5;
  const springY = archH * 0.58;
  hole.moveTo(-hw, 0);
  hole.lineTo(hw, 0);
  hole.lineTo(hw, springY);
  // Pointed Indo-Islamic ogee arch profile
  hole.quadraticCurveTo(hw, archH * 0.9, 0, archH);
  hole.quadraticCurveTo(-hw, archH * 0.9, -hw, springY);
  hole.closePath();
  shape.holes.push(hole);

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
}

// 1. Monumental Sculpted Charminar with True Pointed Arches, Corbel Balconies & Fluted Domes
export function buildCharminar(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const stone = mats.limeCream;
  const trim = mats.limeWarm;

  // Two-tier stepped granite plaza plinth
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(27, 0.35, 27), mats.sidewalk);
  plaza.position.y = 0.175;
  plaza.receiveShadow = true;
  g.add(plaza);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.72, 21.6), mats.graniteDark);
  plinth.position.y = 0.45;
  plinth.receiveShadow = true;
  g.add(plinth);

  // 4 carved corner piers + tapered fluted minarets + lotus balconies
  const pierOffsets = [
    [-6.6, -6.6],
    [6.6, -6.6],
    [-6.6, 6.6],
    [6.6, 6.6],
  ];
  const pierGeo = new THREE.BoxGeometry(5.2, 16.0, 5.2);
  const pierBaseGeo = new THREE.BoxGeometry(5.8, 1.5, 5.8);
  const shaftGeo = new THREE.CylinderGeometry(1.05, 1.48, 19, 16);
  const balconyGeo = new THREE.CylinderGeometry(2.15, 1.7, 0.95, 16);
  const domePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.22, 0.0),
    new THREE.Vector2(1.52, 0.65),
    new THREE.Vector2(1.38, 1.45),
    new THREE.Vector2(0.75, 2.25),
    new THREE.Vector2(0.24, 2.75),
    new THREE.Vector2(0.0, 2.85),
  ];
  const domeGeo = new THREE.LatheGeometry(domePoints, 20);
  const finialGeo = new THREE.ConeGeometry(0.22, 1.7, 8);

  for (const [px, pz] of pierOffsets) {
    const pBase = new THREE.Mesh(pierBaseGeo, mats.graniteDark);
    pBase.position.set(px, 1.25, pz);
    pBase.receiveShadow = true;
    g.add(pBase);

    const pier = new THREE.Mesh(pierGeo, stone);
    pier.position.set(px, 8.8, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.6, 5.55), trim);
    collar.position.set(px, 12.2, pz);
    g.add(collar);

    const shaft = new THREE.Mesh(shaftGeo, stone);
    shaft.position.set(px, 25.4, pz);
    shaft.castShadow = true;
    g.add(shaft);

    for (const by of [18.5, 24.5, 30.8]) {
      const bal = new THREE.Mesh(balconyGeo, trim);
      bal.position.set(px, by, pz);
      bal.castShadow = true;
      g.add(bal);
      const rail = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.09, 6, 16), mats.brass);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(px, by + 0.65, pz);
      g.add(rail);
    }

    const dome = new THREE.Mesh(domeGeo, stone);
    dome.position.set(px, 34.4, pz);
    dome.castShadow = true;
    g.add(dome);
    const fin = new THREE.Mesh(finialGeo, mats.brass);
    fin.position.set(px, 37.9, pz);
    g.add(fin);
  }

  // True 3D pointed Indo-Islamic arch facades on all 4 sides (hollow walkable interior!)
  const archWallGeo = createArchFacadeGeometry(10.8, 12.8, 7.6, 10.6, 1.2);
  for (let i = 0; i < 4; i++) {
    const fg = new THREE.Group();
    const archWall = new THREE.Mesh(archWallGeo, stone);
    archWall.position.set(0, 0.75, 7.6);
    archWall.castShadow = true;
    archWall.receiveShadow = true;
    fg.add(archWall);

    // Ornate carved brass clock housing
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.14, 8, 24), mats.brass);
    clockRim.position.set(0, 15.2, 9.12);
    fg.add(clockRim);
    const clockDial = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), mats.lampBulbMat);
    clockDial.position.set(0, 15.2, 9.08);
    fg.add(clockDial);

    // Upper arcade gallery mini-arches
    for (let k = -2; k <= 2; k++) {
      const miniPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 0.55), trim);
      miniPillar.position.set(k * 2.1, 18.6, 8.2);
      fg.add(miniPillar);
    }
    fg.rotation.y = (i * Math.PI) / 2;
    g.add(fg);
  }

  // Upper gallery slab, scalloped parapet & crowning cornice
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(17.8, 4.1, 17.8), stone);
  upperDeck.position.y = 15.2;
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  g.add(upperDeck);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.95, 19.6), trim);
  cornice.position.y = 17.4;
  cornice.castShadow = true;
  g.add(cornice);

  const arcadeCore = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.8, 15.2), mats.limePastel);
  arcadeCore.position.y = 18.9;
  g.add(arcadeCore);

  // Inner vaulted ceiling glow
  const innerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), mats.lampBulbMat);
  innerLamp.position.y = 12.6;
  g.add(innerLamp);

  return g;
}

// 2. Dignified Sculpted Hussain Sagar Buddha Statue Monolith Island
export function buildBuddhaStatueIsland(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  // Multi-tiered granite lakeside island terrace with stone balustrade bollards
  const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 10.6, 1.8, 28), mats.graniteDark);
  rockBase.position.y = 0.5;
  rockBase.receiveShadow = true;
  g.add(rockBase);
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.7, 28), mats.sidewalk);
  terrace.position.y = 1.65;
  terrace.receiveShadow = true;
  g.add(terrace);

  // Sculpted lotus petal pedestal
  const lotus = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.5, 2.1, 20), mats.limeWarm);
  lotus.position.y = 2.85;
  lotus.castShadow = true;
  lotus.receiveShadow = true;
  g.add(lotus);
  const petalRing = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.42, 8, 16), mats.limeCream);
  petalRing.rotation.x = Math.PI / 2;
  petalRing.position.y = 3.7;
  g.add(petalRing);

  // Warm weathered white-grey granite stone material
  const statueMat = new THREE.MeshStandardMaterial({
    color: 0xd0cec6,
    map: mats.limeCream.map,
    bumpMap: mats.limeCream.bumpMap,
    bumpScale: 0.08,
    roughness: 0.68,
    metalness: 0.06,
  });

  // Sculpted standing draped robe silhouette via LatheGeometry (NOT a chess pawn!)
  const bodyProfile = [
    new THREE.Vector2(1.9, 0.0),
    new THREE.Vector2(1.75, 1.4),
    new THREE.Vector2(1.52, 4.2),
    new THREE.Vector2(1.38, 6.4),
    new THREE.Vector2(1.56, 7.6), // flared robe waist/hips
    new THREE.Vector2(1.92, 9.2), // broad chest
    new THREE.Vector2(2.05, 10.6), // draped shoulders
    new THREE.Vector2(0.82, 11.4), // neck base
    new THREE.Vector2(0.68, 12.1),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 24), statueMat);
  body.position.y = 3.85;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Draped shoulder mantle & folded arms silhouette
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 1.65), statueMat);
  mantle.position.y = 13.6;
  mantle.castShadow = true;
  g.add(mantle);
  for (const sx of [-1.75, 1.75]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 3.6, 6, 12), statueMat);
    arm.position.set(sx, 11.6, 0.25);
    arm.rotation.z = sx > 0 ? 0.14 : -0.14;
    arm.rotation.x = -0.18;
    arm.castShadow = true;
    g.add(arm);
  }
  // Raised serene hand (Abhaya mudra)
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), statueMat);
  hand.position.set(1.55, 12.8, 1.05);
  hand.scale.set(0.75, 1.25, 0.45);
  g.add(hand);

  // Head + elongated ears + ushnisha hair topknot
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 16), statueMat);
  head.scale.set(0.92, 1.12, 0.96);
  head.position.y = 16.9;
  head.castShadow = true;
  g.add(head);
  for (const ex of [-1.05, 1.05]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.68, 4, 8), statueMat);
    ear.position.set(ex, 16.55, 0.02);
    g.add(ear);
  }
  const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), statueMat);
  ushnisha.position.y = 18.2;
  g.add(ushnisha);

  // Warm uplight beacon ring & perimeter bollard lamps
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.11, 8, 32), mats.lampBulbMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 2.02;
  g.add(glowRing);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.25, 8), mats.graniteDark);
    post.position.set(Math.cos(a) * 6.8, 2.55, Math.sin(a) * 6.8);
    g.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.lampBulbMat);
    bulb.position.set(Math.cos(a) * 6.8, 3.25, Math.sin(a) * 6.8);
    g.add(bulb);
  }

  return g;
}

// 3. Detailed Hyderabadi Courtyard Villa (Player Home Base)
export function buildPlayerHouse(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();

  const floor = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.28, 20.6), mats.sidewalk);
  floor.position.set(0, 0.14, 0);
  floor.receiveShadow = true;
  g.add(floor);

  const backWing = new THREE.Mesh(new THREE.BoxGeometry(18.2, 6.4, 5.6), mats.limeCream);
  backWing.position.set(0, 3.3, -5.2);
  backWing.castShadow = true;
  backWing.receiveShadow = true;
  g.add(backWing);

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.8, 9.2), mats.limeWarm);
  leftWing.position.set(-7, 3.0, 0.4);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  g.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.8, 9.2), mats.limeWarm);
  rightWing.position.set(7, 3.0, 0.4);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  g.add(rightWing);

  // Sloped terracotta tiled veranda awning
  const roof = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.42, 6.6), mats.terracotta);
  roof.position.set(0, 6.65, -4.9);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  g.add(roof);

  // Rooftop Sintex water tank & split AC units (authentic Hyderabad touches!)
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 12), mats.graniteDark);
  tank.position.set(-6.5, 7.6, -6.2);
  tank.castShadow = true;
  g.add(tank);
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.46), mats.limePastel);
  acUnit.position.set(4.5, 4.9, -2.3);
  g.add(acUnit);

  // Carved teak veranda pillars
  const pillarGeo = new THREE.CylinderGeometry(0.22, 0.28, 4.5, 12);
  for (const px of [-4.2, -1.4, 1.4, 4.2]) {
    const p = new THREE.Mesh(pillarGeo, mats.teakWood);
    p.position.set(px, 2.35, -2.0);
    p.castShadow = true;
    g.add(p);
  }

  // Compound wall with raised coping & wrought-iron accents
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.6, 0.65), mats.limeCream);
  wallL.position.set(-7.1, 1.3, 9.6);
  wallL.castShadow = true;
  wallL.receiveShadow = true;
  g.add(wallL);
  const wallR = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.6, 0.65), mats.limeCream);
  wallR.position.set(7.1, 1.3, 9.6);
  wallR.castShadow = true;
  wallR.receiveShadow = true;
  g.add(wallR);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.6, 19.6), mats.limeCream);
  sideL.position.set(-10.8, 1.3, 0);
  sideL.castShadow = true;
  g.add(sideL);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.6, 19.6), mats.limeCream);
  sideR.position.set(10.8, 1.3, 0);
  sideR.castShadow = true;
  g.add(sideR);

  for (const gx of [-3.1, 3.1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.3, 1.05), mats.limeWarm);
    post.position.set(gx, 1.65, 9.6);
    post.castShadow = true;
    g.add(post);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.25, 1.25), mats.graniteDark);
    cap.position.set(gx, 3.4, 9.6);
    g.add(cap);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.lampBulbMat);
    globe.position.set(gx, 3.72, 9.6);
    g.add(globe);
  }

  // Carved open double teak gates
  const doorGeo = new THREE.BoxGeometry(2.5, 2.75, 0.18);
  const dL = new THREE.Mesh(doorGeo, mats.teakWood);
  dL.position.set(-2.5, 1.4, 8.3);
  dL.rotation.y = Math.PI * 0.36;
  dL.castShadow = true;
  g.add(dL);
  const dR = new THREE.Mesh(doorGeo, mats.teakWood);
  dR.position.set(2.5, 1.4, 8.3);
  dR.rotation.y = -Math.PI * 0.36;
  dR.castShadow = true;
  g.add(dR);

  // Recessed warm illuminated windows with teak frames
  for (const wx of [-5.8, 0, 5.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.1, 0.22), mats.teakWood);
    frame.position.set(wx, 3.5, -2.42);
    g.add(frame);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.75, 0.14), mats.windowGlowMat);
    win.position.set(wx, 3.5, -2.35);
    g.add(win);
  }

  // Courtyard terracotta planters with bright magenta bougainvillea shrubs!
  const bougMat = new THREE.MeshStandardMaterial({ color: 0xb03062, roughness: 0.85 });
  for (const px of [-4.6, 4.6]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.72, 10), mats.terracotta);
    pot.position.set(px, 0.5, 7.6);
    g.add(pot);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), mats.foliageCluster);
    shrub.position.set(px, 1.12, 7.6);
    g.add(shrub);
    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), bougMat);
    bloom.position.set(px + 0.22, 1.42, 7.5);
    g.add(bloom);
  }

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.7, 0.48), mats.brass);
  parapet.position.set(0, 7.15, -2.3);
  g.add(parapet);

  return g;
}

// 4. Sculpted Amusement Park Ferris Wheel
export function buildFerrisWheel(mats: SharedMaterials): { group: THREE.Group; wheel: THREE.Group } {
  const g = new THREE.Group();
  const legMat = mats.chrome;

  for (const zSide of [-2.4, 2.4]) {
    for (const xLean of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.44, 19, 10), legMat);
      leg.position.set(xLean * 4.5, 8.6, zSide);
      leg.rotation.z = xLean * 0.46;
      leg.castShadow = true;
      g.add(leg);
    }
  }

  const wheel = new THREE.Group();
  wheel.position.set(0, 16.5, 0);

  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.3, 12, 32), mats.neonEmissives[1]);
  rim1.position.z = -1.1;
  wheel.add(rim1);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.3, 12, 32), mats.neonEmissives[0]);
  rim2.position.z = 1.1;
  wheel.add(rim2);

  const numGondolas = 12;
  const gondolaGeo = new THREE.BoxGeometry(1.45, 1.35, 1.55);
  const spokeGeo = new THREE.CylinderGeometry(0.09, 0.09, 22.8, 6);
  for (let i = 0; i < numGondolas; i++) {
    const a = (i / numGondolas) * Math.PI * 2;
    if (i < 6) {
      const spoke = new THREE.Mesh(spokeGeo, legMat);
      spoke.rotation.z = a;
      wheel.add(spoke);
    }
    const pod = new THREE.Mesh(gondolaGeo, mats.neonEmissives[i % mats.neonEmissives.length]);
    pod.position.set(Math.cos(a) * 11.5, Math.sin(a) * 11.5, 0);
    wheel.add(pod);
  }

  g.add(wheel);
  return { group: g, wheel };
}

// 5. South Central Railway Diesel Locomotive & Coaches
export function buildTrain(mats: SharedMaterials): THREE.Group {
  const train = new THREE.Group();
  const locoYellow = new THREE.MeshStandardMaterial({ color: 0xc98c2c, roughness: 0.38, metalness: 0.35 });
  const locoCream = new THREE.MeshStandardMaterial({ color: 0xdad4c6, roughness: 0.48, metalness: 0.18 });
  const cargoBlue = new THREE.MeshStandardMaterial({ color: 0x264662, roughness: 0.52, metalness: 0.42 });

  const locoBody = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 3.2), locoYellow);
  locoBody.position.set(0, 2.2, 0);
  locoBody.castShadow = true;
  train.add(locoBody);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.85, 3.3), locoCream);
  cab.position.set(4.5, 2.55, 0);
  cab.castShadow = true;
  train.add(cab);
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.lampBulbMat);
  headlight.position.set(7.05, 2.5, 0);
  train.add(headlight);

  for (let i = 1; i <= 3; i++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(13, i === 1 ? 2.4 : 3.4, 3.1), i === 1 ? cargoBlue : locoCream);
    car.position.set(-i * 15, i === 1 ? 1.8 : 2.3, 0);
    car.castShadow = true;
    train.add(car);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.35, 3.3), mats.graniteDark);
    roof.position.set(-i * 15, i === 1 ? 3.1 : 4.1, 0);
    train.add(roof);
  }
  return train;
}

// Helper: Extrude a sleek aerodynamic car side silhouette along X width!
function createCarBodyGeometry(
  profile: Array<[number, number]>,
  width: number,
  bevel = 0.14,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(profile[0][0], profile[0][1]);
  for (let i = 1; i < profile.length; i++) {
    shape.lineTo(profile[i][0], profile[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.65,
    bevelSegments: 3,
  });
  // Center along Z, then rotate so car length faces +Z and width spans X!
  geo.translate(0, 0, -(width - bevel * 2) * 0.5);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

// 6. High-Craft Sculpted Vehicles (GTA 5 clearcoat metallic paint, beveled profiles, alloy spoke rims, headlight beams!)
export function buildVehicleMesh(
  kind: VehicleKind,
  mats: SharedMaterials,
  customColor?: number,
): {
  group: THREE.Group;
  headlightMeshes: THREE.Mesh[];
  brakeMeshes: THREE.Mesh[];
  wheels: THREE.Mesh[];
  headlightBeams: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const headlightMeshes: THREE.Mesh[] = [];
  const brakeMeshes: THREE.Mesh[] = [];
  const wheels: THREE.Mesh[] = [];
  const headlightBeams: THREE.Mesh[] = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.9, metalness: 0.04 });
  const rimMat = mats.chrome;
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.45, metalness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x101c28,
    roughness: 0.05,
    metalness: 0.65,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff0c2,
    emissiveIntensity: 0.4,
    roughness: 0.08,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xb81818,
    emissive: 0xff2222,
    emissiveIntensity: 0.45,
    roughness: 0.14,
  });

  const addAlloyWheel = (x: number, y: number, z: number, r = 0.36, w = 0.25) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    // Recessed metallic 5-spoke alloy rim
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);
    const spokeGeo = new THREE.BoxGeometry(w + 0.04, r * 1.15, r * 0.16);
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(spokeGeo, mats.graniteDark);
      sp.rotation.x = (s / 3) * Math.PI;
      wg.add(sp);
    }
    wg.position.set(x, y, z);
    g.add(wg);
    wheels.push(tire);
  };

  const addBeam = (x: number, z: number, width = 1.6, len = 10) => {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mats.headlightBeamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(x, 0.12, z + len * 0.5);
    g.add(beam);
    headlightBeams.push(beam);
  };

  if (kind === 'auto') {
    const bodyGreen = new THREE.MeshPhysicalMaterial({
      color: 0x165b33,
      roughness: 0.28,
      metalness: 0.24,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    const canopyYellow = new THREE.MeshStandardMaterial({ color: 0xe2b72b, roughness: 0.62, metalness: 0.06 });

    const lowerGeo = createCarBodyGeometry(
      [
        [-1.18, 0.26],
        [1.18, 0.26],
        [1.22, 0.72],
        [0.85, 0.98],
        [-1.16, 1.02],
      ],
      1.42,
      0.08,
    );
    const lower = new THREE.Mesh(lowerGeo, bodyGreen);
    lower.castShadow = true;
    lower.receiveShadow = true;
    g.add(lower);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.8, 1.85), canopyYellow);
    roof.position.set(0, 1.44, -0.15);
    roof.castShadow = true;
    g.add(roof);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.62, 0.08), glassMat);
    wind.position.set(0, 1.38, 0.88);
    wind.rotation.x = -0.22;
    g.add(wind);
    addAlloyWheel(0, 0.28, 0.98, 0.28, 0.18);
    addAlloyWheel(-0.68, 0.28, -0.76, 0.28, 0.2);
    addAlloyWheel(0.68, 0.28, -0.76, 0.28, 0.2);
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), headMat);
    hl.position.set(0, 0.74, 1.24);
    g.add(hl);
    headlightMeshes.push(hl);
    addBeam(0, 1.24, 2.2, 8);
    for (const bx of [-0.5, 0.5]) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.06), brakeMat);
      bl.position.set(bx, 0.68, -1.2);
      g.add(bl);
      brakeMeshes.push(bl);
    }
    addContactShadow(g, mats.contactShadowMat, 1.15, 1.58);
    return { group: g, headlightMeshes, brakeMeshes, wheels, headlightBeams };
  }

  if (kind === 'bike') {
    const paint = new THREE.MeshPhysicalMaterial({
      color: customColor ?? 0xa82820,
      roughness: 0.18,
      metalness: 0.65,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.75, 6, 12), paint);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.86, 0.12);
    tank.castShadow = true;
    g.add(tank);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.68), mats.graniteDark);
    engine.position.set(0, 0.54, 0);
    g.add(engine);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.82), tireMat);
    seat.position.set(0, 0.94, -0.32);
    g.add(seat);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 8), rimMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, 1.16, 0.56);
    g.add(handle);
    addAlloyWheel(0, 0.34, 0.76, 0.34, 0.13);
    addAlloyWheel(0, 0.34, -0.76, 0.34, 0.14);
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), headMat);
    hl.position.set(0, 0.96, 0.86);
    g.add(hl);
    headlightMeshes.push(hl);
    addBeam(0, 0.86, 1.6, 8);
    addContactShadow(g, mats.contactShadowMat, 0.58, 1.15);
    return { group: g, headlightMeshes, brakeMeshes, wheels, headlightBeams };
  }

  const isBus = kind === 'bus';
  const isLuxury = kind === 'luxury';
  const isSuv = kind === 'suv';
  const isHatch = kind === 'hatchback';

  const defaultColor =
    kind === 'luxury'
      ? 0x164a96 // Sleek metallic cobalt-blue sport sedan inspired by user's top-down render!
      : kind === 'bus'
        ? 0xa42a24
        : kind === 'suv'
          ? 0x222830
          : kind === 'hatchback'
            ? 0x2e647e
            : 0xc8cdd4;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: customColor ?? defaultColor,
    roughness: isBus ? 0.42 : 0.16,
    metalness: isBus ? 0.18 : isLuxury ? 0.72 : 0.52,
    clearcoat: isBus ? 0.3 : 1.0,
    clearcoatRoughness: 0.05,
  });

  const w = isBus ? 2.52 : isLuxury ? 2.02 : isSuv ? 1.98 : 1.84;
  const l = isBus ? 8.4 : isSuv ? 4.6 : isLuxury ? 4.55 : isHatch ? 3.9 : 4.35;

  // Sculpted beveled aerodynamic side profiles!
  let profile: Array<[number, number]>;
  if (isBus) {
    profile = [
      [-4.2, 0.42],
      [4.2, 0.42],
      [4.15, 2.95],
      [3.9, 3.12],
      [-4.05, 3.12],
      [-4.2, 2.9],
    ];
  } else if (isSuv) {
    profile = [
      [-2.25, 0.36],
      [2.25, 0.36],
      [2.3, 0.92],
      [2.1, 1.12],
      [1.05, 1.16],
      [0.52, 1.82],
      [-1.78, 1.82],
      [-2.18, 1.2],
    ];
  } else if (isLuxury) {
    profile = [
      [-2.22, 0.28],
      [2.22, 0.28],
      [2.3, 0.68],
      [2.05, 0.86],
      [0.98, 0.94],
      [0.24, 1.38],
      [-0.95, 1.38],
      [-1.85, 0.98],
      [-2.22, 0.88],
    ];
  } else if (isHatch) {
    profile = [
      [-1.9, 0.32],
      [1.9, 0.32],
      [1.96, 0.78],
      [1.7, 0.94],
      [0.75, 1.0],
      [0.2, 1.56],
      [-1.4, 1.56],
      [-1.86, 1.02],
    ];
  } else {
    profile = [
      [-2.12, 0.32],
      [2.12, 0.32],
      [2.18, 0.76],
      [1.94, 0.9],
      [0.92, 0.98],
      [0.26, 1.48],
      [-0.95, 1.48],
      [-1.65, 1.02],
      [-2.12, 0.92],
    ];
  }

  const body = new THREE.Mesh(createCarBodyGeometry(profile, w, isBus ? 0.12 : 0.15), paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  if (isBus) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.52, l - 0.1), mats.limeCream);
    stripe.position.set(0, 1.55, 0);
    g.add(stripe);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.96, l - 0.55), glassMat);
    winBand.position.set(0, 2.38, 0);
    g.add(winBand);
  } else {
    // Crisp flush wraparound tinted cabin glass visible OUTSIDE extruded bevel!
    const glassL = isSuv ? 2.55 : isLuxury ? 2.02 : 2.08;
    const glassH = isSuv ? 0.5 : isLuxury ? 0.34 : 0.4;
    const glassY = isSuv ? 1.48 : isLuxury ? 1.15 : 1.24;
    const glassZ = isSuv ? -0.34 : isLuxury ? -0.32 : -0.26;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, glassH, glassL), glassMat);
    glass.position.set(0, glassY, glassZ);
    g.add(glass);

    // Properly sloped front & rear windshield panes visible from 3rd-person camera!
    const windW = w * 0.88;
    const frontWind = new THREE.Mesh(new THREE.BoxGeometry(windW, 0.06, isLuxury ? 0.92 : 0.78), glassMat);
    frontWind.position.set(0, isSuv ? 1.48 : isLuxury ? 1.16 : 1.24, isSuv ? 0.86 : isLuxury ? 0.68 : 0.64);
    frontWind.rotation.x = isSuv ? 0.78 : isLuxury ? 0.52 : 0.64;
    g.add(frontWind);

    const rearWind = new THREE.Mesh(new THREE.BoxGeometry(windW, 0.06, isSuv ? 0.65 : isLuxury ? 0.96 : 0.76), glassMat);
    rearWind.position.set(0, isSuv ? 1.48 : isLuxury ? 1.16 : 1.24, isSuv ? -1.92 : isLuxury ? -1.42 : -1.32);
    rearWind.rotation.x = isSuv ? -1.05 : isLuxury ? -0.45 : -0.62;
    g.add(rearWind);

    // Side wing mirrors (gloss black / body paint)
    for (const sx of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), paintMat);
      mirror.position.set(sx * (w * 0.56), glassY - 0.12, 0.52);
      g.add(mirror);
    }

    // Front dark grille + chrome bar positioned clearly outside bevel
    const grille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.28, 0.12), grilleMat);
    grille.position.set(0, 0.56, l * 0.5 + 0.13);
    g.add(grille);

    // Sports sedan carbon-fiber rear lip spoiler, rear diffuser, license plate & panoramic dark sunroof!
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.2, 0.14), grilleMat);
    diffuser.position.set(0, 0.36, -l * 0.5 - 0.09);
    g.add(diffuser);
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.16, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf0eee6, roughness: 0.5 }),
    );
    plate.position.set(0, 0.58, -l * 0.5 - 0.11);
    g.add(plate);

    if (isLuxury) {
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.08, 0.32), grilleMat);
      spoiler.position.set(0, 1.04, -l * 0.46);
      g.add(spoiler);
      const sunroof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, 0.06, 1.08), glassMat);
      sunroof.position.set(0, 1.48, -0.3);
      g.add(sunroof);
    }

    // Dual chrome exhaust tips
    for (const ex of [-w * 0.3, w * 0.3]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10), rimMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.36, -l * 0.5 - 0.14);
      g.add(pipe);
    }
  }

  // Alloy wheels tucked cleanly flush at outer flanks
  const wz = l * 0.31;
  const wx = w * 0.48;
  const wr = isBus ? 0.5 : isSuv ? 0.42 : 0.38;
  addAlloyWheel(-wx, wr, wz, wr);
  addAlloyWheel(wx, wr, wz, wr);
  addAlloyWheel(-wx, wr, -wz, wr);
  addAlloyWheel(wx, wr, -wz, wr);

  // Crisp LED projector headlights + glowing horizontal taillight bar cleanly OUTSIDE bumper bevel!
  for (const sx of [-w * 0.34, w * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.12), headMat);
    hl.position.set(sx, isBus ? 0.88 : 0.68, l * 0.5 + 0.12);
    g.add(hl);
    headlightMeshes.push(hl);

    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.12), brakeMat);
    bl.position.set(sx, isBus ? 0.92 : 0.78, -l * 0.5 - 0.1);
    g.add(bl);
    brakeMeshes.push(bl);
  }
  if (isLuxury) {
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.06, 0.09), brakeMat);
    tailBar.position.set(0, 0.78, -l * 0.5 - 0.11);
    g.add(tailBar);
    brakeMeshes.push(tailBar);
  }
  addBeam(-w * 0.3, l * 0.5, 1.5, 11);
  addBeam(w * 0.3, l * 0.5, 1.5, 11);

  addContactShadow(g, mats.contactShadowMat, isBus ? 1.85 : 1.38, isBus ? 4.8 : 2.75);
  return { group: g, headlightMeshes, brakeMeshes, wheels, headlightBeams };
}

// 7. Sculpted Realistic Indo-Western Human Character (tapered capsule limbs, collar/drape, grounded shoes)
export interface ArticulatedHuman {
  group: THREE.Group;
  torso: THREE.Mesh;
  legs: [THREE.Object3D, THREE.Object3D];
  arms: [THREE.Object3D, THREE.Object3D];
  gunMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
}

export function buildHumanMesh(
  primaryColor: number,
  secondaryColor: number,
  gender: 'M' | 'F',
  skinTone: number,
  mats: SharedMaterials,
  isSuspect = false,
): ArticulatedHuman {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.82, metalness: 0.04 });
  const botMat = new THREE.MeshStandardMaterial({ color: secondaryColor, roughness: 0.88, metalness: 0.02 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.78, metalness: 0.06 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1d1b1a, roughness: 0.65, metalness: 0.08 });

  const makeLeg = (x: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.54, 5, 10), botMat);
    leg.position.y = -0.36;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.28), shoeMat);
    shoe.position.set(0, -0.76, 0.05);
    pivot.add(shoe);
    return pivot;
  };
  const legL = makeLeg(-0.14);
  const legR = makeLeg(0.14);
  g.add(legL, legR);

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(gender === 'F' ? 0.22 : 0.25, 0.34, 6, 12),
    topMat,
  );
  torso.scale.set(1.08, 1.0, 0.66);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true;
  g.add(torso);

  if (gender === 'F') {
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.34), botMat);
    drape.position.set(0, 1.24, 0);
    drape.rotation.z = 0.28;
    g.add(drape);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.set(0, 1.72, 0);
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hair.position.set(0, 1.75, -0.02);
  g.add(hair);

  // Subtle dark aviator sunglasses for hero protagonist polish
  if (!isSuspect) {
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.06), mats.graniteDark);
    shades.position.set(0, 1.74, 0.16);
    g.add(shades);
  }

  const makeArm = (x: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.38, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), topMat);
    pivot.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 4, 8), topMat);
    arm.position.y = -0.26;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    hand.position.y = -0.52;
    pivot.add(hand);
    return pivot;
  };
  const armL = makeArm(-0.27);
  const armR = makeArm(0.27);
  g.add(armL, armR);

  const gunMesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.36), mats.graniteDark);
  gunMesh.position.set(0, -0.52, 0.22);
  gunMesh.visible = false;
  armR.add(gunMesh);

  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 24),
    new THREE.MeshBasicMaterial({
      color: isSuspect ? 0xef4444 : 0xe5a93c,
      transparent: true,
      opacity: isSuspect ? 0.55 : 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.05;
  g.add(telegraphRing);

  addContactShadow(g, mats.contactShadowMat, 0.55);
  return { group: g, torso, legs: [legL, legR], arms: [armL, armR], gunMesh, telegraphRing };
}

// 8. Realistic Curved Arching Palm Tree (segmented trunk + gracefully drooping ribbed fronds!)
export function buildCurvedPalmTree(mats: SharedMaterials, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const r = seededRand(seed * 97 + 13);
  const height = 10.5 + r() * 2.5;
  const leanX = (r() - 0.5) * 1.8;
  const leanZ = (r() - 0.5) * 1.8;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.3, height * 0.35, leanZ * 0.3),
    new THREE.Vector3(leanX * 0.75, height * 0.72, leanZ * 0.75),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.22, 8, false);
  const trunk = new THREE.Mesh(trunkGeo, mats.bark);
  trunk.castShadow = true;
  g.add(trunk);

  // Flared root base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 1.1, 8), mats.bark);
  base.position.y = 0.5;
  g.add(base);

  // Arching drooping frond silhouette radiating horizontally outward like real Hyderabad/Los Santos palms!
  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.68, 1.6, 0.04, 4.3);
  frondShape.quadraticCurveTo(-0.68, 1.6, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 8);
  // Orient leaf along +Z horizontally and curve gracefully downward
  const pos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const len = pos.getY(i);
    const archY = Math.sin(len * 0.55) * 0.42 - 0.14 * len * len;
    pos.setXYZ(i, x, archY, len);
  }
  frondGeo.computeVertexNormals();

  const numFronds = 11;
  for (let i = 0; i < numFronds; i++) {
    const frond = new THREE.Mesh(frondGeo, mats.palmFrond);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = (i / numFronds) * Math.PI * 2 + (r() - 0.5) * 0.25;
    frond.rotation.x = i < 4 ? -0.32 : i < 8 ? 0.04 : 0.28; // upper fronds arch up, lower fronds droop!
    frond.castShadow = true;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

// 9. Sculpted Smooth Organic Deccan Granite Plateau & Ridge Range
export function buildDeccanHillRange(mats: SharedMaterials): THREE.Group {
  const g = new THREE.Group();
  const hillMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    bumpMap: mats.graniteDark.bumpMap,
    bumpScale: 0.1,
  });

  const rand = seededRand(8831);
  const rockBase = new THREE.Color(0x52524a);
  const grassSlope = new THREE.Color(0x4a593c);
  const dryTop = new THREE.Color(0x6c6858);

  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const dist = 240 + rand() * 30;
    const radius = 48 + rand() * 26;
    const peak = 16 + rand() * 18;

    const geo = new THREE.SphereGeometry(1, 20, 14);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const tmp = new THREE.Color();

    for (let v = 0; v < pos.count; v++) {
      let vx = pos.getX(v);
      let vy = pos.getY(v);
      let vz = pos.getZ(v);
      const n =
        Math.sin(vx * 3.1 + i) * 0.14 +
        Math.cos(vz * 3.6 - i * 0.7) * 0.12 +
        Math.sin((vx + vz) * 5.2 + i * 2) * 0.06;
      if (vy > 0) {
        vy = Math.pow(vy, 0.85) * (1.0 + n);
      } else {
        vy *= 0.1;
      }
      vx *= 1.0 + n * 0.6;
      vz *= 1.0 + n * 0.6;
      pos.setXYZ(v, vx * radius, vy * peak, vz * radius * 0.7);

      if (vy > 0.65) tmp.copy(dryTop);
      else if (vy > 0.34 && n > 0.03) tmp.copy(rockBase);
      else tmp.copy(grassSlope);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, hillMat);
    mesh.position.set(Math.cos(a) * dist, -1.5, Math.sin(a) * dist);
    mesh.rotation.y = a + rand() * 0.6;
    g.add(mesh);
  }
  return g;
}
