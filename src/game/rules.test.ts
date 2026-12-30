import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceClockHours,
  clampDt,
  clampReputation,
  computeDeescalationResult,
  computeMeleeDamage,
  computeSkyLighting,
  formatClock24,
  generateCitizenIdentity,
  getDistrictAt,
  getSplineStopLabelKey,
  isPointInLake,
  isPointInMusiWater,
  resolvePlayerCollisions,
} from './rules';
import { SUPPORTED_LANGUAGES, isRtl, t } from './localization';
import { CHARMINAR_POS, LAKE_CENTER, PLAYER_HOUSE_POS, STATIC_COLLIDERS } from './worldData';

test('clampDt guards against frame spikes and invalid values', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('getDistrictAt maps coordinates accurately to Hyderabad zones', () => {
  assert.equal(getDistrictAt(PLAYER_HOUSE_POS.x, PLAYER_HOUSE_POS.z), 'secunderabad');
  assert.equal(getDistrictAt(44, 0), 'hussain_sagar');
  assert.equal(getDistrictAt(-92, -10), 'hitec_city');
  assert.equal(getDistrictAt(CHARMINAR_POS.x, CHARMINAR_POS.z), 'old_city');
});

test('lake and Musi River collision geometry leaves bridges and island walkable', () => {
  assert.equal(isPointInLake(LAKE_CENTER.x, LAKE_CENTER.z), false); // Buddha Statue island
  assert.equal(isPointInLake(22, -2), true); // Deep lake water
  assert.equal(isPointInMusiWater(0, 56), false); // Charminar Rd bridge
  assert.equal(isPointInMusiWater(25, 56), true); // Open river water
});

test('resolvePlayerCollisions pushes player out of buildings and water', () => {
  const pushedFromLake = resolvePlayerCollisions(22, -2, 0.5, STATIC_COLLIDERS);
  assert.equal(isPointInLake(pushedFromLake.x, pushedFromLake.z), false);
  const pushedFromHouse = resolvePlayerCollisions(PLAYER_HOUSE_POS.x, PLAYER_HOUSE_POS.z - 2, 0.5, STATIC_COLLIDERS);
  assert.ok(pushedFromHouse.z >= PLAYER_HOUSE_POS.z + 2 || pushedFromHouse.z <= PLAYER_HOUSE_POS.z - 8);
});

test('24-hour clock wraps cleanly and switches day/night lighting parameters', () => {
  assert.equal(formatClock24(9.5), '09:30');
  assert.ok(Math.abs(advanceClockHours(23.9, 10, 0.05) - 0.4) < 1e-6);
  const day = computeSkyLighting(12, 'clear');
  const night = computeSkyLighting(23, 'clear');
  const monsoon = computeSkyLighting(12, 'monsoon');
  assert.ok(day.sunIntensity > night.sunIntensity);
  assert.ok(night.emissiveNightFactor > day.emissiveNightFactor);
  assert.ok(monsoon.sunIntensity < day.sunIntensity);
});

test('grounded melee, de-escalation, and reputation rules enforce bounds', () => {
  const light = computeMeleeDamage(1, false);
  const heavy = computeMeleeDamage(3, false);
  const blocked = computeMeleeDamage(3, true);
  assert.ok(heavy.damage > light.damage);
  assert.ok(heavy.hitstop > light.hitstop);
  assert.ok(blocked.damage < heavy.damage);

  const calmPickpocket = computeDeescalationResult('pickpocket', 'calm');
  assert.equal(calmPickpocket.success, true);
  assert.ok(calmPickpocket.repDelta > 0);
  assert.equal(clampReputation(140), 100);
  assert.equal(clampReputation(-12), 0);
});

test('localization covers all 9 languages with Urdu RTL enabled', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 9);
  assert.equal(isRtl('ur'), true);
  assert.equal(isRtl('en'), false);
  assert.equal(isRtl('te'), false);
  for (const lang of SUPPORTED_LANGUAGES) {
    assert.ok(t(lang.code, 'enterCity').length > 0);
    assert.ok(t(lang.code, 'fallenBanner').length > 0);
  }
});

test('permadeath succession generates distinct ordinary citizens', () => {
  const c1 = generateCitizenIdentity(1);
  const c2 = generateCitizenIdentity(2);
  assert.notEqual(c1.name, c2.name);
  assert.equal(c2.generation, 2);
  assert.equal(getSplineStopLabelKey(0.05), 'stopSkyline');
  assert.equal(getSplineStopLabelKey(0.35), 'stopCharminar');
  assert.equal(getSplineStopLabelKey(0.65), 'stopTankBund');
  assert.equal(getSplineStopLabelKey(0.95), 'stopHouse');
});
