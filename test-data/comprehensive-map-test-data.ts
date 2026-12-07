/**
 * Comprehensive Test Data for Map System Acceptance Verification V2
 *
 * This file contains realistic but fake test data covering all edge cases
 * for map system verification including member roles, location types, privacy levels,
 * verification status, proposals, and KML data.
 *
 * Categories covered:
 * 1. Mock clan members with different roles
 * 2. Various location types and privacy levels
 * 3. Verification status tracking
 * 4. Test proposals with different states
 * 5. Sample KML data for import/export testing
 * 6. Edge cases and conflict scenarios
 */

import {
  ClanUnit,
  PrivacyLevel,
  DataVerificationStatus,
  LocationWorkflowStatus,
  GeoPointInfo,
  LocationPrecision,
  RoleId,
  ContactChannels,
  CareerTimelineEntry,
  Proposal,
  ProposalStatus,
  ProposalType,
  AuditLogEntry,
} from '../src/types/genealogy';

// ======================
// 1. MOCK CLAN MEMBERS WITH DIFFERENT ROLES
// ======================

export const mockClanMembers: ClanUnit[] = [
  // Living Members
  {
    uid: 'living_member_001',
    paperId: 'LM001',
    parentUid: null,
    sheet: 'A',
    generation: 5,
    generationLabel: '第五世',
    branchId: 'main',
    branchName: 'Chi chính',
    isDaughterGroup: false,
    husband: {
      title: 'Ông',
      name: 'Nguyễn Văn A',
      deceased: false,
      isUnknown: false,
      dataStatus: 'verified' as DataVerificationStatus,
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    gender: 'male',
    courtesyName: 'Nguyễn Đức An',
    biography: 'Kỹ sư công nghệ, hiện đang sinh sống tại Hà Nội',
    solarBirthDate: '1980-05-15',
    lunarBirthDate: '庚申年四月月初二',
    hometown: 'Hà Nội',
    hometownCoords: {
      lat: 21.0278,
      lng: 105.8342,
      precision: 'high' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
      wardName: 'Phúc Xá',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    occupation: 'Kỹ sư phần mềm',
    workplaceArea: 'Khu công nghệ cao Hà Nội',
    workplaceCoords: {
      lat: 21.0100,
      lng: 105.8100,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Thạch Thất',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    workplacePrivacy: 'clan_members' as PrivacyLevel,
    residenceArea: '123 Đường Giải Phóng, Hà Nội',
    residencePrivacy: 'family' as PrivacyLevel,
    portraitUrl: '/portraits/living_member_001.jpg',
    motherName: 'Trần Thị Lan',
    residenceHistory: ['Hà Nội (1980-nay)', 'Thanh Hóa (1975-1980)'],
    achievements: ['Giải thưởng Khoa học Công nghệ 2020'],
    careerTimeline: [
      {
        id: 'career_1',
        period: '2005-nay',
        title: 'Kỹ sư trưởng',
        location: 'Hà Nội',
        note: 'Đang làm việc tại công ty công nghệ',
      },
    ],
    gravesiteNote: 'Chưa có thông tin',
    gravesiteStatus: 'unknown',
    residenceCoords: {
      lat: 21.0200,
      lng: 105.8000,
      precision: 'high' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
      wardName: 'Ngọc Hà',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    verifiedBy: 'system',
    verifiedAt: '2024-01-15T10:30:00Z',
    fieldPrivacy: {
      birthDate: 'family',
      contact: 'family',
      residence: 'family',
      career: 'clan_members',
      media: 'family',
    },
    contactChannels: {
      phone: '0912345678',
      email: 'nguyenvana@email.com',
      preferredChannel: 'zalo',
      notificationOptIn: true,
      contactPrivacy: 'family' as PrivacyLevel,
      dataStatus: 'verified' as DataVerificationStatus,
    },
  },
  {
    uid: 'living_member_002',
    paperId: 'LM002',
    parentUid: 'living_member_001',
    sheet: 'A',
    generation: 6,
    generationLabel: '第六世',
    branchId: 'main',
    branchName: 'Chi chính',
    isDaughterGroup: false,
    husband: {
      title: 'Anh',
      name: 'Nguyễn Văn B',
      deceased: false,
      isUnknown: false,
      dataStatus: 'pending_review' as DataVerificationStatus,
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    gender: 'male',
    courtesyName: 'Nguyễn Đức Bình',
    solarBirthDate: '2005-08-20',
    lunarBirthDate: '乙酉年七月月初十',
    hometown: 'Hà Nội',
    birthPlace: 'Bệnh viện Bạch Mai, Hà Nội',
    occupation: 'Sinh viên',
    workplaceArea: 'Đại học Bách Khoa Hà Nội',
    workplaceCoords: {
      lat: 21.0100,
      lng: 105.8100,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    workplacePrivacy: 'public' as PrivacyLevel,
    residenceArea: '123 Đường Giải Phóng, Hà Nội',
    residencePrivacy: 'public' as PrivacyLevel,
    motherName: 'Trần Thị Lan',
    residenceCoords: {
      lat: 21.0200,
      lng: 105.8000,
      precision: 'high' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
      wardName: 'Ngọc Hà',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    verifiedBy: null,
    verifiedAt: null,
    fieldPrivacy: {
      birthDate: 'public',
      contact: 'family',
      residence: 'public',
      career: 'public',
      media: 'public',
    },
    contactChannels: {
      phone: '0987654321',
      email: 'nguyenvanb@email.com',
      preferredChannel: 'sms',
      notificationOptIn: true,
      contactPrivacy: 'family' as PrivacyLevel,
      dataStatus: 'verified' as DataVerificationStatus,
    },
  },

  // Deceased Members
  {
    uid: 'deceased_member_001',
    paperId: 'DM001',
    parentUid: null,
    sheet: 'B',
    generation: 4,
    generationLabel: '第四世',
    branchId: 'branch_a',
    branchName: 'Chi A',
    isDaughterGroup: false,
    husband: {
      title: 'Ông',
      name: 'Nguyễn Văn C',
      deceased: true,
      isUnknown: false,
      dataStatus: 'verified' as DataVerificationStatus,
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: true,
    gender: 'male',
    courtesyName: 'Nguyễn Đức Chiến',
    solarBirthDate: '1950-03-10',
    solarDeathDate: '2010-11-20',
    lunarBirthDate: '庚寅年二月月初十',
    lunarDeathDate: '庚寅年十月月初十',
    hometown: 'Thanh Hóa',
    hometownCoords: {
      lat: 20.0100,
      lng: 105.7500,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Thanh Hóa',
      districtName: 'Thọ Xuân',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    occupation: 'Giáo viên',
    residenceArea: 'Thọ Xuân, Thanh Hóa',
    residencePrivacy: 'family' as PrivacyLevel,
    portraitUrl: '/portraits/deceased_member_001.jpg',
    motherName: 'Lê Thị Mai',
    residenceHistory: ['Thanh Hóa (1950-2010)'],
    achievements: ['Giáo viên Ưu tú'],
    careerTimeline: [
      {
        id: 'career_2',
        period: '1975-2010',
        title: 'Giáo viên Tiểu học',
        location: 'Thanh Hóa',
        note: 'Dạy tại trường Tiểu học Thọ Xuân',
      },
    ],
    gravesiteNote: 'Nghĩa trang liệt sĩ Thọ Xuân',
    gravesiteStatus: 'verified' as DataVerificationStatus,
    graveCoords: {
      lat: 20.0150,
      lng: 105.7550,
      precision: 'high' as LocationPrecision,
      provinceName: 'Thanh Hóa',
      districtName: 'Thọ Xuân',
      cemeteryName: 'Nghĩa trang liệt sĩ Thọ Xuân',
      plotCode: 'A-123',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    verifiedBy: 'clan_admin_001',
    verifiedAt: '2024-01-15T10:30:00Z',
    fieldPrivacy: {
      birthDate: 'family',
      contact: 'private',
      residence: 'family',
      career: 'clan_members',
      media: 'family',
    },
  },

  // Multi-location Member
  {
    uid: 'multi_location_member_001',
    paperId: 'MLM001',
    parentUid: 'deceased_member_001',
    sheet: 'B',
    generation: 5,
    generationLabel: '第五世',
    branchId: 'branch_a',
    branchName: 'Chi A',
    isDaughterGroup: false,
    husband: {
      title: 'Ông',
      name: 'Nguyễn Văn D',
      deceased: false,
      isUnknown: false,
      dataStatus: 'verified' as DataVerificationStatus,
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    gender: 'male',
    courtesyName: 'Nguyễn Đức Đạt',
    solarBirthDate: '1975-07-25',
    lunarBirthDate: '乙卯年六月初十',
    hometown: 'Thanh Hóa',
    hometownCoords: {
      lat: 20.0100,
      lng: 105.7500,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Thanh Hóa',
      districtName: 'Thọ Xuân',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    birthPlace: 'Bệnh viện tỉnh Thanh Hóa',
    birthCoords: {
      lat: 20.0100,
      lng: 105.7500,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Thanh Hóa',
      districtName: 'Thọ Xuân',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    occupation: 'Nhà doanh nghiệp',
    workplaceArea: 'Hà Nội',
    workplaceCoords: {
      lat: 21.0100,
      lng: 105.8100,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Cầu Giấy',
      updatedAt: '2024-01-15T10:30:00Z',
    },
    workplacePrivacy: 'clan_members' as PrivacyLevel,
    residenceArea: 'Hà Nội',
    residencePrivacy: 'public' as PrivacyLevel,
    residenceHistory: ['Thanh Hóa (1975-2000)', 'Hà Nội (2000-nay)'],
    careerTimeline: [
      {
        id: 'career_3',
        period: '1995-2000',
        title: 'Kế toán',
        location: 'Thanh Hóa',
        note: 'Làm kế toán tại công ty địa phương',
      },
      {
        id: 'career_4',
        period: '2000-nay',
        title: 'Giám đốc công ty',
        location: 'Hà Nội',
        note: 'Thành lập và điều hành công ty TNHH',
      },
    ],
    verifiedBy: 'system',
    verifiedAt: '2024-01-15T10:30:00Z',
    fieldPrivacy: {
      birthDate: 'family',
      contact: 'family',
      residence: 'public',
      career: 'clan_members',
      media: 'family',
    },
  },
];

// ======================
// 2. PROPOSALS WITH DIFFERENT STATES
// ======================

export const mockProposals: Proposal[] = [
  // Pending Proposals
  {
    id: 'proposal_001',
    type: 'update_location' as ProposalType,
    status: 'pending_review' as ProposalStatus,
    submittedBy: 'member_001',
    submittedAt: '2024-01-20T10:30:00Z',
    reviewedBy: null,
    reviewedAt: null,
    reviewNote: null,
    targetUid: 'living_member_001',
    proposedData: {
      residenceArea: '456 Đường Lạc Long Quân, Hà Nội',
      residenceCoords: {
        lat: 21.0300,
        lng: 105.8200,
        precision: 'high' as LocationPrecision,
        provinceName: 'Hà Nội',
        districtName: 'Ba Đình',
        wardName: 'Ngọc Hà',
        updatedAt: '2024-01-20T10:30:00Z',
      },
      description: 'Cập nhật địa chỉ nhà mới sau khi chuyển nhà',
    },
    changeReason: 'Địa chỉ cũ đã không còn sử dụng, cần cập nhật thông tin mới',
    version: 1,
  },
  {
    id: 'proposal_002',
    type: 'edit_profile' as ProposalType,
    status: 'pending_review' as ProposalStatus,
    submittedBy: 'member_002',
    submittedAt: '2024-01-21T14:45:00Z',
    reviewedBy: null,
    reviewedAt: null,
    reviewNote: null,
    targetUid: 'living_member_002',
    proposedData: {
      occupation: 'Sinh viên Công nghệ thông tin',
      biography: 'Đang theo học ngành CNTT tại ĐH Bách Khoa Hà Nội',
    },
    changeReason: 'Cập nhật thông tin học tập và nghề nghiệp',
    version: 1,
  },

  // Approved Proposals
  {
    id: 'proposal_003',
    type: 'add_member' as ProposalType,
    status: 'approved' as ProposalStatus,
    submittedBy: 'member_003',
    submittedAt: '2024-01-15T09:20:00Z',
    reviewedBy: 'clan_admin_001',
    reviewedAt: '2024-01-18T16:30:00Z',
    reviewNote: 'Thông tin đầy đủ, cần xác minh thêm về ngày tháng sinh',
    targetUid: 'new_member_001',
    proposedData: {
      husband: {
        title: 'Cháu',
        name: 'Nguyễn Văn E',
        deceased: false,
        isUnknown: false,
        dataStatus: 'pending_review' as DataVerificationStatus,
      },
      residenceArea: '123 Đường Giải Phóng, Hà Nội',
      residenceCoords: {
        lat: 21.0200,
        lng: 105.8000,
        precision: 'high' as LocationPrecision,
        provinceName: 'Hà Nội',
        districtName: 'Ba Đình',
        wardName: 'Ngọc Hà',
        updatedAt: '2024-01-15T09:20:00Z',
      },
    },
    changeReason: 'Thêm thông tin cháu mới sinh',
    version: 1,
  },

  // Rejected Proposals
  {
    id: 'proposal_004',
    type: 'update_location' as ProposalType,
    status: 'rejected' as ProposalStatus,
    submittedBy: 'member_001',
    submittedAt: '2024-01-19T11:15:00Z',
    reviewedBy: 'clan_admin_001',
    reviewedAt: '2024-01-19T15:45:00Z',
    reviewNote: 'Địa chỉ không tồn tại trong hệ thống thống kê, cần kiểm tra lại',
    targetUid: 'living_member_001',
    proposedData: {
      residenceArea: '789 Đường không tồn tại',
      residenceCoords: {
        lat: 21.9999,
        lng: 106.9999,
        precision: 'high' as LocationPrecision,
      },
    },
    changeReason: 'Cập nhật địa chỉ nhà mới',
    version: 1,
  },

  // Needs More Info
  {
    id: 'proposal_005',
    type: 'update_location' as ProposalType,
    status: 'needs_info' as ProposalStatus,
    submittedBy: 'member_001',
    submittedAt: '2024-01-22T16:20:00Z',
    reviewedBy: 'clan_admin_001',
    reviewedAt: '2024-01-22T17:30:00Z',
    reviewNote: 'Cần cung cấp bằng chứng xác thực địa chỉ mới (hóa đơn điện nước, giấy tờ tùy thân)',
    targetUid: 'living_member_001',
    proposedData: {
      residenceArea: '321 Đường Hoàng Quốc Việt, Hà Nội',
    },
    changeReason: 'Cập nhật địa chỉ sau khi chuyển nhà',
    version: 1,
  },
];

// ======================
// 3. AUDIT LOG ENTRIES
// ======================

export const mockAuditLogs: AuditLogEntry[] = [
  {
    id: 'audit_001',
    action: 'create' as const,
    targetUid: 'living_member_001',
    targetField: 'residence',
    previousValue: null,
    newValue: {
      residenceArea: '123 Đường Giải Phóng, Hà Nội',
      residenceCoords: {
        lat: 21.0200,
        lng: 105.8000,
        precision: 'high' as LocationPrecision,
      },
    },
    actorUid: 'system',
    actorRole: 'system' as RoleId,
    timestamp: '2024-01-15T10:30:00Z',
    note: 'Hệ thống tự động tạo thông tin địa chỉ',
    ipAddress: '127.0.0.1',
    userAgent: 'System/1.0',
  },
  {
    id: 'audit_002',
    action: 'update' as const,
    targetUid: 'living_member_001',
    targetField: 'residence',
    previousValue: {
      residenceArea: '123 Đường Giải Phóng, Hà Nội',
      residenceCoords: {
        lat: 21.0200,
        lng: 105.8000,
        precision: 'high' as LocationPrecision,
      },
    },
    newValue: {
      residenceArea: '456 Đường Lạc Long Quân, Hà Nội',
      residenceCoords: {
        lat: 21.0300,
        lng: 105.8200,
        precision: 'high' as LocationPrecision,
      },
    },
    actorUid: 'member_001',
    actorRole: 'member' as RoleId,
    timestamp: '2024-01-20T10:30:00Z',
    note: 'Cập nhật địa chỉ nhà mới',
    ipAddress: '192.168.1.100',
    userAgent: 'Chrome/120.0.0.0',
  },
  {
    id: 'audit_003',
    action: 'approve' as const,
    targetUid: 'proposal_003',
    targetField: 'status',
    previousValue: 'pending_review',
    newValue: 'approved',
    actorUid: 'clan_admin_001',
    actorRole: 'clan_admin' as RoleId,
    timestamp: '2024-01-18T16:30:00Z',
    note: 'Phê duyệt đề xuất thêm thành viên mới',
    ipAddress: '192.168.1.10',
    userAgent: 'Chrome/120.0.0.0',
  },
];

// ======================
// 4. SAMPLE KML DATA FOR IMPORT/EXPORT TESTING
// ======================

export const sampleKmlData = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Nhà thọ Đỗ Tự Huy - Danh sách địa điểm</name>
    <description>Bản KML chứa các địa điểm quan trọng trong gia phả</description>

    <!-- Living Member Locations -->
    <Placemark>
      <name>Nguyễn Văn A (Đang sống)</name>
      <description>Địa chỉ: 123 Đường Giải Phóng, Hà Nội
Nghề nghiệp: Kỹ sư phần mềm
Quyền riêng tư: Gia đình</description>
      <Point>
        <coordinates>105.8342,21.0278,0</coordinates>
      </Point>
      <ExtendedData>
        <Data name="type">
          <value>residence</value>
        </Data>
        <Data name="privacy_level">
          <value>family</value>
        </Data>
        <Data name="verification_status">
          <value>verified</value>
        </Data>
        <Data name="person_uid">
          <value>living_member_001</value>
        </Data>
      </ExtendedData>
    </Placemark>

    <!-- Deceased Member Locations -->
    <Placemark>
      <name>Nguyễn Văn C (Đã mất)</name>
      <description>Nghĩa trang: Nghĩa trang liệt sĩ Thọ Xuân, Thanh Hóa
Ngày mất: 2010-11-20
Quyền riêng tư: Gia đình</description>
      <Point>
        <coordinates>105.7550,20.0150,0</coordinates>
      </Point>
      <ExtendedData>
        <Data name="type">
          <value>gravesite</value>
        </Data>
        <Data name="privacy_level">
          <value>family</value>
        </Data>
        <Data name="verification_status">
          <value>verified</value>
        </Data>
        <Data name="person_uid">
          <value>deceased_member_001</value>
        </Data>
        <Data name="cemetery_name">
          <value>Nghĩa trang liệt sĩ Thọ Xuân</value>
        </Data>
        <Data name="plot_code">
          <value>A-123</value>
        </Data>
      </ExtendedData>
    </Placemark>

    <!-- Hometown Locations -->
    <Placemark>
      <name>Quê quán - Thanh Hóa</name>
      <description>Tỉnh lũy: Thanh Hóa
Đặc điểm: Quê quán của nhiều thành viên trong họ
Quyền riêng tư: Công khai</description>
      <Point>
        <coordinates>105.7500,20.0100,0</coordinates>
      </Point>
      <ExtendedData>
        <Data name="type">
          <value>hometown</value>
        </Data>
        <Data name="privacy_level">
          <value>public</value>
        </Data>
        <Data name="verification_status">
          <value>verified</value>
        </Data>
      </ExtendedData>
    </Placemark>

    <!-- Workplace Locations -->
    <Placemark>
      <name>Nơi làm việc - Hà Nội</name>
      <description>Địa chỉ: Khu công nghệ cao Hà Nội
Nghề nghiệp: Công nghệ thông tin
Quyền riêng tư: Thành viên họ</description>
      <Point>
        <coordinates>105.8100,21.0100,0</coordinates>
      </Point>
      <ExtendedData>
        <Data name="type">
          <value>workplace</value>
        </Data>
        <Data name="privacy_level">
          <value>clan_members</value>
        </Data>
        <Data name="verification_status">
          <value>estimated</value>
        </Data>
      </ExtendedData>
    </Placemark>

    <!-- Birthplace Locations -->
    <Placemark>
      <name>Nơi sinh - Bệnh viện Bạch Mai</name>
      <description>Địa chỉ: Bệnh viện Bạch Mai, Hà Nội
Năm sinh: 2005
Quyền riêng tư: Công khai</description>
      <Point>
        <coordinates>105.8342,21.0278,0</coordinates>
      </Point>
      <ExtendedData>
        <Data name="type">
          <value>birthplace</value>
        </Data>
        <Data name="privacy_level">
          <value>public</value>
        </Data>
        <Data name="verification_status">
          <value>verified</value>
        </Data>
      </ExtendedData>
    </Placemark>

    <!-- Memorial Locations -->
    <Placemark>
      <name>Nơi thờ tự - Nhà thọ Đỗ Tự Huy</name>
      <description>Địa chỉ: Xã Thọ Xuân, huyện Thọ Xuân, tỉnh Thanh Hóa
Tình trạng: Hoạt động
Quyền riêng tư: Thành viên họ</description>
      <Point>
        <coordinates>105.7600,20.0200,0</coordinates>
      </Point>
      <ExtendedData>
        <Data name="type">
          <value>memorial</value>
        </Data>
        <Data name="privacy_level">
          <value>clan_members</value>
        </Data>
        <Data name="verification_status">
          <value>verified</value>
        </Data>
      </ExtendedData>
    </Placemark>

  </Document>
</kml>`;

// ======================
// 5. CONSENT TRACKING FOR LIVING MEMBERS
// ======================

export const mockConsentTracking = {
  living_member_001: {
    locationSharing: 'granted' as const,
    consentLastUpdated: '2024-01-15T10:30:00Z',
    consentNote: 'Đồng ý chia sẻ vị trí với thành viên trong họ',
  },
  living_member_002: {
    locationSharing: 'revoked' as const,
    consentLastUpdated: '2024-01-16T14:20:00Z',
    consentNote: 'Yêu cầu ẩn vị trí khỏi hệ thống',
  },
  living_member_003: {
    locationSharing: 'pending' as const,
    consentLastUpdated: '2024-01-17T09:15:00Z',
    consentNote: 'Chờ xác nhận từ thành viên',
  },
};

// ======================
// 6. BRANCH-SPECIFIC DATA
// ======================

export const mockBranchData = {
  main: {
    branchId: 'main',
    branchName: 'Chi chính',
    description: 'Nhánh chính dòng họ Đỗ Tự Huy',
    totalMembers: 45,
    locations: 12,
    privacyLevel: 'family' as PrivacyLevel,
  },
  branch_a: {
    branchId: 'branch_a',
    branchName: 'Chi A',
    description: 'Nhánh A tại Thanh Hóa',
    totalMembers: 23,
    locations: 8,
    privacyLevel: 'clan_members' as PrivacyLevel,
  },
  branch_b: {
    branchId: 'branch_b',
    branchName: 'Chi B',
    description: 'Nhánh B tại Hà Nội',
    totalMembers: 18,
    locations: 6,
    privacyLevel: 'public' as PrivacyLevel,
  },
};

// ======================
// 7. CONFLICT SCENARIOS
// ======================

export const mockConflictScenarios = [
  {
    id: 'conflict_001',
    type: 'location_conflict',
    description: 'Hai thành viên cùng sống tại một địa chỉ',
    members: ['living_member_001', 'living_member_002'],
    location: {
      address: '123 Đường Giải Phóng, Hà Nội',
      coordinates: {
        lat: 21.0200,
        lng: 105.8000,
        precision: 'high' as LocationPrecision,
      },
    },
    conflictType: 'duplicate_residence',
    suggestedResolution: 'Xác minh lại địa chỉ và quan hệ gia đình',
  },
  {
    id: 'conflict_002',
    type: 'permission_conflict',
    description: 'Thành viên yêu cầu xem thông tin nhưng không có quyền',
    requestingUser: 'guest_user_001',
    targetMember: 'living_member_001',
    targetData: 'residenceCoords',
    permissionRequired: 'family',
    userPermission: 'guest',
    suggestedResolution: 'Yêu cầu nâng cấp quyền hoặc xác minh quan hệ',
  },
  {
    id: 'conflict_003',
    type: 'data_integrity',
    description: 'Thông tin không nhất quán giữa các nguồn',
    memberId: 'deceased_member_001',
    conflictingFields: {
      deathDate: '2010-11-20',
      graveLocation: 'Nghĩa trang liệt sĩ Thọ Xuân',
      memorialDate: '2024-01-15',
    },
    suggestedResolution: 'Yêu cầu bổ sung thông tin xác thực',
  },
];

// ======================
// 8. LOCATION PRECISION TEST DATA
// ======================

export const mockLocationPrecisionData = [
  {
    type: 'high' as const,
    label: 'Địa điểm chính xác',
    coordinates: {
      lat: 21.0278,
      lng: 105.8342,
      precision: 'high' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
      wardName: 'Phúc Xá',
    },
    description: 'Tọa độ chính xác đến cấp phường/xã',
  },
  {
    type: 'medium' as const,
    label: 'Địa điểm ước lượng cấp quận/huyện',
    coordinates: {
      lat: 21.0100,
      lng: 105.8100,
      precision: 'medium' as LocationPrecision,
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
    },
    description: 'Tọa độ ước lượng đến cấp quận/huyện',
  },
  {
    type: 'low' as const,
    label: 'Địa điểm ước lượng cấp tỉnh',
    coordinates: {
      lat: 20.0100,
      lng: 105.7500,
      precision: 'low' as LocationPrecision,
      provinceName: 'Thanh Hóa',
    },
    description: 'Tọa độ ước lượng đến cấp tỉnh',
  },
  {
    type: 'unknown' as const,
    label: 'Địa điểm chưa xác định',
    coordinates: {
      lat: 0,
      lng: 0,
      precision: 'unknown' as LocationPrecision,
    },
    description: 'Chưa có thông tin tọa độ',
  },
];

// ======================
// 9. PRIVACY LEVEL TEST DATA
// ======================

export const mockPrivacyLevelData = {
  public: {
    level: 'public' as PrivacyLevel,
    label: 'Công khai',
    description: 'Mọi người đều có thể xem',
    canViewRoles: ['guest', 'member', 'editor', 'clan_admin', 'super_admin'],
  },
  family: {
    level: 'family' as PrivacyLevel,
    label: 'Gia đình',
    description: 'Chỉ thành viên trong gia đình mới có thể xem',
    canViewRoles: ['member', 'editor', 'clan_admin', 'super_admin'],
  },
  branch_only: {
    level: 'branch_only' as PrivacyLevel,
    label: 'Chi nhánh',
    description: 'Chỉ thành viên trong cùng chi nhánh mới có thể xem',
    canViewRoles: ['member', 'editor', 'clan_admin', 'super_admin'],
    restrictedToBranch: true,
  },
  clan_members: {
    level: 'clan_members' as PrivacyLevel,
    label: 'Thành viên họ',
    description: 'Chỉ thành viên dòng họ mới có thể xem',
    canViewRoles: ['member', 'editor', 'clan_admin', 'super_admin'],
  },
  private: {
    level: 'private' as PrivacyLevel,
    label: 'Riêng tư',
    description: 'Chỉ quản trị viên mới có thể xem',
    canViewRoles: ['clan_admin', 'super_admin'],
  },
};

// ======================
// 10. VERIFICATION STATUS TEST DATA
// ======================

export const mockVerificationStatusData = {
  verified: {
    status: 'verified' as LocationWorkflowStatus,
    label: 'Đã xác minh',
    description: 'Thông tin đã được xác minh và đáng tin cậy',
    color: 'green',
  },
  estimated: {
    status: 'estimated' as LocationWorkflowStatus,
    label: 'Ước tính',
    description: 'Thông tin dựa trên ước tính, cần xác thực',
    color: 'yellow',
  },
  uncollected: {
    status: 'uncollected' as LocationWorkflowStatus,
    label: 'Chưa thu thập',
    description: 'Chưa có thông tin, cần thu thập dữ liệu',
    color: 'orange',
  },
  draft: {
    status: 'draft' as LocationWorkflowStatus,
    label: 'Nháp',
    description: 'Thông tin đang được soạn thảo',
    color: 'gray',
  },
  pending_review: {
    status: 'pending_review' as LocationWorkflowStatus,
    label: 'Chờ duyệt',
    description: 'Thông tin đã gửi chờ phê duyệt',
    color: 'blue',
  },
  needs_info: {
    status: 'needs_info' as LocationWorkflowStatus,
    label: 'Cần thông tin',
    description: 'Cần bổ sung thông tin xác thực',
    color: 'red',
  },
  rejected: {
    status: 'rejected' as LocationWorkflowStatus,
    label: 'Từ chối',
    description: 'Thông tin không được chấp nhận',
    color: 'dark_red',
  },
  editing: {
    status: 'editing' as LocationWorkflowStatus,
    label: 'Đang chỉnh sửa',
    description: 'Thông tin đang được chỉnh sửa',
    color: 'purple',
  },
  conflict: {
    status: 'conflict' as LocationWorkflowStatus,
    label: 'Mâu thuẫn',
    description: 'Thông tin có mâu thuẫn cần giải quyết',
    color: 'dark_purple',
  },
};

// ======================
// EXPORT ALL TEST DATA
// ======================

export const comprehensiveTestData = {
  mockClanMembers,
  mockProposals,
  mockAuditLogs,
  sampleKmlData,
  mockConsentTracking,
  mockBranchData,
  mockConflictScenarios,
  mockLocationPrecisionData,
  mockPrivacyLevelData,
  mockVerificationStatusData,
};

// Helper functions for test scenarios
export const testDataHelpers = {
  // Generate random coordinates within Vietnam
  generateVietnamCoords: () => ({
    lat: Math.random() * 10 + 15, // 15-25N (Vietnam latitude range)
    lng: Math.random() * 6 + 102, // 102-108E (Vietnam longitude range)
    precision: 'high' as LocationPrecision,
  }),

  // Generate random member data
  generateRandomMember: (overrides: Partial<ClanUnit> = {}): ClanUnit => ({
    uid: `member_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    paperId: `M${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
    parentUid: null,
    sheet: String.fromCharCode(65 + Math.floor(Math.random() * 26)),
    generation: Math.floor(Math.random() * 10) + 1,
    generationLabel: `第${Math.floor(Math.random() * 10) + 1}世`,
    branchId: 'main',
    branchName: 'Chi chính',
    isDaughterGroup: false,
    husband: {
      title: 'Ông',
      name: `Nguyễn Văn ${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`,
      deceased: false,
      isUnknown: false,
      dataStatus: 'verified' as DataVerificationStatus,
    },
    ...overrides,
  }),

  // Generate random proposal
  generateRandomProposal: (overrides: Partial<Proposal> = {}): Proposal => ({
    id: `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: 'update_location' as ProposalType,
    status: 'pending_review' as ProposalStatus,
    submittedBy: 'member_001',
    submittedAt: new Date().toISOString(),
    ...overrides,
  }),
};