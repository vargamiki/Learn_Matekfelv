// ===== T17 – Váltószámok =====
// 1. szint: egy váltószám felidézése (1 m = ? cm). 2–3. szint: egy érték két másik egységben (100 cm = ? mm = ? m).
// A T3-tól (Mértékegységek) független: saját egységtábla, csak a felvételi lapokon előfordulő egységekkel.
import { fmt, svg, txt, rect, arrowDefs, niceTime } from "../util.js";

// Lépcső fentről lefelé (nagyobbtól a kisebbig), a család legkisebb egységében kifejezve
const FAM = {
  hossz: [["km", 1000000], ["m", 1000], ["dm", 100], ["cm", 10], ["mm", 1]],
  tomeg: [["kg", 1000], ["dkg", 10], ["g", 1]],
  ido: [["hét", 10080], ["nap", 1440], ["óra", 60], ["perc", 1]],
  urtartalom: [["liter", 10], ["dl", 1]],
  naptar: [["év", 12], ["hónap", 1]],
};
// Kétcélú feladathoz legalább 3 egység kell: az űrtartalom és a naptár csak az 1. szinten szerepel
const PAIR_FAMS = ["hossz", "tomeg", "ido"];
// „hány … van egy …-ben?”: a -ban/-ben ragos alak
const BAN = { km: "km-ben", m: "m-ben", dm: "dm-ben", cm: "cm-ben", mm: "mm-ben", kg: "kg-ban", dkg: "dkg-ban", g: "g-ban", liter: "literben", dl: "dl-ben", hét: "hétben", nap: "napban", óra: "órában", perc: "percben", év: "évben", hónap: "hónapban" };
const LIMIT = 100000;

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const idx = (fam, u) => FAM[fam].findIndex(x => x[0] === u);
const val = (fam, u) => FAM[fam][idx(fam, u)][1];

// Lépcső-ábra: a kiemelt szakasz a kiindulótól a legtávolabbi célig; minden fokra kiírja a váltószámot
function stairs(fam, idxs) {
  const us = FAM[fam], n = us.length;
  const a = Math.min(...idxs), b = Math.max(...idxs);
  const W = 110 * n + 20, H = 40 * n + 58;
  let body = arrowDefs;
  us.forEach((u, i) => {
    const x = 10 + i * 110, y = 10 + i * 40, on = i >= a && i <= b;
    body += rect(x, y, 96, 34, { fill: on ? "var(--pri)" : "var(--card)", stroke: "var(--pri)", sw: 2 });
    body += txt(x + 48, y + 23, u[0], { size: 16, w: 800, fill: on ? "#fff" : "var(--ink)" });
    if (i < n - 1) {
      const seg = i >= a && i < b;
      body += `<path d="M${x + 96} ${y + 17} C${x + 118} ${y + 17} ${x + 118} ${y + 30} ${x + 112} ${y + 46}" fill="none" stroke="${seg ? "var(--pri)" : "var(--line)"}" stroke-width="2.5" ${seg ? 'marker-end="url(#ah)"' : ""}/>`;
      body += txt(x + 128, y + 34, `×${u[1] / us[i + 1][1]}`, { size: 13, w: 800, fill: seg ? "var(--pri)" : "var(--soft)", a: "start" });
    }
  });
  body += txt(10, H - 24, "Lefelé a lépcsőn (kisebb egység): SZOROZUNK", { size: 13, w: 700, a: "start", fill: "var(--soft)" });
  body += txt(10, H - 6, "Felfelé a lépcsőn (nagyobb egység): OSZTUNK", { size: 13, w: 700, a: "start", fill: "var(--soft)" });
  return svg(W + 40, H, body);
}

