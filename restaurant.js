/* ============================================================
   🍽️ RESTAURANT — run a real Maldivian restaurant alongside your
   political career (Maldives games). All money is in rufiyaa (MVR).
   Figures are based on real Maldivian rules and typical prices:
   • GST 8% (general sector) is added to the bill and paid to MIRA;
     a 10% service charge is added and goes to the staff.
   • Minimum wage MVR 4,500/month for small businesses.
   • Maldivian staff: employer pension contribution 7% (MRPS).
   • Foreign staff: work permit fee MVR 350/month, quota fee
     MVR 2,000/year, plus accommodation, meals and an annual ticket.
   • STELCO business electricity: MVR 3.30–4.35 per kWh by band.
   • Rents from real Malé listings (e.g. MVR 40 per sq ft at the
     Malé harbour food court; a small Malé café from MVR 32,000).
   • Income tax: 0% on the first MVR 500,000 of yearly profit,
     15% above that.
   Menu prices, food costs, footfall and other details are game
   estimates. The restaurant runs month by month in game time:
   one game month every 2 minutes in government, one week per
   campaign week.
   ============================================================ */

const RS = {
  locations: {
    male: { name: 'Malé — Majeedhee Magu, ground floor', rent: 55000, sqft: 700, seats: 40, traffic: 165, tourist: .05, note: 'busiest street in the capital; highest rent' },
    harbour: { name: 'Malé — harbour food court unit', rent: 25500, extra: 3400, sqft: 640, seats: 32, traffic: 130, tourist: .1, note: 'MVR 40 per sq ft + MVR 5.30 per sq ft maintenance' },
    hulhumale: { name: 'Hulhumalé — near Central Park', rent: 30000, sqft: 800, seats: 45, traffic: 100, tourist: .1, note: 'growing families; weekend crowds' },
    maafushi: { name: 'Maafushi — guesthouse island café', rent: 18000, sqft: 600, seats: 30, traffic: 80, tourist: .7, note: 'mostly tourists — strong in Dec–Apr, quiet in the monsoon' },
    addu: { name: 'Addu City — Hithadhoo', rent: 14000, sqft: 900, seats: 40, traffic: 70, tourist: .05, freight: 1.04, note: 'low rent, smaller market; goods shipped from Malé cost a bit more' },
    fuvahmulah: { name: 'Fuvahmulah City — near the harbour', rent: 12000, sqft: 850, seats: 36, traffic: 62, tourist: .3, freight: 1.07, note: 'one-island city; tiger-shark divers bring guests; fresh tuna on the doorstep but rice, flour and chicken come by cargo boat' },
  },
  fitouts: {
    basic: { name: 'Basic', cost: 280000, q: 55, kwh: 0 },
    standard: { name: 'Standard', cost: 520000, q: 68, kwh: 300 },
    premium: { name: 'Premium', cost: 900000, q: 80, kwh: 700 },
  },
  menu: [
    { id: 'mashuni', name: 'Mas huni & roshi breakfast', price: 45, cost: 16, pop: 1.3 },
    { id: 'garudhiya', name: 'Garudhiya with rice, lime & chilli', price: 75, cost: 29, pop: 1 },
    { id: 'masriha', name: 'Mas riha (tuna curry) with rice', price: 85, cost: 34, pop: 1.1 },
    { id: 'reeffish', name: 'Grilled reef fish & salad', price: 165, cost: 69, pop: .6 },
    { id: 'friedrice', name: 'Chicken fried rice', price: 70, cost: 25, pop: 1.2 },
    { id: 'kothu', name: 'Kothu roshi', price: 65, cost: 22, pop: 1 },
    { id: 'hedhikaa', name: 'Hedhikaa (short eats), 5 pcs', price: 30, cost: 10, pop: 1.4 },
    { id: 'burger', name: 'Burger & fries', price: 95, cost: 39, pop: .8 },
    { id: 'juice', name: 'Fresh juice', price: 45, cost: 16, pop: 1 },
    { id: 'coffee', name: 'Coffee / milk tea', price: 35, cost: 9, pop: 1.3 },
  ],
  roles: {
    chef: { name: 'Head chef', local: 15000, foreign: 11000, cook: 90, q: 6 },
    cook: { name: 'Cook', local: 8500, foreign: 6000, cook: 70 },
    waiter: { name: 'Waiter', local: 7000, foreign: 5500, serve: 60 },
    cashier: { name: 'Cashier', local: 7000, foreign: 5500, serve: 25 },
    cleaner: { name: 'Kitchen helper / cleaner', local: 5000, foreign: 4800, hyg: 15 },
    manager: { name: 'Restaurant manager', local: 16000, foreign: 13000, mgr: 1 },
  },
  foreignExtra: { housing: 2500, permit: 350, quota: 2000 / 12, ticket: 6000 / 12 },
  pension: .07, gst: .08, service: .10, minWage: 4500,
  kwhBands: [[100, 3.30], [200, 3.35], [200, 3.65], [100, 4.00], [Infinity, 4.35]],
  loanRate: .09, licences: 6000,
};
// Ramazan (approximate start month) — daytime trade falls, iftar and night trade rise
const RAMAZAN = { 2027: 'February', 2028: 'February', 2029: 'January', 2030: 'January', 2031: 'January', 2032: 'December' };

