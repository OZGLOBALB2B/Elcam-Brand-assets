{
const D = window.ELCAM;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fname = p => p.split('/').pop();
const link = (href, label, w) => label === 'PNG' && href.endsWith('.png') && !href.includes('/posters/') && !href.includes('/app-icon/')
  ? `<a href="${href.replace(/\.png$/, '.svg')}" data-png="${w || PNGW(href)}" data-name="${fname(href)}">PNG</a>`
  : `<a href="${href}" data-dl>${label}</a>`;
const PNGW = p => /\/logo\//.test(p) ? 2400 : /\/symbol\//.test(p) ? 1200 : /\/icons\//.test(p) ? 512 : /\/(shapes|mewe)\//.test(p) ? 2000 : 1024;
const DLI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';

/* ---------- toast ---------- */
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800); };

/* ---------- downloads (works on any host; uses the Claude capability when embedded there) ---------- */
let dlNS;
const getDL = () => {
  if (dlNS !== undefined) return Promise.resolve(dlNS);
  if (!window.claude || !window.claude.use) return Promise.resolve(dlNS = null);
  return Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 4000))])
    .then(ns => (dlNS = ns || null)).catch(() => (dlNS = null));
};
if (window.claude) getDL();
document.addEventListener('click', async e => {
  const a = e.target.closest('a[data-dl]');
  if (!a || !window.claude) return;      // normal website: the browser downloads the file
  e.preventDefault();
  const n = await getDL();
  if (!n) { toast('Downloads are available on the published site'); return; }
  try {
    const h = a.getAttribute('href');
    const src = (window.ZIPMAP || {})[fname(h)] || h;   // archives are served as assets in the preview
    if (h.endsWith('.zip')) toast('Preparing download…');
    const blob = await (await fetch(src)).blob();
    await n.save({ filename: fname(h), data: blob });
  } catch (err) { if (err && err.code !== 'declined') toast('Download not available here'); }
});
/* PNG files are rendered from the master SVG in the browser, at full resolution */
const svgToPng = async (url, width) => {
  let t = await (await fetch(url)).text();
  const vb = (t.match(/viewBox="([^"]+)"/) || [])[1].trim().split(/[\s,]+/).map(Number);
  const w = width, h = Math.round(width * vb[3] / vb[2]);
  t = t.replace(/<svg([^>]*?)\swidth="[^"]*"/, '<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/, '<svg$1')
       .replace('<svg', `<svg width="${w}" height="${h}"`);
  const img = new Image();
  const src = URL.createObjectURL(new Blob([t], { type: 'image/svg+xml' }));
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(src);
  return new Promise(r => c.toBlob(r, 'image/png'));
};
document.addEventListener('click', async e => {
  const a = e.target.closest('a[data-png]');
  if (!a) return;
  e.preventDefault();
  try {
    const blob = await svgToPng(a.getAttribute('href'), +a.dataset.png);
    if (window.claude) {
      const n = await getDL();
      if (!n) { toast('Downloads are available on the published site'); return; }
      await n.save({ filename: a.dataset.name, data: blob });
    } else {
      const u = URL.createObjectURL(blob);
      Object.assign(document.createElement('a'), { href: u, download: a.dataset.name }).click();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    }
  } catch (err) { if (!err || err.code !== 'declined') toast('Could not create the PNG'); }
});
const markDL = () => $$('a[data-dl]').forEach(a => a.setAttribute('download', fname(a.getAttribute('href'))));

/* ---------- segmented toggles ---------- */
const state = { logoMode: 'RGB', logoTag: '1', symMode: 'RGB', plVar: 'tile', shCol: 'o', vCol: 'o', icCol: 'o' };
const render = {};
$$('[data-seg]').forEach(seg => seg.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('button', seg).forEach(x => x.classList.toggle('on', x === b));
  state[seg.dataset.seg] = b.dataset.v;
  (render[seg.dataset.seg] || (() => {}))();
}));

