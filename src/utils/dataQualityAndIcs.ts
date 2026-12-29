import type { ClanEvent, ClanProfileSettings, ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName, removeVietnameseTones } from './genealogyParser';
import { getNextSolarDateForLunarAnniversary, parseLunarDayMonthText } from './lunarCalendar';

export type DataQualitySeverity = 'error' | 'warning' | 'info';
export type DataQualityCategory = 'date_conflict' | 'possible_duplicate' | 'missing_info';

export interface DataQualityIssue {
  id: string;
  severity: DataQualitySeverity;
  category: DataQualityCategory;
  unitUid: string;
  secondaryUnitUid?: string;
  title: string;
  detail: string;
}

export interface DataQualityReport {
  totalIssues: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  issues: DataQualityIssue[];
}

function extractYear(dateStr?: string): number | null {
  if (!dateStr) return null;
  const m = dateStr.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
  return m ? Number.parseInt(m[1], 10) : null;
}

export function auditClanDataQuality(units: ClanUnit[]): DataQualityReport {
  const issues: DataQualityIssue[] = [];
  const unitMap = new Map<string, ClanUnit>();
  for (const u of units) unitMap.set(u.uid, u);

  // 1. Date conflict checks
  for (const u of units) {
    if (u.isDaughterGroup) continue;
    const displayName = formatPersonDisplayName(u.husband.title, u.husband.name);
    const birthYear = extractYear(u.solarBirthDate || u.solarBirthYear);
    const deathYear = extractYear(u.solarDeathDate);

    if (birthYear && deathYear) {
      if (deathYear < birthYear) {
        issues.push({
          id: `date-rev:${u.uid}`,
          severity: 'error',
          category: 'date_conflict',
          unitUid: u.uid,
          title: `Năm mất trước năm sinh: ${displayName}`,
          detail: `Sinh ${birthYear}, mất ${deathYear}. Cần kiểm tra lại tư liệu.`,
        });
      } else if (deathYear - birthYear > 120) {
        issues.push({
          id: `date-age:${u.uid}`,
          severity: 'warning',
          category: 'date_conflict',
          unitUid: u.uid,
          title: `Tuổi thọ bất thường: ${displayName}`,
          detail: `Khoảng cách sinh (${birthYear}) – mất (${deathYear}) là ${deathYear - birthYear} năm.`,
        });
      }
    }

    if (birthYear && u.parentUid) {
      const parent = unitMap.get(u.parentUid);
      const parentBirth = parent ? extractYear(parent.solarBirthDate || parent.solarBirthYear) : null;
      if (parent && parentBirth) {
        if (birthYear < parentBirth) {
          issues.push({
            id: `date-parent:${u.uid}`,
            severity: 'error',
            category: 'date_conflict',
            unitUid: u.uid,
            title: `Con sinh trước cha: ${displayName}`,
            detail: `Con sinh ${birthYear} nhưng cha (${formatPersonDisplayName(parent.husband.title, parent.husband.name)}) sinh ${parentBirth}.`,
          });
        } else if (birthYear - parentBirth < 14) {
          issues.push({
            id: `date-parent-age:${u.uid}`,
            severity: 'warning',
            category: 'date_conflict',
            unitUid: u.uid,
            title: `Khoảng cách tuổi cha–con quá nhỏ: ${displayName}`,
            detail: `Cha sinh ${parentBirth}, con sinh ${birthYear} (chênh ${birthYear - parentBirth} tuổi).`,
          });
        }
      }
    }
  }

  // 2. Duplicate candidate detection (normalized name + generation + branch)
  const seenKey = new Map<string, ClanUnit>();
  for (const u of units) {
    if (u.isDaughterGroup || u.husband.isUnknown) continue;
    const norm = removeVietnameseTones(u.husband.name).replace(/[^a-z0-9\s]/g, '').trim();
    if (!norm || norm.length < 2 || norm.includes('chua ro') || norm.includes('khong ro')) continue;
    const key = `${u.generation}|${u.branchId}|${norm}`;
    const existing = seenKey.get(key);
    if (existing) {
      issues.push({
        id: `dup:${existing.uid}:${u.uid}`,
        severity: 'warning',
        category: 'possible_duplicate',
        unitUid: u.uid,
        secondaryUnitUid: existing.uid,
        title: `Nghi trùng lặp hồ sơ: ${formatPersonDisplayName(u.husband.title, u.husband.name)}`,
        detail: `Trùng tên và ${u.generationLabel} trong ${u.branchName} với mã [${existing.paperId || existing.uid}].`,
      });
    } else {
      seenKey.set(key, u);
    }
  }

  // 3. Missing key records
  for (const u of units) {
    if (u.isDaughterGroup) continue;
    const displayName = formatPersonDisplayName(u.husband.title, u.husband.name);
    if (u.husband.deceased && !u.husband.isUnknown && !u.lunarDeathDate && !u.solarDeathDate) {
      issues.push({
        id: `miss-death:${u.uid}`,
        severity: 'info',
        category: 'missing_info',
        unitUid: u.uid,
        title: `Thiếu ngày giỗ / ngày mất: ${displayName}`,
        detail: `${u.generationLabel} · ${u.branchName}. Nên bổ sung ngày giỗ âm lịch để nhắc lễ.`,
      });
    }
    if (u.parentUid && !unitMap.has(u.parentUid)) {
      issues.push({
        id: `miss-parent:${u.uid}`,
        severity: 'error',
        category: 'missing_info',
        unitUid: u.uid,
        title: `Thiếu hồ sơ cha mẹ: ${displayName}`,
        detail: `Tham chiếu parentUid "${u.parentUid}" không tồn tại trong bộ dữ liệu.`,
      });
    }
    if (!u.branchId) {
      issues.push({
        id: `miss-branch:${u.uid}`,
        severity: 'warning',
        category: 'missing_info',
        unitUid: u.uid,
        title: `Chưa gán chi nhánh: ${displayName}`,
        detail: `Cụm [${u.paperId || u.uid}] chưa thuộc chi nhánh nào.`,
      });
    }
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;

  return {
    totalIssues: issues.length,
    errorCount,
    warningCount,
    infoCount,
    issues,
  };
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function parseSolarDateToIcsDate(dateText?: string, fallbackOffsetDays = 0): string {
  if (dateText) {
    const iso = dateText.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}${iso[2]}${iso[3]}`;
    const dmy = dateText.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (dmy) {
      return `${dmy[3]}${dmy[2].padStart(2, '0')}${dmy[1].padStart(2, '0')}`;
    }
  }
  const d = new Date(Date.now() + fallbackOffsetDays * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

export function buildClanEventsIcs(
  events: ClanEvent[],
  clanProfile?: ClanProfileSettings
): string {
  const calName = clanProfile?.displayName
    ? `Lịch giỗ & Sự kiện ${clanProfile.displayName}`
    : 'Lịch giỗ & Sự kiện Dòng họ';
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GiaPha//EventsCalendar//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
  ];

  events.forEach((ev, idx) => {
    let dtStart = '';
    let solarNote = '';
    if (ev.calendarType === 'lunar') {
      const explicitSolar = ev.solarEquivalent?.match(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (explicitSolar) {
        dtStart = parseSolarDateToIcsDate(ev.solarEquivalent, idx + 1);
      } else {
        const lunar = parseLunarDayMonthText(ev.originalDateText);
        if (lunar) {
          const nextSolar = getNextSolarDateForLunarAnniversary(lunar.day, lunar.month, lunar.isLeap);
          if (nextSolar) {
            dtStart = nextSolar.iso.replace(/-/g, '');
            solarNote = `Quy đổi dương lịch gần nhất: ${nextSolar.day}/${nextSolar.month}/${nextSolar.year}`;
          }
        }
      }
    }
    if (!dtStart) {
      dtStart = parseSolarDateToIcsDate(ev.solarEquivalent || ev.originalDateText, idx + 1);
    }
    const descriptionParts = [
      ev.calendarType === 'lunar'
        ? `Ngày âm lịch: ${ev.originalDateText}`
        : `Ngày dương lịch: ${ev.originalDateText}`,
      solarNote,
      ev.branchScope ? `Phạm vi: ${ev.branchScope}` : '',
      ev.description || '',
    ].filter(Boolean);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${escapeIcsText(ev.id || `event-${idx}`)}@giapha.local`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
    if (ev.locationName) {
      lines.push(`LOCATION:${escapeIcsText(ev.locationName)}`);
    }
    if (descriptionParts.length > 0) {
      lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join(' | '))}`);
    }
    lines.push('RRULE:FREQ=YEARLY');
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadClanEventsIcs(
  events: ClanEvent[],
  clanProfile?: ClanProfileSettings
): void {
  const content = buildClanEventsIcs(events, clanProfile);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lich-gio-dong-ho.ics';
  a.click();
  URL.revokeObjectURL(url);
}
