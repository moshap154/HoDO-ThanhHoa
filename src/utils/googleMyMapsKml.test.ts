import { test } from 'vitest';
import assert from 'node:assert/strict';
import type { MapLocationItem } from '../types/genealogy';
import { buildClanMapDataset } from './clanMapUtils';
import {
  buildGoogleMyMapsEditUrl,
  buildGoogleMyMapsEmbedUrl,
  generateClanCsvBackup,
  generateClanKml,
  kmlCandidateToMapLocationDraft,
  parseGoogleMyMapsId,
  parseKmlToStagingCandidates,
} from './googleMyMapsKml';

test('parseGoogleMyMapsId validates Google My Maps URLs and rejects malicious or non-Google domains', () => {
  assert.equal(
    parseGoogleMyMapsId('https://www.google.com/maps/d/u/0/embed?mid=1A2b3C4d5E6f7G8h9I0j'),
    '1A2b3C4d5E6f7G8h9I0j'
  );
  assert.equal(
    parseGoogleMyMapsId('https://www.google.com/maps/d/edit?mid=abcDEF_12345-xyz'),
    'abcDEF_12345-xyz'
  );
  assert.equal(parseGoogleMyMapsId('1A2b3C4d5E6f7G8h9I0j'), '1A2b3C4d5E6f7G8h9I0j');

  // Reject unsafe/non-Google inputs
  assert.equal(parseGoogleMyMapsId('https://evil.example.com/maps/d/embed?mid=1A2b3C4d5E6f'), null);
  assert.equal(parseGoogleMyMapsId('javascript:alert(1)'), null);
  assert.equal(parseGoogleMyMapsId('short'), null);

  assert.equal(
    buildGoogleMyMapsEmbedUrl('1A2b3C4d5E6f7G8h9I0j'),
    'https://www.google.com/maps/d/u/0/embed?mid=1A2b3C4d5E6f7G8h9I0j'
  );
  assert.equal(
    buildGoogleMyMapsEditUrl('1A2b3C4d5E6f7G8h9I0j'),
    'https://www.google.com/maps/d/u/0/edit?mid=1A2b3C4d5E6f7G8h9I0j'
  );
  assert.equal(buildGoogleMyMapsEmbedUrl('bad/id?x=1'), null);
});

test('generateClanKml creates 6 folders, LineString migration segments, and enforces public privacy filtering', () => {
  const mapLocations: MapLocationItem[] = [
    {
      id: 'loc_origin',
      title: 'Quê tổ Kiến Xương',
      layer: 'que_quan',
      branchScope: 'Toàn họ',
      areaLabel: 'Kiến Xương, Thái Bình',
      lastMileDirection: 'Làng cổ',
      verificationStatus: 'verified',
      privacy: 'public',
      isSamplePlaceholder: false,
      lat: 20.4463,
      lng: 106.3365,
    },
    {
      id: 'loc_mig',
      title: 'Tuyến di cư Thái Bình - Sài Gòn',
      layer: 'di_cu',
      branchScope: 'Chi 3',
      areaLabel: 'TP. Hồ Chí Minh',
      fromArea: 'Thái Bình',
      fromLat: 20.4463,
      fromLng: 106.3365,
      lat: 10.7769,
      lng: 106.7009,
      migrationPeriod: '1975–1985',
      lastMileDirection: 'Chuyển cư',
      verificationStatus: 'verified',
      privacy: 'public',
      isSamplePlaceholder: false,
    },
    {
      id: 'loc_private_home',
      title: 'Nhà riêng thành viên X',
      layer: 'thanh_vien',
      branchScope: 'Chi 1',
      areaLabel: 'Số 10 Ngõ 5, Hà Nội',
      lastMileDirection: 'Số nhà riêng',
      verificationStatus: 'verified',
      privacy: 'private',
      isSamplePlaceholder: false,
      lat: 21.0285,
      lng: 105.8542,
    },
  ];

  const dataset = buildClanMapDataset({
    units: [],
    mapLocations,
    activeRole: 'clan_admin',
    canViewPrivateFields: true,
  });

  const publicKml = generateClanKml({
    familyName: 'Đỗ Tự Huy',
    pins: dataset.pins,
    routes: dataset.migrationRoutes,
    scope: 'public',
    exportedBy: 'Public',
  });

  assert.ok(publicKml.kmlContent.includes('<Folder>'));
  assert.ok(publicKml.kmlContent.includes('Quê tổ Kiến Xương'));
  assert.ok(publicKml.kmlContent.includes('<LineString>'));
  assert.equal(publicKml.kmlContent.includes('Nhà riêng thành viên X'), false);
  assert.equal(publicKml.redactedCount >= 1, true);
  assert.equal(publicKml.exportedRouteCount, 1);

  const csv = generateClanCsvBackup(dataset.pins, dataset.migrationRoutes);
  assert.ok(csv.includes('geometryType'));
  assert.ok(csv.includes('LineString'));
});

