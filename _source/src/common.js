// Shared by every TokenSave page: translated strings, language switcher, language suggestion banner.
// UI strings come from window.T, injected into each language page by build.py.

export const T = window.T || {};
export const tr = (key, vars = {}) =>
  (T[key] || key).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ''));

const store = {
  get() { try { return localStorage.getItem('ts_lang'); } catch (_) { return null; } },
  set(v) { try { localStorage.setItem('ts_lang', v); } catch (_) {} },
};

const langSelect = document.getElementById('langSelect');
// Pages that exist in several languages (blog posts, game calculator...) list their translations as
// hreflang links: point the switcher at the same page in the other language instead of that language's home.
if (langSelect) {
  const alt = {};
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(l => {
    const code = l.getAttribute('hreflang').toLowerCase();
    if (code === 'x-default') return;
    try { const u = new URL(l.href, location.href); if (u.hostname === location.hostname || u.hostname === 'tokensave.app') alt[code] = u.pathname; } catch (_) {}
  });
  if (Object.keys(alt).length) {
    [...langSelect.options].forEach(o => { const c = o.dataset.code; if (c && alt[c]) o.value = alt[c]; });
    try { const all = JSON.parse(langSelect.dataset.all || '{}'); Object.assign(all, alt); langSelect.dataset.all = JSON.stringify(all); } catch (_) {}
  }
}
if (langSelect) {
  // Language switcher — remembers the choice
  langSelect.addEventListener('change', e => {
    const opt = e.target.selectedOptions[0];
    if (opt.dataset.code) store.set(opt.dataset.code);
    location.href = opt.value;
  });

}

if (langSelect && !T.static) {
  // The menu shows only the main languages; data-all has the URL of every language page
  let all = {};
  try { all = JSON.parse(langSelect.dataset.all || '{}'); } catch (_) {}
  const here = (langSelect.selectedOptions[0] || {}).dataset?.code || 'en';
  const optFor = code => all[code] && { value: all[code] };
  const saved = store.get();

  if (saved) {
    // A language the visitor picked before: only English pages send them back to it.
    if (here === 'en' && saved !== 'en' && optFor(saved)) location.replace(optFor(saved).value);
  } else {
    // First visit: suggest (never force) the browser's language. Search engines always see the page as is.
    const l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    const base = l.split('-')[0];
    const ALIAS = { tl: 'fil', iw: 'he', nb: 'no', nn: 'no' };
    const key = base === 'zh' ? (/-(tw|hk|mo|hant)/.test(l) ? 'zh-tw' : 'zh-cn') : (ALIAS[base] || base);
    const target = key !== here && optFor(key);
    const label = target && (T.viewIn || {})[key];
    if (label) {
      const bar = document.createElement('div');
      bar.className = 'fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 pointer-events-none';
      bar.innerHTML = `<div class="pointer-events-auto flex items-center gap-3 bg-zinc-900/95 backdrop-blur border border-violet-500/40 rounded-xl shadow-2xl ps-4 pe-2 py-2 text-sm">
        <span aria-hidden="true">🌐</span>
        <a class="font-semibold text-violet-200 hover:text-white" href="${target.value}"></a>
        <button type="button" class="w-7 h-7 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800" aria-label="Close">✕</button>
      </div>`;
      const a = bar.querySelector('a');
      a.textContent = label;
      a.addEventListener('click', () => store.set(key));
      bar.querySelector('button').addEventListener('click', () => { store.set(here); bar.remove(); });
      document.body.appendChild(bar);
    }
  }
}

// ---- Local currency by page language -------------------------------------------------
// API and plan prices are set in USD; we show an approximate conversion ("≈") in the visitor's
// currency. Rates: ExchangeRate-API (open.er-api.com), 2026-10-09 00:02 UTC — refresh with the weekly price check.
export const FX_DATE = '2026-10-09';
const FX = { KRW: 1342.34, JPY: 158.03, EUR: 0.8923, GBP: 0.7565, AUD: 1.4379, CAD: 1.4231, NZD: 1.7855,
  PLN: 3.9086, SEK: 9.988, BRL: 5.018, CNY: 6.715, TWD: 31.96, RUB: 85.43, UAH: 44.85, CZK: 21.79,
  HUF: 326.7, RON: 4.779, DKK: 6.680, NOK: 9.567, TRY: 49.28, ILS: 3.068, INR: 96.88, BDT: 123.0,
  PKR: 277.0, IDR: 17892, VND: 25868, THB: 33.67 };
