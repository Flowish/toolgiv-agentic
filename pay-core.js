// toolgiv Paycheck Check calculator — the same calculation the toolgiv tool screen runs.
const TABLE = [
  { from: '2026-01-01', y: 2026, until: '2026-12-31', np: 0.0475, npHi: 659e4, npLo: 41e4, hi: 0.03595, ltc: 0.1314, ei: 0.009 },
  { from: '2027-01-01', y: 2027, until: '2027-06-30', np: 0.05, npHi: 659e4, npLo: 41e4, hi: 0.03595, ltc: 0.139, ei: 0.01 }
];
const MIN_WAGE = { 2026: 10320, 2027: 10700 };

function rates(when) {
  const d = when ? String(when) : new Date().toISOString().slice(0, 10);
  let pick = TABLE[0];
  for (const r of TABLE) if (d >= r.from) pick = r;
  return pick;
}
function num2(v) {
  const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
  return isFinite(n) ? n : 0;
}
function won10(v) { return Math.floor(Math.round(v * 100) / 1e3) * 10; }

export function runPay(input) {
  const R = rates(input.as_of);
  const min = MIN_WAGE[R.y] || MIN_WAGE[2026];
  let month = 0, out = {};

  if (input.monthly_pay != null && num2(input.monthly_pay) > 0) {
    month = Math.round(num2(input.monthly_pay));
    if (month > 1e9) return { error: 'bad-input', hint: '월 보수를 다시 확인해 주세요' };
  } else {
    const w = num2(input.hourly_wage), h = num2(input.weekly_hours);
    const days = num2(input.weekly_days), full = input.full_attendance !== false;
    if (!(w > 0) || !(h > 0)) return { error: 'need-input', hint: 'hourly_wage 와 weekly_hours, 또는 monthly_pay 를 주세요' };
    if (h > 52) return { error: 'bad-input', hint: '1주 근무시간은 52시간까지예요' };
    if (days > 7) return { error: 'bad-input', hint: '1주 근무일은 7일까지예요' };
    if (days && h / days > 24) return { error: 'bad-input', hint: '하루 24시간을 넘어요' };
    if (w > 1e7) return { error: 'bad-input', hint: '시급을 다시 확인해 주세요' };
    const holH = (h >= 15 && full) ? Math.min(h, 40) / 40 * 8 : 0;
    const holiday = Math.round(holH * w);
    out = {
      hourly_wage: w,
      weekly_hours: h,
      holiday_pay_weekly: holiday,
      weekly_pay: Math.round(h * w) + holiday,
      effective_hourly: Math.round((Math.round(h * w) + holiday) / h),
      below_minimum: w < min,
      minimum_wage: min,
      holiday_note: h < 15 ? '주휴수당은 1주 15시간부터 붙어요'
        : (!full ? '정해진 날에 빠진 날이 있으면 그 주는 주휴수당이 없어요'
          : '1주 ' + h + '시간이라 주휴 ' + (Math.round(holH * 10) / 10) + '시간이 붙어요')
    };
    month = Math.round((h + holH) * w * 209 / 48);
  }

  const base = Math.min(Math.max(Math.floor(month / 1e3) * 1e3, R.npLo), R.npHi);
  const hiAll = won10(month * R.hi * 2);
  const np = won10(base * R.np), hi = won10(hiAll / 2), ltc = won10(won10(hiAll * R.ltc) / 2), ei = won10(month * R.ei);
  const total = np + hi + ltc + ei;
  const empEi = won10(month * 0.0115), empWc = won10(month * 0.0147);
  const empTotal = np + hi + ltc + empEi + empWc;

  return {
    year: R.y,
    monthly_pay: month,
    ...out,
    deductions: { national_pension: np, health: hi, long_term_care: ltc, employment: ei, total },
    after_deductions: month - total,
    employer_cost: {
      national_pension: np, health: hi, long_term_care: ltc,
      employment: empEi, industrial_accident: empWc, total: empTotal,
      note: '고용보험은 실업급여 0.9% + 고용안정 0.25%(150인 미만), 산재는 업종 평균 1.47% 기준이라 업종마다 달라요'
    },
    monthly_labour_cost: month + empTotal,
    note: '소득세·지방소득세는 빠져 있어요. 최종 금액은 공단 고지가 기준입니다'
  };
}