/* ---------- logos ---------- */
const LOGO_BG = { Main: 'bg-white', Grey: 'bg-white', Black: 'bg-light', White: 'bg-orange', Negative: 'bg-black' };
const LOGO_TXT = { Main: 'Primary · full colour', Grey: 'One colour · grey', Black: 'One colour · black', White: 'One colour · white', Negative: 'Negative · for dark backgrounds' };
render.logoMode = render.logoTag = () => {
  const list = D.logo.filter(l => l.mode === state.logoMode && l.tagline === (state.logoTag === '1'));
  $('#logoGrid').innerHTML = list.map(l => `
    <div class="card"><div class="pv ${LOGO_BG[l.var]}"><img src="${l.svg}" alt="Elcam ${l.var} logo"></div>
    <div class="meta"><b>${l.var}<small>${LOGO_TXT[l.var]}</small></b><div class="dl">${link(l.svg, 'SVG')}${link(l.png, 'PNG')}</div></div></div>`).join('');
  const z = $('#logoZip');
  z.href = `downloads/zip/Elcam_Logos_${state.logoMode}.zip`; z.textContent = `${state.logoMode} set (ZIP)`;
  markDL();
};

/* ---------- symbol ---------- */
render.symMode = () => {
  const list = D.symbol.filter(s => s.mode === state.symMode);
  const app = `<div class="card"><div class="pv bg-light"><img src="downloads/symbol/app-icon/Elcam_App_Icon.svg" alt="Elcam app icon"></div>
    <div class="meta"><b>App icon<small>Profile pictures, favicon, apps</small></b><div class="dl">${link('downloads/symbol/app-icon/Elcam_App_Icon.svg', 'SVG')}${link('downloads/symbol/app-icon/Elcam_App_Icon_1024.png', 'PNG')}</div></div></div>`;
  $('#symGrid').innerHTML = list.map(s => `
    <div class="card"><div class="pv ${LOGO_BG[s.var]}"><img src="${s.svg}" alt="Elcam ${s.var} symbol"></div>
    <div class="meta"><b>${s.var}<small>${LOGO_TXT[s.var]}</small></b><div class="dl">${link(s.svg, 'SVG')}${link(s.png, 'PNG')}</div></div></div>`).join('') + app;
  markDL();
};

/* ---------- typography ---------- */
const W = [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'SemiBold'], [700, 'Bold'], [800, 'ExtraBold']];
const drawWeights = txt => { $('#weights').innerHTML = W.map(([w, n]) => `<div><small>${n} · ${w}</small><p style="font-weight:${w}">${esc(txt)}</p></div>`).join(''); };
drawWeights($('#tester').value);
$('#tester').addEventListener('input', e => drawWeights(e.target.value || 'Where everything connects'));

/* ---------- colours ---------- */
const CORE = [
  { n: 'Elcam Orange', hex: '#F37024', rgb: '243, 112, 36', cmyk: '0, 70, 98, 0', ral: '2004', ora: '034', role: 'Primary' },
  { n: 'Black', hex: '#231F20', rgb: '35, 31, 32', cmyk: '0, 0, 0, 100', ral: '9017', ora: '070', role: 'Primary' },
  { n: 'Elcam Grey', hex: '#72727D', rgb: '114, 114, 125', cmyk: '10, 10, 0, 60', ral: '7046', ora: '071', role: 'Primary' },
  { n: 'Purple', hex: '#A278B5', rgb: '162, 120, 181', cmyk: '38, 59, 0, 0', ral: '4005', ora: '043', role: 'Secondary · Stopcocks' },
  { n: 'Green', hex: '#7AC143', rgb: '122, 193, 67', cmyk: '57, 0, 100, 0', ral: '6037', ora: '062', role: 'Secondary · Accessories' },
];
$('#core').innerHTML = CORE.map(c => `
  <button class="sw" data-hex="${c.hex}"><div class="chip" style="background:${c.hex}">${c.n}<span class="copied">Copied</span></div>
  <dl><dt>HEX</dt><dd>${c.hex}</dd><dt>RGB</dt><dd>${c.rgb}</dd><dt>CMYK</dt><dd>${c.cmyk}</dd><dt>RAL</dt><dd>${c.ral}</dd><dt>ORACAL</dt><dd>${c.ora}</dd></dl></button>`).join('');
