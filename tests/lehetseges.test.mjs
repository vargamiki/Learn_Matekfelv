// ===== T14 – Biztos, lehetséges, lehetetlen: a táblázat tartalma és felülete =====
// Futtatás:  node tests/lehetseges.test.mjs [N]      (szimulált DOM, nem böngészőteszt)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installFakeDom } from "./fake-dom.mjs";
const { box } = installFakeDom();
const { TYPES, makeTask } = await import("../js/pack/types/index.js");
const { PACK } = await import("../js/pack/index.js");
const { makeRng, plain } = await import("../js/pack/util.js");
const { checkAnswer } = await import("../js/pack/check.js");

const N = Number(process.argv[2] || 1000), T = TYPES.find(x => x.id === "T14");
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
// a kiírt szövegből, a generátortól függetlenül: egy állítás igaz-e egy sorrendben (elöl a legidősebb)
function holds(text, s) {
  let m;
  if ((m = text.match(/^(\S+) idősebb, mint (\S+)\.$/))) return s.indexOf(m[1]) < s.indexOf(m[2]);
  m = text.match(/^(\S+) (nem )?a leg(idősebb|fiatalabb)\.$/);
  assert.ok(m, "ismeretlen állítás: " + text);
  return (s[m[3] === "idősebb" ? 0 : s.length - 1] === m[1]) !== !!m[2];
}
const seen = new Set();
for (const S of T.subs) for (let lvl = 1; lvl <= 3; lvl++) for (let i = 0; i < N; i++) {
  const t = makeTask(T, S.id, lvl, makeRng(i * 7919 + lvl * 104729 + 3)), A = t.ans, rows = A.rows.map(plain), at = `${S.id} L${lvl} #${i}: ${plain(t.q)} | ${rows.join(" | ")}`;
  assert.equal(A.kind, "table");
  assert.equal(rows.length, lvl + 2, "sorok száma: " + at);
  assert.equal(new Set(rows).size, rows.length, "ismétlődő állítás: " + at);
  assert.ok(new Set(A.value).size > 1, "minden sor ugyanaz a válasz: " + at);
  A.value.forEach(v => seen.add(`${S.id}${lvl}${v}`));
  if (S.id !== "kor") continue;
  const facts = [...t.q.matchAll(/<li>(.*?)<\/li>/g)].map(m => plain(m[1]));
  assert.equal(facts.length, lvl === 1 ? 1 : 2);
  assert.equal(new Set(facts).size, facts.length, "ismétlődő feltétel: " + at);
  assert.ok(!rows.some(r => facts.includes(r)), "az állítás egy megadott feltétel: " + at);
  const names = plain(t.q).split(" különböző")[0].split(/, | és /), cons = perms(names).filter(s => facts.every(f => holds(f, s)));
  rows.forEach((r, k) => {
    const n = cons.filter(s => holds(r, s)).length;
    assert.equal(A.value[k], n === cons.length ? 0 : n ? 1 : 2, `rossz megoldás a(z) ${k + 1}. sorban: ` + at);
  });
}
assert.equal(seen.size, 27, "mindhárom válasz előfordul minden altípusnál és szinten");

// --- ellenőrzés ---
const A = { kind: "table", options: ["a", "b", "c"], rows: ["x", "y", "z"], value: [0, 1, 2] };
assert.deepEqual(checkAnswer(A, [0, 1, 2]).parts, [true, true, true]);
assert.ok(checkAnswer(A, [0, 1, 2]).ok);
assert.deepEqual(checkAnswer(A, [0, 2, 2]), { ok: false, parts: [true, false, true] });
assert.ok(!checkAnswer(A, null).ok && !checkAnswer(A, [0, 1]).ok);

// --- felület ---
const task = PACK.makeTask({ topic: "T14", sub: "kor", level: 3, seed: 11 }, makeRng(1), PACK.newUser());
let live = true;
const root = box(), ui = task.render(root, { answering: () => live, submit() {}, toast() {}, focus() {} });
const cells = root.querySelectorAll(".xcell"), cell = (r, c) => cells[r * 3 + c], sol = task.solution;
assert.equal(cells.length, 15, "öt sor, három oszlop");
assert.equal(ui.read(), null, "üres táblázattal nincs válasz");
cell(0, 0).click(); cell(0, 2).click();
assert.deepEqual([0, 1, 2].map(c => cell(0, c).textContent), ["", "", "✕"], "soronként csak egy X lehet");
assert.equal(ui.read(), null, "félig kitöltve nincs válasz");
cell(0, 2).click();
assert.equal(cell(0, 2).textContent, "", "újabb koppintásra az X eltűnik");
sol.forEach((c, r) => cell(r, c).click());
assert.deepEqual(ui.read(), sol);
assert.ok(task.check(ui.read()).ok);

// csak a hibás sor X-e pirosodik, és áthelyezéskor eltűnik a piros
const bad = (sol[1] + 1) % 3;
cell(1, bad).click();
assert.ok(!task.check(ui.read()).ok);
assert.match(task.check(ui.read()).feedback, /4 sor már jó/);
assert.equal(typeof task.why(ui.read()), "string");
ui.markWrong();
assert.deepEqual(cells.map((c, i) => c.classList.contains("wrong") ? i : -1).filter(i => i >= 0), [3 + bad]);
cell(1, sol[1]).click();
assert.ok(cells.every(c => !c.classList.contains("wrong")));
cell(1, bad).click(); ui.lock(); live = false; ui.showCorrect();
assert.deepEqual(ui.read(), sol, "a megoldás X-ei látszanak");
assert.ok(cells.every((c, i) => c.disabled && c.classList.contains("right") === (sol[Math.floor(i / 3)] === i % 3)));

// a hibás mezőnek van stílusa, és az app betölti (offline is)
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
assert.match(read("css/style.css"), /\.xcell\.wrong \{[^}]*var\(--badbg\)[^}]*var\(--bad\)/);
assert.ok(read("index.html").includes("css/pack.css") && read("sw.js").includes('"css/pack.css"'));
assert.ok(read("sw.js").includes('"js/core/table-ui.js"'));
console.log("lehetseges.test: rendben");
