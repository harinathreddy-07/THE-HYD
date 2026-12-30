import { useRef, useState, type PointerEvent } from 'react';
import type { HudSnapshot, LanguageCode } from '../game/types';
import { t } from '../game/localization';

interface TouchControlsProps {
  snap: HudSnapshot;
  lang: LanguageCode;
  onJoystick: (mx: number, mz: number) => void;
  onAction: (action: string, active?: boolean) => void;
}

export function TouchControls({ snap, lang, onJoystick, onAction }: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointerRef = useRef<number | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const handleStickDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerRef.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <>
      {/* LEFT SIDE: Separate Run/Sprint Button above Virtual Analog Joystick */}
      <div className="hud-layer pointer-events-auto fixed bottom-3 left-3 z-20 flex flex-col items-center gap-2 sm:bottom-4 sm:left-4 sm:gap-2.5">
        {!snap.inVehicle && (
          <button
            type="button"
            onClick={() => onAction('sprintToggle', true)}
            className={`hud-btn rounded-full border px-3.5 py-1 text-[11px] font-semibold tracking-wider uppercase sm:px-4 sm:py-1.5 sm:text-xs ${
              snap.sprinting
                ? 'border-[#e5a93c] bg-[#e5a93c] text-[#0e1217]'
                : 'border-[#f3efe6]/28 bg-[#0e1217]/78 text-[#f3efe6]'
            }`}
          >
            {t(lang, 'run')}
          </button>
        )}

        <div
          ref={baseRef}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          aria-label="Movement Joystick"
          className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#f3efe6]/28 bg-[#0e1217]/58 sm:h-28 sm:w-28"
        >
          <span className="pointer-events-none absolute top-1.5 text-[9px] text-[#f3efe6]/60">▲</span>
          <span className="pointer-events-none absolute bottom-1.5 text-[9px] text-[#f3efe6]/60">▼</span>
          <span className="pointer-events-none absolute left-1.5 text-[9px] text-[#f3efe6]/60">◀</span>
          <span className="pointer-events-none absolute right-1.5 text-[9px] text-[#f3efe6]/60">▶</span>
          <div
            className="pointer-events-none h-9 w-9 rounded-full border border-[#e5a93c]/85 bg-[#f3efe6]/88 shadow sm:h-11 sm:w-11"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>
      </div>

      {/* BOTTOM-RIGHT: Auto-swapping Combat & Vehicle Action Cluster */}
      <div className="hud-layer pointer-events-auto fixed right-3 bottom-3 z-20 flex max-w-[215px] flex-col items-end gap-2 sm:right-4 sm:bottom-4 sm:max-w-none">
        {snap.inVehicle ? (
          <>
            <div className="flex flex-wrap justify-end gap-1.5">
              <button
                type="button"
                onClick={() => onAction('horn', true)}
                className="hud-btn h-9 rounded-lg border border-[#f3efe6]/24 bg-[#0e1217]/78 px-2.5 text-[10px] font-semibold uppercase text-[#f3efe6] sm:h-11 sm:px-3 sm:text-[11px]"
              >
                {t(lang, 'horn')}
              </button>
              <button
                type="button"
                onClick={() => onAction('lights', true)}
                className={`hud-btn h-9 rounded-lg border px-2.5 text-[10px] font-semibold uppercase sm:h-11 sm:px-3 sm:text-[11px] ${
                  snap.headlightsOn
                    ? 'border-[#e5a93c] bg-[#e5a93c] text-[#0e1217]'
                    : 'border-[#f3efe6]/24 bg-[#0e1217]/78 text-[#f3efe6]'
                }`}
              >
                {t(lang, 'lights')}
              </button>
              <button
                type="button"
                onClick={() => onAction('interact', true)}
                className="hud-btn h-9 rounded-lg border border-[#d9694a]/70 bg-[#2b1814]/88 px-3 text-[10px] font-semibold uppercase text-[#f3efe6] sm:h-11 sm:px-3.5 sm:text-[11px]"
              >
                {t(lang, 'exitVehicle')}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => onAction('handbrake', true)}
                onPointerUp={() => onAction('handbrake', false)}
                onPointerCancel={() => onAction('handbrake', false)}
                className="hud-btn h-12 w-14 rounded-xl border border-[#f3efe6]/28 bg-[#0e1217]/80 text-[10px] font-semibold uppercase text-[#e5a93c] sm:h-14 sm:w-16 sm:text-[11px]"
              >
                {t(lang, 'handbrake')}
              </button>
              <button
                type="button"
                onPointerDown={() => onAction('brake', true)}
                onPointerUp={() => onAction('brake', false)}
                onPointerCancel={() => onAction('brake', false)}
                className="hud-btn h-14 w-14 rounded-xl border border-[#d95f4f]/50 bg-[#2a1716]/88 text-[11px] font-semibold uppercase text-[#f3efe6] sm:h-16 sm:w-16 sm:text-xs"
              >
                {t(lang, 'brake')}
              </button>
              <button
                type="button"
                onPointerDown={() => onAction('gas', true)}
                onPointerUp={() => onAction('gas', false)}
                onPointerCancel={() => onAction('gas', false)}
                className="hud-btn h-16 w-16 rounded-2xl border border-[#3aa662]/80 bg-[#193b25]/92 text-[11px] font-bold uppercase text-[#f3efe6] sm:h-20 sm:w-20 sm:text-xs"
              >
                {t(lang, 'gas')}
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Secondary action row: Swap, Reload, Aim, Block, Dodge, Act */}
            <div className="flex max-w-[196px] flex-wrap justify-end gap-1.5 sm:max-w-none">
              <button
                type="button"
                onClick={() => onAction('swap', true)}
                className="hud-btn h-8 rounded-lg border border-[#f3efe6]/24 bg-[#0e1217]/80 px-2 text-[10px] font-semibold uppercase text-[#f3efe6] sm:h-10 sm:px-2.5"
              >
                {t(lang, 'weapon')}
              </button>
              <button
                type="button"
                onClick={() => onAction('reload', true)}
                className="hud-btn h-8 rounded-lg border border-[#f3efe6]/24 bg-[#0e1217]/80 px-2 text-[10px] font-semibold uppercase text-[#f3efe6] sm:h-10 sm:px-2.5"
              >
                {t(lang, 'reload')} <span className="font-mono-num text-[#e5a93c]">{snap.ammo}</span>
              </button>
              <button
                type="button"
                onPointerDown={() => onAction('aim', true)}
                onPointerUp={() => onAction('aim', false)}
                onPointerCancel={() => onAction('aim', false)}
                className={`hud-btn h-8 rounded-lg border px-2 text-[10px] font-semibold uppercase sm:h-10 sm:px-2.5 ${
                  snap.aiming
                    ? 'border-[#e5a93c] bg-[#e5a93c] text-[#0e1217]'
                    : 'border-[#f3efe6]/24 bg-[#0e1217]/80 text-[#f3efe6]'
                }`}
              >
                {t(lang, 'aim')}
              </button>
              <button
                type="button"
                onPointerDown={() => onAction('block', true)}
                onPointerUp={() => onAction('block', false)}
                onPointerCancel={() => onAction('block', false)}
                className={`hud-btn h-8 rounded-lg border px-2 text-[10px] font-semibold uppercase sm:h-10 sm:px-2.5 ${
                  snap.blocking
                    ? 'border-[#4da3d4] bg-[#4da3d4] text-[#0e1217]'
                    : 'border-[#f3efe6]/24 bg-[#0e1217]/80 text-[#f3efe6]'
                }`}
              >
                {t(lang, 'block')}
              </button>
              <button
                type="button"
                onClick={() => onAction('dodge', true)}
                className="hud-btn h-8 rounded-lg border border-[#f3efe6]/24 bg-[#0e1217]/80 px-2 text-[10px] font-semibold uppercase text-[#f3efe6] sm:h-10 sm:px-2.5"
              >
                {t(lang, 'dodge')}
              </button>
              {snap.contextPrompt && (
                <button
                  type="button"
                  onClick={() => onAction('interact', true)}
                  className="hud-btn h-8 rounded-lg border border-[#e5a93c] bg-[#e5a93c] px-2.5 text-[10px] font-bold uppercase text-[#0e1217] sm:h-10 sm:px-3"
                >
                  {t(lang, 'interact')}
                </button>
              )}
            </div>

            {/* Primary ergonomic Fight & Shoot buttons */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => onAction('shoot', true)}
                className="hud-btn flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-[#d9694a] bg-[#2a1714]/90 text-[10px] font-bold uppercase text-[#f3efe6] sm:h-16 sm:w-16 sm:text-[11px]"
              >
                <span>{t(lang, 'shoot')}</span>
                <span className="font-mono-num text-[9px] text-[#e5a93c]">{snap.ammo}/{snap.maxAmmo}</span>
              </button>
              <button
                type="button"
                onClick={() => onAction('fight', true)}
                className="hud-btn flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#e5a93c] bg-[#1d222b]/92 text-[11px] font-bold uppercase text-[#f3efe6] sm:h-20 sm:w-20 sm:text-xs"
              >
                <span>{t(lang, 'fight')}</span>
                {snap.comboCount > 0 && (
                  <span className="font-mono-num text-[10px] text-[#e5a93c]">x{snap.comboCount}</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
