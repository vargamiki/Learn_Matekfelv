// ===== T17 (Váltószámok) saját tesztje =====
// Futtatás:  node tests/valtoszam.test.mjs [N]
import T17, { FAM } from "../js/pack/types/t17_valtoszam.js";
import { makeTask, subsFor } from "../js/pack/types/index.js";
import { checkAnswer, answerText } from "../js/pack/check.js";
import { helpSteps } from "../js/pack/helpmask.js";
import { makeRng, plain } from "../js/pack/util.js";

const N = Number(process.argv[2] || 1000);
let fails = 0;
const ok = (c, msg) => { console.log((c ? "✓ " : "✗ ") + msg); if (!c) fails++; };
const U = (fam, u) => FAM[fam].find(x => x[0] === u)[1];

// 1) a váltószámok a tények szerint (kézzel leírva, a generátor tábláitól függetlenül)
const FACTS = [["hossz", "km", "m", 1000], ["hossz", "m", "dm", 10], ["hossz", "m", "cm", 100], ["hossz", "m", "mm", 1000], ["hossz", "dm", "cm", 10], ["hossz", "cm", "mm", 10],
  ["tomeg", "kg", "dkg", 100], ["tomeg", "kg", "g", 1000], ["tomeg", "dkg", "g", 10],
  ["ido", "hét", "nap", 7], ["ido", "nap", "óra", 24], ["ido", "óra", "perc", 60], ["ido", "nap", "perc", 1440],
  ["urtartalom", "liter", "dl", 10], ["naptar", "év", "hónap", 12]];
ok(FACTS.every(([f, a, b, r]) => U(f, a) / U(f, b) === r), "a váltószámok tábla egyezik a tényekkel");
const allUnits = Object.values(FAM).flat().map(x => x[0]);
ok(!["hl", "cl", "ml"].some(u => allUnits.includes(u)), "nincs hl, cl, ml");
ok(!FAM.naptar.some(x => x[0] === "nap"), "nincs hónap → nap váltás");

// 2) generálás: szintek, irányok, egész eredmények
const SHAPES = new Set();
let bad = [], n = 0;
for (let lvl = 1; lvl <= 3; lvl++) {
  const subs = subsFor(T17, lvl).map(s => s.id);
  if (lvl === 1 && (subs.length !== 1 || subs[0] !== "szorzo")) bad.push("1. szint nem csak szorzo: " + subs);
  if (lvl > 1 && (subs.length !== 1 || subs[0] !== "ketfele")) bad.push(lvl + ". szint nem csak ketfele: " + subs);
  for (let i = 0; i < N; i++) {
    const t = makeTask(T17, subs[0], lvl, makeRng(i * 7919 + lvl * 104729 + 3)), A = t.ans; n++;
    if (lvl === 1) { if (A.kind !== "num" || !(A.value >= 1)) bad.push("szorzo: " + JSON.stringify(A)); continue; }
    if (A.kind !== "pair" || A.value.length !== 2 || A.units[0] === A.units[1]) { bad.push("ketfele alak: " + JSON.stringify(A)); continue; }
    const m = plain(t.q).match(/Váltsd át! ([\d  ]+) (\S+) = \? (\S+) = \? (\S+)/);
    if (!m) { bad.push("kérdés alakja: " + plain(t.q)); continue; }
    const val = Number(m[1].replace(/\s/g, "")), [from, t1, t2] = [m[2], m[3], m[4]];
    const fam = Object.keys(FAM).find(f => FAM[f].some(x => x[0] === from));
    if (![t1, t2].every(u => u !== from && FAM[fam].some(x => x[0] === u))) bad.push("a célegység nem a család másik tagja: " + plain(t.q));
    if (!A.units.every((u, k) => u === [t1, t2][k])) bad.push("units nem egyezik a kérdéssel");
    if (![t1, t2].every((u, k) => A.value[k] === val * U(fam, from) / U(fam, u))) bad.push("rossz megoldás: " + plain(t.q));
    if (lvl === 2 && ![t1, t2].every(u => Math.abs(FAM[fam].findIndex(x => x[0] === u) - FAM[fam].findIndex(x => x[0] === from)) <= 2)) bad.push("2. szinten 2 lépcsőnél messzebb: " + plain(t.q));
    const dir = [t1, t2].map(u => (U(fam, from) > U(fam, u) ? "le" : "fel")).sort().join("+");
    if (lvl === 3) SHAPES.add(dir);
    // súgó és tipp nem árulja el a választ
    const hs = helpSteps(t.steps, A, plain(t.q), "T17.ketfele", t.help).join(" ") + " " + t.hint;
    for (const v of A.value) if (v > 1 && new RegExp(`(^|[^0-9])${v}($|[^0-9])`).test(plain(hs)) && !new RegExp(`(^|[^0-9])${v}($|[^0-9])`).test(plain(t.q))) bad.push(`a súgó mutatja: ${v} – ${plain(t.q)}`);
  }
}
ok(!bad.length, `${n} feladat rendben` + (bad.length ? ":\n  " + [...new Set(bad)].slice(0, 8).join("\n  ") : ""));
const Q1 = new Set(Array.from({ length: 400 }, (_, i) => plain(makeTask(T17, "szorzo", 1, makeRng(i + 1)).q)));
ok(Q1.size >= 30, "az 1. szinten sok különböző feladat van (" + Q1.size + " különböző 400-ból)");
ok(["fel+fel", "fel+le", "le+le"].every(s => SHAPES.has(s)), "a 3. szinten mindhárom irányforma előfordul: " + [...SHAPES].join(", "));

// 3) ellenőrzés
const A = { kind: "pair", value: [1000, 1], units: ["mm", "m"] };
ok(checkAnswer(A, [1000, 1]).ok, "pair: jó válasz");
ok(!checkAnswer(A, [1, 1000]).ok, "pair: felcserélt sorrend rossz");
const half = checkAnswer(A, [1000, 10]);
ok(!half.ok && half.parts[0] && !half.parts[1], "pair: az egyik jó, a másik rossz");
ok(!checkAnswer(A, null).ok && !checkAnswer(A, [1000]).ok, "pair: hiányos válasz rossz");
ok(answerText(A, [1000, 1]) === "1000 mm, 1 m", "pair: a válasz szövege");

console.log(fails ? `\n✗ ${fails} hiba` : "\n✓ Minden teszt rendben");
process.exit(fails ? 1 : 0);
