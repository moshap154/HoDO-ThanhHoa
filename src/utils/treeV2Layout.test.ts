import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseRawClanJson } from './genealogyParser';
import {
  buildTreeV2SvgString,
  computeTreeV2Layout,
  getRootBreadcrumb,
  rectsIntersect,
} from './treeV2Layout';
import type { RawClanExport } from '../types/genealogy';

const rawJsonPath = path.resolve(
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawExport = JSON.parse(fs.readFileSync(rawJsonPath, 'utf-8')) as RawClanExport;
const dataset = parseRawClanJson(rawExport);

test('Tree V2 places Wife 1 horizontally beside Husband and Wife 2/3 vertically below Wife 1', () => {
  const layout = computeTreeV2Layout(dataset.units, { collapsedUids: new Set() });

  // Cao Cao Tổ (id: '0', 2 wives)
  const caoCaoToCluster = layout.clusters.find((c) => c.unit.paperId === '0');
  assert.ok(caoCaoToCluster, 'Cao Cao Tổ cluster should exist');
  assert.equal(caoCaoToCluster.wifeCards.length, 2);
  const [w1, w2] = caoCaoToCluster.wifeCards;
  assert.equal(w1.rect.y, caoCaoToCluster.husbandCard.rect.y, 'Wife 1 aligns horizontally with Husband');
  assert.ok(w1.rect.x > caoCaoToCluster.husbandCard.rect.x + caoCaoToCluster.husbandCard.rect.width);
  assert.equal(w2.rect.x, w1.rect.x, 'Wife 2 aligns vertically directly beneath Wife 1');
  assert.ok(w2.rect.y > w1.rect.y + w1.rect.height, 'Wife 2 does not overlap Wife 1 vertically');

  // Cụ Nghiêm (id: '6.1.1', 3 wives)
  const nghiemCluster = layout.clusters.find((c) => c.unit.paperId === '6.1.1');
  assert.ok(nghiemCluster, 'Cụ Nghiêm cluster should exist');
  assert.equal(nghiemCluster.wifeCards.length, 3);
  const [nw1, nw2, nw3] = nghiemCluster.wifeCards;
  assert.equal(nw1.rect.y, nghiemCluster.husbandCard.rect.y);
  assert.equal(nw2.rect.x, nw1.rect.x);
  assert.equal(nw3.rect.x, nw1.rect.x);
  assert.ok(nw2.rect.y > nw1.rect.y + nw1.rect.height);
  assert.ok(nw3.rect.y > nw2.rect.y + nw2.rect.height);
  assert.equal(nghiemCluster.secondaryWifeSpurs.length, 2);
});

test('Tree V2 has zero card bounding-box overlaps across all 152 fully expanded units', () => {
  const layout = computeTreeV2Layout(dataset.units, { collapsedUids: new Set() });
  assert.equal(layout.clusters.length, dataset.units.length);

  for (let i = 0; i < layout.cards.length; i++) {
    for (let j = i + 1; j < layout.cards.length; j++) {
      const a = layout.cards[i];
      const b = layout.cards[j];
      const overlaps = rectsIntersect(a.rect, b.rect, -0.5);
      assert.equal(
        overlaps,
        false,
        `Card ${a.id} (${a.displayName}) overlaps ${b.id} (${b.displayName})`
      );
    }
  }
});

test('Tree V2 supports dynamic root focus and breadcrumb chain', () => {
  const target = dataset.units.find((u) => u.paperId === '6.1.1');
  assert.ok(target);
  const layout = computeTreeV2Layout(dataset.units, {
    rootUnitUid: target.uid,
    collapsedUids: new Set(),
  });
  assert.equal(layout.rootUnitUids.length, 1);
  assert.equal(layout.rootUnitUids[0], target.uid);
  assert.ok(layout.clusters.length < dataset.units.length);

  const crumb = getRootBreadcrumb(dataset.units, target.uid);
  assert.ok(crumb.length >= 3);
  assert.equal(crumb[crumb.length - 1].uid, target.uid);
});

test('Tree V2 generates valid vector SVG with optional poster grid & privacy redaction', () => {
  const collapsed = new Set(dataset.units.filter((u) => u.generation >= 1).map((u) => u.uid));
  const layout = computeTreeV2Layout(dataset.units, { collapsedUids: collapsed });
  const exported = buildTreeV2SvgString(layout, {
    redactLivingPii: true,
    posterGridCols: 3,
    posterGridRows: 2,
  });
  assert.ok(exported.svg.startsWith('<?xml'));
  assert.ok(exported.svg.includes('<svg'));
  assert.ok(exported.svg.includes('Trang R1-C1'));
  assert.ok(exported.svg.includes('Trang R2-C3'));
  assert.ok(exported.svg.includes('Đã ẩn thông tin riêng người còn sống'));
});

test('Tree V2 propagates motherLabel, portraitUrl, marriage metadata, and dashed edge for adopted child', () => {
  const nghiem = dataset.units.find((u) => u.paperId === '6.1.1');
  assert.ok(nghiem && nghiem.wives.length >= 2);
  const child = dataset.units.find((u) => u.parentUid === nghiem.uid);
  assert.ok(child);

  const secondWife = nghiem.wives[1];
  const patchedUnits = dataset.units.map((u) =>
    u.uid === child.uid
      ? {
          ...u,
          motherSpouseUid: secondWife.uid,
          relationshipType: 'adopted' as const,
          marriageStatus: 'divorced' as const,
          marriageDate: '1999',
          portraitUrl: 'https://example.com/portrait.jpg',
        }
      : u
  );

  const layout = computeTreeV2Layout(patchedUnits, {
    rootUnitUid: nghiem.uid,
    collapsedUids: new Set(),
  });
  const childCluster = layout.clusters.find((c) => c.unit.uid === child.uid);
  assert.ok(childCluster);
  assert.equal(childCluster.husbandCard.portraitUrl, 'https://example.com/portrait.jpg');
  assert.equal(childCluster.husbandCard.relationshipType, 'adopted');
  assert.equal(childCluster.husbandCard.marriageStatus, 'divorced');
  assert.equal(childCluster.husbandCard.marriageDate, '1999');
  assert.ok(
    childCluster.husbandCard.motherLabel?.includes(secondWife.name),
    `Expected motherLabel to include ${secondWife.name}, got ${childCluster.husbandCard.motherLabel}`
  );
  const parentEdge = layout.edges.find(
    (e) => e.kind === 'parent_child' && e.toUid === child.uid
  );
  assert.ok(parentEdge);
  assert.equal(parentEdge.dashed, true, 'Adopted child edge should be dashed');
});

