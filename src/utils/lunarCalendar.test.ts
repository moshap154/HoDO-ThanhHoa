import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertLunarToSolar,
  getNextSolarDateForLunarAnniversary,
  parseLunarDayMonthText,
} from './lunarCalendar';

test('convertLunarToSolar matches canonical Vietnamese Tet dates (UTC+7)', () => {
  // Tết Giáp Thìn 2024: 1/1 âm = 10/02/2024 dương
  const tet2024 = convertLunarToSolar(1, 1, 2024);
  assert.equal(tet2024?.iso, '2024-02-10');

  // Tết Ất Tỵ 2025: 1/1 âm = 29/01/2025 dương
  const tet2025 = convertLunarToSolar(1, 1, 2025);
  assert.equal(tet2025?.iso, '2025-01-29');

  // Tết Bính Ngọ 2026: 1/1 âm = 17/02/2026 dương
  const tet2026 = convertLunarToSolar(1, 1, 2026);
  assert.equal(tet2026?.iso, '2026-02-17');

  // Giỗ Tổ Hùng Vương 10/3 âm 2026 = 26/04/2026 dương
  const hungVuong2026 = convertLunarToSolar(10, 3, 2026);
  assert.equal(hungVuong2026?.iso, '2026-04-26');
});

test('parseLunarDayMonthText handles slash and Vietnamese phrasing', () => {
  assert.deepEqual(parseLunarDayMonthText('15/02 ÂL'), { day: 15, month: 2, isLeap: false });
  assert.deepEqual(parseLunarDayMonthText('mùng 5 tháng 8 nhuận'), { day: 5, month: 8, isLeap: true });
  assert.equal(parseLunarDayMonthText('không rõ ngày'), null);
});

test('getNextSolarDateForLunarAnniversary returns upcoming solar occurrence', () => {
  const ref = new Date('2026-05-01T00:00:00Z');
  const next = getNextSolarDateForLunarAnniversary(1, 1, false, ref);
  assert.ok(next);
  assert.ok(next.iso >= '2026-05-01');
  assert.equal(next.year, 2027);
});
