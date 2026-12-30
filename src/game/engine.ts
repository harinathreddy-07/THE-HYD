import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  ActivePanel,
  CitizenIdentity,
  CrimeArchetype,
  GameModeState,
  GraphicsPreset,
  HudSnapshot,
  InputState,
  LanguageCode,
  OutfitId,
  Vec2,
  VehicleKind,
  WeatherMode,
} from './types';
import {
  CHARMINAR_POS,
  CRIME_HOTSPOTS,
  FERRIS_WHEEL_POS,
  LAKE_CENTER,
  LAKE_RX,
  LAKE_RZ,
  MUSI_RIVER_WIDTH,
  MUSI_RIVER_Z,
  PARK_ZONES,
  PLAYER_HOUSE_POS,
  PLAYER_SPAWN_POS,
  PLAYER_SPAWN_YAW,
  RAIL_Z,
  ROAD_SEGMENTS,
  STAGE_POS,
  STATIC_COLLIDERS,
  TRAFFIC_LOOPS,
  VENUE_PINS,
  WORLD_HALF_EXTENT,
} from './worldData';
import {
  OUTFIT_CATALOG,
  advanceClockHours,
  clampDt,
  clampReputation,
  computeDeescalationResult,
  computeMeleeDamage,
  computeSkyLighting,
  generateCitizenIdentity,
  getDistrictAt,
  resolvePlayerCollisions,
} from './rules';
import { t } from './localization';
import {
  buildBuddhaStatueIsland,
  buildCharminar,
  buildCurvedPalmTree,
  buildDeccanHillRange,
  buildFerrisWheel,
  buildHumanMesh,
  buildPlayerHouse,
  buildTrain,
  buildVehicleMesh,
  createProceduralTextures,
  createSharedMaterials,
  type ArticulatedHuman,
  type ProceduralTexturePack,
  type SharedMaterials,
} from './proceduralAssets';
import {
  createAtmosphericSky,
  createPostFxPipeline,
  createRealisticWaterMaterial,
  type AtmosphericSkyRig,
  type PostFxPipeline,
  type RealisticWaterSurface,
} from './skyAndWater';
import { AudioDspEngine } from './audio';

// Module-scope scratch math helpers (zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

interface VehicleEntity {
  id: string;
  kind: VehicleKind;
  mesh: THREE.Group;
  headlightMeshes: THREE.Mesh[];
  brakeMeshes: THREE.Mesh[];
  wheels: THREE.Mesh[];
  headlightBeams: THREE.Mesh[];
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  isAi: boolean;
  loopIdx: number;
  wpIdx: number;
  parked: boolean;
}

interface NpcEntity {
  id: string;
  actor: ArticulatedHuman;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  walkPhase: number;
  axis: 'x' | 'z';
  minBound: number;
  maxBound: number;
  dir: number;
  jogging: boolean;
  fleeTimer: number;
}

interface CrimeEntity {
  id: string;
  archetype: CrimeArchetype;
  actor: ArticulatedHuman;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  district: ReturnType<typeof getDistrictAt>;
  attackTimer: number;
  telegraphTimer: number;
  hitFlashTimer: number;
  koTimer: number;
  resolved: boolean;
  peaceful: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: number;
}

const PARTICLE_POOL_SIZE = 160;
const SKIN_TONES = [0xc99672, 0xb6825c, 0x9c6844, 0xd4a682, 0x8d5b3b];