const tints = (el, arr) => { $(el).innerHTML = arr.map((t, i) => `<button class="sw-t" data-hex="${t[1]}"><div class="c ${i > 1 ? 'dk' : ''}" style="background:${t[1]}">${t[0]}</div><div class="t"><b>${t[1]}</b><br>RGB ${t[2]}<br>CMYK ${t[3]}</div></button>`).join(''); };
tints('#tintsO', [['100%', '#F37024', '243, 112, 36', '0, 70, 98, 0'], ['80%', '#F68A46', '246, 138, 70', '0, 56, 80, 0'], ['60%', '#F9A56F', '249, 165, 111', '0, 42, 60, 0'], ['40%', '#FCC198', '252, 193, 152', '0, 28, 40, 0'], ['20%', '#FEDEC7', '254, 222, 199', '0, 14, 20, 0']]);
tints('#tintsG', [['Black', '#231F20', '35, 31, 32', '0, 0, 0, 100'], ['Grey 100%', '#72727D', '114, 114, 125', '10, 10, 0, 60'], ['Grey 60%', '#A3A4AD', '163, 164, 173', '6, 6, 0, 36'], ['Grey 40%', '#BEBFC7', '190, 191, 199', '4, 4, 0, 24'], ['Grey 20%', '#DBDBE0', '219, 219, 224', '2, 2, 0, 12']]);
$$('#tintsG .c').forEach((c, i) => { if (i < 2) c.classList.remove('dk'); });
$('#ralRows').innerHTML = CORE.map(c => `<tr><td><span class="dot" style="background:${c.hex}"></span>${c.n}</td><td>${c.hex}</td><td>${c.rgb}</td><td>${c.cmyk}</td><td>RAL ${c.ral}</td><td>${c.ora}</td></tr>`).join('');
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-hex]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.hex); toast(`${b.dataset.hex} copied`); }
  catch { toast(b.dataset.hex); }
  b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1200);
});

/* ---------- product lines ---------- */
render.plVar = () => {
  const v = state.plVar;
  const bg = v === 'white' ? 'bg-dark' : 'bg-white';
  $('#plGrid').innerHTML = D.products.map(p => `
    <div class="card"><div class="pv ${bg}"><img src="${p['svg_' + v]}" alt="${p.name} icon"></div>
    <div class="meta"><b>${p.name}<small>${p.color}</small></b><div class="dl">${link(p['svg_' + v], 'SVG')}${link(p['png_' + v], 'PNG')}</div></div></div>`).join('');
  markDL();
};

