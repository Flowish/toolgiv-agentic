// toolgiv calculators — the same code the toolgiv.com tool screens run.
// Pure functions: no network, no storage. Used by the page, the agent and other agent sites.
function num(v) {
  const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
  return isFinite(n) ? n : 0;
}
var RC_SKIP = /(사업자|대표자|전화|주소|영수증|신용|승인|카드|현금|거스름|잔액|포인트|적립|할인|쿠폰|테이블|인원|일시|날짜|가맹|단말|전표|감사|방문|공급\s*가액|과세|면세|물품\s*가액|소\s*계|받은\s*금액|www|http|tel|주문번호|결제)/i;
var RC_TOTAL = /(합\s*계|총\s*액|총\s*금액|받을\s*금액|결제\s*금액|판매\s*금액)/;
var RC_TOTAL_PAY = /(받\s*을\s*금\s*액|영\s*수\s*금\s*액|결\s*제\s*금\s*액|승\s*인\s*금\s*액|판\s*매\s*금\s*액)/;
var RC_IDLINE = /\d{2,}\s*-\s*\d{2,}\s*-\s*\d{2,}|\d{3}\s*-\s*\d{3,4}\s*-\s*\d{4}/;
var RC_EXTRA = /(부가\s*세|봉사료|봉사|vat|service)/i;
 var RC_SKIP = /(사업자|대표자|전화|주소|영수증|신용|승인|카드|현금|거스름|잔액|포인트|적립|할인|쿠폰|테이블|인원|일시|날짜|가맹|단말|전표|감사|방문|공급\s*가액|과세|면세|물품\s*가액|소\s*계|받은\s*금액|www|http|tel|주문번호|결제)/i;
 var RC_TOTAL = /(합\s*계|총\s*액|총\s*금액|받을\s*금액|결제\s*금액|판매\s*금액)/;
 var RC_TOTAL_PAY = /(받\s*을\s*금\s*액|영\s*수\s*금\s*액|결\s*제\s*금\s*액|승\s*인\s*금\s*액|판\s*매\s*금\s*액)/;
 var RC_IDLINE = /\d{2,}\s*-\s*\d{2,}\s*-\s*\d{2,}|\d{3}\s*-\s*\d{3,4}\s*-\s*\d{4}/;
 var RC_EXTRA = /(부가\s*세|봉사료|봉사|vat|service)/i;
 function moneyish(tok) {
  var t = String(tok), digits = t.replace(/[^\d]/g, ""), v = num(t);
  if (!(v >= 100)) return 0;
  var hasComma = /\d,\d{3}/.test(t);
  if (!hasComma && digits.length >= 7) return 0;
  if (!hasComma && /^(19|20)\d{2}$/.test(digits)) return 0;
  if (!hasComma && v % 10 !== 0) return 0;
  if (v > 5e6) return 0;
  return v;
 }
 function parseReceipt(text) {
  var items = [], extras = 0, total = 0;
  var lines = String(text == null ? "" : text).split("\n");
  var lastTotal = -1;
  lines.forEach(function(raw, ix) {
   if (RC_TOTAL.test(String(raw).replace(/\s+/g, " "))) lastTotal = ix;
  });
  var stop = lastTotal >= 0 ? lastTotal : lines.length - 1;
  var payTotal = 0;
  lines.forEach(function(raw) {
   var l2 = String(raw).replace(/\s+/g, " ");
   if (!RC_TOTAL_PAY.test(l2) || RC_IDLINE.test(l2)) return;
   var ns = l2.match(/\d[\d,]{1,12}/g) || [], best = 0;
   ns.map(moneyish).forEach(function(v) {
    if (v > best) best = v;
   });
   if (best) payTotal = best;
  });
  lines.slice(0, stop + 1).forEach(function(raw) {
   var line = String(raw).replace(/(\d)[.](\d{3})(?!\d)/g, "$1,$2").replace(/[|_*`#]/g, " ").replace(/^\s*(?:[-•·]|\d+[.)])\s+/, "").replace(/\s+/g, " ").trim();
   if (!line || RC_IDLINE.test(line)) return;
   var nums = line.match(/\d[\d,]{1,12}/g);
   if (!nums) return;
   var amts = nums.map(moneyish).filter(function(v) {
    return v > 0;
   });
   if (!amts.length) return;
   var amt = amts[amts.length - 1];
   var di = line.search(/\d/);
   var name = (di > 0 ? line.slice(0, di) : "").trim().replace(/[.:,\-']+$/, "").trim();
   if (RC_EXTRA.test(line)) {
    extras += amt;
    return;
   }
   if (RC_TOTAL.test(line)) {
    total = Math.max(total, amt);
    return;
   }
   if (RC_SKIP.test(line)) return;
   if (name.replace(/[^가-힣A-Za-z]/g, "").length < 2) return;
   items.push({
    n: name,
    amt: amt
   });
  });
  var sum = items.reduce(function(s2, i2) {
   return s2 + i2.amt;
  }, 0);
  if (total > 0 && extras > 0) {
   var tol = Math.max(100, total * .005);
   if (Math.abs(sum + extras - total) > tol && Math.abs(sum - total) <= tol) extras = 0;
  }
  if (payTotal > 0) total = payTotal;
  if (total > 0 && sum > total * 1.5) items = [];
  return {
   items: items,
   extras: extras,
   total: total
  };
 }
 function splitBill(items, people, extras, fixTotal) {
  /* 2026-12-01 술 나누기를 걷어냈다 — 모두 같은 몫으로 나눈다 */
  extras = num(extras);
  var itemsTotal = 0;
  (items || []).forEach(function(it) {
   itemsTotal += num(it.amt);
  });
  var n = (people || []).length;
  if (!n) return null;
  var want = num(fixTotal), got = itemsTotal + extras, k = 1;
  if (want > 0 && got > 0 && want / got > .5 && want / got < 1.5) k = want / got;
  var rows = people.map(function(p) {
   var base = itemsTotal / n * k, ex = extras / n * k, raw = base + ex;
   return {
    n: p.n,
    base: base,
    extra: ex,
    raw: raw,
    pay: Math.ceil(raw / 100) * 100
   };
  });
  var collected = rows.reduce(function(s, r) {
   return s + r.pay;
  }, 0);
  var total = Math.round((itemsTotal + extras) * k);
  return {
   rows: rows,
   food: itemsTotal,
   extras: extras,
   total: total,
   collected: collected,
   over: collected - total,
   people: n
  };
 }

export function runReceipt(input) {
  const text = String(input.receipt_text || '');
  const parsed = text ? parseReceipt(text) : { items: [], extras: 0, total: 0 };
  const items = (input.items && input.items.length)
    ? input.items.map((x) => ({ n: String(x.name || ''), amt: num(x.amount) }))
    : parsed.items;
  const want = Math.round(num(input.people));
  if (!(want > 0)) return { error: 'no-people', hint: 'people 에 나눌 인원수를 넣어 주세요' };
  const n = Math.max(1, Math.min(60, want));
  const ppl = [];
  for (let i = 0; i < n; i++) ppl.push({ n: (i + 1) + '번' });
  const extras = input.extras != null ? num(input.extras) : parsed.extras;
  const fix = input.total != null ? num(input.total) : parsed.total;
  const r = splitBill(items, ppl, extras, fix);
  if (!r) return { error: 'no-people', hint: 'people 에 나눌 인원수를 넣어 주세요' };
  const groups = [];
  const seen = {};
  r.rows.forEach((x) => {
    const lab = '1인';
    const k = lab + '|' + x.pay;
    if (!seen[k]) { seen[k] = { who: lab, each: x.pay, count: 0 }; groups.push(seen[k]); }
    seen[k].count++;
  });
  return {
    total: r.total,
    people: n,
    food: r.food,
    extras: r.extras,
    collected: r.collected,
    groups,
    items: items.map((x) => ({ name: x.n, amount: x.amt }))
  };
}

/* 차수마다 참석 인원이 다를 때 — 1차 8명, 2차 4명처럼 */
export function splitRounds(rounds, maxPeople) {
  const rs = (rounds || []).map((r, i) => ({
    label: String(r.label || (i + 1) + '차'),
    total: Math.round(num(r.total)),
    people: Math.max(0, Math.round(num(r.people)))
  })).filter((r) => r.total > 0 && r.people > 0);
  if (!rs.length) return { error: 'no-rounds', hint: 'rounds 에 차수마다 total(금액)과 people(참석 인원)을 넣어 주세요' };
  const n = Math.max(...rs.map((r) => r.people), Math.round(num(maxPeople)) || 0);
  if (n > 60) return { error: 'bad-input', hint: '인원은 60명까지예요' };
  const owe = new Array(n).fill(0);
  const went = [];
  for (let i = 0; i < n; i++) went.push([]);
  rs.forEach((r) => {
    const share = r.total / r.people;
    for (let i = 0; i < r.people; i++) { owe[i] += share; went[i].push(r.label); }
  });
  const seen = {}, groups = [];
  for (let i = 0; i < n; i++) {
    if (!went[i].length) continue;
    const pay = Math.ceil(owe[i] / 100) * 100;
    const k = went[i].join(',') + '|' + pay;
    if (!seen[k]) { seen[k] = { attended: went[i].slice(), each: pay, count: 0 }; groups.push(seen[k]); }
    seen[k].count++;
  }
  groups.sort((a, b) => b.each - a.each);
  return {
    rounds: rs,
    people: n,
    total: rs.reduce((s, r) => s + r.total, 0),
    collected: groups.reduce((s, g) => s + g.each * g.count, 0),
    groups
  };
}
