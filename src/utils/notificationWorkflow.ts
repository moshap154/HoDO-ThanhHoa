import type {
  AnniversaryAutomationSettings,
  ClanUnit,
  ContactChannels,
  NotificationChannelId,
  NotificationDispatchLogItem,
} from '../types/genealogy';
import { formatPersonDisplayName } from './genealogyParser';

export interface ParsedLunarDate {
  day: number;
  month: number;
  isLeapMonth: boolean;
}

export interface DirectChildRecipient {
  personId: string;
  unitUid: string;
  paperId: string;
  displayName: string;
  relation:
    | 'Con trai trực thuộc'
    | 'Con gái trực thuộc'
    | 'Con dâu / Phối ngẫu trực thuộc';
  deceased: boolean;
  isUnknown: boolean;
  contactChannels?: ContactChannels;
  daughterOrder?: number;
  spouseOrder?: number;
}

export interface AncestorReadinessItem {
  unitUid: string;
  paperId: string;
  branchId: string;
  branchName: string;
  generation: number;
  ancestorDisplayName: string;
  hasDeceasedPatriarch: boolean;
  deceasedSpouses: { order: number; displayName: string; lunarDeathDate?: string }[];
  lunarDeathDate: string;
  hasValidLunarDeathDate: boolean;
  directChildren: DirectChildRecipient[];
  directChildrenWithContactCount: number;
}

export interface ClanAutomationAuditSummary {
  totalUnits: number;
  deceasedAncestorUnitsCount: number;
  deceasedUnitsWithLivingDirectChildrenCount: number;
  totalLivingDirectChildrenCount: number;
  totalLivingDirectSonsCount: number;
  totalLivingDirectDaughtersCount: number;
  unitsWithLunarDeathDateCount: number;
  livingDirectChildrenWithContactCount: number;
  readyPairsCount: number;
  readinessItems: AncestorReadinessItem[];
}

export function parseLunarDayMonth(rawText?: string): ParsedLunarDate | null {
  if (!rawText) return null;
  const cleaned = rawText.trim().toLowerCase();
  if (!cleaned) return null;

  const isLeapMonth = cleaned.includes('nhuận') || cleaned.includes('nhuan');

  // Support "15/02", "15-2", "15.02"
  const slashMatch = cleaned.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { day, month, isLeapMonth };
    }
  }

  // Support "ngày 15 tháng 2", "mùng 8 tháng chạp", "15 tháng giêng"
  const normalizedMonthText = cleaned
    .replace(/tháng\s+giêng|thang\s+gieng/g, 'tháng 1')
    .replace(/tháng\s+chạp|thang\s+chap/g, 'tháng 12')
    .replace(/tháng\s+một|thang\s+mot/g, 'tháng 1');

  const textMatch = normalizedMonthText.match(
    /(?:ngày|mùng|mồng)?\s*(\d{1,2})\s*(?:tháng|thg)\s*(\d{1,2})/
  );
  if (textMatch) {
    const day = Number(textMatch[1]);
    const month = Number(textMatch[2]);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { day, month, isLeapMonth };
    }
  }

  return null;
}

export function normalizeContactChannels(
  partial: Partial<ContactChannels> | undefined,
  deceased: boolean
): ContactChannels {
  const phone = (partial?.phone || '').trim();
  const zaloId = (partial?.zaloId || '').trim();
  const socialHandle = (partial?.socialHandle || '').trim();
  const email = (partial?.email || '').trim();
  const hasAnyAddress = Boolean(phone || zaloId || socialHandle || email);

  return {
    phone: phone || undefined,
    zaloId: zaloId || undefined,
    zaloOaFollowed: Boolean(partial?.zaloOaFollowed),
    socialPlatform: partial?.socialPlatform || 'facebook_messenger',
    socialHandle: socialHandle || undefined,
    email: email || undefined,
    preferredChannel: partial?.preferredChannel,
    notificationOptIn: deceased ? false : Boolean(partial?.notificationOptIn),
    contactPrivacy: partial?.contactPrivacy || 'private',
    dataStatus:
      partial?.dataStatus || (hasAnyAddress ? 'verified' : 'uncollected'),
  };
}