/* ---------- shapes / values / icons ---------- */
render.shCol = () => {
  const o = state.shCol === 'o';
  $('#shGrid').innerHTML = D.shapes.map(s => `
    <div class="card"><div class="pv ${o ? 'bg-white' : 'bg-orange'}"><img src="${o ? s.svg_o : s.svg_w}" alt="Graphic shape ${s.name}"></div>
    <div class="meta"><b>Shape ${s.name}</b><div class="dl">${link(o ? s.svg_o : s.svg_w, 'SVG')}${link(o ? s.png_o : s.png_w, 'PNG')}</div></div></div>`).join('');
  markDL();
};
render.vCol = () => {
  const o = state.vCol === 'o';
  const order = ['Care', 'Quality', 'Consistency', 'Growth'];
  const list = order.map(n => D.values.find(v => v.name === n));
  $('#vGrid').innerHTML = list.map(s => `
    <div class="card"><div class="pv ${o ? 'bg-white' : 'bg-orange'}"><img src="${o ? s.svg_o : s.svg_w}" alt="${s.name} value icon"></div>
    <div class="meta"><b>${s.name}</b><div class="dl">${link(o ? s.svg_o : s.svg_w, 'SVG')}${link(o ? s.png_o : s.png_w, 'PNG')}</div></div></div>`).join('');
  markDL();
};
/* ---------- general icons: the full Lucide library, live from the CDN, drawn in Elcam colours ---------- */
const pretty = n => n.replace(/-/g, ' ');
const LUCIDE_JS = 'https://cdn.jsdelivr.net/npm/lucide@latest/dist/umd/lucide.min.js';
const LUCIDE_TAGS = 'https://cdn.jsdelivr.net/npm/lucide-static@latest/tags.json';
const JSZIP_JS = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const ICON_ATTR = 'fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
const brandOrange = () => getComputedStyle(document.documentElement).getPropertyValue('--orange').trim() || '#F37024';
const icColor = () => state.icCol === 'o' ? brandOrange() : '#FFFFFF';
const icColName = () => state.icCol === 'o' ? 'Orange' : 'White';
let lucideSet = null, lucideLoading = null, shown = 0;
const PAGE = 180;
const loadScript = src => new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
});
const nodeToSvg = node => node.map(([tag, a]) =>
  `<${tag} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`).join('');
const loadLucide = () => lucideLoading || (lucideLoading = loadScript(LUCIDE_JS).then(async () => {
  let tags = null;                                   // live names + search tags (blocked in the Claude preview: falls back to a local name list)
  try { const r = await fetch(LUCIDE_TAGS); if (r.ok) tags = await r.json(); } catch (e) {}
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const byNorm = new Map((tags ? Object.keys(tags) : (window.LUCIDE_NAMES || [])).map(n => [norm(n), n]));
  const kebab = k => k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').replace(/([a-zA-Z])(\d)/g, '$1-$2').toLowerCase();
  const groups = new Map();                          // aliases share one icon node: keep one entry per icon
  for (const [k, node] of Object.entries(window.lucide.icons)) { if (!groups.has(node)) groups.set(node, []); groups.get(node).push(k); }
  lucideSet = [...groups].map(([node, keys]) => {
    const name = keys.map(k => byNorm.get(norm(k))).find(Boolean) || kebab(keys[keys.length - 1]);
    return { name, body: nodeToSvg(node), tags: (tags && tags[name]) || [] };
  }).sort((a, b) => a.name.localeCompare(b.name));
}).catch(err => { lucideLoading = null; throw err; }));

const iconSource = () => lucideSet || [];
const iconList = () => {
  const q = ($('#iconSearch').value || '').trim().toLowerCase();
  if (!q) return iconSource();
  return iconSource().filter(i => pretty(i.name).includes(q) || i.name.includes(q) || i.tags.some(t => t.includes(q)));
};
const iconSvg = (i, color, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" ${ICON_ATTR} stroke="${color}">${i.body.replace(/currentColor/g, color)}</svg>`;
const iconFile = (i, ext) => `Elcam_Icon_${i.name}_${icColName()}.${ext}`;
const saveBlob = async (filename, blob) => {
  if (window.claude) {
    const n = await getDL();
    if (!n) { toast('Downloads are available on the published site'); return; }
    await n.save({ filename, data: blob });
  } else {
    const u = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: u, download: filename }).click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
};
const iconPng = async (i, size) => {
  const src = URL.createObjectURL(new Blob([iconSvg(i, icColor(), size)], { type: 'image/svg+xml' }));
  const img = new Image();
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  c.getContext('2d').drawImage(img, 0, 0, size, size);
  URL.revokeObjectURL(src);
  return new Promise(r => c.toBlob(r, 'image/png'));
};

