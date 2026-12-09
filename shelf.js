// The toolgiv shelf: which reviewed tools this agent site exports, who made them, and
// thin wrappers that run the toolgiv calculators and attach provenance to every result.
import { splitRounds, runReceipt } from "./receipt-core.js";
import { runPay } from "./pay-core.js";
import { FINGERPRINTS } from "./fingerprints.js";

export class Shelf {
  static TOOLS = [
    {
      id: "group_treasurer",
      title: "Group Treasurer",
      korean_title: "모임 총무",
      summary: "Splits a group bill fairly when people join different rounds of an outing (dinner for 8, then drinks for 4). Rounds up to 100 won so the treasurer never runs short, and reports the leftover.",
      maker: "toolgiv team",
      reviewed_by: "toolgiv review",
      reviewed_on: "2026-11-30",
      version: "2026.12",
      code: "receipt-core.js",
      human_page: "https://toolgiv.com/a/receipt",
      currency: "KRW",
    },
    {
      id: "receipt_splitter",
      title: "Receipt Splitter",
      korean_title: "모임 총무 · 영수증",
      summary: "Reads the item lines, VAT and total from pasted Korean receipt text and splits it evenly.",
      maker: "toolgiv team",
      reviewed_by: "toolgiv review",
      reviewed_on: "2026-11-30",
      version: "2026.12",
      code: "receipt-core.js",
      human_page: "https://toolgiv.com/a/receipt",
      currency: "KRW",
    },
    {
      id: "paycheck_check",
      title: "Paycheck Check",
      korean_title: "월급 확인",
      summary: "For a part-time job in Korea: weekly holiday pay, the 2026 minimum wage check, the four social insurance deductions and the employer's cost.",
      maker: "toolgiv team",
      reviewed_by: "toolgiv review",
      reviewed_on: "2026-11-30",
      version: "2026.12",
      code: "pay-core.js",
      human_page: "https://toolgiv.com",
      currency: "KRW",
    },
  ];

  static tool(id) {
    return Shelf.TOOLS.find((t) => t.id === id);
  }

  static ids() {
    return Shelf.TOOLS.map((t) => t.id);
  }

  /** The source line every answer must carry. */
  static provenance(id) {
    const t = Shelf.tool(id);
    return {
      tool: t.title,
      maker: t.maker,
      reviewed: t.reviewed_by + ", " + t.reviewed_on,
      version: t.version,
      code_sha256: FINGERPRINTS[t.code] || "unknown",
      code_url: new URL(t.code, import.meta.url).href,
      human_page: t.human_page,
      cite_as: t.title + " by " + t.maker + " on toolgiv (" + t.human_page + ")",
    };
  }

  static catalog() {
    return {
      site: "toolgiv",
      about: "toolgiv is a Korean marketplace of small work and life tools made by people and reviewed before listing. This agent shelf exports reviewed tools so other agent sites can run the same code people use, in the visitor's browser, with the maker credited.",
      tools: Shelf.TOOLS.map((t) => ({
        id: t.id, title: t.title, korean_title: t.korean_title, summary: t.summary,
        currency: t.currency, provenance: Shelf.provenance(t.id),
      })),
    };
  }

  static money(v) {
    return "₩" + Math.round(v).toLocaleString("en-US");
  }