export function hasAnyReachableContact(contact?: ContactChannels): boolean {
  if (!contact) return false;
  return Boolean(
    contact.zaloId?.trim() ||
      contact.phone?.trim() ||
      contact.socialHandle?.trim() ||
      contact.email?.trim()
  );
}

/**
 * Resolves direct living children ("con trực thuộc") of an ancestor ClanUnit.
 * Includes direct son units (parentUid === ancestorUnitUid) and direct daughters
 * from any isDaughterGroup child unit. Excludes deceased or unknown ([?]) entries
 * when excludeDeceasedAndUnknown is true.
 */
export function resolveDirectChildren(
  units: ClanUnit[],
  ancestorUnitUid: string,
  options: {
    includeSpousesInLaw?: boolean;
    excludeDeceasedAndUnknown?: boolean;
  } = {}
): DirectChildRecipient[] {
  const includeSpousesInLaw = Boolean(options.includeSpousesInLaw);
  const excludeDeceasedAndUnknown = options.excludeDeceasedAndUnknown ?? true;

  const directChildUnits = units.filter((u) => u.parentUid === ancestorUnitUid);
  const recipients: DirectChildRecipient[] = [];

  for (const child of directChildUnits) {
    if (child.isDaughterGroup) {
      for (const d of child.daughters) {
        if (excludeDeceasedAndUnknown && (d.deceased || d.isUnknown)) {
          continue;
        }
        recipients.push({
          personId: `${child.uid}__d${d.order}`,
          unitUid: child.uid,
          paperId: child.paperId,
          displayName: formatPersonDisplayName(d.title, d.name),
          relation: 'Con gái trực thuộc',
          deceased: d.deceased,
          isUnknown: d.isUnknown,
          contactChannels: d.contactChannels,
          daughterOrder: d.order,
        });
      }
      continue;
    }

    if (!excludeDeceasedAndUnknown || (!child.husband.deceased && !child.husband.isUnknown)) {
      recipients.push({
        personId: `${child.uid}__h`,
        unitUid: child.uid,
        paperId: child.paperId,
        displayName: formatPersonDisplayName(child.husband.title, child.husband.name),
        relation: 'Con trai trực thuộc',
        deceased: child.husband.deceased,
        isUnknown: child.husband.isUnknown,
        contactChannels: child.contactChannels,
      });
    }

    if (includeSpousesInLaw) {
      for (const w of child.wives) {
        if (excludeDeceasedAndUnknown && (w.deceased || w.isUnknown)) {
          continue;
        }
        recipients.push({
          personId: `${child.uid}__w${w.order}`,
          unitUid: child.uid,
          paperId: child.paperId,
          displayName: formatPersonDisplayName(w.title, w.name),
          relation: 'Con dâu / Phối ngẫu trực thuộc',
          deceased: w.deceased,
          isUnknown: w.isUnknown,
          contactChannels: w.contactChannels,
          spouseOrder: w.order,
        });
      }
    }
  }

  return recipients;
}

