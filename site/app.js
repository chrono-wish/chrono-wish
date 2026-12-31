// Everything interactive on the page: traveling between eras, voting and showing results.
const $ = (id) => document.getElementById(id);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const T = JSON.parse($('texts').textContent);
const num = (n) => n.toLocaleString('en-US');
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k]);
const loadImages = (root) => all('img[data-src]', root).forEach((i) => { i.src = i.dataset.src; delete i.dataset.src; });
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Eras ---------- */
const YEARS = [-65000000, -12000, 600, 1000, 1999, 2300, null];
const sky = $('sky');
const seen = new Set();
let era = 3;
let traveling = false;

const yearText = (y) => (y === null ? '? ? ? ?' : fill(y < 0 ? T.bc : T.ad, { n: y < 0 ? num(-y) : y }));

function showEra(i) {
  era = i;
  sky.dataset.era = i;
  $('era').textContent = T.eras[i];
  $('year').textContent = yearText(YEARS[i]);
  all('.view .scene').forEach((e, k) => e.classList.toggle('on', k === i));
  all('#object img').forEach((e, k) => e.classList.toggle('on', k === i));
  all('[data-go]').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('object').classList.toggle('seen', seen.has(i));
}

function remember(title = '', text = '') {
  const strong = document.createElement('strong');
  strong.textContent = title;
  $('memory').replaceChildren(...(title ? [strong, ` ${text}`] : []));
}
const lastMemory = () => (seen.size === 7 ? remember(T.allT, T.allX) : remember());

function travel(a) {
  if (traveling || a === era) return;
  loadImages(sky);
  lastMemory();
  if (still.matches) return showEra(a);
  const from = YEARS[era] ?? 2300, to = YEARS[a];
  let i = 0;
  traveling = true;
  $('tunnel').classList.add('on');
  $('object').classList.add('seen');
  const step = setInterval(() => {
    i += 1;
    const k = i / 16, e = k * k * (3 - 2 * k);
    if (i === 9) showEra(a);
    if (i >= 16) {
      clearInterval(step);
      traveling = false;
      $('tunnel').classList.remove('on');
      return showEra(a);
    }
    $('year').textContent = yearText(Math.round(to === null ? from + e * 97000 * Math.random() : from + (to - from) * e));
  }, 55);
}

all('[data-travel]').forEach((b) => b.addEventListener('click', () => travel((era + Number(b.dataset.travel) + 7) % 7)));
all('[data-go]').forEach((b) => b.addEventListener('click', () => travel(Number(b.dataset.go))));
$('object').addEventListener('click', () => {
  if (traveling) return;
  seen.add(era);
  $('object').classList.add('seen');
  all('[data-go]')[era].classList.add('seen');
  remember(T.objs[era][0], `${T.objs[era][1]} (${seen.size}${T.of})`);
  $('ship').hidden = seen.size < 7;
});
addEventListener('load', () => setTimeout(() => loadImages(sky), 300));

/* ---------- Nu ---------- */
let gesture = 0;
$('nu').addEventListener('click', () => {
  gesture = (gesture % 3) + 1;
  $('nu').dataset.gesture = gesture;
  $('nu-says').textContent = T.nu[gesture - 1];
});

/* ---------- Voting ---------- */
const OPTIONS = ['sequel', 'remake', 'remaster', 'new', 'anything'];
const form = $('ballot');
const chosen = () => all('[name=wants]:checked', form).map((c) => c.value);
let siteKey = null;
let check = null;

function step(name, focus = true) {
  all('[data-step]').forEach((p) => { p.hidden = p.dataset.step !== name; });
  const current = document.querySelector(`[data-step="${name}"]`);
  if (focus) (current.querySelector('h3') || current.querySelector('input')).focus({ preventScroll: true });
  if (name === 'confirm') prepareCheck();
}

const save = () => sessionStorage.setItem('vote', JSON.stringify({ wants: chosen(), first: $('first').value, cross: form.elements.cross.value, look: form.elements.look.value }));

// How the remake should look is only asked to people who ticked it; while hidden, the answer is not sent.
function showDetail() {
  const wants = chosen().includes('remake');
  $('detail').hidden = !wants;
  $('detail').disabled = !wants;
}

function restore() {
  try {
    const v = JSON.parse(sessionStorage.getItem('vote'));
    if (!v) return null;
    all('[name=wants]', form).forEach((c) => { c.checked = v.wants.includes(c.value); });
    for (const n of ['cross', 'look']) all(`[name=${n}]`, form).forEach((c) => { c.checked = c.value === v[n]; });
    showDetail();
    $('first').value = v.first;
    return v;
  } catch {
    return null;
  }
}

$('next').addEventListener('click', () => {
  const list = chosen();
  $('notice').textContent = list.length ? '' : T.needOne;
  if (!list.length) return;
  if (list.length === 1) {
    $('first').value = list[0];
    return step('confirm');
  }
  all('[data-first]').forEach((b) => { b.hidden = !list.includes(b.dataset.first); });
  step('first');
});
form.addEventListener('change', () => { $('notice').textContent = ''; showDetail(); });
all('[data-first]').forEach((b) => b.addEventListener('click', () => { $('first').value = b.dataset.first; step('confirm'); }));
all('[data-back]').forEach((b) => b.addEventListener('click', () => step('choose')));
$('retry').addEventListener('click', () => step($('first').value && chosen().length ? 'confirm' : 'choose'));

