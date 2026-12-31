// Reviews waves of votes and sets aside (or puts back) those from one hour and country. Deletes nothing.
//   npm run waves                                      the 20 hours with the most votes
//   npm run waves -- set-aside 2026-12-30T18 MX "reason"
//   npm run waves -- put-back 2026-12-30T18 MX
// Works on this computer's database; with --published, on the published site's.
import { spawnSync } from 'node:child_process';

const published = process.argv.includes('--published');
const [action = 'view', hour = '', country = '', ...rest] = process.argv.slice(2).filter((a) => a !== '--published');
const reason = rest.join(' ');

const quit = (message) => { console.error(message); process.exit(1); };
if (!['view', 'set-aside', 'put-back'].includes(action)) quit('Use view, set-aside or put-back.');
if (action !== 'view') {
  // These go inside a database statement: only this exact format is accepted.
  if (!/^\d{4}-\d\d-\d\dT\d\d$/.test(hour) || !/^[A-Z][A-Z0-9]$/.test(country)) quit('Missing the hour (2026-12-30T18) or the country (MX).');
  if (action === 'set-aside' && !/^[\p{L}\p{N} .,:-]{3,200}$/u.test(reason)) quit('Write a reason of 3 to 200 letters, with no quotes or symbols.');
}

const sql = {
  view: 'SELECT v.hour, v.country, v.total, a.reason AS set_aside FROM votes v LEFT JOIN set_aside a ON a.hour = v.hour AND a.country = v.country ORDER BY v.total DESC LIMIT 20',
  'set-aside': `INSERT INTO set_aside (hour, country, reason) SELECT hour, country, '${reason}' FROM votes WHERE hour = '${hour}' AND country = '${country}'`,
  'put-back': `DELETE FROM set_aside WHERE hour = '${hour}' AND country = '${country}'`,
}[action];

const r = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', published ? '--remote' : '--local', '--command', sql], { stdio: 'inherit' });
process.exit(r.status ?? 1);