export function auditClanDataForAutomation(
  units: ClanUnit[]
): ClanAutomationAuditSummary {
  let deceasedAncestorUnitsCount = 0;
  let deceasedUnitsWithLivingDirectChildrenCount = 0;
  let totalLivingDirectChildrenCount = 0;
  let totalLivingDirectSonsCount = 0;
  let totalLivingDirectDaughtersCount = 0;
  let unitsWithLunarDeathDateCount = 0;
  let livingDirectChildrenWithContactCount = 0;
  let readyPairsCount = 0;

  const readinessItems: AncestorReadinessItem[] = [];

  for (const unit of units) {
    if (unit.isDaughterGroup) continue;

    const deceasedSpouses = unit.wives
      .filter((w) => w.deceased && !w.isUnknown)
      .map((w) => ({
        order: w.order,
        displayName: formatPersonDisplayName(w.title, w.name),
        lunarDeathDate: w.lunarDeathDate,
      }));

    const hasDeceasedPatriarch = unit.husband.deceased;
    const isDeceasedParentUnit = hasDeceasedPatriarch || deceasedSpouses.length > 0;
    if (!isDeceasedParentUnit) continue;

    deceasedAncestorUnitsCount += 1;

    const directChildren = resolveDirectChildren(units, unit.uid, {
      includeSpousesInLaw: false,
      excludeDeceasedAndUnknown: true,
    });

    const lunarText =
      (hasDeceasedPatriarch ? unit.lunarDeathDate : '') ||
      deceasedSpouses.find((s) => Boolean(s.lunarDeathDate?.trim()))?.lunarDeathDate ||
      '';
    const hasValidDate = Boolean(parseLunarDayMonth(lunarText));

    if (directChildren.length === 0) {
      continue;
    }

    deceasedUnitsWithLivingDirectChildrenCount += 1;
    if (hasValidDate) {
      unitsWithLunarDeathDateCount += 1;
    }

    let unitContactsReady = 0;
    for (const child of directChildren) {
      totalLivingDirectChildrenCount += 1;
      if (child.relation === 'Con trai trực thuộc') {
        totalLivingDirectSonsCount += 1;
      } else if (child.relation === 'Con gái trực thuộc') {
        totalLivingDirectDaughtersCount += 1;
      }
      if (
        child.contactChannels?.notificationOptIn &&
        hasAnyReachableContact(child.contactChannels)
      ) {
        livingDirectChildrenWithContactCount += 1;
        unitContactsReady += 1;
        if (hasValidDate) {
          readyPairsCount += 1;
        }
      }
    }

    readinessItems.push({
      unitUid: unit.uid,
      paperId: unit.paperId,
      branchId: unit.branchId,
      branchName: unit.branchName,
      generation: unit.generation,
      ancestorDisplayName: formatPersonDisplayName(unit.husband.title, unit.husband.name),
      hasDeceasedPatriarch,
      deceasedSpouses,
      lunarDeathDate: lunarText,
      hasValidLunarDeathDate: hasValidDate,
      directChildren,
      directChildrenWithContactCount: unitContactsReady,
    });
  }

  readinessItems.sort((a, b) => {
    if (a.hasValidLunarDeathDate !== b.hasValidLunarDeathDate) {
      return a.hasValidLunarDeathDate ? -1 : 1;
    }
    return b.directChildren.length - a.directChildren.length;
  });

  return {
    totalUnits: units.length,
    deceasedAncestorUnitsCount,
    deceasedUnitsWithLivingDirectChildrenCount,
    totalLivingDirectChildrenCount,
    totalLivingDirectSonsCount,
    totalLivingDirectDaughtersCount,
    unitsWithLunarDeathDateCount,
    livingDirectChildrenWithContactCount,
    readyPairsCount,
    readinessItems,
  };
}

export function canChannelReachRecipient(
  channel: NotificationChannelId,
  contact: ContactChannels | undefined
): boolean {
  if (!contact) return false;
  switch (channel) {
    case 'zalo':
      return Boolean(contact.zaloId?.trim() || contact.phone?.trim());
    case 'social':
      return Boolean(contact.socialHandle?.trim());
    case 'sms':
      return Boolean(contact.phone?.trim());
    case 'email':
      return Boolean(contact.email?.trim());
    case 'web_push':
      return contact.notificationOptIn;
    default:
      return false;
  }
}

