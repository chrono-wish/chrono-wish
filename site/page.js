import { DATE, PRIVACY } from './privacy.js';
import { TEXTS } from './texts.js';

export const LANGS = [['es', 'ES', 'ES, Español'], ['en', 'EN', 'EN, English'], ['ja', '日本語', '日本語']];
const ERAS = ['prehistory', 'antiquity', 'medieval', 'present', 'ruin', 'future', 'end'];
const OPTIONS = ['sequel', 'remake', 'remaster', 'new', 'anything'];
const CROSS = ['yes', 'no', 'unplayed'];
const LOOKS = ['2d', 'hd2d', '3d', 'any'];
const ENDINGS = ['end', 'present', 'medieval', 'antiquity', 'prehistory'];
// What app.js needs; everything else is already written into the page.
const FOR_APP = ['status', 'week', 'nu', 'of', 'allT', 'allX', 'objs', 'endPre', 'endMid', 'ends', 'eras', 'bc', 'ad', 'opts', 'cross', 'looks', 'needOne', 'copy', 'copied', 'bar', 'others', 'fail', 'google', 'checking', 'loadError'];

const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const data = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const img = (name, cls = '', extra = '') => `<img alt="" src="/img/${name}.png"${cls && ` class="${cls}"`}${extra}>`;
const arrow = (d) => `<svg width="24" height="24" viewBox="0 0 8 8" aria-hidden="true" shape-rendering="crispEdges"><path d="${d}" fill="currentColor"/></svg>`;

const answers = (name, ids, texts) => `<div class="answers">${ids.map((id, i) => `<label><input type="radio" name="${name}" value="${id}" autocomplete="off"><span>${html(texts[i])}</span></label>`).join('')}</div>`;

export const privacyPath = (lang) => `/${lang}/${PRIVACY[lang].path}/`;
const langMenu = (lang, path) => `<div class="langs" role="group" aria-label="${html(TEXTS[lang].langLabel)}">
${LANGS.map(([id, short, name]) => `<a href="${path(id)}" lang="${id}" hreflang="${id}" aria-label="${name}"${id === lang ? ' aria-current="page"' : ''}>${short}</a>`).join('')}
</div>`;

