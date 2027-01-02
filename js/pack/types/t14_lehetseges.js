// ===== T14 – Biztos, lehetséges, lehetetlen =====
// A 2026-os lapok (M4 2026/1 és 2026/2) 6. feladatának formája: egy közös helyzet, alatta táblázat, soronként egy
// állítás, és az X-et a „biztos”, a „lehetséges, de nem biztos” vagy a „lehetetlen” oszlopba kell tenni.
// Minden állításnál végigpróbáljuk az ÖSSZES lehetőséget: ha mindegyikben igaz → biztos, ha egyikben sem → lehetetlen,
// különben lehetséges, de nem biztos. A magyarázat soronként példát és ellenpéldát mutat.
import { svg, circle, txt, list, article, COLORS } from "../util.js";

export const OPTS = ["biztos", "lehetséges, de nem biztos", "lehetetlen"];
const ROWS = { 1: 3, 2: 4, 3: 5 }; // a lapon öt sor van; az alsóbb szinteken kevesebb
const verdict = (all, ok) => { const n = all.filter(ok).length; return n === all.length ? 0 : n === 0 ? 2 : 1; };
const ASK = "Döntsd el az állításokról, hogy biztos, lehetséges, de nem biztos vagy lehetetlen! <b>Minden sorba egy X-et tegyél!</b>";
const RULE = "<b>Ökölszabály:</b> minden állításhoz keress egy esetet, amikor igaz, és egyet, amikor nem igaz! Ha mindkettőt találsz, akkor lehetséges, de nem biztos. Ha csak igazat találsz, biztos. Ha csak nem igazat, lehetetlen.";

// A táblázat sorai. gen() egy állítást ad: { t, v, yes, no, key }; a key az állítás jelentése: két azonos értelmű
// állítás nem kerülhet egy táblázatba. Legalább kétféle válasz kell, különben null (a hívó új helyzetet sorsol).
function pickRows(rng, n, gen) {
  const rows = [], used = new Set();
  for (let r = 0; r < n; r++) {
    const wanted = rng.int(0, 2);
    let got = null;
    for (let t = 0; t < 80; t++) {
      const g = gen();
      if (!g || used.has(g.t) || used.has(g.key)) continue;
      if (g.v === wanted) { got = g; break; }
      got = got || g;
    }
    if (!got) return null;
    used.add(got.t); used.add(got.key); rows.push(got);
  }
  return new Set(rows.map(r => r.v)).size > 1 ? rows : null;
}
const table = rows => ({ kind: "table", options: OPTS.slice(), rows: rows.map(r => r.t), value: rows.map(r => r.v) });
// soronként egy magyarázó lépés
const explain = (rows, none, always) => rows.map((r, i) => `<b>${i + 1}. sor:</b> ${r.t}<br>${r.yes != null ? `Amikor <b>igaz</b>: ${r.yes}.` : none}<br>${r.no != null ? `Amikor <b>nem igaz</b>: ${r.no}.` : always}<br>Ezért: <b class="big">${OPTS[r.v]}</b>`);
// az első hibás sorhoz tartozó példa vagy ellenpélda
const whyRow = rows => v => {
  const i = rows.findIndex((r, k) => v[k] !== r.v);
  if (i < 0) return null;
  const r = rows[i], at = `Nézd meg ${article(String(i + 1))} ${i + 1}. sort! `;
  if (v[i] === 0) return `${at}Van, amikor nem igaz: ${r.no}.`;
  if (v[i] === 2) return `${at}Van, amikor igaz: ${r.yes}.`;
  return at + (r.v === 0 ? "Keress olyan esetet, amikor nem igaz – nem fogsz találni!" : "Keress olyan esetet, amikor igaz – nem fogsz találni!");
};

