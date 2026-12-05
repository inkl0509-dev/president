/* ============================================================
   CAMPAIGN MONEY, TRAVEL, ENFORCEMENT AND A DIFFERENT STORY EACH TIME
   • Real-world sized money: the Maldives campaign is counted in
     thousands of dollars, not tens of millions (CAMP_K).
   • Every action is broken into real expense lines (venue, sound,
     posters, airtime…) and weekly staff & office costs.
   • Travelling to another region: fixed ticket prices per route
     (the same every time), hotel nights and meals for every person
     who comes. The campaign pays for everyone it takes — unless
     volunteers pay their own way. If a businessman pays the tickets,
     that is an in-kind donation that must be declared.
   • After the vote the election body investigates and ENFORCES:
     fines, forfeiting illegal money to the state, prosecuting the
     treasurer, and in serious cases a court petition to annul the
     result.
   • Each campaign gets its own hot issue, rival strategy,
     battleground region and surprise twist; events are not repeated
     from earlier campaigns.
   Fares, prices and penalties are game estimates.
   ============================================================ */

const CAMP_K = { mv: .1 };    // campaign money scale (game base units → real dollars)
const CampMoney = (() => {
  const K = () => CAMP_K[(typeof COUNTRY !== 'undefined' && COUNTRY && COUNTRY.id) || ''] || 1;
  const usd = base => base * K() * 1e6;
  const toBase = dollars => dollars / (K() * 1e6);
  const f$ = d => d >= 1e6 ? '$' + (d / 1e6).toFixed(d >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : d >= 100000 ? '$' + Math.round(d / 1000) + 'k' : '$' + Math.round(d).toLocaleString('en');
  return { K, usd, toBase, fmt: base => f$(usd(base)), $: f$ };
})();

/* ---------------- expenses ---------------- */
const ITEMS = {
  rally: [['Events', 'Venue & stage', 30], ['Events', 'Sound, lights & screens', 15], ['Events', 'Security', 10], ['Materials', 'Banners, flags & posters', 15], ['Travel', 'Buses & boats for supporters', 20], ['Meals & per diem', 'Refreshments', 10]],
  door: [['Materials', 'Leaflets & stickers', 40], ['Meals & per diem', 'Volunteer meals & local transport', 45], ['Staff & office', 'Voter data & canvassing app', 15]],
  townhall: [['Events', 'Hall hire', 35], ['Media & ads', 'Livestream & AV', 35], ['Staff & office', 'Moderator & organisers', 30]],
  tv: [['Media & ads', 'Ad production', 20], ['Media & ads', 'TV airtime', 80]],
  attack: [['Media & ads', 'Research & production', 25], ['Media & ads', 'TV & online airtime', 75]],
  fund: [['Events', 'Fundraising dinner: venue & catering', 100]],
  weekly: [['Staff & office', 'Staff salaries', 60], ['Staff & office', 'Office rent & utilities', 15], ['Staff & office', 'Phones & internet', 10], ['Staff & office', 'Accountant & lawyer', 15]],
};
const Expenses = (() => {
  const L = () => (S.camp.exp = S.camp.exp || []);
  function add(cat, item, dollars, note) { L().push({ w: S.camp.week, cat, item, usd: Math.round(dollars), note }); }
  function itemize(kind, base, where) {
    const tot = CampMoney.usd(base);
    (ITEMS[kind] || []).forEach(([cat, item, pct]) => add(cat, item + (where ? ` — ${where}` : ''), tot * pct / 100));
  }
  function weekly() {
    const base = .6; S.camp.funds -= base; RealCamp.spend(base); itemize('weekly', base, `week ${S.camp.week}`);
    return base;
  }
  function panel() {
    const c = S.camp, rows = L(), lim = RealCamp.rules().limit, byCat = {};
    rows.forEach(r => byCat[r.cat] = (byCat[r.cat] || 0) + r.usd);
    const total = rows.reduce((t, r) => t + r.usd, 0), kind = (c.kindDeclared || 0) + (c.kindHidden || 0);
    const m = modal(`<div class="m-icon">🧾</div><h2>Campaign expenses</h2>
      <div class="mg-rep"><div><span>Raised</span><b>${CampMoney.fmt(c.raised || 0)}</b></div><div><span>Spent (declared)</span><b class="${(c.spent || 0) > lim ? 'bad' : ''}">${CampMoney.fmt(c.spent || 0)}</b><small>limit ${CampMoney.fmt(lim)}</small></div><div><span>Cash left</span><b>${CampMoney.fmt(c.funds)}</b></div></div>
      <table class="ex-t"><thead><tr><th>Category</th><th>Amount</th></tr></thead><tbody>${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${k}</td><td>${CampMoney.$(v)}</td></tr>`).join('')}<tr><td><b>Total itemised</b></td><td><b>${CampMoney.$(total)}</b></td></tr></tbody></table>
      ${kind ? `<p class="small">🤝 In-kind support (paid by others for you): declared ${CampMoney.$(c.kindDeclared || 0)}${c.kindHidden ? ` · <b class="bad">not declared ${CampMoney.$(c.kindHidden)}</b>` : ''}</p>` : ''}
      <h4>Latest receipts</h4><div class="ex-list">${rows.slice(-14).reverse().map(r => `<div><span>W${r.w}</span><span>${esc(r.item)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span><b>${CampMoney.$(r.usd)}</b></div>`).join('') || '<p class="muted">No spending yet.</p>'}</div>
      <p class="muted small">📘 Every expense must be recorded and declared to the ${esc(RealCamp.rules().body)}. Costs that volunteers or journalists pay for <i>themselves</i> are not campaign spending. Anything someone else pays <i>for</i> the campaign (tickets, venues, printing) is an <b>in-kind donation</b>: it counts towards the spending limit and must be declared. Prices are game estimates.</p>
      <button class="btn primary big" id="m-ok">Close</button>`, 'wide');
    $('#m-ok', m).onclick = closeModal;
  }
  return { add, itemize, weekly, panel };
})();

/* ---------------- travel ---------------- */
// one-way fare per person in US$ from the capital (Maldives: typical domestic flight fares); fixed — the same every trip
const FARE_MV = { north: 160, coast: 110, farm: 140, high: 190, fuva: 175 };
const FARE_BASE = { veloria: 110, us: 220, uk: 120, de: 130, fr: 120, jp: 150, in: 70, br: 130, tr: 60, kz: 80, uz: 60 };
const Trip = (() => {
  const mv = () => COUNTRY.id === 'mv';
  const cap = () => (REGIONS.find(r => r.id === 'capital') || REGIONS[0]).id;
  function fare(a, b) {
    if (a === b) return 0;
    if (mv()) { const f = id => id === cap() ? 0 : (FARE_MV[id] || 150); return a === cap() || b === cap() ? f(a) + f(b) : f(a) + f(b); }   // non-capital to non-capital connects via Malé
    const ia = REGIONS.findIndex(r => r.id === a), ib = REGIONS.findIndex(r => r.id === b);
    return Math.round((FARE_BASE[COUNTRY.id] || 110) * (.8 + .25 * Math.abs(ia - ib)));
  }
  const near = id => mv() && ['coast', 'north'].includes(id) || false;
  const HOTEL = () => mv() ? 85 : Math.round((FARE_BASE[COUNTRY.id] || 110) * .9), DIEM = () => mv() ? 35 : 45;
  const TEAMS = [[4, 'Small: you + 3 aides', .85], [12, 'Core team (12)', 1], [25, 'Full team (25): security, media, stage crew', 1.15]];
  function quote(o) {
    const from = S.camp.at || cap(), to = o.to, people = TEAMS[o.team][0];
    const paid = o.pay === 'vol' ? Math.min(people, Math.max(3, Math.round(people * .4))) : people;
    let transport = 0, tlabel = '';
    if (o.mode === 'flight') { transport = fare(from, to) * paid; tlabel = `Flight tickets: ${paid} × ${CampMoney.$(fare(from, to))}`; }
    if (o.mode === 'charter') { transport = mv() ? 9000 + (fare(from, to) > 200 ? 4000 : 0) : (FARE_BASE[COUNTRY.id] || 110) * 140; tlabel = mv() ? 'Charter plane (up to 30 seats)' : 'Charter jet (up to 30 seats)'; }
    if (o.mode === 'boat') { transport = 1800; tlabel = 'Speedboat charter (up to 25)'; }
    if (o.mode === 'bus') { transport = 900 + 15 * people; tlabel = `Campaign bus convoy (${people} people)`; }
    const hotel = HOTEL() * paid, diem = DIEM() * paid * 2;
    const total = transport + hotel + diem;
    const fx = TEAMS[o.team][2] * (o.pay === 'vol' ? .93 : 1) * (o.mode === 'bus' ? .9 : 1) * (o.press ? 1.05 : 1);
    return { from, to, people, paid, transport, tlabel, hotel, diem, total, fx };
  }
  // returns { fx } or null if cancelled
  function plan(to) {
    const c = S.camp;
    if (!c.at) c.at = cap();
    if (to === c.at) return Promise.resolve({ fx: 1 });
    const modes = [['flight', `✈️ Scheduled flight`], ['charter', mv() ? '🛩️ Charter plane' : '🛩️ Charter jet']];
    if (near(to) && near(c.at) || (mv() && (near(to) && c.at === cap() || near(c.at) && to === cap()))) modes.push(['boat', '🚤 Speedboat']);
    if (!mv()) modes.push(['bus', '🚌 Bus convoy (slower, tired team)']);
    const o = { to, mode: 'flight', team: 1, pay: 'camp', press: false };
    return new Promise(res => {
      const draw = () => {
        const q = quote(o), kind = o.pay === 'donor';
        const m = modal(`<div class="m-icon">🧳</div><h2>Trip: ${esc(reg(c.at).short)} → ${esc(reg(to).short)}</h2>
          <p class="m-body">You are in <b>${esc(reg(c.at).name)}</b>. To campaign in ${esc(reg(to).name)} your team must travel. Ticket prices on this route are fixed: <b>${CampMoney.$(fare(c.at, to))}</b> per person one way.</p>
          <div class="tr-opts">
            <div><b>Transport</b>${modes.map(([k, l]) => `<label><input type="radio" name="tm" value="${k}" ${o.mode === k ? 'checked' : ''}> ${l}</label>`).join('')}</div>
            <div><b>Who travels</b>${TEAMS.map(([n, l], i) => `<label><input type="radio" name="tt" value="${i}" ${o.team === i ? 'checked' : ''}> ${l}</label>`).join('')}
              <label><input type="checkbox" id="tr-press" ${o.press ? 'checked' : ''}> 📰 Invite the press pool (journalists pay their own seats)</label></div>
            <div><b>Who pays</b>
              <label><input type="radio" name="tp" value="camp" ${o.pay === 'camp' ? 'checked' : ''}> Campaign pays for everyone</label>
              <label><input type="radio" name="tp" value="vol" ${o.pay === 'vol' ? 'checked' : ''}> Campaign pays staff only; volunteers pay their own way (fewer come)</label>
              <label><input type="radio" name="tp" value="donor" ${o.pay === 'donor' ? 'checked' : ''}> A supporter's company pays everything</label></div>
          </div>
          <table class="ex-t"><tbody><tr><td>${q.tlabel}</td><td>${CampMoney.$(q.transport)}</td></tr><tr><td>Hotel: ${q.paid} × ${CampMoney.$(HOTEL())} (1 night)</td><td>${CampMoney.$(q.hotel)}</td></tr><tr><td>Meals & per diem: ${q.paid} × ${CampMoney.$(DIEM())} × 2 days</td><td>${CampMoney.$(q.diem)}</td></tr>
            <tr><td><b>Trip total${o.pay === 'vol' ? ` (${q.people - q.paid} volunteers pay their own)` : ''}</b></td><td><b>${CampMoney.$(q.total)}</b></td></tr></tbody></table>
          <p class="small">Effect on this event: <b>${q.fx >= 1 ? '+' : ''}${Math.round((q.fx - 1) * 100)}%</b> (bigger teams organise bigger events).</p>
          ${kind ? `<p class="small warn">⚠️ When someone else pays for your campaign, it is an <b>in-kind donation</b> of ${CampMoney.$(q.total)}. It still counts towards your spending limit and must be declared.</p>` : ''}
          <div class="tr-go">${kind ? `<button class="btn" id="tr-hide">Accept quietly (don't declare)</button><button class="btn primary" id="tr-decl">Accept and declare it</button>` : `<button class="btn primary" id="tr-ok">Travel — ${CampMoney.$(q.total)}</button>`}<button class="btn ghost" id="tr-x">Cancel</button></div>`, 'wide');
        m.querySelectorAll('input[name=tm]').forEach(x => x.onchange = () => { o.mode = x.value; draw(); });
        m.querySelectorAll('input[name=tt]').forEach(x => x.onchange = () => { o.team = +x.value; draw(); });
        m.querySelectorAll('input[name=tp]').forEach(x => x.onchange = () => { o.pay = x.value; draw(); });
        $('#tr-press', m).onchange = e => { o.press = e.target.checked; draw(); };
        $('#tr-x', m).onclick = () => { closeModal(); res(null); };
        const go = how => {
          const base = CampMoney.toBase(q.total);
          if (how !== 'hidden' && how !== 'declared' && c.funds < base) return toast('Not enough campaign money for this trip.', 'bad');
          closeModal();
          // flights can be cancelled by bad weather: an extra hotel night
          let extra = 0;
          if (o.mode === 'flight' && Math.random() < (mv() ? .12 : .06)) { extra = HOTEL() * q.paid + DIEM() * q.paid; toast(`🌧️ ${mv() ? 'Monsoon weather' : 'Bad weather'} — flight delayed a day: extra hotel and meals ${CampMoney.$(extra)}`, 'bad'); }
          const tot = q.total + extra, tb = CampMoney.toBase(tot), note = `${reg(c.at).short} → ${reg(to).short}, ${q.people} people${how === 'hidden' ? ' — paid by a supporter, NOT declared' : how === 'declared' ? ' — paid by a supporter (declared in-kind)' : ''}`;
          if (how === 'hidden') { c.kindHidden = (c.kindHidden || 0) + tot; }
          else {
            if (how === 'declared') { c.kindDeclared = (c.kindDeclared || 0) + tot; RealCamp.raise(tb); c.funds += tb; }
            c.funds -= tb; RealCamp.spend(tb);
            Expenses.add('Travel', q.tlabel, q.transport, note); Expenses.add('Accommodation', `Hotel (${q.paid} people)`, q.hotel + (extra ? HOTEL() * q.paid : 0), note); Expenses.add('Meals & per diem', `Meals & per diem (${q.paid} people)`, q.diem + (extra ? DIEM() * q.paid : 0), note);
          }
          if (o.press) news(`Press travels with ${S.player.name} to ${reg(to).name}`);
          c.at = to; res({ fx: q.fx });
        };
        const b1 = $('#tr-ok', m), b2 = $('#tr-decl', m), b3 = $('#tr-hide', m);
        if (b1) b1.onclick = () => go('camp'); if (b2) b2.onclick = () => go('declared'); if (b3) b3.onclick = () => go('hidden');
      };
      draw();
    });
  }
  return { plan, fare };
})();

/* ---------------- a different campaign every time ---------------- */
const STORY_ISSUES = {
  mv: [['youth', '🏢 Housing in Malé'], ['farmers', '🎣 Fishers\' income'], ['workers', '🛎️ Resort jobs for Maldivians'], ['elderly', '🛒 Cost of living'], ['business', '💵 The dollar shortage'], ['youth', '🌊 Rising seas']],
  in: [['farmers', '🌾 Crop prices'], ['youth', '👷 Jobs for young people'], ['elderly', '🛒 Food prices'], ['business', '🏭 Manufacturing']],
  all: [['workers', '👷 Jobs and wages'], ['elderly', '🛒 Cost of living'], ['business', '💸 Taxes'], ['youth', '🎓 Education and housing'], ['farmers', '🌾 Rural neglect'], ['elderly', '🏥 Healthcare']],
};
const RIVAL_STYLES = [
  { id: 'attack', name: '🗡️ Attack-heavy', text: 'runs many negative ads', p: [.35, .25, .4] },
  { id: 'ground', name: '🚶 Ground game', text: 'holds rallies everywhere', p: [.75, .2, .05] },
  { id: 'populist', name: '🎁 Populist', text: 'makes big promises to voter groups', p: [.3, .62, .08] },
  { id: 'money', name: '💰 Big money', text: 'floods TV with ads', p: [.45, .3, .25], tv: true },
];
const Story = (() => {
  function setup(c) {
    const seen = S.campSeen = S.campSeen || { issues: [], styles: [] };
    const pool = (STORY_ISSUES[COUNTRY.id] || STORY_ISSUES.all).filter(x => !seen.issues.includes(x[1]));
    const issue = pick(pool.length ? pool : (STORY_ISSUES[COUNTRY.id] || STORY_ISSUES.all));
    const styles = RIVAL_STYLES.filter(s => !seen.styles.includes(s.id));
    const style = pick(styles.length ? styles : RIVAL_STYLES);
    const bg = pick(REGIONS.filter(r => r.id !== 'capital'));
    seen.issues.push(issue[1]); seen.styles.push(style.id);
    c.story = { g: issue[0], issue: issue[1], style: style.id, bg: bg.id, twist: 2 + Math.floor(Math.random() * Math.max(1, c.weeks - 3)) };
    c.rbP[bg.id] -= 1.5; c.rbO[bg.id] -= 1.5;    // a genuine toss-up region
    c.symP[issue[0]] -= 1; c.symO[issue[0]] -= 1;
    c.at = (REGIONS.find(r => r.id === 'capital') || REGIONS[0]).id;
  }
  const style = c => RIVAL_STYLES.find(s => s.id === (c.story || {}).style) || RIVAL_STYLES[1];
  function banner() {
    const c = S.camp; if (!c || !c.story) return '';
    const s = style(c), st = c.story;
    return `<div class="card story"><b>📌 This campaign</b>
      <span title="Town halls and promises to this group work 50% better">🔥 Hot issue: <b>${st.issue}</b> (${GROUPS[st.g].icon} ${GROUPS[st.g].name})</span>
      <span title="How your rival campaigns">Rival: <b>${s.name}</b> — ${s.text}</span>
      <span title="Rallies here count 30% more; your rival will fight hard here">🎯 Battleground: <b>${esc(reg(st.bg).name)}</b></span>
      <span>📍 You are in <b>${esc(reg(c.at || 'capital').short)}</b></span>
      <button class="btn small ghost" data-act="campExp">🧾 Expenses</button></div>`;
  }
  return { setup, style, banner };
})();

// extra campaign events — never repeated from an earlier campaign in this game
const CAMP_EVENTS_MORE = [
  { id: 'ce_union', icon: '🤝', title: 'A big union offers its endorsement', text: 'The largest trade union will endorse you — if you promise to oppose cuts to public sector jobs.', choices: [{ t: 'Accept the endorsement', fx: { p: { workers: 5, business: -3 } } }, { t: 'Thank them but make no promise', fx: { p: { workers: 1 } } }] },
  { id: 'ce_viral', icon: '📹', title: 'Your speech goes viral', text: 'A clip of you answering a student\'s question has millions of views.', choices: [{ t: 'Ride the wave: do a live Q&A online', fx: { p: { youth: 4 }, funds: -.3 } }, { t: 'Stay on message', fx: { p: { youth: 2 } } }] },
  { id: 'ce_gaffe', icon: '🙊', title: 'You misquote a key statistic', text: 'Fact-checkers say you overstated unemployment by half in yesterday\'s speech.', choices: [{ t: 'Correct it publicly', fx: { pAll: -.5 } }, { t: 'Ignore it', fx: { pAll: -1.5, p: { youth: -1 } } }] },
  { id: 'ce_rivalscandal', icon: '🗞️', title: 'A scandal hits your rival', text: 'Newspapers report your rival\'s company did not pay taxes for years.', choices: [{ t: 'Attack hard on it', fx: { oAll: -2, risk: { chance: .3, fx: { pAll: -1 }, news: 'Voters tire of mud-slinging' } } }, { t: 'Stay above it', fx: { oAll: -1, p: { elderly: 1 } } }] },
  { id: 'ce_storm', icon: '🌧️', title: 'Storm warning on rally day', text: 'Heavy weather is forecast for your big outdoor rally.', choices: [{ t: 'Move it indoors (extra cost)', fx: { funds: -.4, pAll: .5 } }, { t: 'Cancel and help with storm preparations', fx: { p: { elderly: 2, farmers: 2 } } }, { t: 'Go ahead anyway', fx: { risk: { chance: .5, fx: { pAll: -1 }, news: 'Rally washed out — small crowd' } } }] },
  { id: 'ce_celebrity', icon: '🌟', title: 'A famous singer wants to perform at your rally', text: 'It will draw huge crowds — but her fee is high.', choices: [{ t: 'Book her', fx: { funds: -1, p: { youth: 4 } } }, { t: 'Politely decline', fx: {} }] },
  { id: 'ce_fakepoll', icon: '📊', title: 'A dodgy poll shows you far behind', text: 'An unknown website publishes a poll with you 15 points behind.', choices: [{ t: 'Publish your own data and explain polling', fx: { pAll: .5, funds: -.2 } }, { t: 'Ignore it', fx: { pAll: -.5 } }] },
  { id: 'ce_debatechallenge', icon: '🎙️', title: 'Your rival challenges you to an extra debate on the economy', text: 'Refusing may look weak; accepting is risky.', choices: [{ t: 'Accept', fx: { risk: { chance: .45, fx: { p: { business: -2 } }, news: 'Rival wins the economy debate' }, p: { business: 2 } } }, { t: 'Refuse', fx: { pAll: -.5 } }] },
  { id: 'ce_misinfo', icon: '🤥', title: 'Fake news about you spreads on social media', text: 'A doctored photo claims you were at a party during a national tragedy.', choices: [{ t: 'Report it to the platforms and the election body', fx: { pAll: .3 } }, { t: 'Spread a counter-rumour about your rival', fx: { oAll: -1, risk: { chance: .5, fx: { pAll: -2 }, news: 'Campaign caught spreading rumours' } } }] },
  { id: 'ce_volunteers', icon: '🙋', title: 'Thousands of new volunteers sign up', text: 'Your phone-banking and door-knocking capacity just doubled.', choices: [{ t: 'Send them door-to-door in the battleground', fx: { bg: 2 } }, { t: 'Use them to register young voters', fx: { p: { youth: 3 } } }] },
  { id: 'mv_ce_ferry', icon: '⛴️', title: 'A ferry breaks down with your team aboard', text: 'You are stranded on an island for a day.', only: 'mv', choices: [{ t: 'Campaign on the island where you are stuck', fx: { p: { farmers: 3 } } }, { t: 'Charter a speedboat to get back on schedule', fx: { funds: -.25 } }] },
  { id: 'mv_ce_council', icon: '🏝️', title: 'Island councillors want to join your campaign', text: 'Several island councils from the south offer their support — and want harbour promises.', only: 'mv', choices: [{ t: 'Welcome them and promise harbours', fx: { p: { farmers: 4 }, risk: { chance: .25, fx: { p: { business: -2 } }, news: 'Critics ask how the harbours will be paid for' } } }, { t: 'Welcome them, no promises', fx: { p: { farmers: 2 } } }] },
  { id: 'mv_ce_resort', icon: '🛎️', title: 'Resort workers invite you to their staff island', text: 'They want to hear your plan on service charges and local hiring.', only: 'mv', choices: [{ t: 'Go and listen', fx: { p: { workers: 4 }, funds: -.15 } }, { t: 'Send a video message', fx: { p: { workers: 1 } } }] },
  { id: 'mv_ce_udha', icon: '🌊', title: 'Swell waves flood an island you planned to visit', text: 'Homes are flooded the night before your visit.', only: 'mv', choices: [{ t: 'Turn the rally into a relief visit', fx: { p: { farmers: 3, elderly: 2 } } }, { t: 'Postpone the visit', fx: {} }] },
];
const STORY_TWISTS = [
  { id: 'tw_debate_leak', icon: '🎧', title: 'Twist: a leaked recording', text: 'An audio clip appears of one of your senior staff mocking voters from the islands/countryside.', choices: [{ t: 'Fire the staffer and apologise', fx: { pAll: -.5, p: { farmers: 1 } } }, { t: 'Call it fake', fx: { risk: { chance: .55, fx: { pAll: -2.5 }, news: 'Experts confirm the recording is genuine' } } }] },
  { id: 'tw_economy', icon: '📉', title: 'Twist: prices jump overnight', text: 'Fuel and food prices rise sharply in the middle of the campaign.', choices: [{ t: 'Promise targeted help for poor families', fx: { p: { workers: 3, elderly: 3, business: -2 } } }, { t: 'Promise to cut taxes on fuel', fx: { p: { business: 2, workers: 2 }, risk: { chance: .4, fx: { p: { youth: -2 } }, news: 'Economists call the fuel promise unaffordable' } } }] },
  { id: 'tw_defector', icon: '🔀', title: 'Twist: a rival heavyweight wants to switch sides', text: 'A well-known figure from your rival\'s party offers to join you publicly.', choices: [{ t: 'Welcome them on stage', fx: { oAll: -1.5, p: { elderly: 1 }, risk: { chance: .3, fx: { p: { youth: -2 } }, news: 'Your supporters question the defector\'s past' } } }, { t: 'Decline', fx: { p: { youth: 1 } } }] },
  { id: 'tw_endorse', icon: '📰', title: 'Twist: the biggest newspaper endorses a candidate', text: 'The editorial board will decide this week. Their editor asks for an interview.', choices: [{ t: 'Give a long, frank interview', fx: { risk: { chance: .4, fx: { oAll: 1.5 }, news: 'Newspaper endorses your rival' }, pAll: 1 } }, { t: 'Refuse — the press should not pick winners', fx: { oAll: .5 } }] },
];
const CampEvents = (() => {
  function pickEvent(c) {
    const seen = S.campSeen = S.campSeen || { issues: [], styles: [] }; seen.ev = seen.ev || [];
    if (c.story && c.week === c.story.twist && !c.twistDone) { c.twistDone = 1; const t = STORY_TWISTS.filter(x => !seen.ev.includes(x.id)); const ev = pick(t.length ? t : STORY_TWISTS); seen.ev.push(ev.id); return ev; }
    const all = [...CAMP_EVENTS, ...CAMP_EVENTS_MORE.filter(e => !e.only || e.only === COUNTRY.id)];
    let pool = all.filter(e => !c.usedEvents.includes(e.id) && !seen.ev.includes(e.id));
    if (!pool.length) pool = all.filter(e => !c.usedEvents.includes(e.id));
    if (!pool.length) return null;
    const ev = pick(pool); c.usedEvents.push(ev.id); seen.ev.push(ev.id); return ev;
  }
  return { pickEvent };
})();

/* ---------------- after the vote: investigate and enforce ---------------- */
const CampLaw = (() => {
  async function enforce(won) {
    const c = S.camp, r = RealCamp.rules(), lim = r.limit, sp = c.spent || 0, ex = Math.max(0, sp - lim);
    const hiddenFound = c.kindHidden && Math.random() < .6, cashFound = c.illegal && Math.random() < .55;
    if (!ex && !hiddenFound && !cashFound) {
      if (sp) toast(`✅ The ${r.body} approved your campaign accounts: ${CampMoney.fmt(sp)} spent, within the ${CampMoney.fmt(lim)} limit.`, 'good');
      return null;
    }
    const sev = ex / lim + (hiddenFound ? .15 : 0) + (cashFound ? .3 : 0);
    const fine = 2 * ex + (hiddenFound ? 2 * CampMoney.toBase(c.kindHidden) : 0), forfeit = cashFound ? 15 : 0;
    const findings = [ex ? `Spent <b>${CampMoney.fmt(sp)}</b> — <b>${CampMoney.fmt(ex)}</b> (${Math.round(ex / lim * 100)}%) over the legal limit of ${CampMoney.fmt(lim)}.` : '',
      hiddenFound ? `Travel worth <b>${CampMoney.$(c.kindHidden)}</b> was paid by a supporter's company and <b>not declared</b>.` : '',
      cashFound ? `An undeclared cash donation of <b>${CampMoney.fmt(15)}</b>, far above the legal cap for one donor.` : ''].filter(Boolean);
    const orders = [`💸 Fine: <b>${CampMoney.fmt(fine)}</b> (twice the excess), paid by the party to the state treasury.`,
      forfeit ? `🏦 The illegal donation (${CampMoney.fmt(forfeit)}) is <b>forfeited to the state</b>.` : '',
      'Corrected accounts must be published within 30 days.',
      hiddenFound || cashFound || sev > .15 ? '👮 The campaign treasurer is charged with filing false accounts.' : '',
      sev > .3 ? '⚖️ The case is referred to the Prosecutor General.' : '',
      won && sev > .45 ? '🏛️ A candidate has petitioned the court to <b>annul the election result</b>.' : ''].filter(Boolean);
    const k = await choiceModal({ icon: '⚖️', title: `${r.body}: investigation report`, mode: 'camp',
      text: `<p><b>Findings</b></p><ul>${findings.map(f => `<li>${f}</li>`).join('')}</ul><p><b>Orders</b></p><ul>${orders.map(f => `<li>${f}</li>`).join('')}</ul><p>How do you respond?</p>`,
      choices: [{ t: 'Accept the findings, pay the fine and publish corrected accounts', note: 'trust falls a little · cooperation counts in court' },
        { t: 'Appeal to the court', note: '50%: fine halved · 50%: upheld with legal costs and more headlines' },
        { t: 'Blame the campaign treasurer', note: 'the treasurer is prosecuted · evidence may lead back to you' }] });
    let pc = 1, hit = 1.5, scandal = .3, coop = k === 0, msg;
    if (k === 1) { if (Math.random() < .5) { hit = .5; pc = 0; msg = 'The court halved the fine.'; } else { hit = 3; pc = 2; scandal = .6; msg = 'The court upheld the fine and added legal costs.'; } }
    if (k === 2) { if (Math.random() < .5) { hit = 4; pc = 2; scandal = 1.2; msg = 'The treasurer testified that you approved the spending.'; } else { msg = 'The treasurer was convicted; you were not charged.'; } }
    // fines and forfeited money go to the state budget
    if (typeof S.scale !== 'undefined' && S.scale) S.debt -= (CampMoney.usd(fine * (k === 1 && hit === .5 ? .5 : 1) + forfeit) / 1e6) / (S.scale * 1000);
    GK.forEach(g => { c.symP[g] -= hit; if (S.ga && S.ga[g] !== undefined && S.elec.re) S.ga[g] = clamp(S.ga[g] - hit); });
    S.pcPenalty = (S.pcPenalty || 0) + pc; S.scandalRisk = (S.scandalRisk || 0) + scandal;
    news(`${r.body} fines ${partyById(S.player.party).name} campaign ${CampMoney.fmt(fine)}${msg ? ' — ' + msg : ''}`);
    if (won && sev > .45) {
      const chance = Math.min(.6, .25 + (sev - .45)) * (coop ? .6 : 1);
      const annul = Math.random() < chance;
      await choiceModal({ icon: '🏛️', title: annul ? 'The court annuls the election result' : 'The court rejects the annulment petition', mode: 'camp',
        text: annul ? `<p>The judges ruled that illegal spending was large enough to have affected a fair contest. The result is annulled and you cannot take office.</p><p class="lesson">📘 Spending limits keep elections fair between rich and poor candidates. Courts can and do overturn elections when the rules are broken badly.</p>` : `<p>The judges found serious violations but ruled they did not change the outcome. You keep the result — with a damaged reputation.</p>`,
        choices: [{ t: 'Continue', note: '' }] });
      if (annul) return 'annulled';
    }
    if (msg) setTimeout(() => toast('⚖️ ' + msg, k === 0 || (k === 1 && hit === .5) ? '' : 'bad'), 400);
    return 'fined';
  }
  return { enforce };
})();