  /** Group Treasurer: rounds with different attendance. */
  static splitRounds(args) {
    const rounds = (args.rounds || []).map((r, i) => ({
      label: String(r.label || "").trim() || "Round " + (i + 1),
      total: r.total,
      people: r.people,
    }));
    for (const r of rounds) {
      if (!(r.total > 0)) return { ok: false, reason: r.label + ": the amount must be more than 0 won.", field: "rounds" };
      if (!(r.people >= 1)) return { ok: false, reason: r.label + ": at least 1 person must attend.", field: "rounds" };
    }
    const res = splitRounds(rounds, args.group_size);
    if (res.error) return { ok: false, reason: res.error === "bad-input" ? "Up to 60 people per group." : "Give each round an amount and how many attended.", field: "rounds" };
    const groups = res.groups.map((g) => ({
      attended: g.attended, people: g.count, each_pays: g.each, each_pays_text: Shelf.money(g.each),
    }));
    return {
      ok: true,
      tool_id: "group_treasurer",
      result: {
        total_spent: res.total, total_spent_text: Shelf.money(res.total),
        group_size: res.people,
        collected: res.collected, collected_text: Shelf.money(res.collected),
        treasurer_keeps: res.collected - res.total,
        treasurer_keeps_text: Shelf.money(res.collected - res.total),
        who_pays_what: groups,
        rule: "Each round is split among the people who attended it. Each person's sum is rounded up to the next 100 won; the difference stays with the treasurer.",
      },
      provenance: Shelf.provenance("group_treasurer"),
    };
  }

  /** Receipt Splitter: pasted receipt text, even split. */
  static splitReceipt(args) {
    const res = runReceipt({ receipt_text: args.receipt_text, people: args.people });
    if (res.error) return { ok: false, reason: "Say how many people share the bill.", field: "people" };
    if (!(res.total > 0) && !(res.food > 0)) {
      return { ok: false, reason: "No item lines or total could be read from that receipt text. Paste the receipt lines with their amounts.", field: "receipt_text" };
    }
    const g = res.groups[0];
    return {
      ok: true,
      tool_id: "receipt_splitter",
      result: {
        items_read: res.items.map((i) => ({ name: i.name, amount: i.amount })),
        extras_read: res.extras, total: res.total, total_text: Shelf.money(res.total),
        people: res.people, each_pays: g.each, each_pays_text: Shelf.money(g.each),
        collected: res.collected, treasurer_keeps: res.collected - res.total,
        rule: "Split evenly, rounded up to the next 100 won.",
      },
      provenance: Shelf.provenance("receipt_splitter"),
    };
  }

  /** Paycheck Check: Korean part-time pay. */
  static checkPay(args) {
    const res = runPay({ hourly_wage: args.hourly_wage, weekly_hours: args.weekly_hours, full_attendance: args.full_attendance !== false });
    if (res.error) {
      const why = { "need-input": "Give the hourly wage and weekly hours.", "bad-input": "Weekly hours go up to 52, and the wage must be realistic." };
      return { ok: false, reason: why[res.error] || "Check the numbers.", field: "weekly_hours" };
    }
    const d = res.deductions;
    return {
      ok: true,
      tool_id: "paycheck_check",
      result: {
        year: res.year,
        hourly_wage: res.hourly_wage, minimum_wage: res.minimum_wage, below_minimum_wage: res.below_minimum,
        weekly_hours: res.weekly_hours,
        weekly_holiday_pay: res.holiday_pay_weekly,
        weekly_holiday_rule: res.weekly_hours < 15 ? "No weekly holiday pay under 15 hours a week." : (args.full_attendance === false ? "No weekly holiday pay in a week with a missed scheduled day." : "Weekly holiday pay applies from 15 hours a week with full attendance."),
        monthly_pay: res.monthly_pay, monthly_pay_text: Shelf.money(res.monthly_pay),
        employee_deductions: { national_pension: d.national_pension, health_insurance: d.health, long_term_care: d.long_term_care, employment_insurance: d.employment, total: d.total },
        take_home_before_income_tax: res.after_deductions, take_home_text: Shelf.money(res.after_deductions),
        employer_monthly_cost: res.monthly_labour_cost, employer_monthly_cost_text: Shelf.money(res.monthly_labour_cost),
        notes: "Income tax is not included. Industrial accident insurance uses the 1.47% average; it varies by industry. The insurer's bill is final.",
      },
      provenance: Shelf.provenance("paycheck_check"),
    };
  }
}
