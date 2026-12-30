import { useEffect, useRef } from 'react';
import type { HudSnapshot, LanguageCode } from '../game/types';
import { getDistrictLabel } from '../game/localization';
import {
  BUDDHA_ISLAND_POS,
  LAKE_CENTER,
  LAKE_RX,
  LAKE_RZ,
  MUSI_RIVER_WIDTH,
  MUSI_RIVER_Z,
  PARK_ZONES,
  RAIL_Z,
  ROAD_SEGMENTS,
  VENUE_PINS,
  WORLD_HALF_EXTENT,
} from '../game/worldData';

interface MinimapProps {
  snap: HudSnapshot;
  lang: LanguageCode;
  onOpenMap: () => void;
}

export function Minimap({ snap, lang, onOpenMap }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const half = size / 2;
    const scale = 0.52; // meters -> px zoom around player

    ctx.clearRect(0, 0, size, size);

    // Light warm parchment base matching Reference 2 Hyderabad City Map
    ctx.fillStyle = '#edeae0';
    ctx.fillRect(0, 0, size, size);

    const tx = (wx: number) => half + (wx - snap.playerX) * scale;
    const tz = (wz: number) => half + (wz - snap.playerZ) * scale;

    // Parks (green areas)
    ctx.fillStyle = '#b9d8b2';
    for (const p of PARK_ZONES) {
      ctx.beginPath();
      ctx.ellipse(tx(p.x), tz(p.z), p.rx * scale, p.rz * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Musi River
    ctx.fillStyle = '#92cbe6';
    ctx.fillRect(
      tx(-WORLD_HALF_EXTENT),
      tz(MUSI_RIVER_Z - MUSI_RIVER_WIDTH * 0.5),
      WORLD_HALF_EXTENT * 2 * scale,
      MUSI_RIVER_WIDTH * scale,
    );

    // Hussain Sagar Lake
    ctx.fillStyle = '#84c1df';
    ctx.beginPath();
    ctx.ellipse(tx(LAKE_CENTER.x), tz(LAKE_CENTER.z), LAKE_RX * scale, LAKE_RZ * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Buddha Statue island dot
    ctx.fillStyle = '#e4decb';
    ctx.beginPath();
    ctx.arc(tx(BUDDHA_ISLAND_POS.x), tz(BUDDHA_ISLAND_POS.z), 4.2, 0, Math.PI * 2);
    ctx.fill();

    // South Central Railway hatched corridor
    ctx.strokeStyle = '#62666e';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(tx(-WORLD_HALF_EXTENT), tz(RAIL_Z));
    ctx.lineTo(tx(WORLD_HALF_EXTENT), tz(RAIL_Z));
    ctx.stroke();
    ctx.setLineDash([]);

    // Roads (Reference 2: Major Roads in muted magenta/pink, minor in white!)
    for (const r of ROAD_SEGMENTS) {
      ctx.strokeStyle = r.major ? '#d486a5' : '#ffffff';
      ctx.lineWidth = r.major ? 4.4 : 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx(r.x1), tz(r.z1));
      ctx.lineTo(tx(r.x2), tz(r.z2));
      ctx.stroke();
    }

    // Venue Pins
    for (const pin of VENUE_PINS) {
      const px = tx(pin.x);
      const pz = tz(pin.z);
      if (px < -6 || px > size + 6 || pz < -6 || pz > size + 6) continue;
      ctx.fillStyle =
        pin.category === 'home'
          ? '#d98a1c'
          : pin.category === 'hospital'
            ? '#c93c3c'
            : pin.category === 'govt'
              ? '#2e7d47'
              : '#3b4a5e';
      ctx.beginPath();
      ctx.arc(px, pz, pin.category === 'home' ? 3.8 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Waypoint marker
    if (snap.waypoint) {
      ctx.strokeStyle = '#158f8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx(snap.waypoint.x), tz(snap.waypoint.z), 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active Crime Alerts (red ring + center dot)
    const pulse = 4.5 + Math.sin(performance.now() * 0.008) * 1.6;
    for (const c of snap.crimes) {
      const cx = tx(c.x);
      const cz = tz(c.z);
      const clampedX = Math.max(8, Math.min(size - 8, cx));
      const clampedZ = Math.max(8, Math.min(size - 8, cz));
      ctx.strokeStyle = 'rgba(220,38,38,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(clampedX, clampedZ, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(clampedX, clampedZ, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Directional Arrow (centered)
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-snap.playerYaw + Math.PI);
    ctx.fillStyle = '#0e1217';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 5.5);
    ctx.lineTo(0, 3.2);
    ctx.lineTo(-4.5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#36b57f';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(2.9, 3.8);
    ctx.lineTo(0, 2.1);
    ctx.lineTo(-2.9, 3.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [snap.playerX, snap.playerZ, snap.playerYaw, snap.crimes, snap.waypoint]);

  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const stmPct = Math.max(0, Math.min(100, (snap.stamina / snap.maxStamina) * 100));

  return (
    <div className="pointer-events-auto flex w-[112px] flex-col gap-1.5 sm:w-[152px]">
      <button
        type="button"
        onClick={onOpenMap}
        aria-label="Open Hyderabad City Map"
        className="relative h-[112px] w-[112px] overflow-hidden rounded-lg border-2 border-[#0e1217]/80 bg-[#edeae0] shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5a93c] sm:h-[152px] sm:w-[152px]"
      >
        <canvas ref={canvasRef} width={148} height={148} className="block h-full w-full" />
        {/* North ("N") Compass Indicator */}
        <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded bg-[#0e1217]/85 px-1.5 font-mono-num text-[9px] font-semibold tracking-wider text-[#f3efe6] sm:text-[10px]">
          N
        </span>
        {/* District Label */}
        <span className="pointer-events-none absolute right-1 bottom-1 left-1 truncate rounded bg-[#0e1217]/80 px-1 py-0.5 text-center text-[9px] font-medium text-[#f3efe6] sm:text-[10px]">
          {getDistrictLabel(lang, snap.district)}
        </span>
      </button>

      {/* Compact Reference 3 Health & Stamina bars directly tucked below radar */}
      <div className="flex gap-1 px-0.5">
        <div className="h-2 flex-1 overflow-hidden rounded-sm bg-[#0e1217]/75 p-[1px]">
          <div
            className="h-full rounded-[1px] bg-[#3aa662] transition-transform duration-150 origin-left"
            style={{ transform: `scaleX(${hpPct / 100})` }}
          />
        </div>
        <div className="h-2 flex-1 overflow-hidden rounded-sm bg-[#0e1217]/75 p-[1px]">
          <div
            className="h-full rounded-[1px] bg-[#4da3d4] transition-transform duration-150 origin-left"
            style={{ transform: `scaleX(${stmPct / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}