export function pickBestChannelForRecipient(
  contact: ContactChannels | undefined,
  settings: AnniversaryAutomationSettings
): {
  selectedChannel: NotificationChannelId | null;
  fallbackChainTried: NotificationChannelId[];
  adapterConfigured: boolean;
} {
  if (!contact || !contact.notificationOptIn) {
    return {
      selectedChannel: null,
      fallbackChainTried: [],
      adapterConfigured: false,
    };
  }

  const ordered: NotificationChannelId[] = [];
  if (
    contact.preferredChannel &&
    settings.adapters[contact.preferredChannel]?.enabled
  ) {
    ordered.push(contact.preferredChannel);
  }
  for (const ch of settings.channelPriority) {
    if (!ordered.includes(ch) && settings.adapters[ch]?.enabled) {
      ordered.push(ch);
    }
  }

  const tried: NotificationChannelId[] = [];
  for (const ch of ordered) {
    tried.push(ch);
    if (canChannelReachRecipient(ch, contact)) {
      return {
        selectedChannel: ch,
        fallbackChainTried: tried,
        adapterConfigured: Boolean(settings.adapters[ch]?.configured),
      };
    }
  }

  return {
    selectedChannel: null,
    fallbackChainTried: tried,
    adapterConfigured: false,
  };
}

export function buildAnniversaryMessagePreview(params: {
  clanDisplayName: string;
  ancestorName: string;
  generationLabel: string;
  lunarDeathDate: string;
  leadDaysBefore: number;
  recipientName: string;
  recipientRelation: string;
}): string {
  const datePart = params.lunarDeathDate
    ? `ngày ${params.lunarDeathDate}`
    : '[chưa có ngày giỗ Âm lịch]';

  return `[${params.clanDisplayName}] Kính gửi ${params.recipientName} (${params.recipientRelation}): Còn ${params.leadDaysBefore} ngày nữa là tới lễ giỗ ${params.ancestorName} (${params.generationLabel}, ${datePart}). Xin kính báo để gia đình sắp xếp thời gian về dâng hương tưởng niệm.`;
}

