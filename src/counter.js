import { OPTIONS, CROSS, LOOKS } from './choice.js';

const COLUMNS = [...OPTIONS.map((o) => `wants_${o}`), ...OPTIONS.map((o) => `first_${o}`), ...CROSS.map((c) => `cross_${c}`), ...LOOKS.map((v) => `look_${v}`)];
const ADD = ['total', ...COLUMNS].map((c) => `${c} = ${c} + excluded.${c}`).join(', ');
const LIST = ['total', ...COLUMNS].join(', ');
const SLOTS = COLUMNS.map(() => '?').join(', ');

/**
 * Counts a vote. The four writes happen together or not at all:
 * if the account's code already exists, the database rejects everything and this returns false.
 */
export async function countVote(db, code, { wants, first, cross, look }, country) {
  const place = /^[A-Z]{2}$/.test(country || '') ? country : 'XX';
  const hour = new Date().toISOString().slice(0, 13); // 2026-12-30T18
  const values = COLUMNS.map((c) => {
    const [group, option] = c.split('_');
    return Number(group === 'wants' ? wants.includes(option) : { first, cross, look }[group] === option);
  });
  try {
    await db.batch([
      db.prepare('INSERT INTO voted (code) VALUES (?)').bind(code),
      db.prepare(`INSERT INTO votes (hour, country, ${LIST}) VALUES (?, ?, 1, ${SLOTS}) ON CONFLICT (hour, country) DO UPDATE SET ${ADD}`).bind(hour, place, ...values),
      db.prepare(`INSERT INTO totals (country, ${LIST}) VALUES (?, 1, ${SLOTS}) ON CONFLICT (country) DO UPDATE SET ${ADD}`).bind(place, ...values),
      db.prepare('INSERT INTO days (day, total) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET total = total + 1').bind(hour.slice(0, 10)),
    ]);
    return true;
  } catch (error) {
    if (/UNIQUE constraint failed: voted/.test(String(error))) return false;
    throw error;
  }
}

/** Marks an attempt as used. Returns false if it already was, so one bot check cannot serve many accounts. */
export async function useAttempt(db, { state, expires }) {
  const [, added] = await db.batch([
    db.prepare('DELETE FROM attempts WHERE expires < ?').bind(Date.now()),
    db.prepare('INSERT INTO attempts (state, expires) VALUES (?, ?) ON CONFLICT (state) DO NOTHING').bind(state, expires),
  ]);
  return added.meta.changes === 1;
}

export async function logBlocked(db, kind) {
  await db.prepare('INSERT INTO blocked (kind, n) VALUES (?, 1) ON CONFLICT (kind) DO UPDATE SET n = n + 1').bind(kind).run();
}

/** Public results. Groups set aside are subtracted right here, and their number of votes is reported. */
export async function readResults(db) {
  const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const sums = ['total', ...COLUMNS].map((c) => `SUM(v.${c}) AS ${c}`).join(', ');
  const [totals, setAside, week, weekSetAside, blocked] = (
    await db.batch([
      db.prepare('SELECT * FROM totals'),
      db.prepare(`SELECT v.country, ${sums} FROM set_aside a JOIN votes v ON v.hour = a.hour AND v.country = a.country GROUP BY v.country`),
      db.prepare('SELECT COALESCE(SUM(total), 0) AS n FROM days WHERE day >= ?').bind(since),
      db.prepare('SELECT COALESCE(SUM(v.total), 0) AS n FROM set_aside a JOIN votes v ON v.hour = a.hour AND v.country = a.country WHERE a.hour >= ?').bind(since),
      db.prepare('SELECT kind, n FROM blocked'),
    ])
  ).map((r) => r.results);

  const removed = Object.fromEntries(setAside.map((f) => [f.country, f]));
  const rows = totals.map((f) => Object.fromEntries(Object.entries(f).map(([c, n]) => [c, c === 'country' ? n : n - (removed[f.country]?.[c] || 0)])));
  const sum = (column) => rows.reduce((t, f) => t + f[column], 0);
  const total = sum('total');

  // XX (unknown) and T1 (Tor network) are not countries: they go into “others”.
  const countries = rows.filter((f) => f.total > 0 && !['XX', 'T1'].includes(f.country)).sort((a, b) => b.total - a.total || a.country.localeCompare(b.country)).slice(0, 5);
  const blockedBy = Object.fromEntries(blocked.map((b) => [b.kind, b.n]));
  return {
    total,
    week: week[0].n - weekSetAside[0].n,
    wants: OPTIONS.map((o) => sum(`wants_${o}`)),
    first: OPTIONS.map((o) => sum(`first_${o}`)),
    cross: CROSS.map((c) => sum(`cross_${c}`)),
    look: LOOKS.map((v) => sum(`look_${v}`)),
    countries: countries.map((f) => [f.country, f.total]),
    others: total - countries.reduce((t, f) => t + f.total, 0),
    blocked: ['repeat', 'bot', 'fast'].map((t) => blockedBy[t] || 0),
    setAside: setAside.reduce((t, f) => t + f.total, 0),
  };
}
