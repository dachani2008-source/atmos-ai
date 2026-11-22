import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessWinterSmogRisk,
  calculateCigaretteEquivalents,
  calculateDailyInhalationDoseUg,
  classifyAqi,
  computeIndiaPm25Aqi,
  findSafeVentilationWindows,
} from './aqi';
import type { HourlyForecastPoint } from './types';

test('computeIndiaPm25Aqi maps CPCB breakpoints and clamps extremes', () => {
  assert.equal(computeIndiaPm25Aqi(0), 0);
  assert.equal(computeIndiaPm25Aqi(-15), 0);
  assert.equal(computeIndiaPm25Aqi(Number.NaN), 0);
  assert.equal(computeIndiaPm25Aqi(30), 50);
  assert.equal(computeIndiaPm25Aqi(60), 100);
  assert.equal(computeIndiaPm25Aqi(120), 300);
  assert.equal(computeIndiaPm25Aqi(600), 500);
});

test('classifyAqi returns accurate non-hue-only severity bands for US and India scales', () => {
  assert.equal(classifyAqi(32, 'us').severity, 'good');
  assert.equal(classifyAqi(88, 'india').label, 'Satisfactory');
  assert.equal(classifyAqi(175, 'india').severity, 'poor');
  assert.equal(classifyAqi(175, 'us').severity, 'very-poor');
  assert.equal(classifyAqi(312, 'us').severity, 'severe');
  assert.ok(classifyAqi(312, 'us').maskGuidance.includes('N95'));
});

test('calculateCigaretteEquivalents follows Berkeley Earth 22 µg/m³ rule', () => {
  assert.equal(calculateCigaretteEquivalents(0), 0);
  assert.equal(calculateCigaretteEquivalents(22), 1);
  assert.equal(calculateCigaretteEquivalents(198), 9);
  assert.equal(calculateCigaretteEquivalents(-10), 0);
});

test('calculateDailyInhalationDoseUg drops sharply with N95 mask and HEPA filtration', () => {
  const unprotected = calculateDailyInhalationDoseUg({
    ambientPm25: 200,
    hoursOutdoors: 3,
    indoorInfiltrationFactor: 0.72,
    outdoorMaskEfficiency: 0,
  });

  const protectedDose = calculateDailyInhalationDoseUg({
    ambientPm25: 200,
    hoursOutdoors: 3,
    indoorInfiltrationFactor: 0.25,
    outdoorMaskEfficiency: 0.9,
  });

  assert.ok(protectedDose < unprotected * 0.4);
  assert.equal(
    calculateDailyInhalationDoseUg({
      ambientPm25: 0,
      hoursOutdoors: 4,
      indoorInfiltrationFactor: 0.7,
    }),
    0,
  );
});

test('findSafeVentilationWindows identifies the cleanest 2-hour afternoon dip and worst peak', () => {
  const hourly: HourlyForecastPoint[] = [
    { time: '2026-11-22T06:00', hourLabel: '06:00', usAqi: 290, indiaAqi: 340, pm25: 180 },
    { time: '2026-11-22T07:00', hourLabel: '07:00', usAqi: 320, indiaAqi: 360, pm25: 210 },
    { time: '2026-11-22T14:00', hourLabel: '14:00', usAqi: 110, indiaAqi: 135, pm25: 42 },
    { time: '2026-11-22T15:00', hourLabel: '15:00', usAqi: 105, indiaAqi: 130, pm25: 38 },
  ];

  const window = findSafeVentilationWindows(hourly, 'us');
  assert.equal(window.startLabel, '14:00');
  assert.equal(window.endLabel, '15:00');
  assert.equal(window.averagePm25, 40);
  assert.equal(window.peakHourLabel, '07:00');
  assert.equal(window.isSafeToOpenWindows, true);
});

test('findSafeVentilationWindows handles empty hourly arrays gracefully', () => {
  const window = findSafeVentilationWindows([], 'us');
  assert.equal(window.isSafeToOpenWindows, false);
  assert.ok(window.recommendation.includes('unavailable'));
});

test('assessWinterSmogRisk detects critical combustion-dominated thermal inversions', () => {
  const assessment = assessWinterSmogRisk({
    pm25: 198,
    pm10: 260,
    no2: 74,
    o3: 30,
    so2: 18,
    co: 1800,
  });

  assert.equal(assessment.riskLevel, 'Critical');
  assert.ok(assessment.fineParticleRatio >= 0.7);
  assert.ok(assessment.dominantDriver.toLowerCase().includes('inversion'));
});
