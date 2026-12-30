import type {
  AabbCollider,
  CitizenIdentity,
  CrimeArchetype,
  DistrictId,
  OutfitId,
  WeatherMode,
} from './types';
import {
  BUDDHA_ISLAND_POS,
  BUDDHA_ISLAND_RADIUS,
  LAKE_CENTER,
  LAKE_RX,
  LAKE_RZ,
  MUSI_RIVER_WIDTH,
  MUSI_RIVER_Z,
  WORLD_HALF_EXTENT,
} from './worldData';

export function clampDt(rawSeconds: number): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds < 0) return 0;
  return Math.min(rawSeconds, 0.05);
}

export function getDistrictAt(x: number, z: number): DistrictId {
  if (z < -42) return 'secunderabad';
  if (z > 52) return 'old_city';
  if (x < -46) return 'hitec_city';
  return 'hussain_sagar';
}

export function isPointInLake(x: number, z: number, margin = 0): boolean {
  const dx = x - LAKE_CENTER.x;
  const dz = z - LAKE_CENTER.z;
  const islandDist = Math.hypot(x - BUDDHA_ISLAND_POS.x, z - BUDDHA_ISLAND_POS.z);
  if (islandDist < BUDDHA_ISLAND_RADIUS) return false;
  const rx = LAKE_RX + margin;
  const rz = LAKE_RZ + margin;
  return (dx * dx) / (rx * rx) + (dz * dz) / (rz * rz) < 1;
}

export function isPointInMusiWater(x: number, z: number): boolean {
  // Bridges cross at x ~ 0 (Charminar Rd), x ~ -72 (Jubilee), x ~ 92 (Bypass)
  if (Math.abs(x) < 9 || Math.abs(x + 72) < 8 || Math.abs(x - 92) < 8) {
    return false;
  }
  return Math.abs(z - MUSI_RIVER_Z) < MUSI_RIVER_WIDTH * 0.5;
}

export function resolvePlayerCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: AabbCollider[],
): { x: number; z: number } {
  let nx = Math.max(-WORLD_HALF_EXTENT + 12, Math.min(WORLD_HALF_EXTENT - 12, x));
  let nz = Math.max(-WORLD_HALF_EXTENT + 12, Math.min(WORLD_HALF_EXTENT - 12, z));

  // Push out of Hussain Sagar Lake ellipse
  if (isPointInLake(nx, nz, radius * 0.5)) {
    const dx = nx - LAKE_CENTER.x;
    const dz = nz - LAKE_CENTER.z;
    const rx = LAKE_RX + radius * 0.8;
    const rz = LAKE_RZ + radius * 0.8;
    const angle = Math.atan2(dz / rz, dx / rx);
    nx = LAKE_CENTER.x + Math.cos(angle) * rx;
    nz = LAKE_CENTER.z + Math.sin(angle) * rz;
  }

  // Push out of Musi River except on bridges
  if (isPointInMusiWater(nx, nz)) {
    if (nz < MUSI_RIVER_Z) {
      nz = MUSI_RIVER_Z - MUSI_RIVER_WIDTH * 0.5 - radius;
    } else {
      nz = MUSI_RIVER_Z + MUSI_RIVER_WIDTH * 0.5 + radius;
    }
  }

  // Push out of static building AABBs
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const cx = Math.max(c.minX, Math.min(c.maxX, nx));
    const cz = Math.max(c.minZ, Math.min(c.maxZ, nz));
    const dx = nx - cx;
    const dz = nz - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        // Inside AABB: eject to nearest face
        const dLeft = Math.abs(nx - c.minX);
        const dRight = Math.abs(c.maxX - nx);
        const dTop = Math.abs(nz - c.minZ);
        const dBottom = Math.abs(c.maxZ - nz);
        const m = Math.min(dLeft, dRight, dTop, dBottom);
        if (m === dLeft) nx = c.minX - radius;
        else if (m === dRight) nx = c.maxX + radius;
        else if (m === dTop) nz = c.minZ - radius;
        else nz = c.maxZ + radius;
      }
    }
  }

  return { x: nx, z: nz };
}