render.icCol = () => {
  const o = state.icCol === 'o';
  $('#icWrap').classList.toggle('dark', !o);
  if (!lucideSet) {
    $('#icGrid').innerHTML = ''; $('#icMore').hidden = true;
    $('#icCount').textContent = 'Loading the latest Lucide library…';
    loadLucide().then(render.icCol).catch(() => {
      $('#icCount').textContent = 'The Lucide library could not be loaded right now. Check the connection and try again.';
    });
    return;
  }
  const list = iconList();
  shown = Math.max(shown, PAGE);
  $('#icGrid').innerHTML = list.slice(0, shown).map(i => `
    <div class="ic" tabindex="0"><svg viewBox="0 0 24 24" ${ICON_ATTR} stroke="currentColor" aria-hidden="true">${i.body}</svg><span>${esc(pretty(i.name))}</span>
    <div class="dl"><button type="button" data-ic="${esc(i.name)}" data-f="svg">SVG</button><button type="button" data-ic="${esc(i.name)}" data-f="png">PNG</button></div></div>`).join('');
  const more = list.length - shown;
  $('#icMore').hidden = more <= 0;
  $('#icMore').textContent = `Show ${Math.min(more, PAGE)} more`;
  const total = iconSource().length;
  $('#icCount').textContent = !list.length ? 'No icon matches that search. Try another word.'
    : `${list.length} of ${total} Lucide icons · live from lucide.dev, drawn in Elcam colours`;
  $('#icZipAll').textContent = list.length === total ? `All ${total} icons as SVG (ZIP)` : `These ${list.length} icons as SVG (ZIP)`;
  $('#icZipAll').disabled = !list.length;
};
$('#iconSearch').addEventListener('input', () => { shown = PAGE; render.icCol(); });
$('#icMore').addEventListener('click', () => { shown += PAGE; render.icCol(); });
$('#icGrid').addEventListener('click', async e => {
  const b = e.target.closest('button[data-ic]'); if (!b) return;
  const i = iconSource().find(x => x.name === b.dataset.ic); if (!i) return;
  try {
    if (b.dataset.f === 'svg') await saveBlob(iconFile(i, 'svg'), new Blob([iconSvg(i, icColor(), 512)], { type: 'image/svg+xml' }));
    else await saveBlob(iconFile(i, 'png'), await iconPng(i, 512));
  } catch (err) { if (!err || err.code !== 'declined') toast('Could not create the file'); }
});
$('#icZipAll').addEventListener('click', async () => {
  const list = iconList(); if (!list.length) return;
  toast('Preparing download…');
  try {
    if (!window.JSZip) await loadScript(JSZIP_JS);
    const z = new JSZip(), col = icColor();
    list.forEach(i => z.file(iconFile(i, 'svg'), iconSvg(i, col, 512)));
    await saveBlob(`Elcam_Lucide_Icons_${icColName()}.zip`, await z.generateAsync({ type: 'blob' }));
  } catch (err) { if (!err || err.code !== 'declined') toast('Could not create the ZIP'); }
});

/* ---------- ME WE / posters ---------- */
const MEWE_TXT = { Color: ['Full colour', 'bg-white'], Orange: ['One colour · orange', 'bg-white'], White: ['One colour · white', 'bg-orange'], Negative: ['Negative · dark backgrounds', 'bg-black'] };
$('#meweGrid').innerHTML = ['Color', 'Orange', 'White', 'Negative'].map(n => D.mewe.find(m => m.name === n)).map(m => `
  <div class="card"><div class="pv ${MEWE_TXT[m.name][1]}" style="aspect-ratio:1/1;padding:30px"><img src="${m.svg}" alt="ME WE ${m.name}" style="height:86%"></div>
  <div class="meta"><b>${m.name === 'Color' ? 'Colour' : m.name}<small>${MEWE_TXT[m.name][0]}</small></b><div class="dl">${link(m.svg, 'SVG')}${link(m.png, 'PNG')}</div></div></div>`).join('');
$('#posterGrid').innerHTML = D.posters.map(p => `
  <div class="card"><div class="pv"><img src="${p.img}" alt="${esc(p.name)}"></div>
  <div class="meta"><b>${esc(p.name)}<small>2664 × 1728 px</small></b></div></div>`).join('');

