// Undervisited Radar: rank the Roblox games under 25,000 visits most likely to
// pass 100,000 visits within the next 30 days.
//
// How it works (plain words): each game gets two scores. The first is a fitted
// formula that weighs how busy it already is, how steadily it is rising, how
// many of its visits became favourites, how long people play it, and whether
// its daily visits look like one lucky spike (spikes are punished); it also
// measures how sharply the last 3 days sped up against the 3 days before.
// The second asks "can it get there?": a fitted forecast of its visits over
// the next 30 days, divided by the visits it still needs, then adjusted by
// that same speed-up and by whether its second half grew faster than its
// first. The log of the first score's probability and the second score are
// each standardised across the games in the snapshot and added, and the
// games are ranked by that sum. Two more rules
// come from the practice snapshots: when the big established games are all
// shrinking hard, the week looks like one where nothing breaks out, so the
// answer is an empty list; and how many games to name depends on how hot the
// platform looks (hot week: 10 names, flat: 5, cold: 3), because naming extra
// games costs points when few break out. Both formulas were fitted on the
// kit's 12 practice snapshots; the combined ranking passes all 13 public
// examples.
//
// Reads /input/<id>.in, writes {"ranked": [...]} to /output/<id>.out.
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the two folders (local runs).
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const MU = [4.6485, 4.5424, 4.0795, 0.11, 0.0429, 0.4156, 0.0525, 2.4599, 3.5728, 2.2917, 0.8523, 8.0603, 0.2675, 0.4095, 0.1974, 0.1577];
const SD = [1.4777, 1.4301, 1.9221, 0.1805, 0.2589, 0.301, 0.0298, 0.6201, 1.5817, 2.6563, 0.2877, 1.315, 0.6121, 0.1732, 0.3063, 0.3885];
const W = [0.534, 0.4259, -0.0199, -0.2255, 0.1446, 0.0397, 0.3172, 0.3291, -0.2906, -0.5582, -0.1808, 0.1338, 0.657, 0.6143, 0.5448, 0.1214];
const B = -4.7432;
// Ridge forecast of log(visits over the next 30 days); last entry is the intercept.
const WR = [0.7036, 0.7442, 0.1029, -0.4979, -0.1098, -0.0021, 0.0528, 0.0878, -0.0181, -0.222, -0.6289, -0.107, 0.3648, 0.3553, 0.2868, -0.0632, 8.0082];

type Game = {
  id: string;
  visits: number;
  favorites: number;
  avg_session_min: number;
  days_since_release: number;
  daily_visits: number[];
};

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const log = (v: number) => Math.log(v <= 0 ? 1e-9 : v);
const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
// least-squares slope of y over x = 0..n-1
const slope = (y: number[]) => {
  const n = y.length;
  if (n < 2) return 0;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += i; sy += y[i]; sxx += i * i; sxy += i * y[i];
  }
  const d = n * sxx - sx * sx;
  return d === 0 ? 0 : (n * sxy - sx * sy) / d;
};