export function simulateAnniversaryDispatchBatch(
  units: ClanUnit[],
  settings: AnniversaryAutomationSettings,
  clanDisplayName: string,
  options: {
    targetAncestorUid?: string;
    onlyUnitsWithLunarDate?: boolean;
  } = {}
): NotificationDispatchLogItem[] {
  const audit = auditClanDataForAutomation(units);
  const items = options.targetAncestorUid
    ? audit.readinessItems.filter((item) => item.unitUid === options.targetAncestorUid)
    : options.onlyUnitsWithLunarDate
    ? audit.readinessItems.filter((item) => item.hasValidLunarDeathDate)
    : audit.readinessItems;

  const logs: NotificationDispatchLogItem[] = [];
  const now = new Date().toISOString();
  const hourStr = String(settings.sendHourLocal).padStart(2, '0');
  const triggerOffsetLabel = `Trước ${settings.leadDaysBefore} ngày (lúc ${hourStr}:00 UTC+7)`;

  for (const item of items) {
    const ancestorUnit = units.find((u) => u.uid === item.unitUid);
    if (!ancestorUnit) continue;

    const includeSpouses =
      settings.recipientScope === 'direct_children_and_spouses';
    const recipients = resolveDirectChildren(units, item.unitUid, {
      includeSpousesInLaw: includeSpouses,
      excludeDeceasedAndUnknown: settings.excludeDeceasedAndUnknown,
    });

    const ancestorRoleLabel = item.hasDeceasedPatriarch
      ? 'Cha / Trưởng hộ đã khuất'
      : `Mẹ (${item.deceasedSpouses.map((s) => s.displayName).join(', ')})`;

    for (const recipient of recipients) {
      const msg = buildAnniversaryMessagePreview({
        clanDisplayName,
        ancestorName: item.ancestorDisplayName,
        generationLabel: ancestorUnit.generationLabel,
        lunarDeathDate: item.lunarDeathDate,
        leadDaysBefore: settings.leadDaysBefore,
        recipientName: recipient.displayName,
        recipientRelation: recipient.relation,
      });

      if (!item.hasValidLunarDeathDate) {
        logs.push({
          id: `disp_${item.unitUid}_${recipient.personId}`,
          createdAt: now,
          ancestorUnitUid: item.unitUid,
          ancestorName: item.ancestorDisplayName,
          ancestorRoleLabel,
          lunarDeathDate: item.lunarDeathDate || 'Chưa thu thập',
          triggerOffsetLabel,
          recipientPersonId: recipient.personId,
          recipientName: recipient.displayName,
          recipientRelation: recipient.relation,
          selectedChannel: null,
          fallbackChainTried: [],
          status: 'skipped_missing_date',
          statusReason: 'Hồ sơ tổ tiên chưa có ngày giỗ Âm lịch hợp lệ.',
          messagePreview: msg,
        });
        continue;
      }

      if (!recipient.contactChannels?.notificationOptIn) {
        logs.push({
          id: `disp_${item.unitUid}_${recipient.personId}`,
          createdAt: now,
          ancestorUnitUid: item.unitUid,
          ancestorName: item.ancestorDisplayName,
          ancestorRoleLabel,
          lunarDeathDate: item.lunarDeathDate,
          triggerOffsetLabel,
          recipientPersonId: recipient.personId,
          recipientName: recipient.displayName,
          recipientRelation: recipient.relation,
          selectedChannel: null,
          fallbackChainTried: [],
          status: 'skipped_opted_out',
          statusReason:
            'Người con trực thuộc chưa bật đồng ý nhận thông báo (Opt-in) hoặc chưa khai báo liên hệ.',
          messagePreview: msg,
        });
        continue;
      }

      const channelDecision = pickBestChannelForRecipient(
        recipient.contactChannels,
        settings
      );

      if (!channelDecision.selectedChannel) {
        logs.push({
          id: `disp_${item.unitUid}_${recipient.personId}`,
          createdAt: now,
          ancestorUnitUid: item.unitUid,
          ancestorName: item.ancestorDisplayName,
          ancestorRoleLabel,
          lunarDeathDate: item.lunarDeathDate,
          triggerOffsetLabel,
          recipientPersonId: recipient.personId,
          recipientName: recipient.displayName,
          recipientRelation: recipient.relation,
          selectedChannel: null,
          fallbackChainTried: channelDecision.fallbackChainTried,
          status: 'skipped_no_contact',
          statusReason:
            'Thiếu thông tin liên lạc khớp với các kênh đang bật (Zalo / MXH / SMS / Email).',
          messagePreview: msg,
        });
        continue;
      }

      const adapter = settings.adapters[channelDecision.selectedChannel];
      const isBlockedNoKey = !adapter.configured;

      logs.push({
        id: `disp_${item.unitUid}_${recipient.personId}`,
        createdAt: now,
        ancestorUnitUid: item.unitUid,
        ancestorName: item.ancestorDisplayName,
        ancestorRoleLabel,
        lunarDeathDate: item.lunarDeathDate,
        triggerOffsetLabel,
        recipientPersonId: recipient.personId,
        recipientName: recipient.displayName,
        recipientRelation: recipient.relation,
        selectedChannel: channelDecision.selectedChannel,
        fallbackChainTried: channelDecision.fallbackChainTried,
        status: isBlockedNoKey ? 'blocked_no_api_key' : 'queued_sandbox',
        statusReason: isBlockedNoKey
          ? `Đủ dữ liệu gửi qua ${adapter.label}, nhưng chưa cấu hình khóa API thật (${adapter.envVarKeys.join(', ')}).`
          : `Sẵn sàng xếp lịch gửi thử qua ${adapter.label} vào ${triggerOffsetLabel}.`,
        messagePreview: msg,
      });
    }
  }

  return logs;
}

export function reorderChannelPriority(
  current: NotificationChannelId[],
  channel: NotificationChannelId,
  direction: 'up' | 'down'
): NotificationChannelId[] {
  const idx = current.indexOf(channel);
  if (idx === -1) return current;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= current.length) return current;
  const next = [...current];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}