// ---- 1. Húzás zsákból ----
// a kihúzható „színösszetételek” (hány darab jön az egyes színekből)
function draws(counts, k) {
  const out = [];
  const rec = (i, left, cur) => { if (i === counts.length) { if (left === 0) out.push(cur.slice()); return; } for (let c = 0; c <= Math.min(counts[i], left); c++) { cur.push(c); rec(i + 1, left - c, cur); cur.pop(); } };
  rec(0, k, []);
  return out;
}
const THEMES = [
  { bag: "Egy zsákban golyók vannak", acc: "golyót", cols: ["P", "K", "S", "Z"] },
  { bag: "Egy dobozban színes zoknik vannak", acc: "zoknit", cols: ["P", "K", "F", "Z"] },
];
function huzas(rng, lvl) {
  const T = rng.pick(THEMES), m = lvl === 1 ? 2 : 3;
  const cols = rng.sample(T.cols, m), counts = cols.map(() => rng.int(lvl === 1 ? 1 : 2, lvl === 1 ? 4 : 5)), total = counts.reduce((a, b) => a + b, 0);
  if (total < 4) return huzas(rng, lvl);
  const show = d => d.map((x, j) => x ? `${x} ${COLORS[cols[j]].n}` : "").filter(Boolean).join(" + ");
  const rows = pickRows(rng, ROWS[lvl], () => {
    const k = rng.int(2, Math.min(total - 1, lvl === 1 ? 4 : 7)), ci = rng.int(0, m - 1), c = COLORS[cols[ci]].n;
    const K = rng.pick([
      { t: `lesz köztük ${c}`, ok: d => d[ci] > 0 },
      { t: `mind ${c} lesz`, ok: d => d[ci] === k },
      { t: `egyik sem lesz ${c}`, ok: d => d[ci] === 0 },
      ...(lvl >= 2 ? [{ t: "lesz köztük két egyforma színű", ok: d => d.some(x => x >= 2) }, { t: "mindegyik szín lesz köztük", ok: d => d.every(x => x > 0) }] : []),
      ...(lvl === 3 ? [{ t: `több ${c} lesz köztük, mint bármelyik másik színből`, ok: d => d.every((x, j) => j === ci || d[ci] > x) }] : []),
    ]);
    const all = draws(counts, k), v = verdict(all, K.ok), yes = all.find(K.ok), no = all.find(d => !K.ok(d)), t = `${k} ${T.acc} húzunk, ${K.t}.`;
    return { t, v, yes: yes && show(yes), no: no && show(no), key: v === 1 ? `${k}|${all.map(d => +K.ok(d)).join("")}` : t };
  });
  if (!rows) return huzas(rng, lvl);
  let b = "", x = 14;
  cols.forEach((cc, j) => { for (let i = 0; i < counts[j]; i++) { b += circle(x, 20, 11, { fill: COLORS[cc].c, stroke: "#334155", sw: 1.5 }) + txt(x, 25, cc, { size: 11, w: 800, fill: ["S", "F", "Z"].includes(cc) ? "#1e293b" : "#fff" }); x += 26; } x += 10; });
  return {
    sub: "huzas",
    q: `${T.bag}: ${list(cols.map((cc, j) => `${counts[j]} ${COLORS[cc].n}`))}. Bekötött szemmel húzunk; minden sor egy új húzás, előtte mindent visszateszünk.<p>${ASK}</p>`,
    viz: svg(x, 40, b),
    ans: table(rows),
    hint: "Soronként gondold végig a legrosszabb és a legjobb húzást! Ha még a legrosszabb esetben is igaz → biztos. Ha még a legjobb esetben sem → lehetetlen.",
    help: [RULE, `Mindig két számot hasonlíts össze: hány darabot húzunk, és hány van az egyes színekből.<br>${cols.map((cc, j) => `${COLORS[cc].n}: ${counts[j]}, a többi együtt: ${total - counts[j]}`).join("<br>")}`, "megoldás"],
    steps: explain(rows, "Nincs olyan húzás, amikor igaz lenne.", "Nincs olyan húzás, amikor ne lenne igaz."),
    why: whyRow(rows),
  };
}

// ---- 2. Letakart számjegyek ----
function fills(pattern) { // pattern: tömb, null = letakart számjegy
  const idx = pattern.map((d, i) => d === null ? i : -1).filter(i => i >= 0), out = [];
  const rec = (j, cur) => { if (j === idx.length) { if (cur[0] !== 0) out.push(Number(cur.join(""))); return; } for (let d = 0; d <= 9; d++) { cur[idx[j]] = d; rec(j + 1, cur); } };
  rec(0, pattern.slice());
  return out;
}
const showPat = p => `<span class="pat">${p.map(d => d === null ? "□" : d).join(" ")}</span>`;
function kartya(rng, lvl) {
  const len = lvl === 1 ? 3 : 4, word = len === 4 ? "négy" : "három";
  const mk = h => { const p = Array.from({ length: len }, (_, i) => rng.int(i === 0 ? 1 : 0, 9)); rng.sample([...Array(len).keys()], h).forEach(i => { p[i] = null; }); return p; };
  const rows = pickRows(rng, ROWS[lvl], () => {
    const kind = rng.pick(lvl === 1 ? ["paros", "kerekit", "nagyobb"] : ["osszehas", "kerekit", "paros", "legnagyobb"]);
    const row = (t, all, ok, show) => { const v = verdict(all, ok), y = all.find(ok), n = all.find(x => !ok(x)); return { t, key: t, v, yes: y && show(y), no: n && show(n) }; };
    if (kind === "osszehas") {
      const A = mk(rng.int(1, 2)), B = mk(rng.int(1, 2)), fa = fills(A), fb = fills(B), pairs = [];
      fa.forEach(a => fb.forEach(b => pairs.push([a, b])));
      return row(`${showPat(A)} &gt; ${showPat(B)}`, pairs, ([a, b]) => a > b, ([a, b]) => a > b ? `${a} &gt; ${b}` : `${a} nem nagyobb, mint ${b}`);
    }
    const P = mk(lvl === 1 ? 1 : rng.int(1, 2)), all = fills(P), num = x => String(x);
    if (kind === "paros") return row(`${showPat(P)} páros szám`, all, x => x % 2 === 0, num);
    if (kind === "nagyobb") { const L = rng.int(1, 9) * 100 + rng.int(0, 9) * 10; return row(`${showPat(P)} &gt; ${L}`, all, x => x > L, num); }
    if (kind === "legnagyobb") { const M = 10 ** len - 1, Q = rng.int(0, 1) ? P.map(d => d === null ? null : 9) : P; return row(`${showPat(Q)} a legnagyobb ${word}jegyű szám`, fills(Q), x => x === M, num); }
    const p = len === 4 ? 100 : 10, near = x => Math.floor((x + p / 2) / p) * p, R = near(rng.pick(all)) + rng.int(-1, 1) * p;
    return row(`${showPat(P)} ${p === 100 ? "százasra" : "tízesre"} kerekített értéke ${R}`, all, x => near(x) === R, num);
  });
  if (!rows) return kartya(rng, lvl);
  return {
    sub: "kartya",
    q: `Luca ${word}jegyű számokat írt a kártyákra, Dóri néhány számjegyet letakart (□). A letakart helyen bármelyik számjegy (0–9) lehet, de a szám nem kezdődhet 0-val.<p>${ASK}</p>`,
    ans: table(rows),
    hint: "Próbáld ki soronként a letakart helyre a legkisebb és a legnagyobb számjegyet! Mi lesz akkor?",
    help: [RULE, "Írd a □ helyére a legkisebb számjegyet (elöl 1, máshol 0), aztán a 9-et! Így látod, mettől meddig mehet a szám. Párosságnál csak az utolsó számjegy számít.", "megoldás"],
    steps: explain(rows, "Nincs olyan számjegy, amivel igaz lenne.", "Bármelyik számjegyet írjuk a □ helyére, mindig igaz."),
    why: whyRow(rows),
  };
}