// --- 1. szint: váltószám felidézése (1 m = ? cm, vagy fordítva: 100 cm = ? m) ---
// Minden lefelé vezető egységpár szerepel (nem csak a szomszédosak), mindkét kérdésformával: így sok különböző feladat van.
const LEPES = ["", "egy", "két", "három", "négy"];
function szorzo(rng) {
  const pairs = [];
  for (const fam of Object.keys(FAM)) {
    const us = FAM[fam];
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) if (us[i][1] / us[j][1] <= LIMIT && (fam !== "ido" || j === i + 1)) pairs.push([fam, i, j]);
  }
  const [fam, i, j] = rng.pick(pairs);
  const big = FAM[fam][i], small = FAM[fam][j], r = big[1] / small[1], d = LEPES[j - i];
  const back = rng.chance(0.4); // fordított forma: 100 cm = ? m
  const ask = `Hány ${small[0]} van egy ${BAN[big[0]]}?`;
  const dirText = back ? `${d} lépcsőfokot lépsz felfelé (nagyobb egységre), ezért osztani kell.` : `${d} lépcsőfokot lépsz lefelé (kisebb egységre), ezért szorozni kell.`;
  return {
    sub: "szorzo",
    q: back ? `Váltsd át!<div class="qbig">${fmt(r)} ${small[0]} = ? ${big[0]}</div>` : `Mennyi a váltószám?<div class="qbig">1 ${big[0]} = ? ${small[0]}</div>`,
    ans: back ? { kind: "num", value: 1, unit: big[0] } : { kind: "num", value: r, unit: small[0] },
    hint: `${ask} ${dirText.charAt(0).toUpperCase()}${dirText.slice(1)}`,
    help: [`${ask} ${dirText.charAt(0).toUpperCase()}${dirText.slice(1)}`, "megoldás"],
    steps: [
      `Nézzük a mértékegység-lépcsőt!` + stairs(fam, [i, j]),
      `${back ? `${d.charAt(0).toUpperCase()}${d.slice(1)} lépcsőfokot lépünk felfelé: ${small[0]} → ${big[0]}` : `${d.charAt(0).toUpperCase()}${d.slice(1)} lépcsőfokot lépünk lefelé: ${big[0]} → ${small[0]}`}.`,
      `1 ${big[0]} = ${back ? `${fmt(r)} ${small[0]}, ezért ${fmt(r)} ${small[0]} = ` : ""}<b class="big">${back ? `1 ${big[0]}` : `${fmt(r)} ${small[0]}`}</b>`,
    ],
    why: v => {
      if (back) { if (v === r) return "Itt nagyobb egységre váltasz, ezért osztani kell: hány nagyobb egység jön ki?"; return null; }
      if (v === 1) return "A mértékegység megváltozik, ezért a számnak is változnia kell!";
      if (fam === "ido" && v === 100) return "Vigyázz: ez az időegység nem tízes váltószámú!";
      if (v === r * 10 || v * 10 === r) return "Egy nullával elszámoltad – nézd meg újra a lépcsőt!";
      if (v === r * 100 || v * 100 === r) return "Két nullával elszámoltad – nézd meg újra a lépcsőt!";
      return null;
    },
  };
}