const LANG_CUR = { ko: 'KRW', ja: 'JPY', de: 'EUR', fr: 'EUR', es: 'EUR', nl: 'EUR', it: 'EUR', el: 'EUR',
  fi: 'EUR', sk: 'EUR', pl: 'PLN', sv: 'SEK', pt: 'BRL', 'zh-cn': 'CNY', 'zh-tw': 'TWD', ru: 'RUB',
  uk: 'UAH', cs: 'CZK', hu: 'HUF', ro: 'RON', da: 'DKK', no: 'NOK', tr: 'TRY', he: 'ILS', hi: 'INR',
  gu: 'INR', kn: 'INR', ml: 'INR', mr: 'INR', pa: 'INR', ta: 'INR', te: 'INR', bn: 'BDT', ur: 'PKR',
  id: 'IDR', vi: 'VND', th: 'THB' };
// English (and Portuguese) pages serve several countries: use the browser's region.
const REGION_CUR = { 'en-gb': 'GBP', 'en-au': 'AUD', 'en-ca': 'CAD', 'en-nz': 'NZD', 'en-in': 'INR',
  'en-ie': 'EUR', 'pt-pt': 'EUR' };
const curStore = {
  get() { try { return localStorage.getItem('ts_cur'); } catch (_) { return null; } },
  set(v) { try { v ? localStorage.setItem('ts_cur', v) : localStorage.removeItem('ts_cur'); } catch (_) {} },
};
const pageLang = (document.documentElement.lang || 'en').toLowerCase();
const browserLang = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
const localCode = (pageLang === 'en' || pageLang === 'pt') ? (REGION_CUR[browserLang] || LANG_CUR[pageLang] || null) : (LANG_CUR[pageLang] || null);
const numLocale = pageLang === 'en' ? 'en-US' : document.documentElement.lang;
export const LC = localCode && FX[localCode] && curStore.get() !== 'USD' ? { code: localCode, rate: FX[localCode], locale: numLocale } : null;

// Format a USD amount in the local currency; falls back to the USD string the caller already built.
export function fx(n, usdStr) {
  if (!LC || !isFinite(n)) return usdStr;
  const v = n * LC.rate, a = Math.abs(v);
  const opt = { style: 'currency', currency: LC.code };
  if (a === 0) Object.assign(opt, { maximumFractionDigits: 0 });
  else if (a < 1) Object.assign(opt, { maximumSignificantDigits: 3 });
  else if (a < 100) { let d = 2; try { d = Math.min(2, new Intl.NumberFormat(LC.locale, opt).resolvedOptions().maximumFractionDigits); } catch (_) {} Object.assign(opt, { minimumFractionDigits: 0, maximumFractionDigits: d }); }
  else Object.assign(opt, { maximumFractionDigits: 0 });
  try { return '≈' + new Intl.NumberFormat(LC.locale, opt).format(v); } catch (_) { return usdStr; }
}

// Small switch under the page title: local currency <-> USD.
if (localCode && FX[localCode] && document.body.dataset.fx !== 'off') {
  const h1 = document.querySelector('main h1');
  if (h1 && document.querySelector('script[type="module"][src*="token"],script[type="module"][src*="image"],script[type="module"][src*="video"],script[type="module"][src*="agents"]')) {
    const rate = new Intl.NumberFormat(numLocale, { maximumFractionDigits: FX[localCode] >= 100 ? 0 : 2 }).format(FX[localCode]);
    const chip = document.createElement('div');
    chip.className = 'mt-3 inline-flex flex-wrap items-center gap-2 text-xs text-zinc-400';
    chip.innerHTML = `<span></span><button type="button" class="rounded-md border border-zinc-700 px-2 py-0.5 text-zinc-200 hover:border-violet-400 hover:text-white"></button>`;
    chip.querySelector('span').textContent = `1 USD ≈ ${rate} ${localCode} · ${FX_DATE}`;
    const btn = chip.querySelector('button');
    btn.textContent = LC ? 'USD' : localCode;
    btn.addEventListener('click', () => { curStore.set(LC ? 'USD' : null); location.reload(); });
    h1.insertAdjacentElement('afterend', chip);
  }
}

