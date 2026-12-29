// node test/screens.mjs [laptop] [phone] [name of a screen ...]   Every screen at two laptop sizes and five phone sizes, in a story and in Explore: title, heroes, cities, each page of the menu,
// and the picture during play on foot, with a job, in a talk, at the wheel, in a fight, with the camera. Phones have a notch on both sides and a home bar.
// Looks for words and buttons that stick out, are cut or lie under the notch, letters under 12 px, thumb buttons under 44 px, buttons that something covers, words on words.
// Pictures: shots/sc_<screen>_<width>.jpg, none with PICS=0. LAND=hanlu HERO=isobar for another city
import { open, serve, port, kind, loud } from './browser.mjs';
import fs from 'node:fs';
const E = process.env, want = process.argv.slice(2), some = want.filter(w => !/^(laptop|phone)$/.test(w)), on = k => !want.some(w => /^(laptop|phone)$/.test(w)) || want.includes(k);
// width, height, notch at the sides, home bar
const SIZES = { laptop: [[1280, 720], [1440, 900]], phone: [[667, 375], [740, 360, 28], [844, 390, 47, 21], [915, 412, 30], [932, 430, 59, 21]] };

// how each screen is reached. Runs in the page
const go = async k => {
  const G = window.__game, wait = ms => new Promise(r => setTimeout(r, ms)), at = [...(G.here.test)], play = async () => {
    if (G.mode !== 'play') G.setMode('play'); if (G.over || G.talk) G.cut(); if (G.wheel.on) G.wheel.drop(); G.quests.stop(); G.combat.clear(); G.world.next = 1e9; G.S.locked = false; G.place(at, 0); await wait(250); };
  const [name, n] = k.split('.'), PAGES = ['map', 'jobs', 'skills', 'suits', 'settings', 'controls', 'hints', 'cheats'], i = PAGES.indexOf(name), roam = n === 'explore';
  if (!!G.roam !== roam) { await play(); G.set.play = roam ? 'explore' : 'story'; await G.begin(false); await wait(300); }
  if (i >= 0) { await play(); G.ui.tab = i; G.setMode('pause'); return wait(700); }
  if (name === 'title') { await G.toTitle(); return wait(2600); }
  if (name === 'hero' || name === 'city') { G.ui.choose('title'); if (name === 'city') G.ui.pick.page(1); return wait(1300); }
  await play(); const { S } = G, job = G.quests.jobs[1] ?? G.quests.jobs[0];
  if (name === 'job') { G.quests.start(job.id); await wait(100); G.cut(); G.talk = false; S.locked = false; G.ui.toast('Something new is on the map of the city', 'Map'); return wait(1500); }
  if (name === 'film') { G.quests.start(job.id); return wait(1500); }
  if (name === 'talk') { G.ui.say('The Lampkeeper', 'Somebody has to go up there tonight, and I would rather it were somebody who can fall without minding.', 9); return wait(500); }
  if (name === 'car') { const c = G.traffic.put('sedan', at[0], at[2], 0, 1, { v: 0, v0: .01 }); G.wheel.enter(['car', c]); return wait(900); }
  if (name === 'fight') { for (const [x, z] of [[2, 3], [-3, 2], [0, -4]]) G.combat.spawn('pie', at[0] + x, at[2] + z, at[1] + 2, { aware: true }); G.combat.hp = 40; return wait(1400); }
  if (name === 'photo') { G.setMode('photo'); return wait(900); }
  return wait(600); };

