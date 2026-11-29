import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTION_CATALOG,
  buildThirtyDayExposureTrends,
  calculateImpactSummary,
  recommendActionsForProfile,
} from './impact';
import type { HouseholdProfile } from './types';

const delhiFamilyProfile: HouseholdProfile = {
  groupScope: 'family',
  householdSize: 4,
  sensitiveGroups: ['children', 'elderly'],
  commuteMode: 'car',
  cookingFuel: 'lpg',
  purifierAccess: 'none',
  outdoorHoursPerDay: 2.5,
};

test('recommendActionsForProfile prioritizes purifier hack and car commute reductions for vulnerable Delhi family', () => {
  const ranked = recommendActionsForProfile(delhiFamilyProfile, 312);
  assert.equal(ranked.length, ACTION_CATALOG.length);

  const topIds = ranked.slice(0, 4).map((item) => item.id);
  assert.ok(topIds.includes('corsi-rosenthal-hepa'));
  assert.ok(topIds.includes('shift-metro-carpool'));
});

test('calculateImpactSummary returns zero savings when no actions are committed', () => {
  const summary = calculateImpactSummary({
    selectedActionIds: [],
    profile: delhiFamilyProfile,
    ambientPm25: 190,
    communityHouseholds: 50,
  });

  assert.equal(summary.selectedCount, 0);
  assert.equal(summary.weeklyCo2SavedKg, 0);
  assert.equal(summary.indoorPm25DropPct, 0);
  assert.equal(summary.exposureReductionPct, 0);
  assert.equal(summary.projectedIndoorPm25, summary.baselineIndoorPm25);
});

test('calculateImpactSummary uses bounded diminishing returns and scales community multiplier linearly', () => {
  const allIds = ACTION_CATALOG.map((item) => item.id);

  const singleHousehold = calculateImpactSummary({
    selectedActionIds: allIds,
    profile: delhiFamilyProfile,
    ambientPm25: 200,
    communityHouseholds: 1,
  });

  const fiftyHouseholds = calculateImpactSummary({
    selectedActionIds: allIds,
    profile: delhiFamilyProfile,
    ambientPm25: 200,
    communityHouseholds: 50,
  });

  assert.ok(singleHousehold.indoorPm25DropPct <= 82);
  assert.ok(singleHousehold.exposureReductionPct <= 78);
  assert.ok(singleHousehold.projectedIndoorPm25 < singleHousehold.baselineIndoorPm25);
  assert.ok(singleHousehold.projectedDailyDoseUg < singleHousehold.baselineDailyDoseUg);
  assert.equal(
    fiftyHouseholds.communityAnnualCo2SavedKg,
    singleHousehold.annualCo2SavedKg * 50,
  );
  assert.ok(fiftyHouseholds.equivalentMatureTrees > 100);
});

test('buildThirtyDayExposureTrends generates 30 days anchored to committed actions and valid dose math', () => {
  const selectedIds = ['corsi-rosenthal-hepa', 'midday-ventilation-window', 'shift-outdoor-exercise'];
  const summary = calculateImpactSummary({
    selectedActionIds: selectedIds,
    profile: delhiFamilyProfile,
    ambientPm25: 120,
    communityHouseholds: 25,
  });

  const trends = buildThirtyDayExposureTrends({
    cityId: 'new-delhi',
    ambientPm25: 120,
    profile: delhiFamilyProfile,
    selectedActionIds: selectedIds,
    communityHouseholds: 25,
    streakDays: 7,
    referenceDate: new Date('2026-11-29T12:00:00Z'),
  });

  assert.equal(trends.length, 30);
  assert.equal(trends[29].dateLabel, 'Today');
  assert.equal(trends[29].personalReductionPct, summary.exposureReductionPct);
  assert.ok(trends[29].personalReductionPct > trends[0].personalReductionPct);
  for (const pt of trends) {
    assert.ok(pt.personalReductionPct >= 0 && pt.personalReductionPct <= 78);
    assert.ok(pt.communityReductionPct >= 8 && pt.communityReductionPct <= 48);
    assert.ok(pt.personalDoseUg <= pt.unmitigatedDoseUg);
    assert.equal(pt.deltaVsCommunityPct, pt.personalReductionPct - pt.communityReductionPct);
  }
});
