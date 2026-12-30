import type { AabbCollider, RoadSegment, Vec2, VenuePin } from './types';

// World Coordinate Layout (meters, Y-up, center = Hussain Sagar Lake)
// North (-Z): Secunderabad & Player's Hyderabadi Courtyard House
// Center (0, 0): Hussain Sagar Lake + Buddha Statue monolith island + Tank Bund
// West (-X): HITEC City glass towers, Jubilee/Banjara Hills, KBR Park, Amusement Park
// South (+Z): Old City, Charminar four-arch plaza, Bazaar, Irani Café, Musi River, Railway

export const WORLD_HALF_EXTENT = 165;

export const LAKE_CENTER: Vec2 = { x: 0, z: -2 };
export const LAKE_RX = 38;
export const LAKE_RZ = 26;
export const BUDDHA_ISLAND_POS: Vec2 = { x: 0, z: -2 };
export const BUDDHA_ISLAND_RADIUS = 7.5;

export const PLAYER_HOUSE_POS: Vec2 = { x: 18, z: -88 };
export const PLAYER_SPAWN_POS: Vec2 = { x: 18, z: -76 };
export const PLAYER_SPAWN_YAW = 0; // Facing +Z toward Tank Bund & Charminar vista

export const CHARMINAR_POS: Vec2 = { x: 2, z: 86 };
export const FERRIS_WHEEL_POS: Vec2 = { x: -84, z: 18 };
export const STAGE_POS: Vec2 = { x: -64, z: 42 };
export const RAIL_Z = 114;

export const PARK_ZONES = [
  { id: 'indira_park', name: 'Indira Park', x: 54, z: -6, rx: 14, rz: 18 },
  { id: 'sanjiviah_park', name: 'Sanjiviah Park', x: -12, z: -48, rx: 22, rz: 10 },
  { id: 'kbr_park', name: 'KBR National Park', x: -78, z: -42, rx: 20, rz: 18 },
  { id: 'mir_alam', name: 'Nehru Zoo Park', x: -62, z: 96, rx: 20, rz: 14 },
];

export const MUSI_RIVER_Z = 56;
export const MUSI_RIVER_WIDTH = 12;

export const ROAD_SEGMENTS: RoadSegment[] = [
  // Tank Bund & Necklace Road ring around Hussain Sagar
  { id: 'tank_bund_e', x1: 44, z1: -34, x2: 44, z2: 34, width: 12, major: true, label: 'Tank Bund' },
  { id: 'necklace_w', x1: -44, z1: -34, x2: -44, z2: 34, width: 11, major: true, label: 'Necklace Rd' },
  { id: 'necklace_n', x1: -44, z1: -34, x2: 44, z2: -34, width: 11, major: true, label: 'PVNR Marg' },
  { id: 'necklace_s', x1: -44, z1: 34, x2: 44, z2: 34, width: 12, major: true, label: 'Abids–Tank Bund' },

  // North corridor to Secunderabad & Player House
  { id: 'sec_main', x1: 0, z1: -34, x2: 0, z2: -128, width: 11, major: true, label: 'NH-7 Secunderabad' },
  { id: 'home_lane', x1: -28, z1: -72, x2: 56, z2: -72, width: 9, major: false, label: 'Home Lane' },

  // West corridor to HITEC City & Amusement Park
  { id: 'hitec_avenue', x1: -44, z1: -6, x2: -132, z2: -6, width: 12, major: true, label: 'HITEC Avenue' },
  { id: 'hitec_loop_n', x1: -116, z1: -6, x2: -116, z2: -68, width: 9, major: false, label: 'Madhapur Rd' },
  { id: 'jubilee_s', x1: -72, z1: -6, x2: -72, z2: 68, width: 10, major: true, label: 'Jubilee–Film Nagar' },
  { id: 'event_spur', x1: -116, z1: 34, x2: -44, z2: 34, width: 9, major: false, label: 'Event Grounds' },

  // East corridor
  { id: 'uppal_rd', x1: 44, z1: -6, x2: 124, z2: -6, width: 10, major: true, label: 'Uppal Hwy' },
  { id: 'east_ring', x1: 92, z1: -72, x2: 92, z2: 86, width: 9, major: false, label: 'LB Nagar Bypass' },

  // South corridor across Musi bridge into Old City & Charminar
  { id: 'charminar_n', x1: 0, z1: 34, x2: 0, z2: 128, width: 12, major: true, label: 'Charminar Rd' },
  { id: 'bazaar_ew', x1: -72, z1: 86, x2: 92, z2: 86, width: 10, major: true, label: 'Laad Bazaar' },
  { id: 'afzalgunj_ew', x1: -44, z1: 68, x2: 44, z2: 68, width: 8, major: false, label: 'Afzalgunj' },
];