// --- 2–3. szint: egy érték két másik egységben (100 cm = ? mm = ? m) ---
function ketfele(rng, lvl) {
  for (let t = 0; t < 500; t++) {
    const fam = rng.pick(PAIR_FAMS), us = FAM[fam], n = us.length;
    const i0 = rng.int(0, n - 1);
    const others = us.map((_, i) => i).filter(i => i !== i0 && (lvl > 2 || Math.abs(i - i0) <= 2));
    if (others.length < 2) continue;
    const [j1, j2] = rng.shuffle(rng.sample(others, 2));
    const F = us[i0][1], targets = [j1, j2].map(j => ({ j, u: us[j][0], T: us[j][1] }));
    // a kisebből nagyobb egységbe váltásnál az érték a váltószám többszöröse (egész eredmény)
    const step = targets.reduce((s, x) => (x.T > F ? lcm(s, x.T / F) : s), 1);
    const kMax = Math.min(lvl === 2 ? 12 : 40, Math.floor((lvl === 2 ? 2000 : 20000) / step));
    if (kMax < 1) continue;
    const value = step * rng.int(1, kMax);
    const ans = targets.map(x => value * F / x.T);
    if (value > LIMIT || ans.some(a => !Number.isInteger(a) || a > LIMIT)) continue;
    if (fam === "ido" && ![value, ...ans].every(niceTime)) continue; // 504 óra helyett 48 óra, 168 óra
    const from = us[i0][0], units = targets.map(x => x.u);
    const q = `Váltsd át!<div class="qbig">${fmt(value)} ${from} = ? ${units[0]} = ? ${units[1]}</div>`;
    const mult = targets.map(x => F > x.T);
    const ratio = targets.map(x => (F > x.T ? F / x.T : x.T / F));
    // az egyes célokhoz: a nagyobb és a kisebb egység a „hány … van egy …-ben?” kérdéshez
    const ask = targets.map(x => { const [big, small] = F > x.T ? [from, x.u] : [x.u, from]; return `Hány ${small} van egy ${BAN[big]}?`; });
    return {
      sub: "ketfele",
      q,
      ans: { kind: "pair", value: ans, units },
      hint: ask[0],
      help: [ask[0], ask[1], "Ha kisebb egységre váltasz, nagyobb szám jön ki (szorzol); ha nagyobbra, kisebb szám (osztasz).", "megoldás"],
      steps: [
        `Nézzük a mértékegység-lépcsőt! A kiindulás: ${from}.` + stairs(fam, [i0, j1, j2]),
        ...targets.map((x, k) => `${fmt(value)} ${from} → ${x.u}: egy ${mult[k] ? from : x.u} ${fmt(ratio[k])} ${mult[k] ? x.u : from}, ezért ${mult[k] ? "szorzunk" : "osztunk"}: ${fmt(value)} ${mult[k] ? "·" : ":"} ${fmt(ratio[k])} = <b>${fmt(ans[k])} ${x.u}</b>`),
        `<b class="big">${fmt(value)} ${from} = ${fmt(ans[0])} ${units[0]} = ${fmt(ans[1])} ${units[1]}</b>`,
      ],
      why: v => {
        if (!Array.isArray(v) || v.length !== 2) return null;
        if (v[0] === ans[1] && v[1] === ans[0]) return `A két szám felcserélődött: az első mező ${units[0]}, a második ${units[1]}.`;
        for (let k = 0; k < 2; k++) {
          const w = v[k], a = ans[k], r = ratio[k], which = k === 0 ? "Az első" : "A második";
          if (w === a) continue;
          if (w === value) return `${which} mezőnél: a mértékegység megváltozik, ezért a számnak is változnia kell!`;
          if (mult[k] && w * r === value) return `${which} mezőnél fordítva számoltál: kisebb egységre váltasz, ezért szorozni kell, nem osztani.`;
          if (!mult[k] && w === value * r) return `${which} mezőnél fordítva számoltál: nagyobb egységre váltasz, ezért osztani kell, nem szorozni.`;
          if (w === a * 10 || w * 10 === a) return `${which} mezőnél egy nullával elszámoltad – nézd meg újra a lépcsőt!`;
          if (w === a * 100 || w * 100 === a) return `${which} mezőnél két nullával elszámoltad – nézd meg újra a lépcsőt!`;
        }
        return null;
      },
    };
  }
  return szorzo(rng);
}

export default {
  id: "T17",
  name: "Váltószámok",
  planet: { name: "Váltó-hold", emoji: "🪜", color: "#f97316" },
  subs: [
    { id: "szorzo", name: "Váltószám", gen: szorzo, maxLvl: 1 },
    { id: "ketfele", name: "Két egységben", gen: ketfele, minLvl: 2 },
  ],
};
export { FAM };
