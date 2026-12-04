import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildTreeHierarchy, parseRawClanJson } from './genealogyParser';
import {
  computeHorizontalMindmap,
  computeLineageSets,
  computeRadialMindmap,
  getUnitLineageRole,
  LINEAGE_PALETTES,
} from './mindmapLayout';
import type { RawClanExport } from '../types/genealogy';

const jsonPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawData = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as RawClanExport;
const parsed = parseRawClanJson(rawData);

test('computeLineageSets isolates exact ancestor chain and descendant subtree with edge keys', () => {
  const sets = computeLineageSets(parsed.units, 'n_2_2_2');
  assert.equal(getUnitLineageRole('n_2_2_2', sets), 'selected');
  assert.equal(getUnitLineageRole('n_ancestor_gen_minus_2', sets), 'ancestor');
  assert.equal(getUnitLineageRole('n_clan_root', sets), 'ancestor');
  assert.equal(getUnitLineageRole('n_2', sets), 'ancestor');
  assert.equal(getUnitLineageRole('n_2_2', sets), 'ancestor');
  assert.equal(getUnitLineageRole('n_2_2_2_1', sets), 'descendant');
  assert.equal(getUnitLineageRole('n_2_2_2_1_1', sets), 'descendant');
  assert.equal(getUnitLineageRole('n_8', sets), 'none');

  assert.ok(sets.ancestorEdgeKeys.has('n_2_2->n_2_2_2'));
  assert.ok(sets.descendantEdgeKeys.has('n_2_2_2->n_2_2_2_1'));
});

test('all 3 dual-color palettes provide distinct ancestor and descendant colors', () => {
  const keys = Object.keys(LINEAGE_PALETTES) as Array<keyof typeof LINEAGE_PALETTES>;
  assert.equal(keys.length, 3);
  for (const k of keys) {
    assert.notEqual(
      LINEAGE_PALETTES[k].ancestorSwatch,
      LINEAGE_PALETTES[k].descendantSwatch
    );
  }
});

test('computeHorizontalMindmap places nodes cleanly without overlapping leaves', () => {
  const roots = buildTreeHierarchy(parsed.units);
  const layout = computeHorizontalMindmap(roots, new Set(), new Set());
  assert.equal(layout.nodes.length, 152);
  assert.equal(layout.edges.length, 151);

  // Verify no two nodes share identical (x, y) coordinates
  const coords = new Set(layout.nodes.map((n) => `${n.x},${n.y}`));
  assert.equal(coords.size, 152);
});

test('computeRadialMindmap centers unified Đời -2 -> Đời -1 hub and renders all 152 nodes within bounds', () => {
  const layout = computeRadialMindmap(parsed.units, new Set(), new Set(), 'n_clan_root');
  assert.equal(layout.nodes.length, 152);
  assert.equal(layout.edges.length, 151);
  assert.ok(layout.centerHub);

  const rootPos = layout.nodes.find((n) => n.unit.uid === 'n_clan_root');
  const topPos = layout.nodes.find((n) => n.unit.uid === 'n_ancestor_gen_minus_2');
  assert.ok(rootPos && topPos);
  assert.equal(rootPos.nodeKind, 'center_main');
  assert.equal(topPos.nodeKind, 'center_top');

  // Verify both center nodes sit cleanly inside unified center circle
  const { cx, cy, radius } = layout.centerHub;
  for (const cNode of [rootPos, topPos]) {
    const nCx = cNode.x + cNode.width / 2;
    const nCy = cNode.y + cNode.height / 2;
    assert.ok(Math.hypot(nCx - cx, nCy - cy) < radius);
  }

  // Verify 8 branch circles have 8 distinct colors and anchor numbers 1..8
  const branchCircles = layout.nodes.filter((n) => n.nodeKind === 'branch_circle');
  assert.equal(branchCircles.length, 8);
  assert.equal(new Set(branchCircles.map((b) => b.branchColor)).size, 8);

  const branchArrows = layout.edges.filter((e) => e.isBranchArrow);
  assert.equal(branchArrows.length, 8);
  assert.deepEqual(
    branchArrows.map((e) => e.anchorNumber).sort((a, b) => (a ?? 0) - (b ?? 0)),
    [1, 2, 3, 4, 5, 6, 7, 8]
  );

  // Verify empty branches (n_4, n_5) sit opposite each other (~180° apart), and heavy branches (n_7, n_8) sit opposite each other
  const n4 = branchCircles.find((b) => b.unit.uid === 'n_4')!;
  const n5 = branchCircles.find((b) => b.unit.uid === 'n_5')!;
  const n7 = branchCircles.find((b) => b.unit.uid === 'n_7')!;
  const n8 = branchCircles.find((b) => b.unit.uid === 'n_8')!;
  assert.equal(Math.abs((n5.angleDeg ?? 0) - (n4.angleDeg ?? 0)), 180);
  assert.equal(Math.abs((n8.angleDeg ?? 0) - (n7.angleDeg ?? 0)), 180);

  for (const n of layout.nodes) {
    assert.ok(n.x >= 0 && n.x + n.width <= layout.width);
    assert.ok(n.y >= 0 && n.y + n.height <= layout.height);
  }
});

test('computeRadialMindmap avoids overlaps in default Đời 1 view and quick-expanded Đời 2 view', () => {
  const collapsedGen1 = new Set(
    parsed.units.filter((u) => u.generation >= 1).map((u) => u.uid)
  );
  const collapsedGen2 = new Set(
    parsed.units.filter((u) => u.generation >= 2).map((u) => u.uid)
  );

  for (const collapsed of [collapsedGen1, collapsedGen2]) {
    const layout = computeRadialMindmap(parsed.units, collapsed, new Set(), 'n_clan_root');
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const overlapX = a.x < b.x + b.width && a.x + a.width > b.x;
        const overlapY = a.y < b.y + b.height && a.y + a.height > b.y;
        assert.equal(
          overlapX && overlapY,
          false,
          `Nodes ${a.unit.uid} and ${b.unit.uid} overlap at (${a.x},${a.y}) vs (${b.x},${b.y})`
        );
      }
    }
  }
});