export interface SkyLightingParams {
  sunElevation: number; // -1..1
  sunIntensity: number;
  hemiIntensity: number;
  skyColor: number;
  fogColor: number;
  sunColor: number;
  emissiveNightFactor: number; // 0 in bright day, 1 at night
  isNight: boolean;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(c1: number, c2: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const r1 = (c1 >> 16) & 255;
  const g1 = (c1 >> 8) & 255;
  const b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255;
  const g2 = (c2 >> 8) & 255;
  const b2 = c2 & 255;
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return (r << 16) | (g << 8) | b;
}

export function advanceClockHours(hours: number, dtSeconds: number, ratePerSec = 0.04): number {
  let next = hours + dtSeconds * ratePerSec;
  while (next >= 24) next -= 24;
  while (next < 0) next += 24;
  return next;
}

export function computeSkyLighting(hours: number, weather: WeatherMode): SkyLightingParams {
  const phase = ((hours - 6) / 24) * Math.PI * 2;
  const sunElev = Math.sin(phase); // 1 at noon, 0 at 6/18, -1 at midnight
  const dayT = Math.max(0, Math.min(1, (sunElev + 0.15) / 0.65));
  const goldenT = Math.max(0, 1 - Math.abs(sunElev - 0.14) / 0.34);

  let sky = lerpColor(0x070d1b, 0x2d72b8, dayT);
  sky = lerpColor(sky, 0xe88b47, goldenT * 0.68);

  let fog = lerpColor(0x0e1627, 0x9ec0da, dayT);
  fog = lerpColor(fog, 0xd48e5a, goldenT * 0.62);

  let sunColor = lerpColor(0x7ea0d8, 0xfff0d0, dayT);
  sunColor = lerpColor(sunColor, 0xffa44d, goldenT * 0.78);

  let sunIntensity = lerpNum(0.38, 2.75, dayT);
  let hemiIntensity = lerpNum(0.34, 0.78, dayT);
  const emissiveNightFactor = Math.max(0, Math.min(1, 1 - dayT * 1.15));

  if (weather === 'monsoon') {
    sky = lerpColor(sky, 0x354250, 0.62);
    fog = lerpColor(fog, 0x4b5866, 0.66);
    sunIntensity *= 0.48;
    hemiIntensity *= 0.76;
  }

  return {
    sunElevation: sunElev,
    sunIntensity,
    hemiIntensity,
    skyColor: sky,
    fogColor: fog,
    sunColor,
    emissiveNightFactor: weather === 'monsoon' ? Math.max(emissiveNightFactor, 0.42) : emissiveNightFactor,
    isNight: hours >= 18.5 || hours <= 5.5,
  };
}

export function formatClock24(hours: number): string {
  const h = Math.floor(((hours % 24) + 24) % 24);
  const m = Math.floor((((hours % 1) + 1) % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeMeleeDamage(comboStep: number, targetBlocking: boolean): {
  damage: number;
  hitstop: number;
  shake: number;
} {
  const base = comboStep === 3 ? 34 : comboStep === 2 ? 22 : 16;
  const hitstop = comboStep === 3 ? 0.068 : 0.038;
  const shake = comboStep === 3 ? 0.42 : 0.2;
  return {
    damage: targetBlocking ? Math.round(base * 0.3) : base,
    hitstop,
    shake,
  };
}

export function computeDeescalationResult(
  archetype: CrimeArchetype,
  choice: 'calm' | 'outsmart' | 'alert',
): { success: boolean; repDelta: number; rewardInr: number; subtitleKey: 'crimeResolvedPeace' | 'crimeAlert' } {
  let chance = 0.6;
  if (choice === 'calm') {
    chance = archetype === 'pickpocket' ? 0.92 : archetype === 'extortion' ? 0.75 : 0.52;
  } else if (choice === 'outsmart') {
    chance = archetype === 'extortion' ? 0.94 : archetype === 'armed_thug' ? 0.76 : 0.8;
  } else {
    chance = archetype === 'mugger' ? 0.84 : 0.7;
  }

  const success = chance >= 0.65;
  return {
    success,
    repDelta: success ? 8 : -2,
    rewardInr: success ? (archetype === 'armed_thug' ? 500 : 250) : 0,
    subtitleKey: success ? 'crimeResolvedPeace' : 'crimeAlert',
  };
}

export function clampReputation(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

const MALE_NAMES = [
  'Arjun Reddy',
  'Rohan Deshmukh',
  'Farhan Siddiqui',
  'Karthik Rao',
  'Siddharth Nair',
  'Imran Qureshi',
  'Vikram Naidu',
  'Pranav Kulkarni',
];

const FEMALE_NAMES = [
  'Ananya Rao',
  'Zoya Mirza',
  'Kavya Reddy',
  'Meera Iyer',
  'Priya Menon',
  'Aisha Begum',
  'Nandini Sharma',
  'Roshni Verma',
];

export const OUTFIT_CATALOG: Array<{
  id: OutfitId;
  label: string;
  gender: 'M' | 'F';
  primaryColor: number;
  secondaryColor: number;
}> = [
  { id: 'kurta_denim', label: 'Ivory Kurta & Indigo Denim', gender: 'M', primaryColor: 0xeae1cf, secondaryColor: 0x263f63 },
  { id: 'linen_chinos', label: 'Olive Linen & Khaki Chinos', gender: 'M', primaryColor: 0x5c7356, secondaryColor: 0xb7a07d },
  { id: 'blazer_casual', label: 'Charcoal Blazer & Tee', gender: 'M', primaryColor: 0x2b313a, secondaryColor: 0xd4cfc4 },
  { id: 'polo_indigo', label: 'Deccan Saffron Polo', gender: 'M', primaryColor: 0xc97b32, secondaryColor: 0x2f3b4a },
  { id: 'saree_modern', label: 'Teal Silk Saree', gender: 'F', primaryColor: 0x1d6f72, secondaryColor: 0xd8a84e },
  { id: 'kurti_jeans', label: 'Maroon Kurti & Denim', gender: 'F', primaryColor: 0x82303c, secondaryColor: 0x294161 },
];

export function generateCitizenIdentity(generation: number, seed?: number): CitizenIdentity {
  const s = Math.abs(seed ?? generation * 37 + 13);
  const outfit = OUTFIT_CATALOG[s % OUTFIT_CATALOG.length];
  const pool = outfit.gender === 'M' ? MALE_NAMES : FEMALE_NAMES;
  const name = pool[(s + generation) % pool.length];
  return {
    name,
    gender: outfit.gender,
    outfit: outfit.id,
    outfitLabel: outfit.label,
    primaryColor: outfit.primaryColor,
    secondaryColor: outfit.secondaryColor,
    generation,
  };
}

export function getSplineStopLabelKey(t: number): 'stopSkyline' | 'stopCharminar' | 'stopTankBund' | 'stopHouse' {
  if (t < 0.22) return 'stopSkyline';
  if (t < 0.52) return 'stopCharminar';
  if (t < 0.82) return 'stopTankBund';
  return 'stopHouse';
}
