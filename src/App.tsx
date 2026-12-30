import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Sun,
  Pause,
  Play,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { DeccanChroniclesEngine } from './game/engine';
import type { GraphicsPreset, HudSnapshot, LanguageCode } from './game/types';
import { SUPPORTED_LANGUAGES, getDistrictLabel, isRtl, t } from './game/localization';
import { OUTFIT_CATALOG, formatClock24, getSplineStopLabelKey } from './game/rules';
import { Minimap } from './components/Minimap';
import { InteractiveMapModal } from './components/InteractiveMapModal';
import { TouchControls } from './components/TouchControls';

const PRESETS: GraphicsPreset[] = ['low', 'balanced', 'high', 'ultra', 'cinematic'];

const INITIAL_SNAP: HudSnapshot = {
  mode: 'title',
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  ammo: 12,
  maxAmmo: 12,
  reserveAmmo: 48,
  reloading: false,
  reloadProgress: 0,
  weapon: 'melee',
  aiming: false,
  blocking: false,
  sprinting: false,
  inVehicle: false,
  vehicleKind: null,
  vehicleSpeedKmh: 0,
  headlightsOn: false,
  reputation: 62,
  resolvedCrimes: 0,
  peacefulResolutions: 0,
  moneyInr: 2500,
  clockHours: 10.2,
  weather: 'clear',
  district: 'secunderabad',
  subtitle: '',
  contextPrompt: null,
  playerX: 18,
  playerZ: -76,
  playerYaw: 0,
  citizen: {
    name: 'Arjun Reddy',
    gender: 'M',
    outfit: 'kurta_denim',
    outfitLabel: 'Ivory Kurta & Indigo Denim',
    primaryColor: 0xeae1cf,
    secondaryColor: 0x263f63,
    generation: 1,
  },
  previousCitizenName: null,
  crimes: [],
  vehicles: [],
  activePanel: null,
  waypoint: null,
  muted: false,
  splineProgress: 0,
  savedVehicleKind: 'luxury',
  comboCount: 0,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DeccanChroniclesEngine | null>(null);

  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAP);
  const [lang, setLang] = useState<LanguageCode>('en');
  const [preset, setPreset] = useState<GraphicsPreset>('high');

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new DeccanChroniclesEngine(
      mount,
      (nextSnap) => setSnap(nextSnap),
      autostart,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setLang(nextLang);
    engineRef.current?.setLanguage(nextLang);
  };

  const handlePresetChange = (nextPreset: GraphicsPreset) => {
    setPreset(nextPreset);
    engineRef.current?.setGraphicsPreset(nextPreset);
  };

  const rtl = isRtl(lang);
  const activeStopLabel = t(lang, getSplineStopLabelKey(snap.splineProgress));

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="relative h-screen w-screen overflow-hidden bg-[#0e1217] text-[#f3efe6]"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Isolated full-bleed WebGL 3D Hyderabad Canvas */}
      <div
        ref={canvasMountRef}
        data-testid="hyderabad-canvas"
        className="absolute inset-0 h-full w-full"
      />

      {/* Permadeath subtle vignette overlay */}
      {snap.mode === 'gameover' && (
        <div className="pointer-events-none fixed inset-0 z-10 bg-black/55" />
      )}

      {/* ============================================================
          TITLE SHOWCASE OVERLAY (Zero backdrop-filter over WebGL!)
      ============================================================ */}
      {snap.mode === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 md:p-8">
          {/* Calm Top Controls: Location Badge + Language + Graphics Quality */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
            <div className="rounded-md bg-[#0e1217]/76 px-3 py-1.5 text-xs font-medium tracking-wider text-[#f3efe6]">
              {activeStopLabel}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="lang-select">
                {t(lang, 'language')}
              </label>
              <select
                id="lang-select"
                value={lang}
                onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                className="rounded-md border border-[#f3efe6]/28 bg-[#0e1217]/86 px-2.5 py-1.5 text-xs font-medium text-[#f3efe6] focus:outline-none focus:ring-2 focus:ring-[#e5a93c]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#0e1217] text-[#f3efe6]">
                    {l.nativeName}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="preset-select">
                {t(lang, 'graphicsPreset')}
              </label>
              <select
                id="preset-select"
                value={preset}
                onChange={(e) => handlePresetChange(e.target.value as GraphicsPreset)}
                className="rounded-md border border-[#f3efe6]/28 bg-[#0e1217]/86 px-2.5 py-1.5 text-xs font-medium uppercase text-[#f3efe6] focus:outline-none focus:ring-2 focus:ring-[#e5a93c]"
              >
                {PRESETS.map((p) => (
                  <option key={p} value={p} className="bg-[#0e1217] text-[#f3efe6]">
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bottom-Left Emblem Lockup inside crisp dark scrim so 3D skyline shines unobstructed */}
          <div className="flex flex-col items-start gap-3">
            <div className="pointer-events-auto w-full max-w-[470px] rounded-xl border border-[#f3efe6]/16 bg-[#0d1219]/80 p-5 shadow-2xl">
              {/* Bespoke Charminar-Inspired Inline SVG Title Lockup */}
              <svg
                viewBox="0 0 460 88"
                className="mb-3 h-auto w-full"
                role="img"
                aria-label={t(lang, 'appTitle')}
              >
                {/* Four-Arch Minaret Emblem */}
                <g transform="translate(4, 8)" fill="#e5a93c">
                  <rect x="0" y="24" width="6" height="44" rx="1" />
                  <circle cx="3" cy="20" r="3.5" />
                  <rect x="44" y="24" width="6" height="44" rx="1" />
                  <circle cx="47" cy="20" r="3.5" />
                  <path d="M6 30 H44 V68 H35 V48 C35 41 15 41 15 48 V68 H6 Z" fill="#f3efe6" opacity="0.96" />
                  <rect x="11" y="24" width="28" height="4" fill="#e5a93c" />
                  <circle cx="25" cy="14" r="3" fill="#e5a93c" />
                </g>
                <text
                  x="70"
                  y="50"
                  fill="#f3efe6"
                  fontFamily="Cinzel, Georgia, serif"
                  fontSize="44"
                  fontWeight="700"
                  letterSpacing="5"
                >
                  {t(lang, 'appTitle')}
                </text>
                <text
                  x="72"
                  y="71"
                  fill="#e5a93c"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontSize="11"
                  fontWeight="600"
                  letterSpacing="4"
                >
                  HYDERABAD · SECUNDERABAD
                </text>
              </svg>

              <p className="mb-4 text-[11px] font-medium tracking-wider text-[#d5dce4]/90">
                {t(lang, 'designedBy')}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => engineRef.current?.startCity(false)}
                  className="rounded-lg border border-[#e5a93c] bg-[#e5a93c] px-7 py-2.5 text-sm font-bold tracking-wider uppercase text-[#0e1217] shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#efba56] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3efe6]"
                >
                  {t(lang, 'enterCity')}
                </button>

                {/* Scroll Spline Scrubber */}
                <div className="flex min-w-[180px] flex-1 items-center gap-3 rounded-lg bg-[#161e29] px-3 py-2">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(snap.splineProgress * 100)}
                    onChange={(e) => engineRef.current?.setSplineProgress(Number(e.target.value) / 100)}
                    aria-label={t(lang, 'scrollHint')}
                    className="spline-range w-full"
                  />
                  <span className="font-mono-num shrink-0 text-[11px] text-[#e5a93c]">
                    {Math.round(snap.splineProgress * 100)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Flat Single-Line Control Hint with crisp contrast backing */}
            <div className="w-full text-center">
              <span className="inline-block rounded-md bg-[#0e1217]/74 px-3.5 py-1 text-[11px] font-medium text-[#e8e3d9]">
                {t(lang, 'controlsHint')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          ACTIVE PLAYING HUD (>= 85% clear playfield)
      ============================================================ */}
      {snap.mode === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-20">
          {/* TOP-LEFT: Live Radar Minimap + tucked Health/Stamina bars */}
          <div className="fixed top-3 left-3 z-20">
            <Minimap
              snap={snap}
              lang={lang}
              onOpenMap={() => engineRef.current?.setMode('map')}
            />
          </div>

          {/* TOP-RIGHT: Compact Utility & Status Cluster */}
          <div className="pointer-events-auto fixed top-3 right-3 z-20 flex flex-col items-end gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#f3efe6]/18 bg-[#0e1217]/82 px-2.5 py-1 text-[11px] sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs">
              <span className="font-mono-num font-semibold text-[#f3efe6]">
                {formatClock24(snap.clockHours)}
              </span>
              <span aria-hidden="true" className="text-[#f3efe6]/35">·</span>
              <span className="flex items-center gap-1 text-[#d5dce4]">
                {snap.weather === 'monsoon' ? (
                  <CloudRain className="h-3.5 w-3.5 text-[#67b4dc]" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-[#e5a93c]" />
                )}
              </span>
              <span aria-hidden="true" className="text-[#f3efe6]/35">·</span>
              <span className="font-mono-num text-[#e5a93c]">₹{snap.moneyInr}</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.toggleMute();
                }}
                aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
                className="ml-0.5 flex h-6 w-6 items-center justify-center rounded border border-[#f3efe6]/15 hover:bg-[#f3efe6]/10 sm:ml-1 sm:h-7 sm:w-7"
              >
                {snap.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  engineRef.current?.setMode('paused');
                }}
                aria-label={t(lang, 'pause')}
                className="flex h-6 w-6 items-center justify-center rounded border border-[#f3efe6]/15 hover:bg-[#f3efe6]/10 sm:h-7 sm:w-7"
              >
                <Pause className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#0e1217]/74 px-2.5 py-1 text-[10px] text-[#d5dce4] sm:gap-2.5 sm:px-3 sm:text-[11px]">
              <span>{snap.citizen.name}</span>
              <span aria-hidden="true" className="text-[#f3efe6]/30">·</span>
              <span className="font-mono-num">
                {t(lang, 'reputation')} {snap.reputation}
              </span>
              {snap.inVehicle && (
                <>
                  <span aria-hidden="true" className="text-[#f3efe6]/30">·</span>
                  <span className="font-mono-num text-[#36b57f]">{snap.vehicleSpeedKmh} km/h</span>
                </>
              )}
            </div>
          </div>

          {/* Center subtle reticle when ADS aiming */}
          {snap.aiming && !snap.inVehicle && (
            <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="h-6 w-6 rounded-full border border-[#e5a93c]/90">
                <div className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e5a93c]" />
              </div>
            </div>
          )}

          {/* BOTTOM-CENTER: Context Prompt & Reference 3 Subtitle Strip (raised cleanly above mobile touch controls) */}
          <div className="fixed right-4 bottom-[178px] left-4 z-10 flex flex-col items-center gap-2 sm:right-24 sm:bottom-5 sm:left-24">
            {snap.contextPrompt && !snap.activePanel && (
              <button
                type="button"
                onClick={() => engineRef.current?.triggerTouchAction('interact', true)}
                className="pointer-events-auto rounded-md border border-[#e5a93c]/75 bg-[#0e1217]/88 px-3.5 py-1.5 text-xs font-semibold text-[#e5a93c] shadow"
              >
                {snap.contextPrompt}
              </button>
            )}
            {snap.subtitle && (
              <div className="max-w-lg rounded bg-[#0e1217]/82 px-4 py-1 text-center text-xs font-medium text-[#f3efe6] drop-shadow sm:text-sm">
                {snap.subtitle}
              </div>
            )}
          </div>

          {/* Mobile-First Touch Controls (Joystick + Separate Run + Combat/Vehicle Cluster) */}
          <TouchControls
            snap={snap}
            lang={lang}
            onJoystick={(mx, mz) => engineRef.current?.setTouchJoystick(mx, mz)}
            onAction={(act, active) => engineRef.current?.triggerTouchAction(act, active)}
          />

          {/* CONTEXTUAL DIALOGUE / HOUSE / VENUE PANELS */}
          {snap.activePanel?.kind === 'dialogue' && (
            <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0b0e14]/65 p-4">
              <div className="w-full max-w-md rounded-xl border border-[#e5a93c]/35 bg-[#151b23] p-5 text-[#f3efe6] shadow-2xl">
                <h2 className="font-display text-lg text-[#e5a93c]">{t(lang, 'deescalateTitle')}</h2>
                <p className="mt-1 text-xs text-[#b7c0cb]">Use composure, situational awareness, or direct defense.</p>
                <div className="mt-4 flex flex-col gap-2">
                  {(['calm', 'outsmart', 'alert', 'fight'] as const).map((choice) => {
                    const key =
                      choice === 'calm'
                        ? 'deescalateCalm'
                        : choice === 'outsmart'
                          ? 'deescalateOutsmart'
                          : choice === 'alert'
                            ? 'deescalateAlert'
                            : 'deescalateFight';
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => engineRef.current?.performDeescalation(snap.activePanel!.kind === 'dialogue' ? snap.activePanel!.crimeId : '', choice)}
                        className={`rounded-lg border px-4 py-2.5 text-left text-sm font-medium ${
                          choice === 'fight'
                            ? 'border-[#d9694a]/60 bg-[#2b1814] text-[#f3efe6] hover:bg-[#3a201b]'
                            : 'border-[#f3efe6]/16 bg-[#1e2631] text-[#f3efe6] hover:border-[#e5a93c] hover:bg-[#263140]'
                        }`}
                      >
                        {t(lang, key)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {snap.activePanel?.kind === 'house' && (
            <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0b0e14]/65 p-4">
              <div className="w-full max-w-lg rounded-xl border border-[#e5a93c]/35 bg-[#151b23] p-5 text-[#f3efe6] shadow-2xl">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-display text-lg text-[#e5a93c]">{t(lang, 'houseTitle')}</h2>
                    <p className="text-xs text-[#b7c0cb]">
                      {getDistrictLabel(lang, 'secunderabad')} · {snap.citizen.outfitLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.closePanel()}
                    className="rounded border border-[#f3efe6]/18 px-2.5 py-1 text-xs"
                  >
                    {t(lang, 'close')}
                  </button>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performHouseAction('rest')}
                    className="rounded-lg border border-[#3aa662]/50 bg-[#192b21] px-3 py-2.5 text-left text-xs font-semibold hover:bg-[#213a2c]"
                  >
                    {t(lang, 'houseRest')}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performHouseAction('intel')}
                    className="rounded-lg border border-[#4da3d4]/50 bg-[#182733] px-3 py-2.5 text-left text-xs font-semibold hover:bg-[#203444]"
                  >
                    {t(lang, 'houseIntel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performHouseAction('parking')}
                    className="rounded-lg border border-[#f3efe6]/18 bg-[#1e2631] px-3 py-2.5 text-left text-xs font-semibold hover:bg-[#2a3442] sm:col-span-2"
                  >
                    {t(lang, 'houseParking')}
                  </button>
                </div>

                <div className="mt-4 border-t border-[#f3efe6]/12 pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b7c0cb]">
                    {t(lang, 'houseWardrobe')}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {OUTFIT_CATALOG.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => engineRef.current?.performHouseAction('wardrobe', o.id)}
                        className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] ${
                          snap.citizen.outfit === o.id
                            ? 'border-[#e5a93c] bg-[#2c2519] text-[#e5a93c]'
                            : 'border-[#f3efe6]/12 bg-[#1c232d] text-[#d5dce4]'
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {snap.activePanel?.kind === 'venue' && (
            <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0b0e14]/65 p-4">
              <div className="w-full max-w-md rounded-xl border border-[#e5a93c]/35 bg-[#151b23] p-5 text-[#f3efe6] shadow-2xl">
                <div className="flex items-start justify-between">
                  <h2 className="font-display text-lg text-[#e5a93c]">Hyderabad Venue</h2>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.closePanel()}
                    className="rounded border border-[#f3efe6]/18 px-2.5 py-1 text-xs"
                  >
                    {t(lang, 'close')}
                  </button>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performVenueAction(snap.activePanel!.kind === 'venue' ? snap.activePanel!.venueId : '', 'chai')}
                    className="rounded-lg border border-[#f3efe6]/15 bg-[#1e2631] px-4 py-2.5 text-left text-sm hover:border-[#e5a93c]"
                  >
                    {t(lang, 'venueCafeChai')} · ₹40
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performVenueAction(snap.activePanel!.kind === 'venue' ? snap.activePanel!.venueId : '', 'meal')}
                    className="rounded-lg border border-[#f3efe6]/15 bg-[#1e2631] px-4 py-2.5 text-left text-sm hover:border-[#e5a93c]"
                  >
                    {t(lang, 'venueCafeMeal')} · ₹220
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performVenueAction(snap.activePanel!.kind === 'venue' ? snap.activePanel!.venueId : '', 'intel')}
                    className="rounded-lg border border-[#f3efe6]/15 bg-[#1e2631] px-4 py-2.5 text-left text-sm hover:border-[#e5a93c]"
                  >
                    {t(lang, 'venuePubIntel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performVenueAction(snap.activePanel!.kind === 'venue' ? snap.activePanel!.venueId : '', 'wheel')}
                    className="rounded-lg border border-[#f3efe6]/15 bg-[#1e2631] px-4 py-2.5 text-left text-sm hover:border-[#e5a93c]"
                  >
                    {t(lang, 'venueRideWheel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.performVenueAction(snap.activePanel!.kind === 'venue' ? snap.activePanel!.venueId : '', 'speech')}
                    className="rounded-lg border border-[#f3efe6]/15 bg-[#1e2631] px-4 py-2.5 text-left text-sm hover:border-[#e5a93c]"
                  >
                    {t(lang, 'venueListenSpeech')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          FULL-SCREEN INTERACTIVE HYDERABAD MAP MODAL
      ============================================================ */}
      {snap.mode === 'map' && (
        <InteractiveMapModal
          snap={snap}
          lang={lang}
          onClose={() => engineRef.current?.setMode('playing')}
          onTravel={(x, z) => engineRef.current?.fastTravelTo(x, z)}
        />
      )}

      {/* ============================================================
          PAUSE / SETTINGS MODAL
      ============================================================ */}
      {snap.mode === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0b0e14]/78 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#f3efe6]/18 bg-[#151b23] p-6 text-[#f3efe6] shadow-2xl">
            <h2 className="font-display text-xl text-[#f3efe6]">{t(lang, 'pause')}</h2>
            <p className="mt-1 text-xs text-[#b7c0cb]">
              {snap.citizen.name} · {t(lang, 'generation')}{snap.citizen.generation} · {getDistrictLabel(lang, snap.district)}
            </p>

            <div className="mt-5 flex flex-col gap-3">
              {/* Language Selector */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#b7c0cb]">{t(lang, 'language')}</span>
                <select
                  value={lang}
                  onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                  className="rounded-md border border-[#f3efe6]/22 bg-[#1e2631] px-2.5 py-1.5 text-xs text-[#f3efe6]"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Graphics Preset */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#b7c0cb]">{t(lang, 'graphicsPreset')}</span>
                <select
                  value={preset}
                  onChange={(e) => handlePresetChange(e.target.value as GraphicsPreset)}
                  className="rounded-md border border-[#f3efe6]/22 bg-[#1e2631] px-2.5 py-1.5 text-xs uppercase text-[#f3efe6]"
                >
                  {PRESETS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Weather Toggle */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#b7c0cb]">{t(lang, 'weather')}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.setWeather('clear')}
                    className={`rounded-md px-2.5 py-1 text-xs ${
                      snap.weather === 'clear' ? 'bg-[#e5a93c] text-[#0e1217] font-semibold' : 'bg-[#1e2631] text-[#d5dce4]'
                    }`}
                  >
                    {t(lang, 'clear')}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.setWeather('monsoon')}
                    className={`rounded-md px-2.5 py-1 text-xs ${
                      snap.weather === 'monsoon' ? 'bg-[#4da3d4] text-[#0e1217] font-semibold' : 'bg-[#1e2631] text-[#d5dce4]'
                    }`}
                  >
                    {t(lang, 'monsoon')}
                  </button>
                </div>
              </div>

              {/* Time of Day Jump */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#b7c0cb]">{t(lang, 'timeOfDay')}</span>
                <div className="flex gap-1.5">
                  {[
                    { key: 'day' as const, h: 10.2 },
                    { key: 'dusk' as const, h: 17.8 },
                    { key: 'night' as const, h: 22.0 },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => engineRef.current?.setClockPreset(item.h)}
                      className="rounded-md bg-[#1e2631] px-2.5 py-1 text-xs text-[#d5dce4] hover:bg-[#2a3442]"
                    >
                      {t(lang, item.key)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.setMode('playing')}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#e5a93c] py-2.5 text-sm font-bold text-[#0e1217] hover:bg-[#efba56]"
              >
                <Play className="h-4 w-4" />
                {t(lang, 'resume')}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.respawnNewCitizen()}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#f3efe6]/18 bg-[#1e2631] py-2 text-xs font-medium hover:bg-[#2a3442]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t(lang, 'restart')}
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setMode('title')}
                  className="rounded-lg border border-[#f3efe6]/18 bg-[#1e2631] py-2 text-xs font-medium hover:bg-[#2a3442]"
                >
                  {t(lang, 'returnTitle')}
                </button>
              </div>
              <p className="mt-3 text-center text-[11px] text-[#9aa5b4]">
                {t(lang, 'designedBy')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          PERMADEATH SUCCESSION MODAL (Endless Open World)
      ============================================================ */}
      {snap.mode === 'gameover' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#e5a93c]/45 bg-[#12161d]/95 p-6 text-center text-[#f3efe6] shadow-2xl">
            <h2 className="font-display text-2xl text-[#e5a93c]">{t(lang, 'fallenBanner')}</h2>
            <p className="mt-2 text-sm text-[#c7cfd8]">{t(lang, 'fallenSubtitle')}</p>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg border border-[#f3efe6]/12 bg-[#1a2029] p-3">
              <div>
                <div className="font-mono-num text-lg font-bold text-[#f3efe6]">
                  #{snap.citizen.generation + 1}
                </div>
                <div className="text-[10px] uppercase text-[#a3adb9]">{t(lang, 'generation')}</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#36b57f]">{snap.resolvedCrimes}</div>
                <div className="text-[10px] uppercase text-[#a3adb9]">{t(lang, 'resolvedCount')}</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#e5a93c]">{snap.reputation}</div>
                <div className="text-[10px] uppercase text-[#a3adb9]">{t(lang, 'civicTrust')}</div>
              </div>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={() => engineRef.current?.respawnNewCitizen()}
              className="mt-6 w-full rounded-lg bg-[#e5a93c] py-3 text-sm font-bold uppercase tracking-wider text-[#0e1217] hover:bg-[#efba56]"
            >
              {t(lang, 'continueCitizen')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