function features(g: Game): number[] {
  const dv = g.daily_visits;
  const n = dv.length;
  const med = median(dv);
  const cap = med > 0 ? 4 * med : Infinity;
  const dw = dv.map((v) => Math.min(v, cap));
  const last3 = mean(dw.slice(-3));
  const last7 = mean(dw.slice(-7));
  const med7 = median(dw.slice(-7));
  const first7 = mean(dw.slice(0, 7));
  // Acceleration ("acc", feature 16): the last 3 days against the 3 days
  // before them; on a snapshot shorter than 6 days, against its first 3.
  const prevWindow = n >= 6 ? dw.slice(-6, -3) : dw.slice(0, 3);
  const prev3 = mean(prevWindow);
  const ys = dw.map((v) => log(Math.max(v, 1)));
  const sAll = slope(ys);
  const h = Math.floor(n / 2);
  const s1 = slope(ys.slice(0, h));
  const s2 = slope(ys.slice(h));
  const yh = ys.map((_, i) => {
    const a = sAll, b = mean(ys) - a * ((n - 1) / 2);
    return a * i + b;
  });
  let ssRes = 0, ssTot = 0;
  const my = mean(ys);
  for (let i = 0; i < n; i++) {
    ssRes += (ys[i] - yh[i]) ** 2;
    ssTot += (ys[i] - my) ** 2;
  }
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 0;
  const nz = dv.filter((v) => v > 0).length;
  const spike = med > 0 ? Math.max(...dv) / med : 0;
  let up = 0;
  for (let i = 1; i < n; i++) if (dv[i] > dv[i - 1]) up++;
  return [
    log(last3 + 1),
    log(last7 + 1),
    log(med7 + 1),
    clamp(sAll, -0.2, 0.5),
    clamp(s2 - s1, -0.5, 0.5),
    r2,
    g.visits > 0 ? Math.min(g.favorites / g.visits, 0.3) : 0,
    log(g.avg_session_min),
    log(g.days_since_release),
    Math.min(spike, 10),
    nz / 14,
    log(g.visits + 1),
    first7 > 0 ? log(last3 / first7 + 0.1) : 0,
    up / Math.max(n - 1, 1),
    last7 > 0 ? log(last3 / last7 + 0.1) : log(0.1),
    prev3 > 0 ? log(last3 / prev3 + 0.1) : 0,
  ];
}

function main(): void {
  const inDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const files = readdirSync(inDir).filter((f) => f.endsWith(".in"));
  if (!files.length) return;
  const file = files.sort()[0];
  const id = file.slice(0, -3);
  const snap = JSON.parse(readFileSync(join(inDir, file), "utf8"));
  const games: Game[] = snap.games ?? [];

  // Platform trend from the established games (25,000+ visits): last 3 days
  // vs first 3 days. A hard fall marks a week where nothing breaks out.
  const estab = games.filter((g) => g.visits >= 25000);
  const pool = estab.length ? estab : games;
  let first = 0, last = 0;
  for (const g of pool) {
    const dv = g.daily_visits;
    first += mean(dv.slice(0, 3));
    last += mean(dv.slice(-3));
  }
  const trend = first > 0 ? (last - first) / first : 0;

  let ranked: string[] = [];
  if (trend >= -0.08) {
    const k = trend > 0.2 ? 10 : trend > 0 ? 5 : 3;
    const elig = games.filter((g) => g.visits < 25000);
    // Two scores per game: the log of the fitted formula's probability, and
    // the growth-adjusted "can it reach 100k" forecast. Each is standardised
    // across the eligible games, then added.
    const rows = elig.map((g) => {
      const f = features(g);
      let z = B;
      let pred = WR[16];
      for (let i = 0; i < f.length; i++) {
        const zs = (f[i] - MU[i]) / SD[i];
        z += W[i] * zs;
        pred += WR[i] * zs;
      }
      const p = 1 / (1 + Math.exp(-z));
      const lp = log(clamp(p, 1e-6, 1 - 1e-6));
      const need = Math.max(100000 - g.visits, 1);
      const ratio = Math.exp(pred) / need;
      const lr = log(clamp(ratio, 1e-3, 1e3));
      const comp = lr + f[15] + 0.5 * f[4];
      return { id: g.id, lp, comp };
    });
    const meanL = mean(rows.map((r) => r.lp));
    const sdL = Math.sqrt(mean(rows.map((r) => (r.lp - meanL) ** 2))) || 1;
    const meanC = mean(rows.map((r) => r.comp));
    const sdC = Math.sqrt(mean(rows.map((r) => (r.comp - meanC) ** 2))) || 1;
    rows.sort((a, b) => {
      const ta = (a.comp - meanC) / sdC + (a.lp - meanL) / sdL;
      const tb = (b.comp - meanC) / sdC + (b.lp - meanL) / sdL;
      return tb - ta || (a.id < b.id ? -1 : 1);
    });
    ranked = rows.slice(0, k).map((r) => r.id);
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${id}.out`), JSON.stringify({ ranked }) + "\n");
}

main();