// what is wrong with the picture that is there now. Runs in the page
const look = ([touch, side, bar]) => {
  const W = innerWidth, H = innerHeight, { min, max, round } = Math, out = [], words = [], keys = [], ui = document.getElementById('ui'), say = (e, t = e.textContent) => (t.trim().replace(/\s+/g, ' ') || e.getAttribute('aria-label') || e.dataset.a || e.id || e.className || e.tagName).toString().slice(0, 34);
  // how much of it can be seen: every box around it that cuts or fades. null: nothing
  const seen = e => {
    let r = [0, 0, W, H], fade = 1, roll = false;
    for (let q = e; q && q !== document.documentElement; q = q.parentElement) {
      const s = getComputedStyle(q); fade *= +s.opacity; if (s.display === 'none' || s.visibility === 'hidden' || fade < .08) return null;
      if (q !== e && q !== document.body && /auto|scroll|hidden|clip/.test(s.overflowX + s.overflowY)) { const b = q.getBoundingClientRect(); r = [max(r[0], b.left), max(r[1], b.top), min(r[2], b.right), min(r[3], b.bottom)]; roll ||= /auto|scroll/.test(s.overflowX + s.overflowY); } }
    return { r, roll }; };
  const box = l => l.reduce((a, b) => [min(a[0], b.left), min(a[1], b.top), max(a[2], b.right), max(a[3], b.bottom)], [1e9, 1e9, -1e9, -1e9]), cut = (a, b) => [max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])], big = a => a[2] - a[0] > 1 && a[3] - a[1] > 1;
  const t = document.createTreeWalker(ui, NodeFilter.SHOW_TEXT);
  while (t.nextNode()) {
    const e = t.currentNode.parentElement; if (!t.currentNode.data.trim() || e.closest('.mk,#aim,#load,svg')) continue; // signs in the city may be anywhere
    const v = seen(e); if (!v) continue; const g = document.createRange(); g.selectNodeContents(t.currentNode); const b = box([...g.getClientRects()]), c = cut(b, v.r), n = say(e, t.currentNode.data); if (!big(b)) continue;
    if (!big(c)) { if (!v.roll) out.push(`cannot be seen: "${n}"`); continue; }
    if (!v.roll && (b[0] < -1 || b[1] < -1 || b[2] > W + 1 || b[3] > H + 1)) out.push(`sticks out: "${n}"`); else if (b[0] < v.r[0] - 2 || b[2] > v.r[2] + 2) out.push(`is cut: "${n}"`);
    const s = getComputedStyle(e), wide = e.getBoundingClientRect().width, px = parseFloat(s.fontSize) * (e.offsetWidth && Math.abs(wide - e.offsetWidth) > .6 /* that one is rounded */ ? wide / e.offsetWidth : 1); if (px < 11.9) out.push(`letters of ${px.toFixed(1)} px: "${n}"`);
    if (side && (c[0] < side - 11 || c[2] > W - side + 11)) out.push(`under the notch: "${n}"`); if (bar && !v.roll && c[3] > H - 6) out.push(`on the home bar: "${n}"`);
    // line by line, and no higher than a line is: the box around large capitals reaches far beyond them
    for (const r of g.getClientRects()) { const d = max(0, (r.height - (parseFloat(s.lineHeight) || r.height)) / 2), l = cut([r.left, r.top + d, r.right, r.bottom - d], v.r); if (big(l)) words.push([e, l, n]); } }
  for (const e of ui.querySelectorAll('button,a,input,[data-f],[data-t]')) {
    if (e.classList.contains('off') || e.disabled) continue; const v = seen(e); if (!v) continue; const b = box([e.getBoundingClientRect()]), c = cut(b, v.r), w = b[2] - b[0], h = b[3] - b[1], n = say(e); if (!big(b) || !big(c)) continue;
    if (!v.roll && (b[0] < -1 || b[1] < -1 || b[2] > W + 1 || b[3] > H + 1)) out.push(`sticks out: button "${n}"`);
    if (v.roll && (c[2] - c[0] < w * .5 || c[3] - c[1] < h * .5)) continue; // half out of a page that can be rolled
    if (touch && min(w, h) < 43.5 && e.tagName !== 'INPUT') out.push(`a thumb needs 44 px: "${n}" has ${round(w)} x ${round(h)}`);
    const o = document.elementFromPoint((c[0] + c[2]) / 2, (c[1] + c[3]) / 2); if (o && o !== e && !e.contains(o) && !o.contains(e)) out.push(`"${n}" lies under "${say(o)}"`);
    keys.push([e, c, n]); }
  const over = (l, m, d, f) => l.forEach(([a, p, s], i) => m.forEach(([b, q, t], j) => { if (l === m && j <= i || a === b || a.contains(b) || b.contains(a)) return; const c = cut(p, q); if (c[2] - c[0] > d && c[3] - c[1] > d) out.push(f(s, t)); }));
  over(words, words, 3, (a, b) => `words on words: "${a}" and "${b}"`); over(keys, keys, 5, (a, b) => `button on button: "${a}" and "${b}"`);
  return [...new Set(out)]; };

const PAGES = ['title', 'hero', 'city', 'foot', 'job', 'film', 'talk', 'car', 'fight', 'photo', 'map', 'jobs', 'skills', 'suits', 'settings', 'controls', 'hints', 'cheats', 'foot.explore', 'car.explore', 'map.explore', 'jobs.explore', 'suits.explore', 'title.explore'];
fs.mkdirSync('shots', { recursive: true }); const srv = await serve(port, '--dev'), b = await open(), all = new Map(); let bad = 0, n = 0;
for (const k of ['laptop', 'phone'].filter(on)) {
  const touch = k === 'phone', [[w, h]] = SIZES[k], cx = await b.newContext({ viewport: { width: w, height: h }, ...(touch && { hasTouch: true, deviceScaleFactor: 2, ...(kind !== 'firefox' && { isMobile: true }) }) }), p = await cx.newPage();
  p.on('pageerror', e => { bad++; console.log('BAD ', e.stack?.slice(0, 500) ?? e.message); }); p.on('console', m => { if (loud(m) && !/404/.test(m.text())) { bad++; console.log('BAD ', m.text().slice(0, 300)); } });
  await p.goto(`http://127.0.0.1:${port}/?test=1&ui${touch ? '&touch' : ''}${E.LAND ? '&land=' + E.LAND : ''}${E.HERO ? '&hero=' + E.HERO : ''}`); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  await p.evaluate(() => { const G = window.__game; const d = G.save.d; d.done = Object.fromEntries(G.quests.jobs.slice(0, 2).map(j => [j.id, 1])); d.pts = 3; d.lv = 6; });
  const cdp = kind === 'chrome' && await cx.newCDPSession(p);
  for (const s of PAGES.filter(s => !some.length || some.includes(s))) for (const [w, h, side = 0, bar = 0] of SIZES[k]) {
    await p.setViewportSize({ width: w, height: h }); const edge = cdp && await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: side, right: side, bottom: bar, top: 0 } }).then(() => true, () => false); await p.evaluate(go, s); await p.waitForTimeout(150);
    for (const l of await p.evaluate(look, [touch, edge ? side : 0, edge ? bar : 0])) { const id = `${s}: ${l.replace(/ has \d+ x \d+/, '')}`; all.has(id) ? all.get(id).push(w) : all.set(id, [w]); }
    if (E.PICS !== '0') await p.screenshot({ path: `shots/sc_${s}_${w}.jpg`, type: 'jpeg', quality: 82 }); n++; }
  await cx.close(); }
for (const [l, w] of all) console.log(`BAD  ${l} (${w.join(', ')})`); bad += all.size;
console.log(`${n} pictures of ${some.length || PAGES.length} screens, ${bad ? bad + ' problems' : 'no problems'}`); await b.close(); srv.kill(); process.exit(bad ? 1 : 0);