// These two questions are optional: tapping an answer again clears it.
for (const name of ['cross', 'look']) {
  let previous = null;
  all(`[name=${name}]`, form).forEach((c) => c.addEventListener('click', () => {
    if (previous === c) c.checked = false;
    previous = c.checked ? c : null;
  }));
}

function googleButton(list) {
  $('google').disabled = !list;
  $('google').textContent = list ? T.google : T.checking;
}

function prepareCheck() {
  googleButton(false);
  if (check !== null) return window.turnstile.reset(check);
  if (!siteKey || document.querySelector('script[data-check]')) return;
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.dataset.check = '';
  script.onload = () => {
    check = window.turnstile.render('#check', {
      sitekey: siteKey, theme: 'dark', language: T.lang,
      callback: () => googleButton(true), 'expired-callback': () => googleButton(false),
    });
  };
  script.onerror = () => { script.remove(); fail('bot'); };
  document.head.append(script);
}

form.addEventListener('submit', (e) => {
  if ($('google').disabled) return e.preventDefault();
  save();
  $('google').disabled = true;
});

function fail(kind, focus) {
  [$('fail-title').textContent, $('fail-text').textContent] = T.fail[kind] || T.fail.error;
  step('fail', focus);
}

function celebrate(first) {
  const i = Math.max(0, OPTIONS.indexOf(first));
  const box = document.querySelector('[data-step=done]');
  loadImages(box);
  all('.scene', box).forEach((e, k) => e.classList.toggle('on', k === i));
  $('final').textContent = T.endPre + (i + 1) + T.endMid + T.ends[i];
  step('done');
}

$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(location.origin + location.pathname);
  $('copy').textContent = T.copied;
  setTimeout(() => { $('copy').textContent = T.copy; }, 2500);
});

// Coming back from Google, the address says how the attempt ended.
const result = new URLSearchParams(location.search).get('vote');
if (result) {
  const v = restore();
  history.replaceState(null, '', `${location.pathname}#vote`);
  if (result === 'ok') celebrate(v?.first);
  else if (result === 'repeat') step('repeat');
  else fail(result);
  if (['ok', 'repeat'].includes(result)) sessionStorage.removeItem('vote');
}
// After using the browser's back button, the previous bot check is no longer valid.
addEventListener('pageshow', (e) => { if (e.persisted && !document.querySelector('[data-step=confirm]').hidden) prepareCheck(); });

/* ---------- Results ---------- */
const today = new Date();
const hadAnniversary = today >= new Date(today.getFullYear(), 2, 11);
$('state').textContent = T.status[0] + (today.getFullYear() - 1995 - (hadAnniversary ? 0 : 1)) + T.status[1]; // released on March 11, 1995

const create = (tag, text, ...children) => {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  e.append(...children);
  return e;
};
const row = (name, value) => create('div', null, create('dt', name), create('dd', value));
function bar(name, text, part) {
  const level = create('div'), track = create('div', null, level);
  track.className = 'track';
  level.style.width = `${part * 100}%`;
  const b = create('div', null, create('div', null, create('strong', name), create('span', text)), track);
  b.className = 'bar';
  return b;
}

function render(r) {
  const pct = (n, of = r.total) => `${Math.round((n / Math.max(1, of)) * 100)}%`;
  $('total').textContent = num(r.total);
  $('week').textContent = r.week ? T.week[0] + num(r.week) + T.week[1] : '';
  $('empty').hidden = r.total > 0;
  $('figures').hidden = r.total === 0;
  $('bars').replaceChildren(
    ...T.opts.map(([name], i) => ({ name, n: r.wants[i], p: r.first[i] })).sort((a, b) => b.n - a.n)
      .map((o) => bar(o.name, fill(T.bar, { w: pct(o.n), f: pct(o.p) }), o.n / Math.max(1, r.total))),
  );
  for (const [id, names, votes] of [['bars-look', T.looks, r.look], ['bars-cross', T.cross, r.cross]]) {
    const answers = votes.reduce((a, b) => a + b, 0);
    $(id).replaceChildren(...names.map((name, i) => bar(name, pct(votes[i], answers), votes[i] / Math.max(1, answers))));
  }
  const region = new Intl.DisplayNames([T.lang], { type: 'region' });
  $('countries').replaceChildren(...r.countries.map(([c, n]) => row(region.of(c), pct(n))), ...(r.others ? [row(T.others, pct(r.others))] : []));
  all('#blocked dd').forEach((d, i) => { d.textContent = num([...r.blocked, r.setAside][i]); });
}

try {
  const response = await fetch('/api/results');
  if (!response.ok) throw new Error('results');
  const r = await response.json();
  siteKey = r.turnstile;
  render(r);
} catch {
  $('empty').textContent = T.loadError;
  $('empty').hidden = false;
}
if (!document.querySelector('[data-step=confirm]').hidden) prepareCheck();