export class DeccanChroniclesEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: HudSnapshot) => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyRig: AtmosphericSkyRig;
  private lakeWater: RealisticWaterSurface;
  private musiWater: RealisticWaterSurface;
  private postFx: PostFxPipeline | null = null;
  private sunDir = new THREE.Vector3(0.55, 0.62, -0.45).normalize();
  private elapsedSec = 0;
  private textures: ProceduralTexturePack;
  private mats: SharedMaterials;
  private roadMats: THREE.MeshStandardMaterial[] = [];
  private audio = new AudioDspEngine();

  private playerActor: ArticulatedHuman;
  private ferrisWheel: THREE.Group;
  private trainGroup: THREE.Group;
  private trainX = -110;
  private rainLines: THREE.LineSegments;
  private waypointBeacon: THREE.Mesh;
  private homeBeacon: THREE.Mesh;
  private houseGroup: THREE.Group;
  private fireTimer = 2.0;

  private vehicles: VehicleEntity[] = [];
  private npcs: NpcEntity[] = [];
  private crimes: CrimeEntity[] = [];
  private particlePool: Particle[] = [];
  private particleInstanced: THREE.InstancedMesh;

  private introSpline: THREE.CatmullRomCurve3;
  private introLookSpline: THREE.CatmullRomCurve3;

  // Game state
  private mode: GameModeState = 'title';
  private lang: LanguageCode = 'en';
  private graphicsPreset: GraphicsPreset = 'high';
  private weather: WeatherMode = 'clear';
  private clockHours = 10.2; // Crisp bright daylight like Reference 3!
  private splineProgress = 0.0;
  private splineTarget = 0.0;
  private entryBlend = 1.0; // < 1 while smoothly blending from showcase into gameplay
  private entryStartPos = new THREE.Vector3();
  private entryStartLook = new THREE.Vector3();

  private citizen: CitizenIdentity = generateCitizenIdentity(1);
  private previousCitizenName: string | null = null;
  private hp = 100;
  private maxHp = 100;
  private stamina = 100;
  private maxStamina = 100;
  private ammo = 12;
  private maxAmmo = 12;
  private reserveAmmo = 48;
  private reloadTimer = 0;
  private weapon: 'melee' | 'pistol' = 'melee';
  private comboStep = 0;
  private comboWindow = 0;
  private attackCooldown = 0;
  private dodgeTimer = 0;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private timeScale = 1.0;
  private deathDelay = 0;
  private walkDist = 0;

  private playerX = PLAYER_SPAWN_POS.x;
  private playerZ = PLAYER_SPAWN_POS.z + 4; // Standing clearly on open Home Lane south of house gate
  private playerYaw = PLAYER_SPAWN_YAW;
  private camYaw = PLAYER_SPAWN_YAW + Math.PI; // Camera behind player (-Z), looking forward (+Z) toward city!
  private camPitch = 0.18;
  private camCurPos = new THREE.Vector3(PLAYER_SPAWN_POS.x, 3.6, PLAYER_SPAWN_POS.z - 2.8);
  private camCurLook = new THREE.Vector3(PLAYER_SPAWN_POS.x, 1.7, PLAYER_SPAWN_POS.z + 8);

  private activeVehicle: VehicleEntity | null = null;
  private savedVehicleKind: VehicleKind | null = 'luxury';
  private headlightsOn = false;
  private reputation = 62;
  private resolvedCrimes = 0;
  private peacefulResolutions = 0;
  private moneyInr = 2500;
  private activePanel: ActivePanel = null;
  private waypoint: Vec2 | null = null;
  private subtitle = '';
  private subtitleTimer = 0;
  private contextPrompt: string | null = null;
  private stepAccum = 0;
  private crimeSpawnTimer = 6;
  private nextCrimeSeq = 1;

  // Input state
  private keys = new Set<string>();
  private input: InputState = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    sprintToggle: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
    gas: false,
    brake: false,
    handbrake: false,
    hornHeld: false,
    aimHeld: false,
    blockHeld: false,
    justFight: false,
    justShoot: false,
    justReload: false,
    justDodge: false,
    justInteract: false,
    justSwitchWeapon: false,
    justHorn: false,
    justHeadlights: false,
    justToggleMap: false,
    justPause: false,
  };
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchLookDragging = false;
  private touchLookLastX = 0;
  private touchLookLastY = 0;

  private frameId = 0;
  private lastTime = 0;
  private snapshotTimer = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, onSnapshot: (snap: HudSnapshot) => void, autostart = false) {
    this.container = container;
    this.onSnapshot = onSnapshot;

    // Software WebGL guard (strictly per threejs skill — never alters scene content!)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2d72b8);
    this.scene.fog = new THREE.FogExp2(0x9ec0da, 0.0038);

    // Atmospheric Rayleigh/Mie Sky Dome with sun glow & drifting clouds
    this.skyRig = createAtmosphericSky();
    this.scene.add(this.skyRig.mesh);

    // Studio RoomEnvironment for crisp metallic & glass reflections across all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.5,
      540,
    );

    // High-contrast GTA 5 Los Santos sunlit warm-key / cool-fill lighting rig
    this.sunLight = new THREE.DirectionalLight(0xfff0d0, 2.75);
    this.sunLight.position.set(62, 84, -45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.5;
    this.scene.add(this.sunLight, this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x7fb4e8, 0x453e2e, 0.78);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x7caad8, 0.52);
    this.rimLight.position.set(-55, 32, 65);
    this.scene.add(this.rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createSharedMaterials(this.textures);

    // Realistic animated Fresnel sky-reflective water shaders for Hussain Sagar & Musi River
    this.lakeWater = createRealisticWaterMaterial(true, LAKE_CENTER.x, LAKE_CENTER.z, LAKE_RX, LAKE_RZ);
    this.musiWater = createRealisticWaterMaterial(false, 0, MUSI_RIVER_Z, WORLD_HALF_EXTENT, MUSI_RIVER_WIDTH * 0.5);

    // GPU Post-Processing pipeline (EffectComposer + UnrealBloomPass + GTA 5 filmic color grading)
    if (!this.isSoftwareGl) {
      this.postFx = createPostFxPipeline(this.renderer, this.scene, this.camera);
    }

    // Build Intro Showcase Catmull-Rom Spline (t=0 Hussain Sagar vista -> 0.33 Charminar -> 0.66 Tank Bund -> 1.0 Player House)
    this.introSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(64, 34, -48), // t = 0.00 Hussain Sagar + Buddha + HITEC skyline
      new THREE.Vector3(-12, 22, 18), // t ~ 0.18
      new THREE.Vector3(24, 15, 62), // t = 0.33 Charminar plaza swoop
      new THREE.Vector3(-8, 12, 108), // Old city market view
      new THREE.Vector3(52, 11, 22), // t = 0.66 Tank Bund promenade
      new THREE.Vector3(46, 10, -40),
      new THREE.Vector3(PLAYER_HOUSE_POS.x + 12, 6.2, PLAYER_HOUSE_POS.z + 24), // t = 1.00 Player House gate
    ]);
    this.introLookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 10, 4), // Hussain Sagar & HITEC City
      new THREE.Vector3(-36, 14, 18),
      new THREE.Vector3(CHARMINAR_POS.x, 12, CHARMINAR_POS.z),
      new THREE.Vector3(CHARMINAR_POS.x, 14, CHARMINAR_POS.z),
      new THREE.Vector3(0, 6, -2), // Buddha statue
      new THREE.Vector3(PLAYER_HOUSE_POS.x, 4, PLAYER_HOUSE_POS.z),
      new THREE.Vector3(PLAYER_HOUSE_POS.x, 3.2, PLAYER_HOUSE_POS.z - 2),
    ]);

    // Build Hyderabad world
    const worldParts = this.buildWorld();
    this.ferrisWheel = worldParts.ferrisWheel;
    this.trainGroup = worldParts.trainGroup;
    this.houseGroup = worldParts.houseGroup;
    this.homeBeacon = worldParts.homeBeacon;
    this.waypointBeacon = worldParts.waypointBeacon;
    this.rainLines = worldParts.rainLines;

    // Pooled instanced particle ring buffer (zero GC!)
    const pGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    this.particleInstanced = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;
    this.scene.add(this.particleInstanced);
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particlePool.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 0, color: 0xffffff });
      _m4.makeTranslation(0, -999, 0);
      this.particleInstanced.setMatrixAt(i, _m4);
      this.particleInstanced.setColorAt(i, _color.setHex(0xffffff));
    }

    // Player character
    this.playerActor = buildHumanMesh(
      this.citizen.primaryColor,
      this.citizen.secondaryColor,
      this.citizen.gender,
      0xc4906a,
      this.mats,
    );
    this.playerActor.group.position.set(this.playerX, 0.05, this.playerZ);
    this.scene.add(this.playerActor.group);

    this.spawnVehiclesAndTraffic();
    this.spawnCitizens();
    this.spawnCrimeAt(0, 'pickpocket');
    this.spawnCrimeAt(2, 'extortion');
    this.applyTimeAndWeather(this.clockHours, this.weather);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (autostart) {
      this.startCity(true);
    } else {
      document.body.dataset.state = 'title';
      this.updateCameraShowcase(0.016);
    }

    this.emitSnapshot();
    this.lastTime = performance.now();
    this.skyRig.mesh.position.copy(this.camera.position);
    if (this.postFx && !this.isSoftwareGl) {
      this.postFx.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextFrame();
  }

  private buildWorld(): {
    ferrisWheel: THREE.Group;
    trainGroup: THREE.Group;
    houseGroup: THREE.Group;
    homeBeacon: THREE.Mesh;
    waypointBeacon: THREE.Mesh;
    rainLines: THREE.LineSegments;
  } {
    // Ground plane extending beyond play area to horizon fog (crisp grass/earth bump map!)
    const groundGeo = new THREE.PlaneGeometry(WORLD_HALF_EXTENT * 4.8, WORLD_HALF_EXTENT * 4.8);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.groundMap,
      bumpMap: this.textures.groundBump,
      bumpScale: 0.16,
      roughness: 0.94,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Sculpted jagged Deccan granite boulder & plateau hill range around horizon!
    const hillRange = buildDeccanHillRange(this.mats);
    this.scene.add(hillRange);

    // Lush Green Park Patches with subtle darker turf bump
    const parkMat = new THREE.MeshStandardMaterial({
      color: 0x3b5c2c,
      map: this.textures.groundMap,
      bumpMap: this.textures.groundBump,
      bumpScale: 0.12,
      roughness: 0.92,
      metalness: 0.0,
    });
    for (const p of PARK_ZONES) {
      const patch = new THREE.Mesh(new THREE.CircleGeometry(1, 24), parkMat);
      patch.rotation.x = -Math.PI / 2;
      patch.scale.set(p.rx, p.rz, 1);
      patch.position.set(p.x, 0.012, p.z);
      patch.receiveShadow = true;
      this.scene.add(patch);
    }

    // Hussain Sagar Lake with animated Fresnel sky reflection, sun glints & shoreline foam!
    const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 48), this.lakeWater.material);
    lake.rotation.x = -Math.PI / 2;
    lake.scale.set(LAKE_RX + 0.5, LAKE_RZ + 0.5, 1);
    lake.position.set(LAKE_CENTER.x, 0.024, LAKE_CENTER.z);
    this.scene.add(lake);

    // Stone shoreline retaining embankment around Tank Bund + decorative promenade benches
    const bundWall = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 58), this.mats.limeCream);
    bundWall.position.set(37.2, 0.52, -2);
    bundWall.castShadow = true;
    bundWall.receiveShadow = true;
    this.scene.add(bundWall);
    const bundCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 58.2), this.mats.curbStone);
    bundCap.position.set(37.2, 1.08, -2);
    this.scene.add(bundCap);
    for (let bz = -24; bz <= 20; bz += 11) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 2.2), this.mats.teakWood);
      bench.position.set(39.4, 0.42, bz);
      bench.castShadow = true;
      this.scene.add(bench);
    }

    // Dignified Sculpted Buddha Statue Monolith Island
    const buddha = buildBuddhaStatueIsland(this.mats);
    buddha.position.set(LAKE_CENTER.x, 0, LAKE_CENTER.z);
    this.scene.add(buddha);

    // Musi River animated reflective channel
    const musi = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_HALF_EXTENT * 2.3, MUSI_RIVER_WIDTH), this.musiWater.material);
    musi.rotation.x = -Math.PI / 2;
    musi.position.set(0, 0.02, MUSI_RIVER_Z);
    this.scene.add(musi);

    // High-res cracked/aggregate asphalt roads + raised beveled stone curbs + interlocking sidewalks!
    const polePositions: Array<[number, number, number]> = [];
    for (const seg of ROAD_SEGMENTS) {
      const dx = seg.x2 - seg.x1;
      const dz = seg.z2 - seg.z1;
      const len = Math.hypot(dx, dz);
      const cx = (seg.x1 + seg.x2) * 0.5;
      const cz = (seg.z1 + seg.z2) * 0.5;
      const angle = Math.atan2(dx, dz);

      const roadTex = this.textures.asphaltMap.clone();
      roadTex.needsUpdate = true;
      roadTex.wrapS = THREE.RepeatWrapping;
      roadTex.wrapT = THREE.RepeatWrapping;
      roadTex.repeat.set(1, Math.max(2, Math.round(len / 12)));
      const roughTex = this.textures.asphaltRough.clone();
      roughTex.needsUpdate = true;
      roughTex.wrapS = THREE.RepeatWrapping;
      roughTex.wrapT = THREE.RepeatWrapping;
      roughTex.repeat.set(1, Math.max(2, Math.round(len / 12)));
      const rMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: roadTex,
        bumpMap: this.textures.asphaltBump,
        bumpScale: 0.07,
        roughnessMap: roughTex,
        roughness: 0.88,
        metalness: 0.04,
      });
      this.roadMats.push(rMat);

      const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.width, len), rMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.rotation.z = -angle;
      roadMesh.position.set(cx, seg.major ? 0.052 : 0.04, cz);
      roadMesh.receiveShadow = true;
      this.scene.add(roadMesh);

      // Interlocking granite sidewalks with crisp curb edging
      const swWidth = 2.6;
      for (const side of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(swWidth, 0.10, len), this.mats.sidewalk);
        const nx = Math.cos(angle) * side * (seg.width * 0.5 + swWidth * 0.5);
        const nz = -Math.sin(angle) * side * (seg.width * 0.5 + swWidth * 0.5);
        sw.position.set(cx + nx, 0.05, cz + nz);
        sw.rotation.y = angle;
        sw.receiveShadow = true;
        this.scene.add(sw);

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, len), this.mats.curbStone);
        const cnx = Math.cos(angle) * side * (seg.width * 0.5 + 0.14);
        const cnz = -Math.sin(angle) * side * (seg.width * 0.5 + 0.14);
        curb.position.set(cx + cnx, 0.06, cz + cnz);
        curb.rotation.y = angle;
        curb.receiveShadow = true;
        this.scene.add(curb);
      }

      // Overhead streetlamps + poles
      const step = seg.major ? 22 : 26;
      const count = Math.floor(len / step);
      for (let i = 1; i < count; i++) {
        const f = i / count;
        const px = seg.x1 + dx * f;
        const pz = seg.z1 + dz * f;
        const side = i % 2 === 0 ? 1 : -1;
        const ox = Math.cos(angle) * side * (seg.width * 0.5 + 1.4);
        const oz = -Math.sin(angle) * side * (seg.width * 0.5 + 1.4);
        polePositions.push([px + ox, pz + oz, angle]);
      }
    }

    // Reference 3 compound walls with arched green wooden panels & trimmed hedges along Home Lane!
    const wallGroup = new THREE.Group();
    for (let x = -22; x <= 48; x += 6) {
      // Leave wide driveway open for Player House (x = 8..28)
      if (x >= 8 && x <= 28) continue;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), this.mats.limeCream);
      pillar.position.set(x, 1.1, -80.2);
      pillar.castShadow = true;
      wallGroup.add(pillar);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(5.3, 1.65, 0.25), this.mats.gateGreenWood);
      panel.position.set(x + 3, 1.05, -80.2);
      wallGroup.add(panel);

      const hedge = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.9, 1.0), this.mats.hedge);
      hedge.position.set(x + 3, 2.05, -81.1);
      wallGroup.add(hedge);
    }
    this.scene.add(wallGroup);

    // Foreground park streetscape across Home Lane (coping wall, bougainvillea planters, benches, chai kiosk)
    // Carefully kept outside sec_main (NH-7, x = -8.5..+8.5) and Home Lane sidewalk (z = -79..-64.9)
    const fgGroup = new THREE.Group();
    const copingSpans: Array<[number, number]> = [
      [-26, -9.5],
      [9.5, 14.0],
      [24.0, 48.0],
    ];
    for (const [xStart, xEnd] of copingSpans) {
      const spanW = xEnd - xStart;
      const midX = (xStart + xEnd) * 0.5;
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.72, 0.55), this.mats.limeCream);
      lowWall.position.set(midX, 0.36, -62.5);
      lowWall.castShadow = true;
      lowWall.receiveShadow = true;
      fgGroup.add(lowWall);
      const wallCap = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.2, 0.14, 0.72), this.mats.curbStone);
      wallCap.position.set(midX, 0.77, -62.5);
      fgGroup.add(wallCap);
    }
    // Park entry stone bollards framing the central sightline toward Hussain Sagar
    for (const bx of [14.2, 23.8]) {
      const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 0.7), this.mats.limeWarm);
      bollard.position.set(bx, 0.68, -62.5);
      bollard.castShadow = true;
      fgGroup.add(bollard);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.86), this.mats.curbStone);
      cap.position.set(bx, 1.4, -62.5);
      fgGroup.add(cap);
    }
    // Teak benches along the green lawn facing Home Lane
    for (const bx of [11.6, 31.5]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.62), this.mats.teakWood);
      seat.position.set(bx, 0.48, -63.4);
      seat.castShadow = true;
      fgGroup.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.48, 0.1), this.mats.teakWood);
      back.position.set(bx, 0.78, -63.1);
      fgGroup.add(back);
      for (const lx of [-0.95, 0.95]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.56), this.mats.graniteDark);
        leg.position.set(bx + lx, 0.23, -63.4);
        fgGroup.add(leg);
      }
    }
    // Vibrant bougainvillea & hedge shrub clusters along the coping wall
    const bushColors = [0xc83e7e, 0xd66a35, 0x3b6e2d, 0xb8336a, 0x457834];
    const bushMats = bushColors.map(
      (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.86, metalness: 0.0 }),
    );
    const shrubCoords: Array<[number, number, number]> = [
      [-12, -61.2, 0.95], [10.4, -61.2, 0.82], [13.0, -61.2, 0.74],
      [25.2, -61.2, 0.82], [29.0, -61.2, 0.88], [35.5, -61.2, 0.92], [42.0, -61.2, 0.88],
      [13.4, -55.2, 0.68], [22.6, -55.2, 0.72],
    ];
    shrubCoords.forEach(([sx, sz, s], idx) => {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 * s, 1), bushMats[idx % bushMats.length]);
      bush.scale.set(1.3, 0.82, 1.0);
      bush.position.set(sx, 0.55 * s, sz);
      bush.castShadow = !this.isSoftwareGl;
      bush.receiveShadow = true;
      fgGroup.add(bush);
    });
    // Off-axis neighborhood Irani Chai & Tiffin kiosk overlooking Home Lane lawn
    const kioskX = 28.0;
    const kioskZ = -55.5;
    const kioskBase = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.1, 3.4), this.mats.limeWarm);
    kioskBase.position.set(kioskX, 1.55, kioskZ);
    kioskBase.castShadow = true;
    kioskBase.receiveShadow = true;
    fgGroup.add(kioskBase);
    const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.28, 3.9), this.mats.terracotta);
    kioskRoof.position.set(kioskX, 3.2, kioskZ);
    fgGroup.add(kioskRoof);
    const kioskAwning = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.14, 1.5), this.mats.terracotta);
    kioskAwning.position.set(kioskX, 2.35, kioskZ - 2.15);
    kioskAwning.rotation.x = 0.28;
    fgGroup.add(kioskAwning);
    const kioskCounter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.0, 0.65), this.mats.graniteDark);
    kioskCounter.position.set(kioskX, 0.5, kioskZ - 1.82);
    fgGroup.add(kioskCounter);
    const kioskSign = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.52, 0.18), this.mats.neonEmissives[0]);
    kioskSign.position.set(kioskX, 2.82, kioskZ - 1.76);
    fgGroup.add(kioskSign);
    this.scene.add(fgGroup);

    // Bridge guardrails over Musi River
    for (const bx of [0, -72, 92]) {
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, MUSI_RIVER_WIDTH + 3), this.mats.limeWarm);
        rail.position.set(bx + side * 6.5, 0.65, MUSI_RIVER_Z);
        this.scene.add(rail);
      }
    }

    // Charminar Four-Arch Monument
    const charminar = buildCharminar(this.mats);
    charminar.position.set(CHARMINAR_POS.x, 0, CHARMINAR_POS.z);
    this.scene.add(charminar);

    // Old City Bazaar Stalls & Irani Café
    const irani = new THREE.Mesh(new THREE.BoxGeometry(12, 6.8, 9.5), this.mats.limeWarm);
    irani.position.set(30, 3.4, 75);
    irani.castShadow = true;
    this.scene.add(irani);
    const iraniSign = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.0, 0.3), this.mats.neonEmissives[0]);
    iraniSign.position.set(30, 5.2, 70.1);
    this.scene.add(iraniSign);
    const iraniAwning = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.35, 3.2), this.mats.terracotta);
    iraniAwning.position.set(30, 3.4, 69.2);
    this.scene.add(iraniAwning);

    // Market canopies & stalls surrounding Charminar plaza
    const stallGeo = new THREE.BoxGeometry(3.8, 0.3, 3.4);
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const idx = i % 4;
      const sx = side * (16 + idx * 1.5);
      const sz = 76 + idx * 7.5;
      const canopy = new THREE.Mesh(stallGeo, this.mats.neonEmissives[i % this.mats.neonEmissives.length]);
      canopy.position.set(sx, 2.8, sz);
      this.scene.add(canopy);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 6), this.mats.graniteDark);
      pole.position.set(sx, 1.4, sz);
      this.scene.add(pole);
    }

    // Player's Enterable Hyderabadi Courtyard House
    const houseGroup = buildPlayerHouse(this.mats);
    houseGroup.position.set(PLAYER_HOUSE_POS.x, 0, PLAYER_HOUSE_POS.z);
    this.scene.add(houseGroup);

    // HITEC City glass skyscrapers with reflective podiums, crown LED strips, rooftop HVAC penthouses & spire antennas!
    const towerSpecs = [
      { x: -94, z: -29, w: 16, d: 16, h: 46 },
      { x: -120, z: -27, w: 15, d: 15, h: 38 },
      { x: -132, z: 18, w: 16, d: 18, h: 54 },
      { x: -87, z: -56, w: 14, d: 14, h: 32 },
      { x: -108, z: -60, w: 16, d: 12, h: 40 },
      { x: -64, z: -26, w: 14, d: 14, h: 29 },
      { x: -130, z: -56, w: 16, d: 16, h: 48 },
    ];
    for (let i = 0; i < towerSpecs.length; i++) {
      const ts = towerSpecs[i];
      // Ground-floor architectural granite podium
      const podium = new THREE.Mesh(new THREE.BoxGeometry(ts.w + 2.4, 4.5, ts.d + 2.4), this.mats.graniteDark);
      podium.position.set(ts.x, 2.25, ts.z);
      podium.castShadow = true;
      podium.receiveShadow = true;
      this.scene.add(podium);

      const tower = new THREE.Mesh(new THREE.BoxGeometry(ts.w, ts.h, ts.d), this.mats.glassTower);
      tower.position.set(ts.x, ts.h * 0.5, ts.z);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.scene.add(tower);

      // Crown mechanical parapet + glowing architectural accent strip
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(ts.w + 0.7, 1.4, ts.d + 0.7), this.mats.graniteDark);
      parapet.position.set(ts.x, ts.h + 0.5, ts.z);
      this.scene.add(parapet);
      const crownStrip = new THREE.Mesh(
        new THREE.BoxGeometry(ts.w + 0.85, 0.52, ts.d + 0.85),
        this.mats.neonEmissives[i % this.mats.neonEmissives.length],
      );
      crownStrip.position.set(ts.x, ts.h - 0.8, ts.z);
      this.scene.add(crownStrip);

      // Rooftop HVAC penthouse & spire antenna
      const penthouse = new THREE.Mesh(new THREE.BoxGeometry(ts.w * 0.45, 3.6, ts.d * 0.42), this.mats.curbStone);
      penthouse.position.set(ts.x, ts.h + 2.4, ts.z);
      this.scene.add(penthouse);
      if (i % 2 === 0) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.35, 11, 8), this.mats.chrome);
        spire.position.set(ts.x, ts.h + 9.2, ts.z);
        this.scene.add(spire);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), this.mats.neonEmissives[2]);
        beacon.position.set(ts.x, ts.h + 14.8, ts.z);
        this.scene.add(beacon);
      }
    }

    // Secretariat (Govt Bldg) & City Care Hospital
    const govt = new THREE.Mesh(new THREE.BoxGeometry(18, 16, 24), this.mats.limeCream);
    govt.position.set(75, 8, 30);
    govt.castShadow = true;
    this.scene.add(govt);
    const govtDome = new THREE.Mesh(new THREE.SphereGeometry(5.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), this.mats.limeWarm);
    govtDome.position.set(75, 16, 30);
    this.scene.add(govtDome);

    const hosp = new THREE.Mesh(new THREE.BoxGeometry(16, 15, 18), this.mats.limePastel);
    hosp.position.set(70, 7.5, -57);
    hosp.castShadow = true;
    this.scene.add(hosp);
    const hospCross = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 1.0), this.mats.neonEmissives[2]);
    hospCross.position.set(61.8, 10, -57);
    this.scene.add(hospCross);

    // Residential Hyderabadi neighborhood houses around Secunderabad & East
    const houseCoords = [
      [-18, -94], [-38, -82], [44, -90], [58, -88], [108, -32], [110, 24],
      [-26, 100], [42, 98], [64, 72], [72, 96],
    ];
    for (let i = 0; i < houseCoords.length; i++) {
      const [hx, hz] = houseCoords[i];
      const h = 6 + (i % 3) * 2.5;
      const hm = i % 3 === 0 ? this.mats.limeCream : i % 3 === 1 ? this.mats.limeWarm : this.mats.limePastel;
      const b = new THREE.Mesh(new THREE.BoxGeometry(10, h, 8.5), hm);
      b.position.set(hx, h * 0.5, hz);
      b.castShadow = true;
      this.scene.add(b);
      const r = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 9.1), this.mats.terracotta);
      r.position.set(hx, h + 0.25, hz);
      this.scene.add(r);
    }

    // Amusement Park Rotating Ferris Wheel & Public Amphitheater Stage
    const ferris = buildFerrisWheel(this.mats);
    ferris.group.position.set(FERRIS_WHEEL_POS.x, 0, FERRIS_WHEEL_POS.z);
    this.scene.add(ferris.group);

    const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 8), this.mats.graniteDark);
    stageDeck.position.set(STAGE_POS.x, 0.6, STAGE_POS.z);
    this.scene.add(stageDeck);
    const stageArch = new THREE.Mesh(new THREE.TorusGeometry(6, 0.4, 8, 20, Math.PI), this.mats.neonEmissives[0]);
    stageArch.position.set(STAGE_POS.x, 1.2, STAGE_POS.z);
    this.scene.add(stageArch);

    // South Central Railway Corridor (Reference 1!)
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(280, 0.22, 6.2), this.mats.graniteDark);
    ballast.position.set(0, 0.11, RAIL_Z);
    this.scene.add(ballast);
    for (const rz of [-1.4, 1.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(280, 0.18, 0.16), this.mats.railSteel);
      rail.position.set(0, 0.3, RAIL_Z + rz);
      this.scene.add(rail);
    }
    // Railway overhead signal gantries
    for (let gx = -90; gx <= 90; gx += 45) {
      const gantry = new THREE.Group();
      for (const gz of [-3.6, 3.6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.5, 0.45), this.mats.railSteel);
        leg.position.set(gx, 3.75, RAIL_Z + gz);
        gantry.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 7.8), this.mats.railSteel);
      beam.position.set(gx, 7.3, RAIL_Z);
      gantry.add(beam);
      const sig = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.4), this.mats.neonEmissives[2]);
      sig.position.set(gx, 6.6, RAIL_Z + 1.5);
      gantry.add(sig);
      this.scene.add(gantry);
    }
    const trainGroup = buildTrain(this.mats);
    trainGroup.position.set(this.trainX, 0.3, RAIL_Z);
    this.scene.add(trainGroup);

    // GPU Instanced Streetlamps (all poles batched!)
    const lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.2, 6);
    const lampBulbGeo = new THREE.SphereGeometry(0.28, 8, 6);
    const poleInst = new THREE.InstancedMesh(lampPoleGeo, this.mats.graniteDark, polePositions.length);
    const bulbInst = new THREE.InstancedMesh(lampBulbGeo, this.mats.lampBulbMat, polePositions.length);
    polePositions.forEach(([px, pz], i) => {
      _m4.makeTranslation(px, 3.1, pz);
      poleInst.setMatrixAt(i, _m4);
      _m4.makeTranslation(px, 6.35, pz);
      bulbInst.setMatrixAt(i, _m4);
    });
    poleInst.computeBoundingSphere();
    bulbInst.computeBoundingSphere();
    this.scene.add(poleInst, bulbInst);

    // GPU Instanced Multi-Cluster Broadleaf Neem/Banyan Shade Trees (NO lollipop spheres!)
    const treePositions: Array<[number, number, number]> = [];
    for (const p of PARK_ZONES) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + p.x * 0.1;
        const r = 0.35 + (i % 3) * 0.25;
        treePositions.push([p.x + Math.cos(a) * p.rx * r, p.z + Math.sin(a) * p.rz * r, 0.85 + (i % 4) * 0.16]);
      }
    }
    // Trees framing Tank Bund & Home Lane (keeping hero spawn sightline crystal clear!)
    for (let x = -28; x <= 52; x += 13) {
      if (Math.abs(x - PLAYER_HOUSE_POS.x) < 12) continue;
      treePositions.push([x, -63, 1.0 + (Math.abs(x) % 3) * 0.14]);
      treePositions.push([x, -83, 1.15]);
    }
    for (let z = -30; z <= 30; z += 12) {
      treePositions.push([51.5, z, 0.95]);
      treePositions.push([-51.5, z, 0.92]);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.48, 4.6, 8);
    const lobeGeo = new THREE.DodecahedronGeometry(1.95, 1);
    const lobesPerTree = 4;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, this.mats.bark, treePositions.length);
    const canopyInst = new THREE.InstancedMesh(lobeGeo, this.mats.foliageCluster, treePositions.length * lobesPerTree);
    trunkInst.castShadow = !this.isSoftwareGl;
    canopyInst.castShadow = !this.isSoftwareGl;
    canopyInst.receiveShadow = true;

    const lobeOffsets: Array<[number, number, number, number]> = [
      [0.0, 5.6, 0.0, 1.15],
      [1.35, 4.9, 0.85, 0.86],
      [-1.25, 4.85, -0.75, 0.88],
      [0.2, 5.0, -1.2, 0.8],
    ];
    let lobeIdx = 0;
    treePositions.forEach(([tx, tz, s], i) => {
      _scale.set(s, s, s);
      _euler.set((i % 3 - 1) * 0.05, i * 1.1, ((i + 1) % 3 - 1) * 0.04);
      _q.setFromEuler(_euler);
      _m4.compose(_v1.set(tx, 2.3 * s, tz), _q, _scale);
      trunkInst.setMatrixAt(i, _m4);

      lobeOffsets.forEach(([ox, oy, oz, ls], k) => {
        const yaw = i * 1.7 + k * 0.9;
        _euler.set(0.1 * k, yaw, 0.08 * (k - 1));
        _q.setFromEuler(_euler);
        const rx = ox * Math.cos(i) - oz * Math.sin(i);
        const rz = ox * Math.sin(i) + oz * Math.cos(i);
        _m4.compose(
          _v1.set(tx + rx * s, oy * s, tz + rz * s),
          _q,
          _scale.set(s * ls * 1.18, s * ls * 0.78, s * ls * 1.05),
        );
        canopyInst.setMatrixAt(lobeIdx, _m4);
        // Natural rich deep olive/emerald variation
        _color.setHSL(0.24 + ((i + k) % 5) * 0.015, 0.36, 0.56 + (k % 3) * 0.14);
        canopyInst.setColorAt(lobeIdx, _color);
        lobeIdx++;
      });
    });
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    this.scene.add(trunkInst, canopyInst);

    // Tall curved arching Hyderabad palm trees (clear of spawn camera & roads!)
    const palmCoords: Array<[number, number]> = [
      [10, -59.5], [34, -59.5], [-10.5, -59.5], [49, -18], [49, 14], [-49, -12], [-49, 18], [16, 72], [-16, 72],
    ];
    palmCoords.forEach(([px, pz], idx) => {
      const palm = buildCurvedPalmTree(this.mats, idx + 1);
      palm.position.set(px, 0, pz);
      this.scene.add(palm);
    });

    // Overhead utility wires along Home Lane (Reference 3 authenticity!)
    const wirePts: number[] = [];
    for (let x = -28; x <= 48; x += 12) {
      wirePts.push(x, 6.2, -66, x + 12, 6.2, -66);
      wirePts.push(x, 5.8, -66.5, x + 12, 5.8, -66.5);
    }
    const wireGeo = new THREE.BufferGeometry();
    wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3));
    const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: 0x1a1e24 }));
    this.scene.add(wires);

    // Soft breathing beacons for Player Home Gate & Map Waypoint
    const homeBeacon = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.14, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xe5a93c, transparent: true, opacity: 0.65 }),
    );
    homeBeacon.rotation.x = Math.PI / 2;
    homeBeacon.position.set(PLAYER_HOUSE_POS.x, 0.08, PLAYER_HOUSE_POS.z + 10);
    this.scene.add(homeBeacon);

    const waypointBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 36, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x3ec5c0, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }),
    );
    waypointBeacon.visible = false;
    this.scene.add(waypointBeacon);

    // Monsoon rain particle line buffer
    const rainCount = 360;
    const rainVerts = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 90;
      const ry = Math.random() * 34;
      const rz = (Math.random() - 0.5) * 90;
      rainVerts[i * 6] = rx;
      rainVerts[i * 6 + 1] = ry;
      rainVerts[i * 6 + 2] = rz;
      rainVerts[i * 6 + 3] = rx - 0.3;
      rainVerts[i * 6 + 4] = ry - 2.4;
      rainVerts[i * 6 + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainVerts, 3));
    const rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({ color: 0xc2dcf0, transparent: true, opacity: 0.52 }),
    );
    rainLines.visible = false;
    this.scene.add(rainLines);

    return { ferrisWheel: ferris.wheel, trainGroup, houseGroup, homeBeacon, waypointBeacon, rainLines };
  }

  private spawnVehiclesAndTraffic(): void {
    // Player's sleek metallic cobalt-blue sport sedan parked cleanly on Home Lane hero shot!
    this.addVehicle('hero_coupe', 'luxury', PLAYER_SPAWN_POS.x + 5.6, PLAYER_SPAWN_POS.z + 5.4, Math.PI * 0.34, false, -1, true, 0x164a96);
    // Iconic green/yellow auto-rickshaw nearby
    this.addVehicle('home_auto', 'auto', PLAYER_SPAWN_POS.x - 8, PLAYER_SPAWN_POS.z + 4.4, Math.PI * 0.12, false, -1, true);

    // Living AI Traffic along Hyderabad loops
    const trafficKinds: VehicleKind[] = ['auto', 'hatchback', 'suv', 'sedan', 'bike', 'bus', 'auto', 'luxury', 'sedan', 'suv', 'bike', 'hatchback'];
    for (let i = 0; i < trafficKinds.length; i++) {
      const loopIdx = i % TRAFFIC_LOOPS.length;
      const loop = TRAFFIC_LOOPS[loopIdx];
      const wpIdx = i % loop.length;
      const next = loop[(wpIdx + 1) % loop.length];
      const a = loop[wpIdx];
      const tPos = (i * 0.27) % 0.85;
      const vx = a.x + (next.x - a.x) * tPos;
      const vz = a.z + (next.z - a.z) * tPos;
      const yaw = Math.atan2(next.x - a.x, next.z - a.z);
      this.addVehicle(`ai_${i}`, trafficKinds[i], vx, vz, yaw, true, loopIdx, false);
    }
  }

  private addVehicle(
    id: string,
    kind: VehicleKind,
    x: number,
    z: number,
    yaw: number,
    isAi: boolean,
    loopIdx: number,
    parked: boolean,
    customColor?: number,
  ): VehicleEntity {
    const built = buildVehicleMesh(kind, this.mats, customColor);
    built.group.position.set(x, 0.052, z);
    built.group.rotation.y = yaw;
    this.scene.add(built.group);
    const v: VehicleEntity = {
      id,
      kind,
      mesh: built.group,
      headlightMeshes: built.headlightMeshes,
      brakeMeshes: built.brakeMeshes,
      wheels: built.wheels,
      headlightBeams: built.headlightBeams,
      x,
      z,
      yaw,
      speed: 0,
      steerAngle: 0,
      isAi,
      loopIdx,
      wpIdx: 0,
      parked,
    };
    this.vehicles.push(v);
    return v;
  }

  private spawnCitizens(): void {
    const citizenSpecs: Array<{
      axis: 'x' | 'z';
      fixed: number;
      min: number;
      max: number;
      jog?: boolean;
      gender: 'M' | 'F';
      c1: number;
      c2: number;
    }> = [
      // Home Lane jogger on sidewalk (Reference 3!)
      { axis: 'x', fixed: -66.5, min: -16, max: 44, jog: true, gender: 'F', c1: 0xdbe6f2, c2: 0x262930 },
      { axis: 'x', fixed: -77.5, min: -20, max: 48, gender: 'M', c1: 0xe6d8bc, c2: 0x324b6b },
      // Tank Bund morning/evening joggers & walkers
      { axis: 'z', fixed: 38.2, min: -30, max: 30, jog: true, gender: 'M', c1: 0x3e6e7a, c2: 0x252b34 },
      { axis: 'z', fixed: 38.8, min: -28, max: 28, gender: 'F', c1: 0xa43d4c, c2: 0xd8a84e },
      { axis: 'z', fixed: -38.5, min: -26, max: 26, jog: true, gender: 'M', c1: 0xc97b32, c2: 0x363b42 },
      // Charminar & Bazaar shoppers
      { axis: 'x', fixed: 72, min: -28, max: 32, gender: 'F', c1: 0x1d6f72, c2: 0xd8a84e },
      { axis: 'x', fixed: 98, min: -24, max: 26, gender: 'M', c1: 0x5c7356, c2: 0x2c3e50 },
      { axis: 'z', fixed: 14, min: 70, max: 102, gender: 'F', c1: 0xc96b82, c2: 0x2b4162 },
      // HITEC City IT professionals
      { axis: 'x', fixed: -12, min: -110, max: -56, gender: 'M', c1: 0x2e3b4e, c2: 0x555c66 },
      { axis: 'x', fixed: 2, min: -108, max: -58, gender: 'F', c1: 0xe8b86d, c2: 0x34495e },
      // Amusement Park & Event Grounds visitors
      { axis: 'z', fixed: -72, min: 6, max: 42, gender: 'M', c1: 0x9b4d38, c2: 0x2f3b4a },
      { axis: 'x', fixed: 28, min: -92, max: -54, gender: 'F', c1: 0x624d7a, c2: 0xddd4c2 },
    ];

    citizenSpecs.forEach((s, i) => {
      const actor = buildHumanMesh(s.c1, s.c2, s.gender, SKIN_TONES[i % SKIN_TONES.length], this.mats);
      const start = s.min + ((i * 7) % Math.max(4, s.max - s.min));
      const x = s.axis === 'x' ? start : s.fixed;
      const z = s.axis === 'z' ? start : s.fixed;
      actor.group.position.set(x, 0.09, z);
      this.scene.add(actor.group);
      this.npcs.push({
        id: `npc_${i}`,
        actor,
        x,
        z,
        yaw: s.axis === 'x' ? Math.PI / 2 : 0,
        speed: s.jog ? 4.4 : 1.9,
        walkPhase: i * 1.1,
        axis: s.axis,
        minBound: s.min,
        maxBound: s.max,
        dir: i % 2 === 0 ? 1 : -1,
        jogging: Boolean(s.jog),
        fleeTimer: 0,
      });
    });
  }

  private spawnCrimeAt(spotIdx: number, archetype: CrimeArchetype): void {
    const spot = CRIME_HOTSPOTS[spotIdx % CRIME_HOTSPOTS.length];
    const primary = archetype === 'armed_thug' ? 0x23252a : archetype === 'extortion' ? 0x6b2824 : 0x3b3532;
    const actor = buildHumanMesh(primary, 0x1d2228, 'M', SKIN_TONES[spotIdx % SKIN_TONES.length], this.mats, true);
    if (archetype === 'armed_thug') actor.gunMesh.visible = true;
    actor.group.position.set(spot.x, 0.05, spot.z);
    this.scene.add(actor.group);
    const maxHp = archetype === 'armed_thug' ? 90 : archetype === 'extortion' ? 75 : 55;
    this.crimes.push({
      id: `crime_${this.nextCrimeSeq++}`,
      archetype,
      actor,
      x: spot.x,
      z: spot.z,
      yaw: 0,
      hp: maxHp,
      maxHp,
      district: spot.district,
      attackTimer: 1.5,
      telegraphTimer: 0,
      hitFlashTimer: 0,
      koTimer: 0,
      resolved: false,
      peaceful: false,
    });
  }

  private spawnBurst(x: number, y: number, z: number, count: number, color: number, speed = 7, scale = 0.65): void {
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const a = Math.random() * Math.PI * 2;
        const s = (0.35 + Math.random() * 0.9) * speed;
        p.vx = Math.cos(a) * s;
        p.vy = 2.0 + Math.random() * speed * 0.85;
        p.vz = Math.sin(a) * s;
        p.life = 0;
        p.maxLife = 0.35 + Math.random() * 0.55;
        p.scale = scale * (0.65 + Math.random() * 0.7);
        p.color = color;
        spawned++;
      }
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    document.addEventListener('visibilitychange', this.handleBlur);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w < 1 || h < 1) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.postFx?.resize(w, h, this.renderer.getPixelRatio());
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.mode === 'title') {
      this.splineTarget = Math.max(0, Math.min(1, this.splineTarget + e.deltaY * 0.00075));
    }
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchLookDragging = false;
    this.input.gas = false;
    this.input.brake = false;
    this.input.handbrake = false;
    this.input.aimHeld = false;
    this.input.blockHeld = false;
    this.input.sprint = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (this.mode === 'title' && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      this.startCity(false);
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.mode === 'map') {
        this.setMode('playing');
      } else if (this.activePanel) {
        this.activePanel = null;
        this.emitSnapshot();
      } else if (this.mode === 'playing') {
        this.setMode('paused');
      } else if (this.mode === 'paused') {
        this.setMode('playing');
      }
      return;
    }
    if (code === 'KeyM' && (this.mode === 'playing' || this.mode === 'map')) {
      this.setMode(this.mode === 'map' ? 'playing' : 'map');
      return;
    }

    if (this.mode !== 'playing') return;
    this.audio.unlock();
    const isFresh = !this.keys.has(code);
    this.keys.add(code);

    if (isFresh) {
      if (code === 'Space') this.input.justDodge = true;
      if (code === 'KeyR') this.input.justReload = true;
      if (code === 'KeyE') this.input.justInteract = true;
      if (code === 'KeyQ') this.input.justSwitchWeapon = true;
      if (code === 'KeyH') this.input.justHorn = true;
      if (code === 'KeyL') this.input.justHeadlights = true;
      if (code === 'KeyF') this.input.justFight = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.activePanel) return;
    this.audio.unlock();
    if (e.button === 0) {
      this.touchLookDragging = true;
      this.touchLookLastX = e.clientX;
      this.touchLookLastY = e.clientY;
      // Left click triggers attack only when clicking desktop playfield directly without drag
      if (e.pointerType === 'mouse' && !this.activeVehicle) {
        if (this.weapon === 'pistol') this.input.justShoot = true;
        else this.input.justFight = true;
      }
    } else if (e.button === 2) {
      this.input.aimHeld = true;
      this.input.blockHeld = true;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.touchLookDragging || this.mode !== 'playing') return;
    const dx = e.clientX - this.touchLookLastX;
    const dy = e.clientY - this.touchLookLastY;
    this.touchLookLastX = e.clientX;
    this.touchLookLastY = e.clientY;
    this.input.lookDeltaX += dx * 0.0055;
    this.input.lookDeltaY += dy * 0.004;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 0) this.touchLookDragging = false;
    if (e.button === 2) {
      this.input.aimHeld = false;
      this.input.blockHeld = false;
    }
  };

  // Public API called by React UI shell
  public setSplineProgress(val: number): void {
    this.splineTarget = Math.max(0, Math.min(1, val));
    if (this.isSoftwareGl) {
      this.splineProgress = this.splineTarget;
      this.updateCameraShowcase(0.016);
    }
  }

  public setLanguage(lang: LanguageCode): void {
    this.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    this.emitSnapshot();
  }

  public setGraphicsPreset(preset: GraphicsPreset): void {
    this.graphicsPreset = preset;
    if (!this.isSoftwareGl) {
      if (preset === 'low') {
        this.renderer.setPixelRatio(1);
        this.renderer.shadowMap.enabled = false;
        if (this.postFx) this.postFx.bloomPass.enabled = false;
      } else if (preset === 'balanced') {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
        this.renderer.shadowMap.enabled = true;
        if (this.postFx) {
          this.postFx.bloomPass.enabled = true;
          this.postFx.bloomPass.strength = 0.16;
        }
      } else {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset === 'cinematic' ? 2 : 1.75));
        this.renderer.shadowMap.enabled = true;
        if (this.postFx) {
          this.postFx.bloomPass.enabled = true;
          this.postFx.bloomPass.strength = preset === 'cinematic' ? 0.34 : preset === 'ultra' ? 0.3 : 0.24;
        }
      }
      this.handleResize();
    }
    this.emitSnapshot();
  }

  public setWeather(w: WeatherMode): void {
    this.weather = w;
    this.applyTimeAndWeather(this.clockHours, w);
    this.emitSnapshot();
  }

  public setClockPreset(hours: number): void {
    this.clockHours = hours;
    this.applyTimeAndWeather(hours, this.weather);
    this.emitSnapshot();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const m = this.audio.toggleMute();
    this.emitSnapshot();
    return m;
  }

  public setMode(next: GameModeState): void {
    this.mode = next;
    if (next === 'playing') {
      document.body.dataset.state = 'playing';
      this.handleBlur();
    } else if (next === 'paused' || next === 'map') {
      document.body.dataset.state = 'paused';
      this.handleBlur();
    } else if (next === 'title') {
      document.body.dataset.state = 'title';
      this.activePanel = null;
    } else if (next === 'gameover') {
      document.body.dataset.state = 'gameover';
      this.activePanel = null;
    }
    this.emitSnapshot();
  }

  public startCity(skipBlend = false): void {
    if (!skipBlend) {
      this.audio.unlock();
      this.audio.playUiChime(true);
    }
    this.entryStartPos.copy(this.camera.position);
    this.introLookSpline.getPoint(this.splineProgress, this.entryStartLook);
    this.entryBlend = skipBlend ? 1.0 : 0.0;
    this.mode = 'playing';
    this.activePanel = null;
    this.deathDelay = 0;
    this.timeScale = 1.0;
    document.body.dataset.state = 'playing';
    if (skipBlend) {
      // Snap camera cleanly behind player looking south (+Z) down Home Lane toward the skyline
      this.camCurPos.set(this.playerX, 3.6, this.playerZ - 6.8);
      this.camCurLook.set(this.playerX, 1.7, this.playerZ + 6);
      this.camera.position.copy(this.camCurPos);
      this.camera.lookAt(this.camCurLook);
    }
    this.showSubtitle(t(this.lang, 'crimeAlert'), 5);
    this.emitSnapshot();
  }

  public respawnNewCitizen(): void {
    this.previousCitizenName = this.citizen.name;
    this.citizen = generateCitizenIdentity(this.citizen.generation + 1, Date.now());
    this.rebuildPlayerMesh();
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.ammo = this.maxAmmo;
    this.reserveAmmo = 48;
    this.reputation = 55;
    this.activeVehicle = null;
    this.playerActor.group.visible = true;
    this.playerX = PLAYER_SPAWN_POS.x;
    this.playerZ = PLAYER_SPAWN_POS.z + 4;
    this.playerYaw = PLAYER_SPAWN_YAW;
    this.camYaw = PLAYER_SPAWN_YAW + Math.PI;
    this.timeScale = 1.0;
    this.deathDelay = 0;
    this.mode = 'playing';
    document.body.dataset.state = 'playing';
    this.audio.playUiChime(true);
    this.emitSnapshot();
  }

  private rebuildPlayerMesh(): void {
    this.scene.remove(this.playerActor.group);
    this.playerActor = buildHumanMesh(
      this.citizen.primaryColor,
      this.citizen.secondaryColor,
      this.citizen.gender,
      SKIN_TONES[this.citizen.generation % SKIN_TONES.length],
      this.mats,
    );
    this.playerActor.group.position.set(this.playerX, 0.05, this.playerZ);
    this.playerActor.gunMesh.visible = this.weapon === 'pistol';
    this.scene.add(this.playerActor.group);
  }

  public closePanel(): void {
    this.activePanel = null;
    this.emitSnapshot();
  }

  public setTouchJoystick(mx: number, mz: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, mx));
    this.touchMoveZ = Math.max(-1, Math.min(1, mz));
  }

  public triggerTouchAction(action: string, active = true): void {
    this.audio.unlock();
    switch (action) {
      case 'sprintToggle':
        if (active) this.input.sprintToggle = !this.input.sprintToggle;
        break;
      case 'fight':
        if (active) this.input.justFight = true;
        break;
      case 'shoot':
        if (active) this.input.justShoot = true;
        break;
      case 'aim':
        this.input.aimHeld = active;
        break;
      case 'block':
        this.input.blockHeld = active;
        break;
      case 'reload':
        if (active) this.input.justReload = true;
        break;
      case 'dodge':
        if (active) this.input.justDodge = true;
        break;
      case 'interact':
        if (active) this.input.justInteract = true;
        break;
      case 'swap':
        if (active) this.input.justSwitchWeapon = true;
        break;
      case 'gas':
        this.input.gas = active;
        break;
      case 'brake':
        this.input.brake = active;
        break;
      case 'handbrake':
        this.input.handbrake = active;
        break;
      case 'horn':
        if (active) this.input.justHorn = true;
        break;
      case 'lights':
        if (active) this.input.justHeadlights = true;
        break;
    }
    this.emitSnapshot();
  }

  public performHouseAction(action: 'rest' | 'wardrobe' | 'intel' | 'parking', outfitId?: OutfitId): void {
    this.audio.unlock();
    if (action === 'rest') {
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      this.clockHours = advanceClockHours(this.clockHours, 1, 6.0);
      this.applyTimeAndWeather(this.clockHours, this.weather);
      this.showSubtitle('Rested comfortably. Health & Stamina restored.', 4);
      this.audio.playUiChime(true);
    } else if (action === 'wardrobe' && outfitId) {
      const found = OUTFIT_CATALOG.find((o) => o.id === outfitId);
      if (found) {
        this.citizen = {
          ...this.citizen,
          gender: found.gender,
          outfit: found.id,
          outfitLabel: found.label,
          primaryColor: found.primaryColor,
          secondaryColor: found.secondaryColor,
        };
        this.rebuildPlayerMesh();
        this.showSubtitle(`Outfit changed: ${found.label}`, 3.5);
      }
    } else if (action === 'intel') {
      const activeCrime = this.crimes.find((c) => !c.resolved);
      if (activeCrime) {
        this.waypoint = { x: activeCrime.x, z: activeCrime.z };
        this.showSubtitle(`Intel Desk: Disturbance flagged in ${activeCrime.district.replace('_', ' ')}. Waypoint set.`, 5);
      } else {
        this.showSubtitle('City looks peaceful across Secunderabad and Old City.', 4);
      }
    } else if (action === 'parking') {
      const hero = this.vehicles[0];
      if (hero) {
        hero.x = PLAYER_SPAWN_POS.x + 6;
        hero.z = PLAYER_SPAWN_POS.z + 2;
        hero.speed = 0;
        hero.mesh.position.set(hero.x, 0.052, hero.z);
        this.showSubtitle('Saved vehicle brought out to the veranda bay.', 3.5);
      }
    }
    this.emitSnapshot();
  }

  public performVenueAction(venueId: string, action: string): void {
    this.audio.unlock();
    if (action === 'chai') {
      this.hp = Math.min(this.maxHp, this.hp + 25);
      this.stamina = this.maxStamina;
      this.moneyInr = Math.max(0, this.moneyInr - 40);
      this.showSubtitle('Irani Chai & Osmania Biscuits served warm. (+25 HP)', 4);
      this.audio.playUiChime(true);
    } else if (action === 'meal') {
      this.hp = Math.min(this.maxHp, this.hp + 60);
      this.stamina = this.maxStamina;
      this.moneyInr = Math.max(0, this.moneyInr - 220);
      this.showSubtitle('Hyderabadi Dum Biryani restored your strength. (+60 HP)', 4);
      this.audio.playUiChime(true);
    } else if (action === 'intel') {
      const active = this.crimes.find((c) => !c.resolved);
      if (active) {
        this.waypoint = { x: active.x, z: active.z };
        this.showSubtitle('Bartender whispers a lead on gang activity. Waypoint marked.', 5);
      } else {
        this.showSubtitle('Quiet evening at the lounge. No active leads right now.', 4);
      }
    } else if (action === 'wheel') {
      this.reputation = clampReputation(this.reputation + 2);
      this.showSubtitle('Panorama across Hussain Sagar & HITEC City lifts your spirits.', 4.5);
      this.audio.playUiChime(true);
    } else if (action === 'speech') {
      this.reputation = clampReputation(this.reputation + 4);
      this.showSubtitle('Citizens cheer a civic address on safer streets for Hyderabad.', 4.5);
    }
    if (venueId) this.activePanel = null;
    this.emitSnapshot();
  }

  public performDeescalation(crimeId: string, choice: 'calm' | 'outsmart' | 'alert' | 'fight'): void {
    const crime = this.crimes.find((c) => c.id === crimeId && !c.resolved);
    this.activePanel = null;
    if (!crime) {
      this.emitSnapshot();
      return;
    }
    if (choice === 'fight') {
      this.showSubtitle('Suspect squares up! Use Fight, Block, and Dodge.', 3.5);
      this.emitSnapshot();
      return;
    }
    const res = computeDeescalationResult(crime.archetype, choice);
    this.reputation = clampReputation(this.reputation + res.repDelta);
    if (res.success) {
      crime.resolved = true;
      crime.peaceful = true;
      crime.koTimer = 0.01;
      crime.actor.telegraphRing.visible = false;
      this.resolvedCrimes++;
      this.peacefulResolutions++;
      this.moneyInr += res.rewardInr;
      this.audio.playUiChime(true);
      this.spawnBurst(crime.x, 1.5, crime.z, 10, 0x3ec5c0, 3.2, 0.35);
      this.showSubtitle(t(this.lang, 'crimeResolvedPeace'), 4.5);
    } else {
      crime.telegraphTimer = 0.45;
      this.audio.playUiChime(false);
      this.showSubtitle('Suspect refuses to back down! Prepare to defend yourself.', 4);
    }
    this.emitSnapshot();
  }

  public fastTravelTo(x: number, z: number): void {
    const safe = resolvePlayerCollisions(x, z, 0.8, STATIC_COLLIDERS);
    this.activeVehicle = null;
    this.playerActor.group.visible = true;
    this.playerX = safe.x;
    this.playerZ = safe.z;
    this.playerActor.group.position.set(safe.x, 0.05, safe.z);
    this.waypoint = { x: safe.x, z: safe.z };
    this.setMode('playing');
    this.showSubtitle('Arrived via city transit route.', 3);
  }

  private showSubtitle(text: string, duration = 3.5): void {
    this.subtitle = text;
    this.subtitleTimer = duration;
  }

  private applyTimeAndWeather(hours: number, weather: WeatherMode): void {
    const sky = computeSkyLighting(hours, weather);
    const angle = ((hours - 6) / 24) * Math.PI * 2;
    this.sunDir.set(Math.cos(angle) * 0.78, Math.max(0.18, Math.sin(angle)), -0.45).normalize();

    // Anchor dynamic sun shadow frustum around player so shadows stay razor-sharp across the entire city!
    const anchorX = this.mode === 'title' ? 0 : this.playerX;
    const anchorZ = this.mode === 'title' ? 0 : this.playerZ;
    this.sunLight.target.position.set(anchorX, 0, anchorZ);
    this.sunLight.position.set(
      anchorX + this.sunDir.x * 110,
      Math.max(22, this.sunDir.y * 125),
      anchorZ + this.sunDir.z * 110,
    );
    this.sunLight.color.setHex(sky.sunColor);
    this.sunLight.intensity = sky.sunIntensity;
    this.hemiLight.intensity = sky.hemiIntensity;
    (this.scene.background as THREE.Color).setHex(sky.skyColor);
    const fogDensity = weather === 'monsoon' ? 0.0062 : 0.0034;
    (this.scene.fog as THREE.FogExp2).color.setHex(sky.fogColor);
    (this.scene.fog as THREE.FogExp2).density = fogDensity;

    // Sync sky dome & water shaders with real sun/time/weather!
    this.skyRig.update(this.elapsedSec, this.sunDir, hours, weather, this.camera.position);
    this.lakeWater.update(
      this.elapsedSec,
      this.sunDir,
      sky.sunColor,
      this.skyRig.uniforms.uHorizonColor.value,
      this.skyRig.uniforms.uZenithColor.value,
      sky.fogColor,
      fogDensity,
      weather,
    );
    this.musiWater.update(
      this.elapsedSec,
      this.sunDir,
      sky.sunColor,
      this.skyRig.uniforms.uHorizonColor.value,
      this.skyRig.uniforms.uZenithColor.value,
      sky.fogColor,
      fogDensity,
      weather,
    );

    // Night emissive lights & GTA 5 monsoon wet-road mirror puddle reflections!
    this.mats.lampBulbMat.emissiveIntensity = 0.3 + sky.emissiveNightFactor * 2.3;
    this.mats.glassTower.emissiveIntensity = 0.08 + sky.emissiveNightFactor * 1.4;
    this.mats.windowGlowMat.emissiveIntensity = 0.12 + sky.emissiveNightFactor * 1.5;
    const roadRough = weather === 'monsoon' ? 0.22 : 0.88;
    const roadMetal = weather === 'monsoon' ? 0.24 : 0.04;
    this.mats.asphalt.roughness = roadRough;
    for (const rm of this.roadMats) {
      rm.roughness = roadRough;
      rm.metalness = roadMetal;
    }
    this.mats.headlightBeamMat.opacity = sky.isNight ? 0.42 : weather === 'monsoon' ? 0.22 : 0.0;
    this.rainLines.visible = weather === 'monsoon';
    if (sky.isNight) this.headlightsOn = true;
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl?.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (sync) gl.flush();
    let polls = 0;
    const poll = () => {
      if (this.disposed) return;
      if (!sync) {
        this.frameId = window.setTimeout(cb, 80);
        return;
      }
      polls++;
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED && polls < 40) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) * 0.001;
    this.lastTime = now;
    const dt = clampDt(rawDt);
    this.elapsedSec += dt;

    if (this.mode !== 'paused' && this.mode !== 'map') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        const simDt = dt * this.timeScale;
        this.updateWorld(simDt);
        if (this.mode === 'title') {
          this.updateCameraShowcase(dt);
        } else if (this.mode === 'playing') {
          this.updateGameplay(simDt, dt);
        } else if (this.mode === 'gameover') {
          this.camera.position.y += dt * 0.8;
          this.camera.lookAt(this.playerX, 1.2, this.playerZ);
        }
      }
      this.updateParticles(dt);
    }

    // Keep sky dome centered on camera & render via GPU post-processing pipeline when available
    this.skyRig.mesh.position.copy(this.camera.position);
    if (this.postFx && !this.isSoftwareGl) {
      this.postFx.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.12) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }

    this.scheduleNextFrame();
  }

  private updateWorld(dt: number): void {
    // Advance clock gently & animate water + sky clouds + Ferris wheel + South Central train
    this.clockHours = advanceClockHours(this.clockHours, dt, 0.015);
    this.applyTimeAndWeather(this.clockHours, this.weather);
    this.ferrisWheel.rotation.z += dt * 0.24;

    // Moving train along South Central Railway line (Reference 1!)
    this.trainX += dt * 16;
    if (this.trainX > 155) this.trainX = -155;
    this.trainGroup.position.x = this.trainX;

    // Periodic dramatic industrial fireball/smoke plume near Falaknuma siding (Reference 1 vibe!)
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = 4.8;
      this.spawnBurst(44, 1.6, RAIL_Z + 5.2, 16, 0xff7b29, 7.5, 1.05);
      this.spawnBurst(44, 2.4, RAIL_Z + 5.2, 10, 0x3b3d42, 4.5, 1.3);
    }

    // Breathing home & waypoint beacons
    const pulse = 0.85 + Math.sin(performance.now() * 0.004) * 0.15;
    this.homeBeacon.scale.set(pulse, pulse, 1);
    if (this.waypoint) {
      this.waypointBeacon.visible = true;
      this.waypointBeacon.position.set(this.waypoint.x, 18, this.waypoint.z);
    } else {
      this.waypointBeacon.visible = false;
    }

    // Monsoon rain streaks following camera
    if (this.rainLines.visible) {
      const attr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i += 2) {
        let ry = attr.getY(i) - dt * 36;
        if (ry < 0) ry = 32;
        attr.setY(i, ry);
        attr.setY(i + 1, ry - 2.3);
      }
      attr.needsUpdate = true;
      this.rainLines.position.set(this.playerX, 0, this.playerZ);
    }

    // AI traffic vehicles along Hyderabad spline loops
    const sky = computeSkyLighting(this.clockHours, this.weather);
    for (const v of this.vehicles) {
      if (v === this.activeVehicle) continue;
      if (v.isAi && !v.parked) {
        const loop = TRAFFIC_LOOPS[v.loopIdx];
        const target = loop[v.wpIdx];
        const dx = target.x - v.x;
        const dz = target.z - v.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.5) {
          v.wpIdx = (v.wpIdx + 1) % loop.length;
        } else {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += diff * Math.min(1, dt * 4.2);

          // Brake gently if player is directly in front
          const pDist = Math.hypot(this.playerX - v.x, this.playerZ - v.z);
          const cruise = v.kind === 'bus' ? 8.5 : v.kind === 'auto' ? 10.5 : 13.5;
          const targetSpeed = pDist < 8.5 ? 0 : cruise;
          v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 3.5);
          v.x += Math.sin(v.yaw) * v.speed * dt;
          v.z += Math.cos(v.yaw) * v.speed * dt;
        }
        v.mesh.position.set(v.x, 0.052, v.z);
        v.mesh.rotation.y = v.yaw;
        for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.1;
      }
      // React vehicle headlights & volumetric beams at dusk/night or monsoon
      const hlGlow = sky.isNight ? 2.2 : 0.25;
      for (const h of v.headlightMeshes) {
        (h.material as THREE.MeshStandardMaterial).emissiveIntensity = hlGlow;
      }
      const beamOn = sky.isNight || this.weather === 'monsoon';
      for (const beam of v.headlightBeams) {
        beam.visible = beamOn;
      }
    }

    // Living Indo-Western Pedestrians & Tank Bund Joggers
    for (const n of this.npcs) {
      let spd = n.speed;
      if (n.fleeTimer > 0) {
        n.fleeTimer -= dt;
        spd = 5.4;
      }
      if (n.axis === 'x') {
        n.x += n.dir * spd * dt;
        if (n.x > n.maxBound) n.dir = -1;
        if (n.x < n.minBound) n.dir = 1;
        n.yaw = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        n.z += n.dir * spd * dt;
        if (n.z > n.maxBound) n.dir = -1;
        if (n.z < n.minBound) n.dir = 1;
        n.yaw = n.dir > 0 ? 0 : Math.PI;
      }
      n.walkPhase += spd * dt * 2.3;
      const swing = Math.sin(n.walkPhase) * (n.jogging ? 0.65 : 0.36);
      n.actor.legs[0].rotation.x = swing;
      n.actor.legs[1].rotation.x = -swing;
      n.actor.arms[0].rotation.x = -swing * 0.85;
      n.actor.arms[1].rotation.x = swing * 0.85;
      n.actor.group.position.set(n.x, 0.09 + Math.abs(Math.sin(n.walkPhase * 2)) * 0.06, n.z);
      n.actor.group.rotation.y = n.yaw;
    }

    // Subtitle decay
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) this.subtitle = '';
    }
  }

  private updateCameraShowcase(dt: number): void {
    this.splineProgress += (this.splineTarget - this.splineProgress) * (1 - Math.exp(-5.0 * dt));
    this.introSpline.getPoint(this.splineProgress, _v1);
    this.introLookSpline.getPoint(this.splineProgress, _v2);
    // Gentle atmospheric float
    _v1.y += Math.sin(performance.now() * 0.0008) * 0.35;
    this.camera.position.copy(_v1);
    this.camera.lookAt(_v2);
  }

  private updateGameplay(simDt: number, realDt: number): void {
    if (this.deathDelay > 0) {
      this.deathDelay -= realDt;
      if (this.deathDelay <= 0) {
        this.setMode('gameover');
      }
      return;
    }

    // Camera orbit from touch/mouse drag
    this.camYaw -= this.input.lookDeltaX;
    this.camPitch = Math.max(0.08, Math.min(0.68, this.camPitch + this.input.lookDeltaY));
    this.input.lookDeltaX = 0;
    this.input.lookDeltaY = 0;

    // Combine keyboard + touch inputs
    let mx = this.touchMoveX;
    let mz = this.touchMoveZ;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }

    const sprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.input.sprint || this.input.sprintToggle) && this.stamina > 8;

    // Handle edge-triggered weapon switch / horn / lights / interact
    if (this.input.justSwitchWeapon) {
      this.input.justSwitchWeapon = false;
      this.weapon = this.weapon === 'melee' ? 'pistol' : 'melee';
      this.playerActor.gunMesh.visible = this.weapon === 'pistol';
      this.audio.playUiChime(true);
    }
    if (this.input.justHorn && this.activeVehicle) {
      this.input.justHorn = false;
      this.audio.playHorn();
      // Nearby citizens step away from horn
      for (const n of this.npcs) {
        if (Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 12) n.fleeTimer = 2.5;
      }
    }
    if (this.input.justHeadlights) {
      this.input.justHeadlights = false;
      this.headlightsOn = !this.headlightsOn;
    }

    // Reload timer
    if (this.reloadTimer > 0) {
      this.reloadTimer -= simDt;
      if (this.reloadTimer <= 0) {
        const needed = this.maxAmmo - this.ammo;
        const take = Math.min(needed, this.reserveAmmo);
        this.ammo += take;
        this.reserveAmmo -= take;
      }
    } else if (this.input.justReload && this.ammo < this.maxAmmo && this.reserveAmmo > 0) {
      this.input.justReload = false;
      this.reloadTimer = 1.1;
      this.audio.playReload();
    } else {
      this.input.justReload = false;
    }

    // Check context interactions (Vehicles, House, Venues, De-escalation!)
    this.updateContextPrompt();
    if (this.input.justInteract) {
      this.input.justInteract = false;
      this.handleInteract();
    }

    if (this.activeVehicle) {
      this.updateDriving(simDt, mx, mz);
    } else {
      this.updateOnFoot(simDt, mx, mz, sprinting);
    }

    this.updateCrimes(simDt);
    this.updateChaseCamera(realDt);
    this.audio.updateContinuous(
      this.activeVehicle ? Math.abs(this.activeVehicle.speed * 3.6) : 0,
      Boolean(this.activeVehicle),
      this.weather === 'monsoon',
      false,
    );
  }

  private updateOnFoot(dt: number, mx: number, mz: number, sprinting: boolean): void {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.comboWindow = Math.max(0, this.comboWindow - dt);
    if (this.comboWindow <= 0) this.comboStep = 0;
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);

    // Camera-relative movement direction (W always moves away from camera forward!)
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;
    const moveWorldX = rightX * mx - fwdX * mz;
    const moveWorldZ = rightZ * mx - fwdZ * mz;
    const moving = Math.hypot(moveWorldX, moveWorldZ) > 0.08;

    let speed = sprinting ? 9.8 : this.input.aimHeld ? 3.2 : 5.4;
    if (this.input.justDodge && this.stamina >= 18 && this.dodgeTimer <= 0) {
      this.input.justDodge = false;
      this.dodgeTimer = 0.28;
      this.stamina = Math.max(0, this.stamina - 18);
      this.spawnBurst(this.playerX, 0.25, this.playerZ, 5, 0xc4bca8, 2.5, 0.35);
    } else {
      this.input.justDodge = false;
    }

    if (this.dodgeTimer > 0) speed = 14.5;

    if (moving || this.dodgeTimer > 0) {
      const fx = moving ? moveWorldX : Math.sin(this.playerYaw);
      const fz = moving ? moveWorldZ : Math.cos(this.playerYaw);
      const nx = this.playerX + fx * speed * dt;
      const nz = this.playerZ + fz * speed * dt;
      const res = resolvePlayerCollisions(nx, nz, 0.55, STATIC_COLLIDERS);
      const stepDist = Math.hypot(res.x - this.playerX, res.z - this.playerZ);
      this.playerX = res.x;
      this.playerZ = res.z;
      this.walkDist += stepDist;
      this.stepAccum += stepDist;
      if (this.stepAccum >= (sprinting ? 2.8 : 2.1)) {
        this.stepAccum = 0;
        this.audio.playFootstep(sprinting);
      }
      if (!this.input.aimHeld) {
        const targetYaw = Math.atan2(fx, fz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 11);
      }
      if (sprinting) this.stamina = Math.max(0, this.stamina - dt * 14);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 18);
    }

    // Combat actions: Fight (melee combo) & Shoot (pistol)
    if (this.input.justFight) {
      this.input.justFight = false;
      this.triggerMelee();
    }
    if (this.input.justShoot) {
      this.input.justShoot = false;
      this.triggerShoot();
    }

    // Articulated walk / attack pose
    const swing = moving ? Math.sin(this.walkDist * 2.2) * (sprinting ? 0.72 : 0.44) : 0;
    this.playerActor.legs[0].rotation.x = swing;
    this.playerActor.legs[1].rotation.x = -swing;
    this.playerActor.arms[0].rotation.x = this.input.blockHeld ? -1.1 : -swing * 0.8;
    this.playerActor.arms[1].rotation.x = this.weapon === 'pistol' ? -1.35 : this.attackCooldown > 0.14 ? -1.45 : swing * 0.8;
    this.playerActor.group.position.set(this.playerX, this.dodgeTimer > 0 ? 0.4 : 0.05, this.playerZ);
    this.playerActor.group.rotation.y = this.playerYaw;
  }

  private triggerMelee(): void {
    if (this.attackCooldown > 0) return;
    this.comboStep = this.comboWindow > 0 ? (this.comboStep % 3) + 1 : 1;
    this.comboWindow = 0.75;
    this.attackCooldown = 0.28;
    this.stamina = Math.max(0, this.stamina - 6);

    let hitAny = false;
    for (const c of this.crimes) {
      if (c.resolved) continue;
      const dist = Math.hypot(c.x - this.playerX, c.z - this.playerZ);
      if (dist < 3.4) {
        const res = computeMeleeDamage(this.comboStep, false);
        c.hp -= res.damage;
        c.hitFlashTimer = 0.1;
        // Knockback impulse
        const nx = (c.x - this.playerX) / Math.max(0.1, dist);
        const nz = (c.z - this.playerZ) / Math.max(0.1, dist);
        c.x += nx * 1.15;
        c.z += nz * 1.15;
        this.hitstopTimer = res.hitstop;
        this.cameraShake = Math.min(1, this.cameraShake + res.shake);
        this.spawnBurst(c.x, 1.3, c.z, 12, 0xffd27a, 5.5, 0.35);
        hitAny = true;
        if (c.hp <= 0) this.resolveCrimeByForce(c);
      }
    }
    this.audio.playMelee(this.comboStep, hitAny);
  }

  private triggerShoot(): void {
    if (this.weapon !== 'pistol') {
      this.weapon = 'pistol';
      this.playerActor.gunMesh.visible = true;
    }
    if (this.reloadTimer > 0 || this.attackCooldown > 0) return;
    if (this.ammo <= 0) {
      if (this.reserveAmmo > 0) {
        this.reloadTimer = 1.1;
        this.audio.playReload();
      }
      return;
    }
    this.ammo--;
    this.attackCooldown = 0.22;
    this.cameraShake = Math.min(1, this.cameraShake + 0.26);
    this.audio.playGunshot();

    // Muzzle flash burst
    const fx = Math.sin(this.playerYaw);
    const fz = Math.cos(this.playerYaw);
    this.spawnBurst(this.playerX + fx * 0.9, 1.32, this.playerZ + fz * 0.9, 6, 0xffe082, 4.0, 0.28);

    // Drawing gunfire near innocents triggers panic & minor reputation penalty
    let nearInnocent = false;
    for (const n of this.npcs) {
      if (Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 16) {
        n.fleeTimer = 5;
        nearInnocent = true;
      }
    }
    if (nearInnocent) {
      this.reputation = clampReputation(this.reputation - 2);
    }

    // Ray-like forward cone hit detection against active suspects
    let best: CrimeEntity | null = null;
    let bestDist = 36;
    for (const c of this.crimes) {
      if (c.resolved) continue;
      const dx = c.x - this.playerX;
      const dz = c.z - this.playerZ;
      const d = Math.hypot(dx, dz);
      if (d > bestDist) continue;
      const dot = (dx * fx + dz * fz) / Math.max(0.01, d);
      if (dot > (this.input.aimHeld ? 0.94 : 0.86)) {
        best = c;
        bestDist = d;
      }
    }
    if (best) {
      best.hp -= this.input.aimHeld ? 42 : 28;
      best.hitFlashTimer = 0.12;
      this.hitstopTimer = 0.04;
      this.spawnBurst(best.x, 1.3, best.z, 14, 0xff7b29, 6, 0.35);
      if (best.hp <= 0) this.resolveCrimeByForce(best);
    }
  }

  private resolveCrimeByForce(c: CrimeEntity): void {
    c.resolved = true;
    c.koTimer = 0.01;
    c.actor.telegraphRing.visible = false;
    this.resolvedCrimes++;
    this.reputation = clampReputation(this.reputation + 5);
    this.moneyInr += 200;
    this.audio.playExplosion();
    this.showSubtitle(t(this.lang, 'crimeResolvedForce'), 4);
  }

  private updateDriving(dt: number, mx: number, mz: number): void {
    const v = this.activeVehicle!;
    const gas = this.input.gas || mz < -0.15;
    const brake = this.input.brake || mz > 0.15;
    const handbrake = this.input.handbrake || this.keys.has('Space');
    const maxSpd = v.kind === 'luxury' ? 30 : v.kind === 'bus' ? 16 : v.kind === 'bike' ? 24 : 22;

    if (gas) v.speed += (v.kind === 'luxury' ? 22 : 16) * dt;
    else if (brake) v.speed -= 20 * dt;
    else v.speed *= Math.exp(-2.2 * dt);
    if (handbrake) v.speed *= Math.exp(-4.5 * dt);
    v.speed = Math.max(-9, Math.min(maxSpd, v.speed));

    const steerRate = (Math.abs(v.speed) > 0.4 ? 1 : 0.1) * (handbrake ? 2.5 : 1.75);
    const dirSign = v.speed >= -0.1 ? 1 : -1;
    v.yaw -= mx * steerRate * dt * dirSign;

    const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
    const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
    const safe = resolvePlayerCollisions(nx, nz, v.kind === 'bus' ? 2.1 : 1.35, STATIC_COLLIDERS);
    if (Math.hypot(safe.x - nx, safe.z - nz) > 0.15) {
      v.speed *= -0.25;
      this.cameraShake = Math.min(0.6, this.cameraShake + 0.18);
    }
    v.x = safe.x;
    v.z = safe.z;
    v.mesh.position.set(v.x, 0.052, v.z);
    v.mesh.rotation.y = v.yaw;
    // Suspension pitch/roll feel
    v.mesh.rotation.x = THREE.MathUtils.lerp(v.mesh.rotation.x, gas ? -0.025 : brake ? 0.03 : 0, dt * 8);
    v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, -mx * Math.min(1, Math.abs(v.speed) / 20) * 0.045, dt * 8);
    for (const w of v.wheels) w.rotation.x += v.speed * dt * 2.2;
    for (const b of v.brakeMeshes) {
      (b.material as THREE.MeshStandardMaterial).emissiveIntensity = brake || handbrake ? 2.4 : 0.28;
    }
    for (const h of v.headlightMeshes) {
      (h.material as THREE.MeshStandardMaterial).emissiveIntensity = this.headlightsOn ? 2.6 : 0.25;
    }
    for (const beam of v.headlightBeams) {
      beam.visible = this.headlightsOn;
    }

    this.playerX = v.x;
    this.playerZ = v.z;
    this.playerYaw = v.yaw;
    this.camYaw = THREE.MathUtils.lerp(this.camYaw, v.yaw + Math.PI, Math.min(1, dt * 4.5));
  }

  private updateCrimes(dt: number): void {
    let activeCount = 0;
    for (const c of this.crimes) {
      if (c.resolved) {
        if (c.koTimer > 0 && c.koTimer < 1.5) {
          c.koTimer += dt;
          c.actor.group.rotation.x = Math.min(Math.PI * 0.48, c.koTimer * 2.4);
          if (c.koTimer >= 1.5) {
            this.scene.remove(c.actor.group);
          }
        }
        continue;
      }
      activeCount++;
      if (c.hitFlashTimer > 0) {
        c.hitFlashTimer -= dt;
        (c.actor.torso.material as THREE.MeshStandardMaterial).emissive.setHex(0xffffff);
        (c.actor.torso.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
      } else {
        (c.actor.torso.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
      }

      const dx = this.playerX - c.x;
      const dz = this.playerZ - c.z;
      const dist = Math.hypot(dx, dz);
      c.actor.group.position.set(c.x, 0.05, c.z);

      // Pulsing danger ring
      const ringScale = 0.9 + Math.sin(performance.now() * 0.008) * 0.18;
      c.actor.telegraphRing.scale.set(ringScale, ringScale, 1);

      if (dist < 18 && !this.activeVehicle) {
        c.yaw = Math.atan2(dx, dz);
        c.actor.group.rotation.y = c.yaw;
        if (dist > 2.1) {
          const speed = c.archetype === 'mugger' ? 4.2 : 3.2;
          c.x += (dx / dist) * speed * dt;
          c.z += (dz / dist) * speed * dt;
        } else {
          // Visible windup telegraph before damage!
          c.attackTimer -= dt;
          if (c.attackTimer <= 0.55 && c.telegraphTimer <= 0) {
            c.telegraphTimer = 0.55;
            (c.actor.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.95;
          }
          if (c.attackTimer <= 0) {
            c.attackTimer = c.archetype === 'armed_thug' ? 1.7 : 2.1;
            c.telegraphTimer = 0;
            (c.actor.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.55;
            const rawDmg = c.archetype === 'armed_thug' ? 18 : 11;
            const dmg = this.input.blockHeld ? Math.round(rawDmg * 0.25) : this.dodgeTimer > 0 ? 0 : rawDmg;
            if (dmg > 0) {
              this.hp = Math.max(0, this.hp - dmg);
              this.cameraShake = Math.min(1, this.cameraShake + 0.35);
              this.audio.playMelee(2, true);
              if (this.hp <= 0) {
                this.timeScale = 0.15;
                this.deathDelay = 0.55;
                this.showSubtitle(t(this.lang, 'fallenBanner'), 4);
              }
            }
          }
        }
      }
    }

    // Spawn endless organic disturbances across Hyderabad
    if (activeCount < 2) {
      this.crimeSpawnTimer -= dt;
      if (this.crimeSpawnTimer <= 0) {
        this.crimeSpawnTimer = 14;
        const idx = Math.floor(Math.random() * CRIME_HOTSPOTS.length);
        const archs: CrimeArchetype[] = ['pickpocket', 'mugger', 'extortion', 'armed_thug'];
        this.spawnCrimeAt(idx, archs[this.nextCrimeSeq % archs.length]);
        this.showSubtitle(t(this.lang, 'crimeAlert'), 4.5);
      }
    }
  }

  private updateContextPrompt(): void {
    if (this.activeVehicle) {
      this.contextPrompt = `[E] ${t(this.lang, 'exitVehicle')}`;
      return;
    }
    // Near vehicle?
    for (const v of this.vehicles) {
      if (Math.hypot(v.x - this.playerX, v.z - this.playerZ) < 4.5) {
        this.contextPrompt = `[E] ${t(this.lang, 'enterVehicle')} (${v.kind.toUpperCase()})`;
        return;
      }
    }
    // Near crime suspect for Tactical De-escalation?
    for (const c of this.crimes) {
      if (!c.resolved && Math.hypot(c.x - this.playerX, c.z - this.playerZ) < 5.5) {
        this.contextPrompt = `[E] ${t(this.lang, 'deescalateTitle')}`;
        return;
      }
    }
    // Near Player House or Venue?
    for (const p of VENUE_PINS) {
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < p.interactRadius) {
        this.contextPrompt = `[E] ${p.defaultName}`;
        return;
      }
    }
    this.contextPrompt = null;
  }

  private handleInteract(): void {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      this.playerX = v.x + Math.cos(v.yaw) * 2.5;
      this.playerZ = v.z - Math.sin(v.yaw) * 2.5;
      this.playerActor.group.visible = true;
      this.savedVehicleKind = v.kind;
      this.activeVehicle = null;
      this.emitSnapshot();
      return;
    }
    for (const v of this.vehicles) {
      if (Math.hypot(v.x - this.playerX, v.z - this.playerZ) < 4.5) {
        this.activeVehicle = v;
        v.parked = true;
        this.playerActor.group.visible = false;
        this.audio.playUiChime(true);
        this.emitSnapshot();
        return;
      }
    }
    for (const c of this.crimes) {
      if (!c.resolved && Math.hypot(c.x - this.playerX, c.z - this.playerZ) < 5.5) {
        this.activePanel = { kind: 'dialogue', crimeId: c.id };
        this.emitSnapshot();
        return;
      }
    }
    for (const p of VENUE_PINS) {
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < p.interactRadius) {
        if (p.category === 'home') {
          this.activePanel = { kind: 'house' };
        } else {
          this.activePanel = { kind: 'venue', venueId: p.id };
        }
        this.emitSnapshot();
        return;
      }
    }
  }

  private updateChaseCamera(dt: number): void {
    const isDriving = Boolean(this.activeVehicle);
    const dist = isDriving ? 8.8 : this.input.aimHeld ? 3.2 : 6.8;
    const height = isDriving ? 3.35 : this.input.aimHeld ? 1.85 : 3.1;
    const shoulder = this.input.aimHeld && !isDriving ? 0.85 : 0;

    const backX = Math.sin(this.camYaw) * dist + Math.cos(this.camYaw) * shoulder;
    const backZ = Math.cos(this.camYaw) * dist - Math.sin(this.camYaw) * shoulder;

    _v1.set(this.playerX + backX, height + this.camPitch * (isDriving ? 2.2 : 4.2), this.playerZ + backZ);
    _v2.set(this.playerX, isDriving ? 1.35 : 1.7, this.playerZ);

    const k = 1 - Math.exp(-8.5 * dt);
    this.camCurPos.lerp(_v1, k);
    this.camCurLook.lerp(_v2, k);

    if (this.entryBlend < 1.0) {
      this.entryBlend = Math.min(1.0, this.entryBlend + dt / 0.85);
      const s = 1 - Math.pow(1 - this.entryBlend, 3);
      _v3.lerpVectors(this.entryStartPos, this.camCurPos, s);
      this.camera.position.copy(_v3);
      _v3.lerpVectors(this.entryStartLook, this.camCurLook, s);
      this.camera.lookAt(_v3);
    } else {
      this.camera.position.copy(this.camCurPos);
      if (this.cameraShake > 0.001) {
        const s = this.cameraShake * this.cameraShake * 0.45;
        this.camera.position.x += (Math.random() - 0.5) * s;
        this.camera.position.y += (Math.random() - 0.5) * s;
        this.cameraShake = Math.max(0, this.cameraShake - dt * 2.8);
      }
      this.camera.lookAt(this.camCurLook);
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particlePool.length; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _m4.makeTranslation(0, -999, 0);
        this.particleInstanced.setMatrixAt(i, _m4);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 5.2 * dt;
      const tNorm = 1 - p.life / p.maxLife;
      const sc = p.scale * tNorm;
      _q.identity();
      _scale.set(sc, sc, sc);
      _m4.compose(_v1.set(p.x, Math.max(0.1, p.y), p.z), _q, _scale);
      this.particleInstanced.setMatrixAt(i, _m4);
      this.particleInstanced.setColorAt(i, _color.setHex(p.color));
    }
    if (anyChanged) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) this.particleInstanced.instanceColor.needsUpdate = true;
    }
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      mode: this.mode,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      reserveAmmo: this.reserveAmmo,
      reloading: this.reloadTimer > 0,
      reloadProgress: this.reloadTimer > 0 ? 1 - this.reloadTimer / 1.1 : 0,
      weapon: this.weapon,
      aiming: this.input.aimHeld,
      blocking: this.input.blockHeld,
      sprinting: this.keys.has('ShiftLeft') || this.input.sprint || this.input.sprintToggle,
      inVehicle: Boolean(this.activeVehicle),
      vehicleKind: this.activeVehicle ? this.activeVehicle.kind : null,
      vehicleSpeedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed * 3.6)) : 0,
      headlightsOn: this.headlightsOn,
      reputation: this.reputation,
      resolvedCrimes: this.resolvedCrimes,
      peacefulResolutions: this.peacefulResolutions,
      moneyInr: this.moneyInr,
      clockHours: this.clockHours,
      weather: this.weather,
      district: getDistrictAt(this.playerX, this.playerZ),
      subtitle: this.subtitle,
      contextPrompt: this.contextPrompt,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      citizen: this.citizen,
      previousCitizenName: this.previousCitizenName,
      crimes: this.crimes
        .filter((c) => !c.resolved)
        .map((c) => ({
          id: c.id,
          archetype: c.archetype,
          x: c.x,
          z: c.z,
          hp: Math.max(0, Math.round(c.hp)),
          maxHp: c.maxHp,
          district: c.district,
          telegraphing: c.telegraphTimer > 0,
          resolved: c.resolved,
        })),
      vehicles: this.vehicles.map((v) => ({
        id: v.id,
        kind: v.kind,
        x: v.x,
        z: v.z,
        yaw: v.yaw,
        isPlayer: v === this.activeVehicle,
      })),
      activePanel: this.activePanel,
      waypoint: this.waypoint,
      muted: this.audio.isMuted(),
      splineProgress: this.splineProgress,
      savedVehicleKind: this.savedVehicleKind,
      comboCount: this.comboStep,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    document.removeEventListener('visibilitychange', this.handleBlur);
    this.audio.dispose();
    this.postFx?.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