export const VENUE_PINS: VenuePin[] = [
  {
    id: 'player_house',
    nameKey: 'legend_home',
    defaultName: 'Courtyard House',
    category: 'home',
    district: 'secunderabad',
    x: PLAYER_HOUSE_POS.x,
    z: PLAYER_HOUSE_POS.z + 10,
    interactRadius: 6,
  },
  {
    id: 'sec_rail_station',
    nameKey: 'legend_railway',
    defaultName: 'Secunderabad Junction',
    category: 'railway',
    district: 'secunderabad',
    x: -36,
    z: -94,
    interactRadius: 7,
  },
  {
    id: 'nimrah_cafe',
    nameKey: 'legend_cafe',
    defaultName: 'Charminar Irani Café',
    category: 'cafe',
    district: 'old_city',
    x: 20,
    z: 78,
    interactRadius: 5.5,
  },
  {
    id: 'begumpet_hotel',
    nameKey: 'legend_hotel',
    defaultName: 'Taj Deccan Suites',
    category: 'hotel',
    district: 'hussain_sagar',
    x: -54,
    z: -24,
    interactRadius: 6,
  },
  {
    id: 'prasads_cinema',
    nameKey: 'legend_cinema',
    defaultName: 'Necklace IMAX',
    category: 'cinema',
    district: 'hussain_sagar',
    x: -56,
    z: 14,
    interactRadius: 6,
  },
  {
    id: 'yashoda_hospital',
    nameKey: 'legend_hospital',
    defaultName: 'City Care Hospital',
    category: 'hospital',
    district: 'secunderabad',
    x: 68,
    z: -56,
    interactRadius: 6,
  },
  {
    id: 'jubilee_lounge',
    nameKey: 'legend_pub',
    defaultName: 'Jubilee Rooftop Lounge',
    category: 'pub',
    district: 'hitec_city',
    x: -98,
    z: -24,
    interactRadius: 6,
  },
  {
    id: 'amusement_wheel',
    nameKey: 'legend_amusement',
    defaultName: 'Deccan Ferris Park',
    category: 'amusement',
    district: 'hitec_city',
    x: FERRIS_WHEEL_POS.x + 12,
    z: FERRIS_WHEEL_POS.z,
    interactRadius: 7,
  },
  {
    id: 'event_stage',
    nameKey: 'legend_stage',
    defaultName: 'Public Amphitheater',
    category: 'stage',
    district: 'hitec_city',
    x: STAGE_POS.x,
    z: STAGE_POS.z,
    interactRadius: 6.5,
  },
  {
    id: 'assembly_govt',
    nameKey: 'legend_govt',
    defaultName: 'Telangana Secretariat',
    category: 'govt',
    district: 'hussain_sagar',
    x: 62,
    z: 28,
    interactRadius: 7,
  },
  {
    id: 'falaknuma_rail',
    nameKey: 'legend_railway',
    defaultName: 'Falaknuma Rail Siding',
    category: 'railway',
    district: 'old_city',
    x: 34,
    z: 108,
    interactRadius: 7,
  },
  {
    id: 'paradise_cafe',
    nameKey: 'legend_cafe',
    defaultName: 'Paradise Biryani House',
    category: 'cafe',
    district: 'secunderabad',
    x: -16,
    z: -60,
    interactRadius: 5.5,
  },
];