// GameShipKit side banner (2026-11-30): our sister site for game devs. Wide screens only (the side
// margin is empty there), one per page, closable for 7 days. Not shown inside iframes or on print.
(() => {
  try {
    if (window.top !== window) return;
    const key = 'ts_gsk_banner_closed';
    try { const t = +localStorage.getItem(key); if (t && Date.now() - t < 7 * 864e5) return; } catch (_) {}
    const lang = (document.documentElement.lang || 'en').toLowerCase();
    // [title, description, button, footer, tool-count badge] per language; anything else gets English.
    const TXT = {
      ko: ['인디 게임 만드시나요?', '픽셀 캐릭터·타일셋·이펙트·리깅까지 브라우저에서 바로 쓰는 무료 게임 개발 도구', '도구 보기', '같은 제작자', '135개 이상 무료 도구'],
      ja: ['インディーゲームを作っていますか？', 'ピクセルキャラ・タイルセット・エフェクト・リギングをブラウザで使える無料のゲーム開発ツール', 'ツールを見る', '同じ作者のサイト', '135種類以上の無料ツール'],
      'zh-cn': ['在做独立游戏吗？', '像素角色、瓦片集、特效、骨骼动画，在浏览器里直接用的免费游戏开发工具', '查看工具', '同一作者的网站', '135+ 款免费工具'],
      'zh-tw': ['在做獨立遊戲嗎？', '像素角色、圖塊集、特效、骨架動畫，在瀏覽器裡直接用的免費遊戲開發工具', '查看工具', '同一作者的網站', '135+ 款免費工具'],
      es: ['¿Haces un juego indie?', 'Herramientas gratis en el navegador para crear juegos: personajes pixel art, tilesets, efectos, rigging y más.', 'Ver herramientas', 'del creador de TokenSave', 'Más de 135 herramientas gratis'],
      pt: ['Fazendo um jogo indie?', 'Ferramentas grátis no navegador para criar jogos: personagens pixel art, tilesets, efeitos, rigging e mais.', 'Ver ferramentas', 'do criador do TokenSave', 'Mais de 135 ferramentas grátis'],
      en: ['Making an indie game?', 'Free browser tools for game devs: pixel characters, tilesets, VFX, rigging and more.', 'Browse the tools', 'from the maker of TokenSave', '135+ free tools'],
    };
    const txt = TXT[lang] || TXT[lang.split('-')[0]] || (lang.startsWith('zh') ? TXT['zh-cn'] : TXT.en);
    const url = 'https://gameshipkit.com/?utm_source=tokensave&utm_medium=side_banner&utm_campaign=' + encodeURIComponent(lang);
    const box = document.createElement('aside');
    box.setAttribute('aria-label', 'GameShipKit');
    box.className = 'ts-gsk';
    box.innerHTML = `<style>
.ts-gsk{position:fixed;right:20px;top:50%;transform:translateY(-50%);width:184px;z-index:40;background:#18181b;border:1px solid #3f3f46;border-radius:14px;padding:12px;color:#e4e4e7;font:13px/1.45 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.ts-gsk a{color:inherit;text-decoration:none;display:block}
.ts-gsk img{width:100%;height:auto;border-radius:8px;background:#0f0f12;image-rendering:pixelated;display:block}
.ts-gsk .t{font-weight:600;margin:10px 0 4px;color:#fafafa}
.ts-gsk .d{color:#a1a1aa;font-size:12px}
.ts-gsk .n{display:inline-block;margin-top:10px;background:#f59e0b;color:#18181b;font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px}
.ts-gsk.in .n{margin-top:0}
.ts-gsk .n + .t{margin-top:6px}
.ts-gsk .b{margin-top:10px;background:#7c3aed;color:#fff;text-align:center;border-radius:8px;padding:7px 0;font-weight:600}
.ts-gsk .b:hover{background:#6d28d9}
.ts-gsk .x{position:absolute;top:2px;right:6px;background:none;border:0;color:#71717a;font-size:16px;cursor:pointer;padding:2px 4px}
.ts-gsk .x:hover{color:#e4e4e7}
.ts-gsk .s{margin-top:6px;font-size:10px;color:#71717a;text-align:center}
.ts-gsk.in{position:static;transform:none;width:auto;max-width:560px;margin:24px auto;display:flex;gap:12px;align-items:center;box-shadow:none;padding:12px 30px 12px 12px}
.ts-gsk.in a{display:flex;gap:12px;align-items:center;flex:1;min-width:0}
.ts-gsk.in img{width:72px;height:72px;flex:none;object-fit:cover}
.ts-gsk.in .t{margin:0 0 2px}
.ts-gsk.in .b{display:inline-block;margin-top:6px;padding:4px 10px;font-size:12px}
.ts-gsk.in .s{display:none}
@media print{.ts-gsk{display:none}}
</style>
<button class="x" type="button" aria-label="Close">×</button>
<a href="${url}" target="_blank" rel="noopener">
<img src="https://gameshipkit.com/social-kit/monsters-horde.gif" alt="Pixel monsters made with GameShipKit" width="160" height="160" loading="lazy">
<div class="w"><div class="n">${txt[4]}</div><div class="t">${txt[0]}</div><div class="d">${txt[1]}</div><div class="b">${txt[2]} →</div></div></a>
<div class="s">GameShipKit · ${txt[3]}</div>`;
    box.querySelector('.x').addEventListener('click', () => {
      box.remove();
      try { localStorage.setItem(key, String(Date.now())); } catch (_) {}
      window.tsEvent && tsEvent('gsk_banner_close');
    });
    box.querySelector('a').addEventListener('click', () => { window.tsEvent && tsEvent('gsk_banner_click'); });
    // Only where the side margin is really empty: measure the page's widest block, not the window.
    const fits = () => {
      // Nothing of the page may sit in the strip the banner covers (its height, plus a 24px gap on the left).
      box.style.display = ''; box.style.visibility = 'hidden';
      const br = box.getBoundingClientRect(); box.style.visibility = '';
      const left = br.left - 24;
      for (const el of document.body.querySelectorAll('main *, article, section, form, table, .rounded-2xl, .rounded-xl, button, select, input, textarea')) {
        if (box.contains(el)) continue;
        const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (r.width && r.width < window.innerWidth - 40 && r.right > left && r.bottom > br.top && r.top < br.bottom) return false;
      }
      return true;
    };
    const place = () => { box.style.display = fits() ? '' : 'none'; };
    // Wide screens with an empty side margin: fixed card on the right. Otherwise (phones, laptops, wide tool
    // pages): one inline card in the middle of the article text, or at its top if the article is short.
    const inline = () => {
      const art = document.querySelector('article.prose-ts, .prose-ts');
      if (!art) return;
      box.classList.add('in'); box.style.display = '';
      const ps = [...art.querySelectorAll(':scope > p')];
      if (ps.length >= 4) ps[Math.floor(ps.length / 2) - 1].after(box);
      else (art.querySelector(':scope > h1, :scope > header') || art.firstElementChild || art).after(box);
    };
    const add = () => {
      if (window.innerWidth >= 1280) {
        document.body.appendChild(box);
        if (fits()) {
          window.addEventListener('resize', place);
          let t = 0; window.addEventListener('scroll', () => { if (!t) t = setTimeout(() => { t = 0; place(); }, 250); }, { passive: true });
          return;
        }
        box.remove();
      }
      inline();
    };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', add) : add();
  } catch (_) {}
})();