// ---- 3. Életkor / sorrend részleges információból ----
function kor(rng, lvl) {
  const names = rng.sample(["Kristóf", "Ádám", "Samu", "Panni", "Zénó", "Lili"], lvl === 1 ? 3 : 4);
  const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const all = perms(names), sol = rng.pick(all); // index 0 = legidősebb
  const older = (a, b) => ({ t: `${a} idősebb, mint ${b}.`, f: s => s.indexOf(a) < s.indexOf(b) });
  // a feltételek különböző párokról szólnak, így egyik sem ismétlődhet
  const pairs = names.flatMap((a, i) => names.slice(i + 1).map(b => [a, b]));
  const facts = rng.sample(pairs, lvl === 1 ? 1 : 2).map(([a, b]) => sol.indexOf(a) < sol.indexOf(b) ? older(a, b) : older(b, a));
  const given = new Set(facts.map(F => F.t)), cons = all.filter(s => facts.every(F => F.f(s)));
  const ord = s => s.join(" &gt; "), last = names.length - 1;
  const rows = pickRows(rng, ROWS[lvl], () => {
    const [a, b] = rng.sample(names, 2);
    const S = rng.pick([older(a, b), older(a, b),
      { t: `${a} a legidősebb.`, f: s => s[0] === a }, { t: `${a} a legfiatalabb.`, f: s => s[last] === a },
      { t: `${a} nem a legidősebb.`, f: s => s[0] !== a }, { t: `${a} nem a legfiatalabb.`, f: s => s[last] !== a }]);
    if (given.has(S.t)) return null; // amit megadtunk, azt nem kérdezzük vissza
    const v = verdict(cons, S.f), yes = cons.find(S.f), no = cons.find(s => !S.f(s));
    return { t: S.t, v, yes: yes && ord(yes), no: no && ord(no), key: v === 1 ? cons.map(s => +S.f(s)).join("") : S.t };
  });
  if (!rows) return kor(rng, lvl);
  return {
    sub: "kor",
    q: `${list(names)} különböző idősek. Ezt tudjuk:<ul class="conds">${facts.map(F => `<li>${F.t}</li>`).join("")}</ul><p>${ASK}</p>`,
    ans: table(rows),
    hint: "Írd fel a lehetséges sorrendeket (a legidősebbtől a legfiatalabbig), amelyek megfelelnek a feltételeknek! Mindegyikben igaz az állítás?",
    help: [RULE, `Írd fel a füzetedbe az összes sorrendet a legidősebbtől a legfiatalabbig, ami megfelel a feltételeknek! Összesen ${cons.length} ilyen van. Minden állítást ezeken próbálj ki!`, "megoldás"],
    steps: explain(rows, "Nincs olyan sorrend, amikor igaz lenne.", "Minden lehetséges sorrendben igaz."),
    why: whyRow(rows),
  };
}

export default {
  id: "T14",
  name: "Biztos, lehetséges, lehetetlen",
  planet: { name: "Esély-üstökös", emoji: "🎯", color: "#f43f5e" },
  subs: [
    { id: "huzas", name: "Húzás", gen: huzas },
    { id: "kartya", name: "Letakart számjegyek", gen: kartya },
    { id: "kor", name: "Ki idősebb?", gen: kor },
  ],
};