export function page(lang, { url, repo }) {
  const t = Object.fromEntries(Object.entries(TEXTS[lang]).map(([k, v]) => [k, typeof v === 'string' ? html(v) : v]));
  const ld = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Chrono Wish', url: `${url}/${lang}/`, inLanguage: lang, description: TEXTS[lang].description },
    { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang, mainEntity: t.faq.map((q) => ({ '@type': 'Question', name: q.a, acceptedAnswer: { '@type': 'Answer', text: q.b } })) },
  ];
  const seo = url
    ? `<link rel="canonical" href="${url}/${lang}/">
${LANGS.map(([id]) => `<link rel="alternate" hreflang="${id}" href="${url}/${id}/">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url}/">
<meta property="og:url" content="${url}/${lang}/">
<meta property="og:image" content="${url}/img/share-${lang}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${t.ogAlt}">
<meta name="twitter:card" content="summary_large_image">
${ld.map((o) => `<script type="application/ld+json">${data(o)}</script>`).join('\n')}`
    : '<meta name="robots" content="noindex">';

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.description}">
<meta name="theme-color" content="#10182c">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Chrono Wish">
<meta property="og:title" content="${t.title}">
<meta property="og:description" content="${t.description}">
<meta property="og:locale" content="${{ es: 'es_419', en: 'en_US', ja: 'ja_JP' }[lang]}">
${seo}
<link rel="icon" href="/img/icon.png" type="image/png">
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="preload" href="/fonts/jersey-15-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts/${lang}.css">
<link rel="stylesheet" href="/style.css">
<script type="application/json" id="texts">${data({ lang, ...Object.fromEntries(FOR_APP.map((k) => [k, TEXTS[lang][k]])) })}</script>
<script src="/app.js" type="module"></script>
</head>
<body>
<header class="sky" id="sky" data-era="3">
<div class="view">
<div class="world">
${ERAS.map((n, i) => (i === 3 ? img(n, 'scene on', ' fetchpriority="high"') : `<img alt="" data-src="/img/${n}.png" class="scene">`)).join('\n')}
<button type="button" class="portal" data-travel="1" aria-label="${t.portalLabel}">${img('portal')}</button>
<button type="button" class="object" id="object" aria-label="${html(t.look)}">
${ERAS.map((n, i) => img(`mini-${n}`, i === 3 ? 'on' : '')).join('')}
<svg width="15" height="15" viewBox="0 0 5 5" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 0h1v2h2v1H3v2H2V3H0V2h2z" fill="#fff"/></svg>
</button>
</div>
<div class="ship ship-sky" id="ship" hidden>${img('ship')}</div>
<div class="tunnel" id="tunnel" aria-hidden="true"><img alt="" data-src="/img/tunnel.png"></div>
</div>

<div class="cover">
<nav>
<a class="brand" href="/${lang}/">Chrono Wish</a>
<div class="menu">
<div class="links"><a href="#results">${t.navResults}</a><a href="#counting">${t.navHow}</a><a href="#questions">${t.navFaq}</a></div>
${langMenu(lang, (id) => `/${id}/`)}
</div>
</nav>
<div class="headline" id="home"><h1><span>${t.h1a}</span> <span>${t.h1b}</span></h1></div>

<div class="panel frame">
<p>${t.intro}</p>
<div class="tally">
<div><div class="total" id="total">–</div><div class="note">${t.verified}<br><span id="week"></span></div></div>
<a class="button" href="#vote">${t.cta}</a>
</div>
<p class="state" id="state"></p>
</div>

<div class="dial frame" role="group" aria-label="${t.eraLabel}">
<div class="clock">
<button type="button" class="arrow" data-travel="-1" aria-label="${t.prev}">${arrow('M5 0h1v8H5V7H4V6H3V5H2V3h1V2h1V1h1z')}</button>
<div aria-live="polite"><div class="year" id="year">${html(t.ad.replace('{n}', 1000))}</div><div class="note" id="era">${t.eras[3]}</div></div>
<button type="button" class="arrow" data-travel="1" aria-label="${t.nextEra}">${arrow('M2 0h1v1h1v1h1v1h1v2H5v1H4v1H3v1H2z')}</button>
</div>
<div class="eras">
${ERAS.map((n, i) => `<button type="button" data-go="${i}" aria-label="${html(t.eras[i])}" aria-pressed="${i === 3}"><span class="dot"></span>${img(`mini-${n}`)}</button>`).join('\n')}
</div>
<p class="memory" id="memory" role="status"></p>
</div>
</div>
</header>

<main>
<section id="vote">
<div class="wide columns">
<div class="side">
<h2>${t.voteTitle}</h2>
<p class="soft">${t.voteHelp}</p>
<div class="pendulum" aria-hidden="true">${img('pendulum', '', ' loading="lazy"')}</div>
</div>
<div class="center">
${img('cat', 'cat')}
<noscript><p class="frame box">${t.noscript}</p></noscript>
<form method="post" action="/api/vote" id="ballot">
<input type="hidden" name="lang" value="${lang}">
<input type="hidden" name="first" id="first">

<div data-step="choose">
<div class="frame options" role="group" aria-label="${t.voteTitle}">
${OPTIONS.map((id, i) => `<label class="option"><input type="checkbox" name="wants" value="${id}" autocomplete="off"><span><strong>${html(t.opts[i][0])}</strong>${html(t.opts[i][1])}</span></label>${id === 'remake' ? `\n<fieldset class="detail" id="detail" hidden disabled>\n<legend>${t.looksQ}</legend>\n${answers('look', LOOKS, t.looks)}\n</fieldset>` : ''}`).join('\n')}
</div>
<fieldset>
<legend>${t.crossQ}</legend>
${answers('cross', CROSS, t.cross)}
</fieldset>
<div class="actions"><button type="button" class="button" id="next">${t.next}</button><p role="status" id="notice"></p></div>
</div>

<div class="frame box" data-step="first" hidden>
<h3 tabindex="-1">${t.favTitle}</h3>
<p>${t.favHelp}</p>
<div class="firsts">${OPTIONS.map((id, i) => `<button type="button" data-first="${id}">${html(t.opts[i][0])}</button>`).join('')}</div>
<button type="button" class="link" data-back>${t.back}</button>
</div>

<div class="frame box" data-step="confirm" hidden>
<h3 tabindex="-1">${t.verifyTitle}</h3>
<p>${t.verifyText}</p>
<div class="check" id="check"></div>
<button type="submit" class="google" id="google" disabled>${t.checking}</button>
<p class="note">${t.verifyNote} <a href="${privacyPath(lang)}" target="_blank" rel="noopener">${PRIVACY[lang].title}</a></p>
<button type="button" class="link" data-back>${t.back}</button>
</div>
</form>

<div class="frame box" data-step="repeat" hidden>
<h3 tabindex="-1">${t.dupTitle}</h3>
<p>${t.dupText}</p>
<a class="button" href="#results">${t.seeResults}</a>
</div>

<div class="frame box" data-step="fail" hidden>
<h3 tabindex="-1" id="fail-title"></h3>
<p id="fail-text"></p>
<button type="button" class="button" id="retry">${t.retry}</button>
</div>

<div class="frame final" data-step="done" hidden>
<div class="final-view" aria-hidden="true"><div class="world">
${ENDINGS.map((n) => `<img alt="" data-src="/img/${n}.png" class="scene">`).join('')}
<div class="portal"><img alt="" data-src="/img/portal.png"></div>
</div></div>
<div class="box">
<h3 tabindex="-1">${t.doneTitle}</h3>
<p><strong id="final"></strong></p>
<p>${t.doneText}</p>
<div class="actions"><button type="button" class="button" id="copy">${t.copy}</button><a href="#results">${t.seeResults}</a></div>
</div>
</div>
</div>
</div>
</section>

<div class="band" aria-hidden="true">${img('band-prehistory', '', ' loading="lazy"')}</div>
<section id="results">
<div class="wide">
<h2>${t.resTitle}</h2>
<p class="empty" id="empty" hidden>${t.empty}</p>
<div class="columns results" id="figures" hidden>
<div class="center bars">
<div id="bars"></div>
<p class="note">${t.multiNote}</p>
<h3>${t.looksRes}</h3>
<div id="bars-look" class="golden"></div>
<p class="note">${t.looksNote}</p>
<h3>${t.crossRes}</h3>
<div id="bars-cross" class="golden"></div>
</div>
<div class="side">
<h3>${t.countries}</h3>
<dl class="list" id="countries"></dl>
<p class="note">${t.countryNote}</p>
</div>
</div>
</div>
</section>

<div class="band" aria-hidden="true">${img('band-future', '', ' loading="lazy"')}<div class="ship">${img('ship', '', ' loading="lazy"')}</div></div>
<section id="counting">
<div class="wide">
<h2>${t.howTitle}</h2>
<div class="cards">${t.how.map((h) => `<div><h3>${html(h.a)}</h3><p>${html(h.b)}</p></div>`).join('')}</div>
<div class="columns left-out">
<div class="side"><h3>${t.blockTitle}</h3><p class="soft">${t.blockNote}</p></div>
<dl class="list center" id="blocked">${t.blockRows.map((b) => `<div><dt>${html(b)}</dt><dd>–</dd></div>`).join('')}</dl>
</div>
</div>
</section>

<div class="band campfire" role="img" aria-label="${t.fire}">${img('band-end', '', ' loading="lazy"')}</div>
<section id="questions">
<div class="wide columns">
<h2 class="side">${t.faqTitle}</h2>
<div class="center">${t.faq.map((q) => `<details><summary>${html(q.a)}</summary><p>${html(q.b)}</p></details>`).join('\n')}</div>
</div>
</section>
</main>

<footer>
<div class="wide">
<p>${t.legal}<br><a href="${privacyPath(lang)}">${PRIVACY[lang].link}</a>${repo ? ` · <a href="${html(repo)}" rel="noopener">${t.code}</a>` : ''}</p>
<div class="nu">
<p role="status" id="nu-says"></p>
<button type="button" id="nu" aria-label="${html(t.nuLabel)}">${img('nu', '', ' loading="lazy"')}</button>
</div>
</div>
</footer>
</body>
</html>
`;
}

