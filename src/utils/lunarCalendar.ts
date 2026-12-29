/**
 * Vietnamese Lunar <-> Solar Calendar converter (UTC+7 / Hanoi meridian)
 * Based on Ho Ngoc Duc's canonical astronomical algorithm.
 * Pure TypeScript, zero dependencies.
 */

const PI = Math.PI;
const VN_TIME_ZONE = 7.0;

function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = Math.floor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;
  if (jd < 2299161) {
    jd =
      dd +
      Math.floor((153 * m + 2) / 5) +
      365 * y +
      Math.floor(y / 4) -
      32083;
  }
  return jd;
}

function jdToDate(jd: number): { day: number; month: number; year: number } {
  let a: number;
  let b: number;
  let c: number;
  if (jd > 2299160) {
    a = jd + 32044;
    b = Math.floor((4 * a + 3) / 146097);
    c = a - Math.floor((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = b * 100 + d - 4800 + Math.floor(m / 10);
  return { day, month, year };
}

function getNewMoonDay(k: number, timeZone = VN_TIME_ZONE): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 -= 0.4068 * Math.sin(Mpr * dr) - 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) - 0.0004 * Math.sin(dr * (2 * F + M));
  C1 -= 0.0004 * Math.sin(dr * (2 * F - M)) + 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 += 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  const JdNew = Jd1 + C1 - deltat;
  return Math.floor(JdNew + 0.5 + timeZone / 24);
}

function getSunLongitude(jdn: number, timeZone = VN_TIME_ZONE): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= PI * 2 * Math.floor(L / (PI * 2));
  return Math.floor((L / PI) * 6);
}

function getLunarMonth11(yy: number, timeZone = VN_TIME_ZONE): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = Math.floor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone = VN_TIME_ZONE): number {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

export interface SolarDateResult {
  day: number;
  month: number;
  year: number;
  iso: string;
}

/**
 * Converts a Vietnamese lunar date (UTC+7) to its exact Gregorian solar date.
 */
export function convertLunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  isLeapMonth = false,
  timeZone = VN_TIME_ZONE
): SolarDateResult | null {
  if (
    !Number.isFinite(lunarDay) ||
    !Number.isFinite(lunarMonth) ||
    !Number.isFinite(lunarYear) ||
    lunarDay < 1 ||
    lunarDay > 30 ||
    lunarMonth < 1 ||
    lunarMonth > 12 ||
    lunarYear < 1800 ||
    lunarYear > 2200
  ) {
    return null;
  }

  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }

  const k = Math.floor(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) off += 12;

  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (isLeapMonth && lunarMonth !== leapMonth) {
      return null;
    }
    if (isLeapMonth || off >= leapOff) {
      off += 1;
    }
  }

  const monthStart = getNewMoonDay(k + off, timeZone);
  const { day, month, year } = jdToDate(monthStart + lunarDay - 1);
  return {
    day,
    month,
    year,
    iso: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

/**
 * Parses common Vietnamese lunar date strings like "15/02 ÂL", "10/3", "mùng 5 tháng 8 nhuận".
 */
export function parseLunarDayMonthText(
  text?: string
): { day: number; month: number; isLeap: boolean } | null {
  if (!text) return null;
  const normalized = text.toLowerCase();
  const isLeap = normalized.includes('nhuận') || normalized.includes('nhuan');

  const slashMatch = normalized.match(/(\d{1,2})\s*[/\-.]\s*(\d{1,2})/);
  if (slashMatch) {
    const day = Number.parseInt(slashMatch[1], 10);
    const month = Number.parseInt(slashMatch[2], 10);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { day, month, isLeap };
    }
  }

  const vnMatch = normalized.match(/(\d{1,2})\s*tháng\s*(\d{1,2})/);
  if (vnMatch) {
    const day = Number.parseInt(vnMatch[1], 10);
    const month = Number.parseInt(vnMatch[2], 10);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { day, month, isLeap };
    }
  }
  return null;
}

/**
 * Computes the next solar occurrence of a recurring lunar anniversary date.
 */
export function getNextSolarDateForLunarAnniversary(
  lunarDay: number,
  lunarMonth: number,
  isLeapMonth = false,
  referenceDate = new Date()
): SolarDateResult | null {
  const refYear = referenceDate.getFullYear();
  const refIso = `${refYear}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}-${String(
    referenceDate.getDate()
  ).padStart(2, '0')}`;

  for (const yr of [refYear, refYear + 1, refYear + 2]) {
    const converted = convertLunarToSolar(lunarDay, lunarMonth, yr, isLeapMonth);
    if (converted && converted.iso >= refIso) {
      return converted;
    }
  }
  return convertLunarToSolar(lunarDay, lunarMonth, refYear + 1, false);
}
