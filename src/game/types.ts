export type LanguageCode =
  | 'en'
  | 'hi'
  | 'te'
  | 'ta'
  | 'kn'
  | 'mr'
  | 'ur'
  | 'ml'
  | 'bn';

export type GraphicsPreset = 'low' | 'balanced' | 'high' | 'ultra' | 'cinematic';

export type GameModeState = 'title' | 'playing' | 'paused' | 'map' | 'gameover';

export type WeatherMode = 'clear' | 'monsoon';

export type DistrictId =
  | 'secunderabad'
  | 'hussain_sagar'
  | 'hitec_city'
  | 'old_city';

export type VenueCategory =
  | 'home'
  | 'hotel'
  | 'cinema'
  | 'hospital'
  | 'railway'
  | 'cafe'
  | 'pub'
  | 'amusement'
  | 'stage'
  | 'govt';

export type VehicleKind =
  | 'auto'
  | 'bike'
  | 'hatchback'
  | 'suv'
  | 'sedan'
  | 'bus'
  | 'luxury';

export type CrimeArchetype =
  | 'pickpocket'
  | 'mugger'
  | 'extortion'
  | 'armed_thug';

export type OutfitId =
  | 'kurta_denim'
  | 'linen_chinos'
  | 'blazer_casual'
  | 'polo_indigo'
  | 'saree_modern'
  | 'kurti_jeans';

export type ActivePanel =
  | null
  | { kind: 'dialogue'; crimeId: string }
  | { kind: 'house' }
  | { kind: 'venue'; venueId: string };

export interface Vec2 {
  x: number;
  z: number;
}

export interface AabbCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  kind: 'building' | 'wall' | 'water' | 'monument';
}

export interface VenuePin {
  id: string;
  nameKey: string;
  defaultName: string;
  category: VenueCategory;
  district: DistrictId;
  x: number;
  z: number;
  interactRadius: number;
}

export interface RoadSegment {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  major: boolean;
  label?: string;
}

export interface CitizenIdentity {
  name: string;
  gender: 'M' | 'F';
  outfit: OutfitId;
  outfitLabel: string;
  primaryColor: number;
  secondaryColor: number;
  generation: number;
}

export interface CrimeAlertSnapshot {
  id: string;
  archetype: CrimeArchetype;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  district: DistrictId;
  telegraphing: boolean;
  resolved: boolean;
}

export interface VehicleMapSnapshot {
  id: string;
  kind: VehicleKind;
  x: number;
  z: number;
  yaw: number;
  isPlayer: boolean;
}

export interface HudSnapshot {
  mode: GameModeState;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  ammo: number;
  maxAmmo: number;
  reserveAmmo: number;
  reloading: boolean;
  reloadProgress: number;
  weapon: 'melee' | 'pistol';
  aiming: boolean;
  blocking: boolean;
  sprinting: boolean;
  inVehicle: boolean;
  vehicleKind: VehicleKind | null;
  vehicleSpeedKmh: number;
  headlightsOn: boolean;
  reputation: number;
  resolvedCrimes: number;
  peacefulResolutions: number;
  moneyInr: number;
  clockHours: number;
  weather: WeatherMode;
  district: DistrictId;
  subtitle: string;
  contextPrompt: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  citizen: CitizenIdentity;
  previousCitizenName: string | null;
  crimes: CrimeAlertSnapshot[];
  vehicles: VehicleMapSnapshot[];
  activePanel: ActivePanel;
  waypoint: Vec2 | null;
  muted: boolean;
  splineProgress: number;
  savedVehicleKind: VehicleKind | null;
  comboCount: number;
}

export interface InputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  sprintToggle: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
  gas: boolean;
  brake: boolean;
  handbrake: boolean;
  hornHeld: boolean;
  aimHeld: boolean;
  blockHeld: boolean;
  // Edge-triggered one-shots
  justFight: boolean;
  justShoot: boolean;
  justReload: boolean;
  justDodge: boolean;
  justInteract: boolean;
  justSwitchWeapon: boolean;
  justHorn: boolean;
  justHeadlights: boolean;
  justToggleMap: boolean;
  justPause: boolean;
}
