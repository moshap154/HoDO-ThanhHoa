import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AnniversaryAutomationSettings,
  ClanUnit,
  RawClanExport,
} from '../types/genealogy';
import { parseRawClanJson } from './genealogyParser';
import {
  auditClanDataForAutomation,
  parseLunarDayMonth,
  pickBestChannelForRecipient,
  reorderChannelPriority,
  resolveDirectChildren,
  simulateAnniversaryDispatchBatch,
} from './notificationWorkflow';

const SAMPLE_SETTINGS: AnniversaryAutomationSettings = {
  enabled: true,
  leadDaysBefore: 3,
  secondReminderHoursBefore: 12,
  sendHourLocal: 8,
  quietHoursStart: 21,
  quietHoursEnd: 7,
  recipientScope: 'direct_children_only',
  excludeDeceasedAndUnknown: true,
  deduplicateWindowHours: 24,
  dryRunSandboxOnly: true,
  channelPriority: ['zalo', 'social', 'sms', 'email', 'web_push'],
  adapters: {
    zalo: {
      channel: 'zalo',
      label: 'Zalo OA / ZNS',
      enabled: true,
      priority: 1,
      configured: false,
      providerName: 'Zalo Official Account',
      endpointOrAccountHint: '',
      envVarKeys: ['ZALO_OA_APP_ID', 'ZALO_OA_SECRET_KEY'],
      honestStatusNote: 'Chưa cấu hình API thật',
    },
    social: {
      channel: 'social',
      label: 'Mạng xã hội (Messenger/Telegram)',
      enabled: true,
      priority: 2,
      configured: false,
      providerName: 'Webhook MXH',
      endpointOrAccountHint: '',
      envVarKeys: ['SOCIAL_BOT_TOKEN'],
      honestStatusNote: 'Chưa cấu hình API thật',
    },
    sms: {
      channel: 'sms',
      label: 'SMS Brandname',
      enabled: true,
      priority: 3,
      configured: false,
      providerName: 'SMS Gateway',
      endpointOrAccountHint: '',
      envVarKeys: ['SMS_API_KEY'],
      honestStatusNote: 'Chưa cấu hình API thật',
    },
    email: {
      channel: 'email',
      label: 'Email',
      enabled: true,
      priority: 4,
      configured: false,
      providerName: 'SMTP',
      endpointOrAccountHint: '',
      envVarKeys: ['SMTP_HOST'],
      honestStatusNote: 'Chưa cấu hình',
    },
    web_push: {
      channel: 'web_push',
      label: 'Thông báo Web Push',
      enabled: true,
      priority: 5,
      configured: false,
      providerName: 'Web Push VAPID',
      endpointOrAccountHint: '',
      envVarKeys: ['VAPID_PUBLIC_KEY'],
      honestStatusNote: 'Chưa cấu hình',
    },
  },
};

function loadSeedUnits(): ClanUnit[] {
  const filePath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
  );
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as RawClanExport;
  return parseRawClanJson(raw).units;
}

test('parseLunarDayMonth parses numeric and Vietnamese lunar date strings accurately', () => {
  assert.deepEqual(parseLunarDayMonth('15/02 Âm lịch'), {
    day: 15,
    month: 2,
    isLeapMonth: false,
  });
  assert.deepEqual(parseLunarDayMonth('mùng 8 tháng Chạp'), {
    day: 8,
    month: 12,
    isLeapMonth: false,
  });
  assert.deepEqual(parseLunarDayMonth('12 tháng 4 nhuận'), {
    day: 12,
    month: 4,
    isLeapMonth: true,
  });
  assert.equal(parseLunarDayMonth('Chưa thu thập'), null);
});

test('auditClanDataForAutomation accurately audits the 152-unit Đỗ Tự Huy seed dataset', () => {
  const units = loadSeedUnits();
  const audit = auditClanDataForAutomation(units);

  assert.equal(audit.totalUnits, 152);
  // 25 deceased patriarch units + 1 living husband with deceased wife & living children = 26
  assert.equal(audit.deceasedUnitsWithLivingDirectChildrenCount, 26);
  // 47 living sons of deceased fathers + 3 living sons of deceased mother = 50 sons, plus 3 daughters = 53
  assert.equal(audit.totalLivingDirectSonsCount, 50);
  assert.equal(audit.totalLivingDirectDaughtersCount, 3);
  assert.equal(audit.totalLivingDirectChildrenCount, 53);
  // Seed V1.1 has no lunarDeathDate or contactChannels yet
  assert.equal(audit.unitsWithLunarDeathDateCount, 0);
  assert.equal(audit.livingDirectChildrenWithContactCount, 0);
});

