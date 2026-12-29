import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseRawClanJson } from './genealogyParser';
import { calculateVietnameseKinship } from './kinshipCalculator';
import type { RawClanExport } from '../types/genealogy';

const rawJsonPath = path.resolve(
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawExport = JSON.parse(fs.readFileSync(rawJsonPath, 'utf-8')) as RawClanExport;
const dataset = parseRawClanJson(rawExport);

const byPaperId = (id: string) => {
  const found = dataset.units.find((u) => u.paperId === id);
  assert.ok(found, `Unit with paperId ${id} not found`);
  return found;
};

test('Kinship: husband and wife in same unit', () => {
  const u = byPaperId('0');
  const res = calculateVietnameseKinship(
    dataset.units,
    { unitUid: u.uid, role: 'husband' },
    { unitUid: u.uid, role: 'wife', spouseUid: u.wives[0].uid }
  );
  assert.equal(res.valid, true);
  assert.equal(res.aCallsB, 'Vợ');
  assert.equal(res.bCallsA, 'Chồng');
});

test('Kinship: direct parent-child and grandparent-grandchild', () => {
  const cao = byPaperId('0');
  const branch1 = byPaperId('1');
  const res1 = calculateVietnameseKinship(
    dataset.units,
    { unitUid: branch1.uid, role: 'husband' },
    { unitUid: cao.uid, role: 'husband' }
  );
  assert.equal(res1.aCallsB, 'Cha (Bố)');
  assert.equal(res1.bCallsA, 'Con');

  const grand = dataset.units.find((u) => u.parentUid === branch1.uid);
  assert.ok(grand);
  const res2 = calculateVietnameseKinship(
    dataset.units,
    { unitUid: grand.uid, role: 'husband' },
    { unitUid: cao.uid, role: 'husband' }
  );
  assert.equal(res2.aCallsB, 'Ông nội');
  assert.equal(res2.bCallsA, 'Cháu nội');
});

test('Kinship: siblings respect seniority order', () => {
  const b1 = byPaperId('1');
  const b2 = byPaperId('2');
  const res = calculateVietnameseKinship(
    dataset.units,
    { unitUid: b2.uid, role: 'husband' },
    { unitUid: b1.uid, role: 'husband' }
  );
  assert.equal(res.valid, true);
  assert.equal(res.aCallsB, 'Anh');
  assert.equal(res.bCallsA, 'Em');
});

test('Kinship: uncle/nephew collateral across branches', () => {
  const b1 = byPaperId('1');
  const b2 = byPaperId('2');
  const sonOfB2 = dataset.units.find((u) => u.parentUid === b2.uid);
  assert.ok(sonOfB2);
  const res = calculateVietnameseKinship(
    dataset.units,
    { unitUid: sonOfB2.uid, role: 'husband' },
    { unitUid: b1.uid, role: 'husband' }
  );
  assert.equal(res.valid, true);
  assert.equal(res.aCallsB, 'Bác');
  assert.equal(res.bCallsA, 'Cháu');
  assert.ok(res.pathUids.includes(byPaperId('0').uid));
});

test('Kinship: co-wives in polygamous unit', () => {
  const nghiem = byPaperId('6.1.1');
  assert.ok(nghiem.wives.length >= 2);
  const res = calculateVietnameseKinship(
    dataset.units,
    { unitUid: nghiem.uid, role: 'wife', spouseUid: nghiem.wives[0].uid },
    { unitUid: nghiem.uid, role: 'wife', spouseUid: nghiem.wives[1].uid }
  );
  assert.equal(res.valid, true);
  assert.equal(res.aCallsB, 'Em (vợ thứ)');
  assert.equal(res.bCallsA, 'Chị cả');
});
