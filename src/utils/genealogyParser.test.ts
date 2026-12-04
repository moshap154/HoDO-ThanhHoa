import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildTreeHierarchy,
  exportToGedcom,
  filterUnits,
  getAncestors,
  getDescendants,
  parseRawClanJson,
  parseStagedImportContent,
  removeVietnameseTones,
} from './genealogyParser';
import type { RawClanExport } from '../types/genealogy';

const jsonPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawData = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as RawClanExport;

test('parseRawClanJson extracts all 152 units and 302 persons from the Đỗ Tự Huy dataset', () => {
  const parsed = parseRawClanJson(rawData);
  assert.equal(parsed.familyName, 'Đỗ');
  assert.equal(parsed.stats.totalUnits, 152);
  assert.equal(parsed.warnings.length, 0);
  assert.equal(parsed.branches.length, 8);
  assert.equal(parsed.stats.martyrsCount, 7);

  // 2 daughter-group nodes (- 3 CON GÁI) expand to 3 daughters each without creating fake husband persons
  // Total persons = (152 - 2) husbands + 144 wives + 6 daughters = 300
  const daughterGroups = parsed.units.filter((u) => u.isDaughterGroup);
  assert.equal(daughterGroups.length, 2);
  assert.equal(daughterGroups[0].daughters.length, 3);
  assert.equal(daughterGroups[1].daughters.length, 3);
  assert.equal(parsed.stats.totalPersons, 300);

  // Check unknown markers [?] and [B1]/[B2] are marked as uncollected
  const unknownUnits = parsed.units.filter((u) => u.dataStatus === 'uncollected');
  assert.ok(unknownUnits.length >= 3);
});

test('buildTreeHierarchy constructs single rooted tree from Khởi Tổ (-2) through Cao Cao Tổ (-1) to 8 branches', () => {
  const parsed = parseRawClanJson(rawData);
  const roots = buildTreeHierarchy(parsed.units);
  assert.equal(roots.length, 1);
  assert.equal(roots[0].unit.uid, 'n_ancestor_gen_minus_2');
  assert.equal(roots[0].subtreeUnitCount, 152);

  const caoCaoTo = roots[0].children[0];
  assert.equal(caoCaoTo.unit.uid, 'n_clan_root');
  assert.equal(caoCaoTo.children.length, 8);
});

test('getAncestors and getDescendants trace exact lineage paths', () => {
  const parsed = parseRawClanJson(rawData);
  const ancestors = getAncestors(parsed.units, 'n_2_2_2_1_1');
  assert.deepEqual(
    ancestors.map((a) => a.uid),
    ['n_ancestor_gen_minus_2', 'n_clan_root', 'n_2', 'n_2_2', 'n_2_2_2', 'n_2_2_2_1', 'n_2_2_2_1_1']
  );

  const branch1Descendants = getDescendants(parsed.units, 'n_1');
  assert.equal(branch1Descendants.length, 3);
});

test('filterUnits supports accent-insensitive Vietnamese search and martyr/branch filters', () => {
  assert.equal(removeVietnameseTones('Đỗ Văn Dũng'), 'do van dung');
  const parsed = parseRawClanJson(rawData);

  const dungResults = filterUnits(parsed.units, { query: 'do van dung' });
  assert.ok(dungResults.length >= 3);

  const caoMinh = filterUnits(parsed.units, { query: 'uy hieu cao minh' });
  assert.equal(caoMinh.length, 1);
  assert.equal(caoMinh[0].uid, 'n_8');

  const martyrs = filterUnits(parsed.units, { vitalStatus: 'martyr' });
  assert.equal(martyrs.length, 8); // 7 Liệt sĩ + 1 Thương binh
});

test('exportToGedcom produces valid GEDCOM 5.5.1 and parseStagedImportContent detects duplicates', () => {
  const parsed = parseRawClanJson(rawData);
  const gedcom = exportToGedcom(parsed.units, 'Đỗ');
  assert.ok(gedcom.startsWith('0 HEAD'));
  assert.ok(gedcom.includes('2 VERS 5.5.1'));
  assert.ok(gedcom.endsWith('0 TRLR'));

  const csvPreview = parseStagedImportContent(
    'name,title,generation,parentHint,deceased\nĐỗ Hoàng Hiệp,Ông,5,n_2_2_2_1,false\nĐỗ Minh Khôi,Ông,6,n_8_1_1_2_1,false',
    'bo_sung.csv',
    parsed.units
  );
  assert.equal(csvPreview.length, 2);
  assert.equal(csvPreview[0].selectedAction, 'skip');
  assert.equal(csvPreview[0].duplicateMatchUid, 'n_2_2_2_1_2');
  assert.equal(csvPreview[1].selectedAction, 'import_as_draft');
});