/* ---------- galleries + lightbox ---------- */
const LAYOUTS = Array.from({ length: 10 }, (_, i) => `assets/img/layout-${String(i + 1).padStart(2, '0')}.jpg`);
const SOCIAL = Array.from({ length: 5 }, (_, i) => `assets/img/social-${String(i + 1).padStart(2, '0')}.jpg`);
const gal = (el, arr, label) => { $(el).innerHTML = arr.map((src, i) => `<button data-lb="${el}" data-i="${i}" aria-label="Enlarge ${label} ${i + 1}"><img src="${src}" alt="${label} ${i + 1}"></button>`).join(''); };
gal('#layoutGrid', LAYOUTS, 'Layout example');
gal('#socialGrid', SOCIAL, 'Social post example');
const lb = $('#lb'); let set = [], idx = 0;
const show = () => { $('img', lb).src = set[idx]; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lb]'); if (!b) return;
  set = b.dataset.lb === '#layoutGrid' ? LAYOUTS : SOCIAL; idx = +b.dataset.i; show(); lb.classList.add('open'); $('.x', lb).focus();
});
const close = () => lb.classList.remove('open');
$('.x', lb).onclick = close;
$('.pr', lb).onclick = () => { idx = (idx - 1 + set.length) % set.length; show(); };
$('.nx', lb).onclick = () => { idx = (idx + 1) % set.length; show(); };
lb.addEventListener('click', e => { if (e.target === lb) close(); });
document.addEventListener('keydown', e => {
  if (!lb.classList.contains('open')) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft') $('.pr', lb).click();
  if (e.key === 'ArrowRight') $('.nx', lb).click();
});

/* ---------- download centre ---------- */
const PKG = [
  ['Elcam_Brand_Kit', 'Complete brand kit', 'Logos, symbol, icons, shapes, ME WE and DM Sans', true],
  ['Elcam_Logos', 'Logos', '10 variants × RGB and CMYK · SVG + PNG'],
  ['Elcam_Symbol', 'Symbol & app icon', '5 variants × RGB and CMYK, plus the app icon'],
  ['Elcam_Font_DM_Sans', 'DM Sans font', 'Variable font, roman and italic'],
  ['Elcam_ProductLine_Icons', 'Product line icons', 'Tile, colour and white versions'],
  ['Elcam_Values_Icons', 'Values icons', 'Care, Quality, Consistency, Growth · orange and white'],
  ['Elcam_Graphic_Shapes', 'Graphic shapes', `${D.shapes.length} shapes · orange and white`],
  ['Elcam_MEWE', 'ME WE', 'Four colour versions'],
  ['Elcam_Mission_Posters_EN', 'Mission posters (English)', 'Two layouts · PDF, PNG and SVG'],
];
$('#dlCenter').innerHTML = PKG.map(([f, t, s, big]) => `<a class="dlc ${big ? 'big' : ''}" href="downloads/zip/${f}.zip" data-dl><span class="ico">${DLI}</span><span><b>${t}</b><small>${s}</small></span></a>`).join('');

/* ---------- initial render ---------- */
Object.keys(render).forEach(k => render[k]());
markDL();

/* ---------- nav: scroll spy + mobile ---------- */
const links = $$('#nav a');
const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
  });
}, { rootMargin: '-35% 0px -60% 0px' });
$$('section.sec').forEach(s => spy.observe(s));
const side = $('#side'), mb = $('#menuBtn');
mb.addEventListener('click', () => { const o = side.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
links.forEach(a => a.addEventListener('click', () => { side.classList.remove('open'); mb.setAttribute('aria-expanded', false); }));

window.addEventListener('claude:export', e => e.detail && e.detail.setRows && e.detail.setRows('#icGrid', iconList().map(i => ({ Icon: pretty(i.name), Lucide: 'https://lucide.dev/icons/' + i.name }))));
}