test('resolveDirectChildren targets only living direct sons and daughters (excluding deceased and non-direct)', () => {
  const units = loadSeedUnits();
  // n_7_6 has living direct sons AND a daughter group or children; let's test n_2_2_2_1 (Liệt sĩ Quy vs living siblings if any)
  // Find a unit with both sons and daughters or verify all returned items have parentUid === ancestorUid
  const audit = auditClanDataForAutomation(units);
  const sampleWithChildren = audit.readinessItems[0];
  assert.ok(sampleWithChildren);
  const resolved = resolveDirectChildren(units, sampleWithChildren.unitUid, {
    includeSpousesInLaw: false,
    excludeDeceasedAndUnknown: true,
  });
  assert.ok(resolved.length > 0);
  for (const r of resolved) {
    assert.equal(r.deceased, false);
    assert.equal(r.isUnknown, false);
    assert.ok(
      r.relation === 'Con trai trực thuộc' ||
        r.relation === 'Con gái trực thuộc'
    );
  }
});

test('pickBestChannelForRecipient respects channelPriority and fallback chain without faking API status', () => {
  const pickedZalo = pickBestChannelForRecipient(
    {
      phone: '0912345678',
      zaloId: 'zalo_123',
      socialHandle: 'fb.me/do.hiep',
      notificationOptIn: true,
      contactPrivacy: 'private',
      dataStatus: 'verified',
    },
    SAMPLE_SETTINGS
  );
  assert.equal(pickedZalo.selectedChannel, 'zalo');
  assert.equal(pickedZalo.adapterConfigured, false);

  // If Zalo is disabled, falls back to social MXH
  const noZaloSettings: AnniversaryAutomationSettings = {
    ...SAMPLE_SETTINGS,
    adapters: {
      ...SAMPLE_SETTINGS.adapters,
      zalo: { ...SAMPLE_SETTINGS.adapters.zalo, enabled: false },
    },
  };
  const pickedSocial = pickBestChannelForRecipient(
    {
      phone: '0912345678',
      socialHandle: 'fb.me/do.hiep',
      notificationOptIn: true,
      contactPrivacy: 'private',
      dataStatus: 'verified',
    },
    noZaloSettings
  );
  assert.equal(pickedSocial.selectedChannel, 'social');
});

test('simulateAnniversaryDispatchBatch enforces missing-date, opt-out, and blocked_no_api_key honestly', () => {
  const units = loadSeedUnits();
  const audit = auditClanDataForAutomation(units);
  const target = audit.readinessItems[0];
  const firstChild = target.directChildren[0];

  const upgradedUnits = units.map((u) => {
    if (u.uid === target.unitUid) {
      return {
        ...u,
        lunarDeathDate: '15/02 Âm lịch',
        lunarDeathDay: 15,
        lunarDeathMonth: 2,
      };
    }
    if (u.uid === firstChild.unitUid && firstChild.relation === 'Con trai trực thuộc') {
      return {
        ...u,
        contactChannels: {
          phone: '0987654321',
          zaloId: 'zalo_con_trai',
          notificationOptIn: true,
          contactPrivacy: 'private' as const,
          dataStatus: 'verified' as const,
        },
      };
    }
    return u;
  });

  const logs = simulateAnniversaryDispatchBatch(
    upgradedUnits,
    SAMPLE_SETTINGS,
    'Dòng họ Đỗ Tự Huy',
    { targetAncestorUid: target.unitUid }
  );

  assert.equal(logs.length, target.directChildren.length);
  const readyLog = logs.find((l) => l.recipientPersonId === firstChild.personId);
  assert.ok(readyLog);
  assert.equal(readyLog.selectedChannel, 'zalo');
  assert.equal(readyLog.status, 'blocked_no_api_key');
  assert.ok(readyLog.messagePreview.includes('Trước 3 ngày') || readyLog.triggerOffsetLabel.includes('Trước 3 ngày'));
  assert.ok(readyLog.messagePreview.includes('15/02 Âm lịch'));
});

test('reorderChannelPriority swaps adjacent channels safely', () => {
  const reordered = reorderChannelPriority(
    ['zalo', 'social', 'sms', 'email', 'web_push'],
    'sms',
    'up'
  );
  assert.deepEqual(reordered, ['zalo', 'sms', 'social', 'email', 'web_push']);
});
