import type { HudSnapshot, LanguageCode, VenuePin } from '../game/types';
import { t } from '../game/localization';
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
import { X } from 'lucide-react';

interface InteractiveMapModalProps {
  snap: HudSnapshot;
  lang: LanguageCode;
  onClose: () => void;
  onTravel: (x: number, z: number) => void;
}

const PIN_COLORS: Record<VenuePin['category'], string> = {
  home: '#d98a1c',
  hotel: '#b83c78',
  cinema: '#39465c',
  hospital: '#c93c3c',
  railway: '#4d5259',
  cafe: '#8c542b',
  pub: '#68459e',
  amusement: '#1f8f8c',
  stage: '#c47b27',
  govt: '#2b7a4b',
};

export function InteractiveMapModal({ snap, lang, onClose, onTravel }: InteractiveMapModalProps) {
  const size = 560;
  const toMap = (v: number) => ((v + WORLD_HALF_EXTENT) / (WORLD_HALF_EXTENT * 2)) * size;

  const legendItems = [
    { color: PIN_COLORS.home, label: t(lang, 'legend_home') },
    { color: PIN_COLORS.hotel, label: t(lang, 'legend_hotel') },
    { color: PIN_COLORS.cinema, label: t(lang, 'legend_cinema') },
    { color: PIN_COLORS.hospital, label: t(lang, 'legend_hospital') },
    { color: PIN_COLORS.railway, label: t(lang, 'legend_railway') },
    { color: PIN_COLORS.govt, label: t(lang, 'legend_govt') },
    { color: '#dc2626', label: t(lang, 'legend_crime') },
    { color: '#9cc792', label: t(lang, 'legend_park') },
    { color: '#84c1df', label: t(lang, 'legend_water') },
    { color: '#d486a5', label: t(lang, 'legend_road') },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0b0e14]/82 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#f3efe6]/18 bg-[#151b23] text-[#f3efe6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#f3efe6]/12 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg tracking-wide text-[#f3efe6]">{t(lang, 'mapTitle')}</h2>
            <p className="text-xs text-[#b7c0cb]">Secunderabad · Hussain Sagar · HITEC City · Old City</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#f3efe6]/15 text-[#f3efe6] hover:bg-[#f3efe6]/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 md:grid-cols-[1fr_220px]">
          <div className="relative overflow-hidden rounded-lg border border-[#0e1217] bg-[#edeae0]">
            <svg viewBox={`0 0 ${size} ${size}`} className="block h-full max-h-[68vh] w-full">
              {/* Parks */}
              {PARK_ZONES.map((p) => (
                <g key={p.id}>
                  <ellipse
                    cx={toMap(p.x)}
                    cy={toMap(p.z)}
                    rx={(p.rx / (WORLD_HALF_EXTENT * 2)) * size}
                    ry={(p.rz / (WORLD_HALF_EXTENT * 2)) * size}
                    fill="#b8d9b0"
                  />
                  <text
                    x={toMap(p.x)}
                    y={toMap(p.z + (p.id === 'mir_alam' ? 16 : p.id === 'indira_park' ? 20 : 0))}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#224424"
                    fontWeight="600"
                    stroke="#edeae0"
                    strokeWidth="3"
                    paintOrder="stroke fill"
                  >
                    {p.name}
                  </text>
                </g>
              ))}

              {/* Musi River */}
              <rect
                x="0"
                y={toMap(MUSI_RIVER_Z - MUSI_RIVER_WIDTH * 0.5)}
                width={size}
                height={(MUSI_RIVER_WIDTH / (WORLD_HALF_EXTENT * 2)) * size}
                fill="#8fc9e4"
              />
              <text x={toMap(34)} y={toMap(MUSI_RIVER_Z + 1)} fontSize="10" fill="#184a63" fontWeight="600">
                Musi River
              </text>

              {/* Hussain Sagar Lake */}
              <ellipse
                cx={toMap(LAKE_CENTER.x)}
                cy={toMap(LAKE_CENTER.z)}
                rx={(LAKE_RX / (WORLD_HALF_EXTENT * 2)) * size}
                ry={(LAKE_RZ / (WORLD_HALF_EXTENT * 2)) * size}
                fill="#7ebcdc"
              />
              <circle cx={toMap(BUDDHA_ISLAND_POS.x)} cy={toMap(BUDDHA_ISLAND_POS.z)} r="7" fill="#e8e2cf" />
              <text x={toMap(0)} y={toMap(-14)} textAnchor="middle" fontSize="12" fill="#1b4d68" fontWeight="700">
                Hussain Sagar
              </text>

              {/* District Labels */}
              <text x={toMap(0)} y={toMap(-118)} textAnchor="middle" fontSize="15" fill="#5e3a42" fontWeight="700" letterSpacing="3">
                SECUNDERABAD
              </text>
              <text x={toMap(-104)} y={toMap(-66)} textAnchor="middle" fontSize="11" fill="#2d3c4d" fontWeight="700" stroke="#edeae0" strokeWidth="3" paintOrder="stroke fill">
                HITEC CITY
              </text>
              <text x={toMap(2)} y={toMap(126)} textAnchor="middle" fontSize="13" fill="#5e3a42" fontWeight="700" letterSpacing="2" stroke="#edeae0" strokeWidth="3" paintOrder="stroke fill">
                CHARMINAR · OLD CITY
              </text>

              {/* South Central Railway */}
              <line
                x1="0"
                y1={toMap(RAIL_Z)}
                x2={size}
                y2={toMap(RAIL_Z)}
                stroke="#4e5259"
                strokeWidth="3"
                strokeDasharray="7 6"
              />

              {/* Roads */}
              {ROAD_SEGMENTS.map((r) => (
                <line
                  key={r.id}
                  x1={toMap(r.x1)}
                  y1={toMap(r.z1)}
                  x2={toMap(r.x2)}
                  y2={toMap(r.z2)}
                  stroke={r.major ? '#d486a5' : '#ffffff'}
                  strokeWidth={r.major ? 7 : 4.5}
                  strokeLinecap="round"
                />
              ))}

              {/* Active Crimes */}
              {snap.crimes.map((c) => (
                <g key={c.id} className="cursor-pointer" onClick={() => onTravel(c.x + 6, c.z + 6)}>
                  <circle cx={toMap(c.x)} cy={toMap(c.z)} r="10" fill="rgba(220,38,38,0.22)" stroke="#dc2626" strokeWidth="2" />
                  <circle cx={toMap(c.x)} cy={toMap(c.z)} r="4" fill="#dc2626" />
                </g>
              ))}

              {/* Clickable Venue Pins */}
              {VENUE_PINS.map((pin) => (
                <g key={pin.id} className="cursor-pointer" onClick={() => onTravel(pin.x, pin.z + 4)}>
                  <circle
                    cx={toMap(pin.x)}
                    cy={toMap(pin.z)}
                    r={pin.category === 'home' ? 9 : 7}
                    fill={PIN_COLORS[pin.category]}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <title>{`${pin.defaultName} — Click to go here`}</title>
                </g>
              ))}

              {/* Player Marker */}
              <circle cx={toMap(snap.playerX)} cy={toMap(snap.playerZ)} r="7" fill="#0e1217" stroke="#36b57f" strokeWidth="3" />

              {/* North Arrow */}
              <g transform={`translate(${size - 28}, 28)`}>
                <circle r="16" fill="rgba(14,18,23,0.85)" />
                <text y="5" textAnchor="middle" fill="#f3efe6" fontSize="13" fontWeight="700">
                  N
                </text>
              </g>
            </svg>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b7c0cb]">Legends</h3>
              <ul className="grid grid-cols-2 gap-1.5 text-xs md:grid-cols-1">
                {legendItems.map((it) => (
                  <li key={it.label} className="flex items-center gap-2 text-[#e2dfd6]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: it.color }} />
                    <span className="truncate">{it.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#f3efe6]/12 pt-3">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b7c0cb]">{t(lang, 'fastTravel')}</h3>
              <div className="flex flex-col gap-1.5">
                {VENUE_PINS.slice(0, 6).map((pin) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => onTravel(pin.x, pin.z + 4)}
                    className="rounded-md border border-[#f3efe6]/12 bg-[#1e2631] px-2.5 py-1.5 text-left text-xs text-[#f3efe6] hover:bg-[#2a3442]"
                  >
                    {pin.defaultName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
