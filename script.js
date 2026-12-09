// toolgiv agent shelf page. Exports App with one page object so the page's own forms and
// the assistant share the same calculators (shelf.js).
import { Shelf } from "./shelf.js";

export class App {
  static page = null;

  constructor() {
    this.latest = null;
  }

  /** Plain JSON copy of what the page offers and shows. */
  getState() {
    return { ...Shelf.catalog(), latest_result_on_page: this.latest ? JSON.parse(JSON.stringify(this.latest)) : null };
  }

  splitRounds(args) { return Shelf.splitRounds(args); }
  splitReceipt(args) { return Shelf.splitReceipt(args); }
  checkPay(args) { return Shelf.checkPay(args); }

  /** Page-only: show a result card under a tool form. */
  show(id, res) {
    const box = document.querySelector("#out-" + id);
    if (!box) return;
    if (!res.ok) {
      box.innerHTML = "";
      const p = document.createElement("p");
      p.className = "refusal";
      p.textContent = res.reason;
      box.append(p);
      return;
    }
    this.latest = res;
    box.innerHTML = "";
    const r = res.result;
    const lines = [];
    if (id === "group_treasurer") {
      for (const g of r.who_pays_what) lines.push([g.people + " × " + g.attended.join(" + "), g.each_pays_text]);
      lines.push(["Collected", r.collected_text]);
      lines.push(["Treasurer keeps", r.treasurer_keeps_text]);
    } else if (id === "receipt_splitter") {
      lines.push(["Total read", r.total_text]);
      lines.push(["Each of " + r.people, r.each_pays_text]);
    } else {
      lines.push(["Monthly pay", r.monthly_pay_text]);
      lines.push(["Take-home (before income tax)", r.take_home_text]);
      lines.push(["Employer's monthly cost", r.employer_monthly_cost_text]);
      lines.push(["Minimum wage " + r.year, r.below_minimum_wage ? "Below ₩" + r.minimum_wage.toLocaleString("en-US") : "OK"]);
    }
    const dl = document.createElement("dl");
    for (const [k, v] of lines) {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      dl.append(dt, dd);
    }
    const src = document.createElement("p");
    src.className = "prov";
    src.textContent = "Source: " + res.provenance.cite_as + " · reviewed " + res.provenance.reviewed + " · code sha256 " + res.provenance.code_sha256.slice(0, 12) + "…";
    box.append(dl, src);
  }

  bindForms() {
    const num = (f, n) => Number(f.elements[n].value);
    document.querySelector("#form-group_treasurer").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const rounds = [];
      for (const i of [1, 2, 3]) {
        const t = num(f, "t" + i), p = num(f, "p" + i);
        if (t || p) rounds.push({ label: f.elements["l" + i].value, total: t, people: p });
      }
      this.show("group_treasurer", this.splitRounds({ rounds }));
    });
    document.querySelector("#form-receipt_splitter").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      this.show("receipt_splitter", this.splitReceipt({ receipt_text: f.elements.text.value, people: num(f, "people") }));
    });
    document.querySelector("#form-paycheck_check").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      this.show("paycheck_check", this.checkPay({ hourly_wage: num(f, "wage"), weekly_hours: num(f, "hours"), full_attendance: f.elements.full.checked }));
    });
  }

  renderShelfMeta() {
    for (const t of Shelf.TOOLS) {
      const el = document.querySelector("#meta-" + t.id);
      if (el) {
        const p = Shelf.provenance(t.id);
        el.textContent = "Made by " + p.maker + " · reviewed " + t.reviewed_on + " · v" + p.version + " · sha256 " + p.code_sha256.slice(0, 12) + "…";
      }
    }
  }
}

App.page = new App();
if (typeof document !== "undefined" && document.querySelector && document.querySelector("#form-group_treasurer")) {
  App.page.bindForms();
  App.page.renderShelfMeta();
}