// Traffic closed spline loops
export const TRAFFIC_LOOPS: Vec2[][] = [
  // Tank Bund / Necklace Road loop (clockwise)
  [
    { x: 41.5, z: -31 },
    { x: 41.5, z: 31 },
    { x: -41.5, z: 31 },
    { x: -41.5, z: -31 },
  ],
  // Outer north-south avenue loop
  [
    { x: 3.0, z: -69 },
    { x: 3.0, z: 83 },
    { x: 89, z: 83 },
    { x: 89, z: -69 },
  ],
  // HITEC City / Jubilee loop
  [
    { x: -47, z: -3 },
    { x: -113, z: -3 },
    { x: -113, z: 31 },
    { x: -47, z: 31 },
  ],
];

// Spawn points for organic street crime disturbances
export const CRIME_HOTSPOTS: Array<{ x: number; z: number; district: VenuePin['district'] }> = [
  { x: 16, z: 96, district: 'old_city' },
  { x: -18, z: 80, district: 'old_city' },
  { x: -88, z: -12, district: 'hitec_city' },
  { x: -58, z: 32, district: 'hitec_city' },
  { x: 52, z: 12, district: 'hussain_sagar' },
  { x: -48, z: 4, district: 'hussain_sagar' },
  { x: 36, z: -66, district: 'secunderabad' },
  { x: -14, z: -80, district: 'secunderabad' },
];

// Simplified static building colliders matching 3D geometry placement
export const STATIC_COLLIDERS: AabbCollider[] = [
  // Player House walls (leaving front gate opening open)
  { id: 'house_body', minX: PLAYER_HOUSE_POS.x - 10, maxX: PLAYER_HOUSE_POS.x + 10, minZ: PLAYER_HOUSE_POS.z - 8, maxZ: PLAYER_HOUSE_POS.z + 2, height: 7, kind: 'building' },
  // Charminar 4 corner piers (allowing walking through the central arches!)
  { id: 'char_nw', minX: CHARMINAR_POS.x - 9.5, maxX: CHARMINAR_POS.x - 4.0, minZ: CHARMINAR_POS.z - 9.5, maxZ: CHARMINAR_POS.z - 4.0, height: 22, kind: 'monument' },
  { id: 'char_ne', minX: CHARMINAR_POS.x + 4.0, maxX: CHARMINAR_POS.x + 9.5, minZ: CHARMINAR_POS.z - 9.5, maxZ: CHARMINAR_POS.z - 4.0, height: 22, kind: 'monument' },
  { id: 'char_sw', minX: CHARMINAR_POS.x - 9.5, maxX: CHARMINAR_POS.x - 4.0, minZ: CHARMINAR_POS.z + 4.0, maxZ: CHARMINAR_POS.z + 9.5, height: 22, kind: 'monument' },
  { id: 'char_se', minX: CHARMINAR_POS.x + 4.0, maxX: CHARMINAR_POS.x + 9.5, minZ: CHARMINAR_POS.z + 4.0, maxZ: CHARMINAR_POS.z + 9.5, height: 22, kind: 'monument' },
  // Irani Cafe building
  { id: 'irani_cafe', minX: 24, maxX: 36, minZ: 70, maxZ: 80, height: 8, kind: 'building' },
  // HITEC City signature towers
  { id: 'hitec_t1', minX: -102, maxX: -86, minZ: -38, maxZ: -20, height: 42, kind: 'building' },
  { id: 'hitec_t2', minX: -128, maxX: -112, minZ: -36, maxZ: -18, height: 34, kind: 'building' },
  { id: 'hitec_t3', minX: -140, maxX: -124, minZ: 8, maxZ: 28, height: 48, kind: 'building' },
  { id: 'hitec_t4', minX: -94, maxX: -80, minZ: -64, maxZ: -48, height: 28, kind: 'building' },
  // Secretariat & East civic towers
  { id: 'govt_bldg', minX: 66, maxX: 84, minZ: 18, maxZ: 42, height: 20, kind: 'building' },
  { id: 'hospital_bldg', minX: 62, maxX: 78, minZ: -66, maxZ: -48, height: 18, kind: 'building' },
];