test('parseKmlToStagingCandidates detects new, coord_changed, duplicate entries without mutating official data', () => {
  const existingPins = buildClanMapDataset({
    units: [],
    mapLocations: [
      {
        id: 'loc_1',
        title: 'Từ đường Đỗ Tộc',
        layer: 'tu_duong',
        branchScope: 'Toàn họ',
        areaLabel: 'Thái Bình',
        lastMileDirection: 'Cổng chính',
        verificationStatus: 'verified',
        privacy: 'public',
        isSamplePlaceholder: false,
        lat: 20.4463,
        lng: 106.3365,
      },
      {
        id: 'loc_2',
        title: 'Mộ Cụ Tổ Đời 1',
        layer: 'mo_phan',
        branchScope: 'Toàn họ',
        areaLabel: 'Nghĩa trang quê nhà',
        lastMileDirection: 'Khu A',
        verificationStatus: 'verified',
        privacy: 'clan_members',
        isSamplePlaceholder: false,
        lat: 20.4463,
        lng: 106.3365,
      },
    ],
    activeRole: 'clan_admin',
    canViewPrivateFields: true,
  }).pins;

  const sampleKml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <Folder>
    <name>Từ đường &amp; Di tích</name>
    <Placemark>
      <name>Từ đường Đỗ Tộc</name>
      <Point><coordinates>106.3365,20.4463,0</coordinates></Point>
    </Placemark>
    <Placemark>
      <name>Đền thờ Nhánh 2</name>
      <Point><coordinates>106.1621,20.4388,0</coordinates></Point>
    </Placemark>
  </Folder>
  <Folder>
    <name>Mộ phần tổ tiên</name>
    <Placemark>
      <name>Mộ Cụ Tổ Đời 1</name>
      <Point><coordinates>106.4100,20.4900,0</coordinates></Point>
    </Placemark>
  </Folder>
</Document>
</kml>`;

  const parsed = parseKmlToStagingCandidates(sampleKml, existingPins);
  assert.equal(parsed.warnings.length, 0);
  assert.equal(parsed.candidates.length, 3);

  const dup = parsed.candidates.find((c) => c.title === 'Từ đường Đỗ Tộc');
  const coordChanged = parsed.candidates.find((c) => c.title === 'Mộ Cụ Tổ Đời 1');
  const created = parsed.candidates.find((c) => c.title === 'Đền thờ Nhánh 2');

  assert.equal(dup?.diffStatus, 'duplicate');
  assert.equal(dup?.selectedAction, 'skip');
  assert.equal(coordChanged?.diffStatus, 'coord_changed');
  assert.equal(coordChanged?.selectedAction, 'create_proposal');
  assert.equal(created?.diffStatus, 'new');
  assert.equal(created?.selectedAction, 'create_proposal');

  // Verify conversion into pending_review draft never starts verified
  const draftItem = kmlCandidateToMapLocationDraft(created!, 'Biên tập viên A');
  assert.equal(draftItem.verificationStatus, 'pending_review');
  assert.equal(draftItem.layer, 'tu_duong');
});