export function privacyPage(lang, { url, contact }) {
  const p = PRIVACY[lang];
  const paragraph = (s) => `<p>${html(s).replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2" rel="noopener">$1</a>')}</p>`;
  const part = ([title, paragraphs]) => `<section>\n<h2>${html(title)}</h2>\n${paragraphs.map(paragraph).join('\n')}\n</section>`;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(DATE));
  const seo = url
    ? `<link rel="canonical" href="${url}${privacyPath(lang)}">\n${LANGS.map(([id]) => `<link rel="alternate" hreflang="${id}" href="${url}${privacyPath(id)}">`).join('\n')}`
    : '<meta name="robots" content="noindex">';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(p.title)} · Chrono Wish</title>
<meta name="description" content="${html(p.description)}">
<meta name="theme-color" content="#10182c">
${seo}
<link rel="icon" href="/img/icon.png" type="image/png">
<link rel="preload" href="/fonts/jersey-15-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/fonts/${lang}.css">
<link rel="stylesheet" href="/style.css">
</head>
<body class="reading">
<header>
<nav>
<a class="brand" href="/${lang}/">Chrono Wish</a>
${langMenu(lang, privacyPath)}
</nav>
</header>
<main>
<h1>${html(p.title)}</h1>
${paragraph(p.intro)}
${p.parts.map(part).join('\n')}
${contact ? `<section>\n<h2>${html(p.contact[0])}</h2>\n<p>${html(p.contact[1])}<a href="mailto:${html(contact)}">${html(contact)}</a></p>\n</section>` : ''}
<p class="note">${html(p.date)}<time datetime="${DATE}">${date}</time></p>
<p><a class="button" href="/${lang}/">${html(p.back)}</a></p>
</main>
</body>
</html>
`;
}