const Restaurant = (() => {
  const mvr = v => (v < 0 ? '−' : '') + 'MVR ' + Math.round(Math.abs(v)).toLocaleString('en');
  const R = () => S.rest;
  const on = () => typeof COUNTRY !== 'undefined' && COUNTRY && COUNTRY.id === 'mv';
  const loc = () => RS.locations[R().loc];
  const monthName = k => { const mi = (S.turn % 2 ? 0 : 6) + k; return [MONTHS[mi], 2026 + Math.ceil(S.turn / 2)]; };
  function kwhCost(k) { let left = k, c = 0; for (const [w, p] of RS.kwhBands) { const u = Math.min(left, w); c += u * p; left -= u; if (left <= 0) break; } return c; }
  function staffCost(st) {
    const r = RS.roles[st.role], base = st.wage || (st.foreign ? r.foreign : r.local);
    return st.foreign ? { wage: base, extra: RS.foreignExtra.housing + RS.foreignExtra.permit + RS.foreignExtra.quota + RS.foreignExtra.ticket, pension: 0 } : { wage: base, extra: 0, pension: base * RS.pension };
  }
  const has = role => R().staff.filter(s => s.role === role).length;
  const ownerBusy = () => S.phase === 'campaign' || S.phase === 'govern';

  // ---------- open a restaurant ----------
  async function wizard() {
    const o = { loc: 'hulhumale', fit: 'standard', loan: 300000 };
    const savings = 450000;
    await new Promise(res => {
      const draw = () => {
        const L = RS.locations[o.loc], F = RS.fitouts[o.fit], deposit = L.rent * 2, start = F.cost + deposit + RS.licences + 60000;
        const pay = o.loan ? o.loan * (RS.loanRate / 12) / (1 - Math.pow(1 + RS.loanRate / 12, -60)) : 0;
        const m = modal(`<div class="m-icon">🍽️</div><h2>Open your restaurant</h2>
          <p class="m-body">Many Maldivian politicians also run a business. Pick a location, fit-out and how to finance it. You have <b>${mvr(savings)}</b> in personal savings.</p>
          <div class="tr-opts">
            <div><b>Location</b>${Object.entries(RS.locations).map(([k, l]) => `<label><input type="radio" name="rl" value="${k}" ${o.loc === k ? 'checked' : ''}> <span>${l.name}<small>${mvr(l.rent + (l.extra || 0))}/month · ${l.seats} seats · ${l.note}</small></span></label>`).join('')}</div>
            <div><b>Kitchen & fit-out</b>${Object.entries(RS.fitouts).map(([k, f]) => `<label><input type="radio" name="rf" value="${k}" ${o.fit === k ? 'checked' : ''}> <span>${f.name} — ${mvr(f.cost)}<small>quality ${f.q}/100</small></span></label>`).join('')}
              <b style="margin-top:8px">Bank SME loan (${RS.loanRate * 100}% a year, 5 years)</b>${[0, 300000, 600000].map(v => `<label><input type="radio" name="rn" value="${v}" ${o.loan === v ? 'checked' : ''}> ${v ? mvr(v) : 'No loan'}</label>`).join('')}</div>
          </div>
          <table class="ex-t"><tbody>
            <tr><td>Kitchen equipment & fit-out</td><td>${mvr(F.cost)}</td></tr>
            <tr><td>Rent deposit (2 months)</td><td>${mvr(deposit)}</td></tr>
            <tr><td>Business registration, food-establishment licence, city council permit</td><td>${mvr(RS.licences)}</td></tr>
            <tr><td>Opening stock, uniforms, POS system</td><td>${mvr(60000)}</td></tr>
            <tr><td><b>Total to start</b></td><td><b>${mvr(start)}</b></td></tr>
            <tr><td>Paid from savings</td><td>${mvr(Math.min(savings, start))}</td></tr>
            <tr><td>Loan</td><td>${mvr(o.loan)}${o.loan ? ` · repayment ${mvr(pay)}/month` : ''}</td></tr>
            <tr><td><b>Cash in the restaurant on opening day</b></td><td><b class="${savings + o.loan - start < 0 ? 'bad' : ''}">${mvr(savings + o.loan - start)}</b></td></tr></tbody></table>
          <p class="muted small">Rents are from real Maldivian listings; equipment, licence and opening costs are game estimates.</p>
          <div class="tr-go"><button class="btn primary" id="rs-open">Open the restaurant</button><button class="btn ghost" id="rs-x">Not now</button></div>`, 'wide');
        m.querySelectorAll('input[name=rl]').forEach(x => x.onchange = () => { o.loc = x.value; draw(); });
        m.querySelectorAll('input[name=rf]').forEach(x => x.onchange = () => { o.fit = x.value; draw(); });
        m.querySelectorAll('input[name=rn]').forEach(x => x.onchange = () => { o.loan = +x.value; draw(); });
        $('#rs-x', m).onclick = () => { closeModal(); res(); };
        $('#rs-open', m).onclick = () => {
          const cash = savings + o.loan - start;
          if (cash < 30000) return toast('Not enough cash to open — take a loan or choose cheaper options.', 'bad');
          S.rest = { loc: o.loc, fit: o.fit, q: F.q, rep: 50, cash, loan: o.loan, loanPay: pay, loanLeft: o.loan ? 60 : 0, savings: Math.max(0, savings - start + o.loan - cash),
            menu: RS.menu.map(x => ({ id: x.id, price: x.price, on: true })), staff: [], marketing: 3000, delivery: false, hyg: 70,
            hist: [], yearProfit: 0, yearMonths: 0, events: [], doneTurn: S.turn, done: Math.min(5, Clock.month ? 0 : 0), mood: 70, opened: monthName(Clock.month ? Clock.month() : 0).join(' ') };
          // a sensible starting team
          // smaller island markets start leaner (one cook and one waiter fewer)
          const small = RS.locations[o.loc].traffic < 75;
          [['chef', true], ['cook', true], ...(small ? [] : [['cook', true]]), ['waiter', false], ['waiter', true], ...(small ? [] : [['waiter', true]]), ['cashier', false], ['cleaner', true]].forEach(([role, foreign]) => R().staff.push({ role, foreign }));
          if (ownerBusy()) R().staff.push({ role: 'manager', foreign: false });
          R().done = S.phase === 'govern' ? Clock.month() : 0;
          news(`${S.player.name} opens a restaurant in ${RS.locations[o.loc].name.split(' — ')[0]}`);
          closeModal(); save(); res(); open();
        };
      };
      draw();
    });
  }

  // ---------- one period of trading (a month, or a fraction of one) ----------
  function simulate(frac, label, k) {
    const r = R(), L = loc(), days = 30 * frac;
    const [mon, yr] = k === undefined ? ['', ''] : monthName(k);
    const ev = [];
    // season & Ramazan
    const highSeason = ['December', 'January', 'February', 'March', 'April'].includes(mon);
    let season = 1 + L.tourist * (highSeason ? .35 : -.3);
    const ram = RAMAZAN[yr] === mon; if (ram) { season *= .82; ev.push('🌙 Ramazan: daytime trade down; iftar and night trade up'); }
    // demand
    const items = RS.menu.filter(x => r.menu.find(m => m.id === x.id && m.on));
    const priceIdx = items.reduce((t, x) => t + (r.menu.find(m => m.id === x.id).price / x.price) * x.pop, 0) / Math.max(.1, items.reduce((t, x) => t + x.pop, 0));
    const repF = .6 + r.rep / 125, qF = r.q / 70, mkt = { 0: 1, 3000: 1.1, 10000: 1.22 }[r.marketing] || 1;
    const absent = ownerBusy() && !has('manager') ? .85 : 1;
    let covers = L.traffic * repF * qF * Math.pow(priceIdx, -1.3) * mkt * season * absent * (.85 + Math.random() * .3) * (r.compete && r.compete > 0 ? .88 : 1);
    if (items.length < 5) covers *= .8 + items.length * .04;
    const dine = covers, deliv = r.delivery ? covers * .25 : 0;
    // capacity: seats, kitchen, service
    const seatCap = L.seats * 2.8, kitchenCap = r.staff.reduce((t, s) => t + (RS.roles[s.role].cook || 0), 0), serveCap = r.staff.reduce((t, s) => t + (RS.roles[s.role].serve || 0), 0);
    const served = Math.min(dine, seatCap, serveCap) + Math.min(deliv, Math.max(0, kitchenCap - Math.min(dine, seatCap, serveCap)));
    const totalServed = Math.min(served, kitchenCap);
    const lost = Math.max(0, dine + deliv - totalServed);
    if (lost > (dine + deliv) * .1) ev.push(`⏳ ${Math.round(lost)} customers a day turned away or waited too long (${kitchenCap < seatCap ? 'kitchen' : serveCap < seatCap ? 'service' : 'seats'} is the bottleneck)`);
    const custMonth = totalServed * days, delivShare = deliv ? Math.min(deliv, totalServed) / Math.max(1, totalServed) : 0;
    // what they order (≈1.6 items per customer)
    const wsum = items.reduce((t, x) => t + x.pop * Math.pow(r.menu.find(m => m.id === x.id).price / x.price, -1.3), 0);
    let sales = 0, food = 0; const sold = {};
    items.forEach(x => {
      const p = r.menu.find(m => m.id === x.id).price, w = x.pop * Math.pow(p / x.price, -1.3) / wsum, n = custMonth * 1.6 * w;
      sold[x.id] = Math.round(n); sales += n * p; const fishy = ['mashuni', 'garudhiya', 'masriha', 'reeffish'].includes(x.id);
      food += n * x.cost * (r.fishSpike && fishy ? 1.25 : 1) * (L.freight ? (fishy ? (r.loc === 'fuvahmulah' ? .95 : 1) : L.freight) : 1);
    });
    if (r.fishSpike) ev.push('🐟 Tuna and reef fish prices up 25% this month');
    food *= 1.04;   // waste & spoilage
    // costs
    const st = r.staff.map(staffCost), wages = st.reduce((t, c) => t + c.wage, 0) * frac, foreignX = st.reduce((t, c) => t + c.extra, 0) * frac, pension = st.reduce((t, c) => t + c.pension, 0) * frac;
    const rent = (L.rent + (L.extra || 0)) * frac;
    const kwh = (2200 + L.seats * 35 + RS.fitouts[r.fit].kwh) * frac, elec = kwhCost(kwh / frac) * frac;
    const water = 3500 * frac, gas = 4200 * frac, mkt$ = r.marketing * frac;
    const cardFees = sales * .6 * .015, delivFees = sales * delivShare * .2;
    const upkeep = (8000 + sales * .015) * frac + (r.fixCost || 0);
    const interest = r.loanLeft ? (r.loan * RS.loanRate / 12) * frac : 0, principal = r.loanLeft ? Math.max(0, r.loanPay * frac - interest) : 0;
    const service = sales * RS.service, gst = (sales + service) * RS.gst;
    const opex = food + wages + foreignX + pension + rent + elec + water + gas + mkt$ + cardFees + delivFees + upkeep + interest;
    const profit = sales - opex;
    // income tax: 15% on yearly profit above MVR 500,000, settled every 12 months
    r.yearProfit += profit; r.yearMonths += frac; let tax = 0;
    if (r.yearMonths >= 12) { tax = Math.max(0, r.yearProfit - 500000) * .15; r.yearProfit = 0; r.yearMonths = 0; if (tax) ev.push(`🧾 Annual income tax paid to MIRA: ${mvr(tax)}`); else ev.push('🧾 Annual tax return filed: profit under MVR 500,000, so 0% income tax'); }
    r.cash += profit - principal - tax;
    if (r.loanLeft) { r.loan = Math.max(0, r.loan - principal); r.loanLeft = Math.max(0, r.loanLeft - frac); }
    r.fixCost = 0;
    // reputation, hygiene, mood
    const svcOk = lost < (dine + deliv) * .1;
    r.hyg = clamp(r.hyg + (has('cleaner') ? 3 : -6) * frac * 4 / 4);
    r.mood = clamp(r.mood + ((service > 0 ? 2 : 0) + (svcOk ? 1 : -3) - (r.staff.length < 5 ? 2 : 0)) * frac);
    { const d = ((r.q - 65) / 8 + (svcOk ? 1 : -3) + (priceIdx > 1.25 ? -2 : priceIdx < .9 ? 1 : 0) + (r.hyg < 50 ? -3 : 0) + (r.marketing ? .5 : 0)) * frac; r.rep = clamp(r.rep + (d > 0 ? d * (1 - r.rep / 110) : d)); }
    if (has('chef')) r.q = clamp(Math.min(RS.fitouts[r.fit].q + 6, r.q + .5 * frac)); else r.q = clamp(r.q - 2 * frac);
    if (absent < 1) r.q = clamp(r.q - 1 * frac);
    if (r.compete) r.compete -= frac;
    r.fishSpike = false;
    // random events (once per full month)
    if (frac >= 1 && Math.random() < .3) {
      const pool = [
        () => { r.fishSpike = true; return '🐟 Bad weather keeps fishing boats in harbour — fish prices will rise next month.'; },
        () => { if (r.hyg < 60) { r.cash -= 10000; r.rep = clamp(r.rep - 6); return '🔍 Health Protection Agency inspection: hygiene failings — fine MVR 10,000 and a warning.'; } r.rep = clamp(r.rep + 2); return '🔍 Health inspection passed with good marks.'; },
        () => { r.fixCost = 6500; return '⚡ A power cut spoiled chilled stock (MVR 6,500) — consider a backup generator.'; },
        () => { r.compete = 3; return '🏪 A new café opened nearby — expect fewer customers for a few months.'; },
        () => { r.rep = clamp(r.rep + 6); return '📱 A food blogger praised your garudhiya — reputation up.'; },
        () => { const i = r.staff.findIndex(s => s.role === 'cook' || s.role === 'waiter'); if (i >= 0 && r.mood < 65) { const s = r.staff.splice(i, 1)[0]; return `👋 A ${RS.roles[s.role].name.toLowerCase()} quit for a resort job. Hire a replacement in the Staff tab.`; } return '🙂 Staff are settled this month.'; },
        () => { r.fixCost = 12000; return '🧊 The walk-in freezer compressor failed — repair MVR 12,000.'; },
        ...(r.loc === 'fuvahmulah' ? [
          () => { r.fixCost = 5000; return '🚢 Rough seas delayed the cargo boat from Malé — emergency stock bought locally at higher prices (MVR 5,000).'; },
          () => { r.rep = clamp(r.rep + 4); return '🦈 A tiger-shark dive group made your place their after-dive spot — reputation up.'; },
        ] : []),
      ];
      ev.push(pick(pool)());
    }
    const rec = { label, frac, cust: Math.round(totalServed), sales, service, gst, food, wages, foreignX, pension, rent, elec, kwh: Math.round(kwh), water, gas, mkt: mkt$, cardFees, delivFees, upkeep, interest, principal, tax, profit, cash: r.cash, rep: r.rep, sold, ev };
    r.hist.push(rec); r.hist = r.hist.slice(-24);
    if (r.cash < 0) ev.push('🚨 The restaurant is out of cash! Cut costs, raise prices or put in more money.');
    return rec;
  }
  // called by the game clock (government) and at the end of each half-year
  function tick(atEnd) {
    if (!on() || !S.rest || S.rest.sold || S.phase !== 'govern') return;
    const r = R(); if (r.doneTurn !== S.turn) { r.doneTurn = S.turn; r.done = 0; }
    const upto = atEnd ? 6 : Clock.month(), out = [];
    while (r.done < upto) { const [m, y] = monthName(r.done); out.push(simulate(1, `${m} ${y}`, r.done)); r.done++; }
    if (out.length) { const last = out[out.length - 1]; toast(`🍽️ ${last.label}: ${last.profit >= 0 ? 'profit' : 'loss'} ${mvr(last.profit)} · ${last.cust} customers/day`, last.profit >= 0 ? 'good' : 'bad'); }
    return out;
  }
  function week() { if (!on() || !S.rest || S.rest.sold) return; const rec = simulate(.25, `Campaign week ${S.camp.week}`); return rec; }

  // ---------- becoming president: conflict of interest ----------
  async function onTakeOffice() {
    if (!on() || !S.rest || S.rest.sold || S.rest.coi) return;
    const r = R(), last = r.hist.slice(-4), yearly = last.length ? last.reduce((t, x) => t + x.profit / x.frac, 0) / last.length * 12 : 0;
    const value = Math.max(150000, RS.fitouts[r.fit].cost * .5 + Math.max(0, yearly) * 2 + r.cash);
    const k = await choiceModal({ icon: '⚖️', title: 'You own a restaurant — and now you run the country', mode: 'camp',
      text: `<p>The constitution and anti-corruption rules require public officials to <b>declare their assets</b> and avoid <b>conflicts of interest</b> — for example, government offices ordering catering from the president's restaurant. What will you do with it?</p><p>Estimated value: <b>${mvr(value)}</b> (equipment, cash and two years of profit).</p>`,
      choices: [{ t: 'Declare it and hand day-to-day control to a manager', note: 'you can still see the accounts · keep a manager on staff' },
        { t: `Sell it for about ${mvr(value)}`, note: 'clean break · money goes to your savings' },
        { t: 'Keep running it yourself', note: 'scandal risk · critics will ask questions' }] });
    r.coi = ['declared', 'sold', 'self'][k];
    if (k === 0) { if (!has('manager')) r.staff.push({ role: 'manager', foreign: false }); news(`${ROLE.title} declares restaurant ownership; manager appointed`); }
    if (k === 1) { r.sold = true; r.savings = (r.savings || 0) + value - r.loan; news(`${ROLE.title} sells restaurant business before taking office`); }
    if (k === 2) { S.scandalRisk = (S.scandalRisk || 0) + .4; news(`Questions over ${ROLE.title}'s private restaurant business`); }
    save();
  }

  // ---------- dashboard ----------
  let tab = 'overview';
  function open(t) {
    if (!on()) return toast('The restaurant is available when you play the Maldives.', 'bad');
    if (!S.rest) return wizard();
    if (t) tab = t;
    const r = R();
    if (r.sold) return infoModal('🍽️', 'Restaurant sold', `<p>You sold the restaurant before taking office. Savings: <b>${mvr(r.savings || 0)}</b>.</p>`);
    const last = r.hist[r.hist.length - 1];
    const T = { overview: '📊 Overview', menu: '📋 Menu & prices', staff: '👩‍🍳 Staff', pl: '🧾 Profit & loss', run: '⚙️ Running costs' };
    const body = { overview, menu: menuTab, staff: staffTab, pl, run: runTab }[tab]();
    const m = modal(`<div class="m-icon">🍽️</div><h2>Your restaurant</h2><p class="muted center small">${esc(loc().name)} · opened ${r.opened}${r.coi === 'declared' ? ' · declared asset, run by a manager' : r.coi === 'self' ? ' · ⚠️ you still run it while in office' : ''}</p>
      <div class="gd-tabs">${Object.entries(T).map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-rt="${k}">${l}</button>`).join('')}</div>
      <div class="gd-body rs-body">${body}</div>
      <p class="muted small">All amounts in Maldivian rufiyaa (MVR). Taxes, wage and fee rules are real; menu prices, food costs and footfall are game estimates. The restaurant trades month by month in game time.</p>
      <button class="btn primary big" id="m-ok">Close</button>`, 'wide');
    m.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => open(b.dataset.rt));
    $('#m-ok', m).onclick = closeModal;
    wire(m);
  }
  const kpi = (l, v, s, cls = '') => `<div><span>${l}</span><b class="${cls}">${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
  function overview() {
    const r = R(), last = r.hist[r.hist.length - 1];
    const per = x => x / (last ? last.frac : 1);
    return `<div class="mg-rep">
      ${kpi('Cash in the business', mvr(r.cash), r.loan ? `loan left ${mvr(r.loan)}` : 'no loan', r.cash < 0 ? 'bad' : '')}
      ${kpi('Customers a day', last ? last.cust : '—', `${loc().seats} seats`)}
      ${kpi(last && last.frac < 1 ? 'Sales (this week)' : 'Sales (last month)', last ? mvr(last.sales) : '—', 'before GST & service charge')}
      ${kpi('Profit', last ? mvr(last.profit) : '—', last ? `${fmt(last.sales ? last.profit / last.sales * 100 : 0, 1)}% margin` : '', last && last.profit < 0 ? 'bad' : 'good')}
      ${kpi('Food cost', last ? fmt(last.food / Math.max(1, last.sales) * 100) + '%' : '—', 'healthy: 28–35%', last && last.food / Math.max(1, last.sales) > .36 ? 'warn' : '')}
      ${kpi('Staff cost', last ? fmt((last.wages + last.foreignX + last.pension) / Math.max(1, last.sales) * 100) + '%' : '—', 'healthy: 25–35%')}
      ${kpi('Reputation', fmt(r.rep) + '/100', '', r.rep < 40 ? 'bad' : r.rep > 65 ? 'good' : '')}
      ${kpi('Food quality', fmt(r.q) + '/100', has('chef') ? 'head chef on staff' : 'no head chef!')}
      ${kpi('Hygiene', fmt(r.hyg) + '/100', has('cleaner') ? '' : 'hire a cleaner', r.hyg < 50 ? 'bad' : '')}
    </div>
    ${last && last.ev.length ? `<h4>This period</h4><ul>${last.ev.map(e => `<li>${e}</li>`).join('')}</ul>` : `<p>${S.phase === 'govern' ? 'The first month closes when the game clock reaches the next month.' : 'The first results come at the end of this campaign week.'}</p>`}
    ${r.hist.length > 1 ? `<h4>Profit by period</h4><div class="rs-bars">${r.hist.slice(-12).map(h => { const v = h.profit / h.frac, mx = Math.max(...r.hist.slice(-12).map(x => Math.abs(x.profit / x.frac)), 1); return `<div title="${esc(h.label)}: ${mvr(h.profit)}"><i class="${v < 0 ? 'neg' : ''}" style="height:${Math.abs(v) / mx * 100}%"></i><small>${esc(h.label.replace(/Campaign week /, 'W').slice(0, 3))}</small></div>`; }).join('')}</div><p class="muted small">Monthly equivalent (campaign weeks scaled to a month).</p>` : ''}
    <div class="tr-go"><button class="btn small" data-rs="topup">💰 Put MVR 100,000 of savings in</button><button class="btn small" data-rs="draw" ${r.cash < 150000 ? 'disabled' : ''}>💵 Pay yourself MVR 100,000</button></div>`;
  }
  function menuTab() {
    const r = R(), last = r.hist[r.hist.length - 1];
    return `<p class="small">Set your prices (before 10% service charge and 8% GST). Higher prices earn more per plate but bring fewer customers; a food cost above 35% of the price eats your profit.</p>
      <table class="ex-t rs-menu"><thead><tr><th>On</th><th>Dish</th><th>Price</th><th>Food cost</th><th>Margin</th><th>Sold</th></tr></thead><tbody>${RS.menu.map(x => { const m = r.menu.find(y => y.id === x.id), fc = x.cost / m.price;
        return `<tr><td><input type="checkbox" data-mon="${x.id}" ${m.on ? 'checked' : ''}></td><td>${x.name}<small class="muted"> · usual ${x.price}</small></td><td><button class="btn small ghost" data-mp="${x.id}|-5">−</button> <b>${m.price}</b> <button class="btn small ghost" data-mp="${x.id}|5">+</button></td><td class="${fc > .38 ? 'bad' : fc < .3 ? 'good' : ''}">${x.cost} (${Math.round(fc * 100)}%)</td><td>${m.price - x.cost}</td><td>${last && last.sold[x.id] !== undefined ? last.sold[x.id].toLocaleString('en') : '—'}</td></tr>`; }).join('')}</tbody></table>
      <p class="muted small">A customer's bill: price + 10% service charge (for staff) + 8% GST on both (paid to MIRA). E.g. MVR 85 mas riha → 85 + 8.50 + 7.48 = <b>MVR 100.98</b>.</p>`;
  }
  function staffTab() {
    const r = R(), cap = (k) => r.staff.reduce((t, s) => t + (RS.roles[s.role][k] || 0), 0);
    return `<div class="mg-rep">${kpi('Kitchen can cook', cap('cook') + ' meals/day')}${kpi('Floor can serve', cap('serve') + ' guests/day')}${kpi('Seats allow', Math.round(loc().seats * 2.8) + ' guests/day')}${kpi('Staff mood', fmt(r.mood) + '/100')}</div>
      <table class="ex-t"><thead><tr><th>Role</th><th>Who</th><th>Monthly cost</th><th></th></tr></thead><tbody>${r.staff.map((s, i) => { const c = staffCost(s);
        return `<tr><td>${RS.roles[s.role].name}</td><td>${s.foreign ? '🌏 Foreign worker' : '🇲🇻 Maldivian'}</td><td>${mvr(c.wage + c.extra + c.pension)}<small class="muted"> · wage ${mvr(c.wage)}${s.foreign ? ` + housing, meals, permit, quota, ticket ${mvr(c.extra)}` : ` + pension 7% ${mvr(c.pension)}`}</small></td><td><button class="btn small ghost" data-fire="${i}">Let go</button></td></tr>`; }).join('')}</tbody></table>
      <h4>Hire</h4><div class="rs-hire">${Object.entries(RS.roles).map(([k, x]) => `<div><b>${x.name}</b><button class="btn small" data-hire="${k}|0">🇲🇻 ${mvr(x.local)}</button><button class="btn small" data-hire="${k}|1">🌏 ${mvr(x.foreign)} + ${mvr(RS.foreignExtra.housing + RS.foreignExtra.permit + RS.foreignExtra.quota + RS.foreignExtra.ticket)}</button></div>`).join('')}</div>
      <p class="muted small">📘 Minimum wage for small businesses: MVR 4,500 a month. Maldivian staff: the employer adds 7% to the pension scheme. Foreign staff: work permit MVR 350/month and quota fee MVR 2,000/year to the government, plus accommodation, meals and a yearly ticket home (game estimate MVR 3,517/month together). The 10% service charge is shared among staff. ${ownerBusy() ? '<b>You are busy with politics — without a manager, quality slips and fewer customers come.</b>' : ''}</p>`;
  }
  function pl() {
    const h = R().hist[R().hist.length - 1];
    if (!h) return '<p>No trading period has closed yet.</p>';
    const row = (l, v, b) => `<tr><td>${b ? '<b>' + l + '</b>' : l}</td><td>${b ? '<b>' + mvr(v) + '</b>' : mvr(v)}</td></tr>`;
    return `<h4>${esc(h.label)} — income statement</h4><table class="ex-t"><tbody>
      ${row('Sales (food & drinks)', h.sales, 1)}
      <tr><td class="muted">Collected for others: service charge → staff ${mvr(h.service)} · GST 8% → MIRA ${mvr(h.gst)}</td><td></td></tr>
      ${row('− Food & drink ingredients (incl. 4% waste)', -h.food)}${row('= Gross profit', h.sales - h.food, 1)}
      ${row('− Salaries', -h.wages)}${row('− Pension (7% for Maldivian staff)', -h.pension)}${row('− Foreign staff: housing, meals, permit, quota, ticket', -h.foreignX)}
      ${row(`− Rent`, -h.rent)}${row(`− Electricity (${h.kwh.toLocaleString('en')} kWh, STELCO business rates)`, -h.elec)}${row('− Water', -h.water)}${row('− Cooking gas (LPG)', -h.gas)}
      ${row('− Marketing', -h.mkt)}${row('− Card machine fees (1.5%)', -h.cardFees)}${h.delivFees ? row('− Delivery app commission (20%)', -h.delivFees) : ''}${row('− Repairs, cleaning supplies, packaging, accounting, insurance, licence renewals', -h.upkeep)}${h.interest ? row('− Loan interest', -h.interest) : ''}
      ${row('= Profit before tax', h.profit, 1)}${h.tax ? row('− Income tax (15% above MVR 500,000 a year)', -h.tax) : ''}
      ${h.principal ? `<tr><td class="muted">Loan principal repaid (cash out, not a cost): ${mvr(h.principal)}</td><td></td></tr>` : ''}
      ${row('Cash at the end', h.cash, 1)}</tbody></table>
      <p class="muted small">📘 GST and service charge are added to the bill but are not your money: GST goes to MIRA, service charge to staff. Loan repayments reduce cash, but only the interest is a cost.</p>`;
  }
  function runTab() {
    const r = R();
    return `<div class="tr-opts">
      <div><b>Marketing</b>${[[0, 'None'], [3000, 'Social media posts & boosts — MVR 3,000/month'], [10000, 'Campaign: influencers, flyers, offers — MVR 10,000/month']].map(([v, l]) => `<label><input type="radio" name="rmk" value="${v}" ${r.marketing === v ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <div><b>Delivery apps</b><label><input type="checkbox" id="rs-del" ${r.delivery ? 'checked' : ''}> Join food-delivery apps: about +25% orders, 20% commission on those sales</label>
        <b style="margin-top:8px">Fixed monthly costs</b><small>Rent ${mvr(loc().rent + (loc().extra || 0))} · water ~MVR 3,500 · gas ~MVR 4,200 · electricity by STELCO business bands (MVR 3.30–4.35/kWh)</small></div></div>
      <p class="muted small">Electricity bands (business, per kWh): first 100 units 3.30 · next 200 3.35 · next 200 3.65 · next 100 4.00 · above 600 units 4.35.</p>`;
  }
  function wire(m) {
    const r = R();
    m.querySelectorAll('[data-mp]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.mp.split('|'), x = r.menu.find(y => y.id === id); x.price = Math.max(5, x.price + +d); save(); open(); });
    m.querySelectorAll('[data-mon]').forEach(b => b.onchange = () => { r.menu.find(y => y.id === b.dataset.mon).on = b.checked; save(); });
    m.querySelectorAll('[data-hire]').forEach(b => b.onclick = () => { const [role, f] = b.dataset.hire.split('|'); if (r.staff.length >= 16) return toast('Kitchen and floor are full.', 'bad'); r.staff.push({ role, foreign: f === '1' }); if (f === '1') { r.cash -= 2000; toast('Quota fee MVR 2,000 paid; work permit applied for.', ''); } r.mood = clamp(r.mood + 1); save(); open(); });
    m.querySelectorAll('[data-fire]').forEach(b => b.onclick = () => { const s = r.staff.splice(+b.dataset.fire, 1)[0]; const pay = staffCost(s).wage; r.cash -= pay; r.mood = clamp(r.mood - 4); toast(`One month's pay (${mvr(pay)}) given as notice pay.`, ''); save(); open(); });
    m.querySelectorAll('input[name=rmk]').forEach(x => x.onchange = () => { r.marketing = +x.value; save(); });
    const d = $('#rs-del', m); if (d) d.onchange = () => { r.delivery = d.checked; save(); };
    m.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => {
      if (b.dataset.rs === 'topup') { r.cash += 100000; r.savings = (r.savings || 0) - 100000; toast('MVR 100,000 of your savings put into the business.', ''); }
      else { r.cash -= 100000; r.savings = (r.savings || 0) + 100000; toast('You paid yourself MVR 100,000 (owner\'s drawings).', 'good'); }
      save(); open();
    });
  }
  // action-bar button: glows with a NEW badge until a restaurant is opened; one-time hint
  function btn() {
    if (!on()) return '';
    const r = S.rest, fresh = !r;
    if (fresh && !S.restHint) { S.restHint = true; setTimeout(() => toast('🍽️ New: you can open your own restaurant in the Maldives — tap the glowing 🍽️ Restaurant button.', 'good'), 1500); }
    return `<button class="cvb ${fresh ? 'rs-new' : ''}" data-act="restaurant" title="Your private restaurant business"><span>🍽️</span>Restaurant<small>${!r ? 'open one' : r.sold ? 'sold' : mvr(r.cash)}</small></button>`;
  }
  return { open, tick, week, onTakeOffice, on, mvr, btn };
})();
