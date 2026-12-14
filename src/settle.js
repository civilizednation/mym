import { parseName } from './storage.js';

export const DEFAULT_COURT_FEE = 276; // 69위안 × 2시간 × 코트 2개
export const DEFAULT_SHUTTLE_PRICE = 140;
// 참석 시간에 비례해서 나눔 (내부 계산 단위: 2시간 = 1, 30분 = 0.25 — 비율만 쓰므로 결과는 시간 비례와 같음)
export const HOURS_CYCLE = [2, 1.5, 1, 0.5]; // 탭 순서 (그다음은 불참)
/** 예전 기록('full'/'partial')도 시간으로 변환 */
export const hoursOf = (a) => a.hours ?? (a.type === 'partial' ? 1 : 2);
export const unitsOfHours = (h) => h / 2;
export const hoursLabel = (h) => {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return [hh ? `${hh}시간` : '', mm ? `${mm}분` : ''].join('');
};
export const hoursShort = (h) => ({ 2: '2h', 1.5: '1.5h', 1: '1h', 0.5: '30m' })[h] ?? `${h}h`;

/** 소수 둘째 자리까지 반올림 (위챗 엔빵과 같은 0.01위안 단위) */
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
/** 인원·코트비 등: 필요한 만큼만 (최대 소수 둘째 자리) */
export const fmt = (n) => round2(n).toLocaleString('ko-KR', { maximumFractionDigits: 2 });
/** 각자 내는 엔빵 금액만: 항상 소수 둘째 자리까지 (예: 17.25, 92.00) */
export const money = (n) => round2(n).toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * attendees: [{ id, name, parentId, payerName, hours: 2 | 1.5 | 1 | 0.5 }]
 * 자녀(parentId 있음)는 보호자에게 합산해서 청구.
 */
export function computeSettlement({ courtFee, shuttleBought, shuttlePrice, attendees }) {
  const total = (Number(courtFee) || 0) + (shuttleBought ? Number(shuttlePrice) || 0 : 0);
  const units = attendees.reduce((s, a) => s + unitsOfHours(hoursOf(a)), 0);
  const perUnit = units > 0 ? total / units : 0;

  const groups = new Map();
  for (const a of attendees) {
    const payerId = a.parentId || a.id;
    if (!groups.has(payerId)) {
      groups.set(payerId, { payerId, payerName: a.parentId ? a.payerName : a.name, self: null, kids: [], units: 0 });
    }
    const g = groups.get(payerId);
    if (a.parentId) g.kids.push(a); else g.self = a;
    g.units += unitsOfHours(hoursOf(a));
  }

  const lines = [...groups.values()].map((g) => {
    let label = g.payerName;
    if (g.kids.length) {
      const kidTags = g.kids.map((k) => parseName(k.name).tag || k.name);
      label = `${g.payerName}(${[...(g.self ? ['본인'] : []), ...kidTags].join('+')})`;
    }
    const detail = [
      ...(g.self ? [g.self] : []),
      ...g.kids,
    ].map((a) => (hoursOf(a) < 2 ? `${a.parentId ? parseName(a.name).tag || a.name : '본인'} ${hoursLabel(hoursOf(a))}` : null)).filter(Boolean);
    return {
      payerId: g.payerId,
      label,
      units: g.units,
      amount: round2(perUnit * g.units),
      note: detail.join(', '),
      payerAbsent: !g.self,
    };
  });

  return {
    total,
    units,
    perUnit: round2(perUnit),
    headcount: attendees.length,
    lines,
  };
}

/** 저장된 기록도 항상 현재 규칙(소수 둘째 자리)으로 다시 계산해서 보여줌 */
export const resultOf = (rec) => computeSettlement(rec);

export function resultToText(dateLabel, rec) {
  const r = resultOf(rec);
  const out = [
    `🏸 무석연합민턴 ${dateLabel} 엔빵`,
    `코트비 ${fmt(rec.courtFee)}위안${rec.shuttleBought ? ` + 콕 ${fmt(rec.shuttlePrice)}위안` : ''} = ${fmt(r.total)}위안`,
    `참석 ${r.headcount}명 (총 ${hoursLabel(r.units * 2)})`,
    '',
    ...r.lines.map((l) => `· ${l.label} ${money(l.amount)}위안${l.note ? ` (${l.note})` : ''}`),
  ];
  return out.join('\n');
}
