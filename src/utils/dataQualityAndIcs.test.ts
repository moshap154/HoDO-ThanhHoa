import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { exportToGedcom, parseRawClanJson } from './genealogyParser';
import { auditClanDataQuality, buildClanEventsIcs } from './dataQualityAndIcs';
import type { ClanEvent, ClanUnit, RawClanExport } from '../types/genealogy';

const rawJsonPath = path.resolve(
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawExport = JSON.parse(fs.readFileSync(rawJsonPath, 'utf-8')) as RawClanExport;
const dataset = parseRawClanJson(rawExport);

test('GEDCOM export preserves all wives in multi-wife families', () => {
  const nghiem = dataset.units.find((u) => u.paperId === '6.1.1');
  assert.ok(nghiem && nghiem.wives.length === 3);
  const gedcom = exportToGedcom([nghiem], 'Đỗ');
  assert.ok(gedcom.includes(`1 WIFE @I_${nghiem.uid}_W1@`));
  assert.ok(gedcom.includes(`1 WIFE @I_${nghiem.uid}_W2@`));
  assert.ok(gedcom.includes(`1 WIFE @I_${nghiem.uid}_W3@`));
});

test('Data quality auditor catches reversed dates and duplicate records', () => {
  const baseUnit: ClanUnit = {
    ...dataset.units[0],
    uid: 'test-dup-1',
    paperId: '99.1',
    branchId: 'branch-test',
    branchName: 'Nhánh thử',
    generation: 4,
    husband: {
      title: 'Ông',
      name: 'Đỗ Văn Minh',
      deceased: true,
      isUnknown: false,
      dataStatus: 'verified',
    },
    solarBirthDate: '1980-01-01',
    solarDeathDate: '1970-01-01',
    parentUid: null,
  };
  const dupUnit: ClanUnit = {
    ...baseUnit,
    uid: 'test-dup-2',
    paperId: '99.2',
    solarBirthDate: '1982-01-01',
    solarDeathDate: undefined,
  };
  const report = auditClanDataQuality([baseUnit, dupUnit]);
  assert.ok(report.errorCount >= 1, 'Should report death-before-birth error');
  assert.ok(
    report.issues.some((i) => i.category === 'possible_duplicate'),
    'Should flag possible duplicate in same branch and generation'
  );
  assert.ok(
    report.issues.some((i) => i.category === 'missing_info'),
    'Should flag missing lunar/solar death date for deceased member'
  );
});

test('ICS calendar builder generates valid RFC 5545 content', () => {
  const events: ClanEvent[] = [
    {
      id: 'ev-1',
      title: 'Giỗ Tổ họ Đỗ',
      category: 'gio_to',
      calendarType: 'lunar',
      originalDateText: '15/02 ÂL',
      solarEquivalent: '2026-04-02',
      locationName: 'Nhà thờ Tổ Nông Cống',
      organizer: 'Ban trị sự',
      branchScope: 'Toàn họ',
      description: 'Lễ giỗ thường niên',
      rsvpGoing: 10,
      rsvpDeclined: 0,
      rsvpUnsure: 2,
      livestreamConfigured: false,
      livestreamStatusNote: '',
    },
  ];
  const ics = buildClanEventsIcs(events);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20260402'));
  assert.ok(ics.includes('SUMMARY:Giỗ Tổ họ Đỗ'));
  assert.ok(ics.includes('RRULE:FREQ=YEARLY'));
  assert.ok(ics.endsWith('END:VCALENDAR'));
});

test('ICS calendar builder converts lunar-only death anniversaries to exact upcoming solar dates', () => {
  const events: ClanEvent[] = [
    {
      id: 'ev-lunar-only',
      title: 'Giỗ Tổ Hùng Vương',
      category: 'gio_to',
      calendarType: 'lunar',
      originalDateText: '10/03 Âm lịch',
      solarEquivalent: '',
      locationName: 'Đền Hùng',
      organizer: 'Ban trị sự',
      branchScope: 'Toàn họ',
      description: 'Ngày lễ truyền thống',
      rsvpGoing: 5,
      rsvpDeclined: 0,
      rsvpUnsure: 0,
      livestreamConfigured: false,
      livestreamStatusNote: '',
    },
  ];
  const ics = buildClanEventsIcs(events);
  assert.ok(/DTSTART;VALUE=DATE:\d{8}/.test(ics), 'Should emit a valid YYYYMMDD solar date');
  assert.ok(
    ics.includes('Quy đổi dương lịch gần nhất:'),
    'Should include solar conversion note in description'
  );
});

