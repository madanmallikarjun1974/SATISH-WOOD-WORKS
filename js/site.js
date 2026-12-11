/* Site settings the OWNER controls from /owner: colour theme, edited / hidden designs, new products + their photos.
   Everything here only changes the CUSTOMER website. Settings are stored in the owner's Google Sheet project and fetched here;
   the last copy is kept in the visitor's browser so the site paints in the right colours straight away.
   Shape of the settings:
   { v: <version>, theme: 'classic-teak',
     items:  { '<design id>': { t: title, d: description, c: category, s: style, h: 1 (hidden), p: [photos…], ar: aspect } },
     custom: [ { id, t, d, c, s, p: [photos…], ar } ],            // products added by the owner (newest first)
     cats:   [ ['key', 'Label'] ] }                               // extra categories
   A photo is  'assets/…' (built-in) · 'g:<Drive file id>' (uploaded by the owner) · 'data:…' (preview only). */
(function () {
  'use strict';
  var CFG = window.SWW || {}, KEY = 'siw_site_v1', BASE = (window.SWW_CATALOG || []).slice();
  function read() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function img(u, w) {
    u = String(u || ''); if (!u) return '';
    if (u.indexOf('g:') === 0) return 'https://lh3.googleusercontent.com/d/' + u.slice(2) + '=w' + (w || 1600);
    return u;
  }
  function baseThumb(id) { return 'assets/thumb/' + id + '.webp'; }
  function builtIn(id) { return ['a', 'b', 'c'].map(function (v) { return 'assets/full/' + id + '-' + v + '.webp'; }); }
  function mk(o, id, base) {
    var photos = (o.p && o.p.length ? o.p : base ? builtIn(id) : []).slice();
    var first = photos[0] || '';
    var thumb = /^assets\/full\/(.+)-[abc]\.webp$/.test(first) ? baseThumb(first.replace(/^assets\/full\/(.+)-[abc]\.webp$/, '$1')) : img(first, 640);
    var asBuiltIn = !o.p || !o.p.length;
    return {
      id: id, cat: o.c || (base && base.cat) || 'other', style: o.s || (base && base.style) || 'modern',
      title: o.t || (base && base.title) || 'New design', desc: o.d != null ? o.d : (base && base.desc) || '',
      ar: o.ar || (asBuiltIn && base && base.ar) || .75,
      photos: photos.map(function (u) { return img(u, 1600); }),
      thumbs: photos.map(function (u) { return /^assets\/full\/(.+)-[abc]\.webp$/.test(u) ? u : img(u, 240); }),
      thumb: asBuiltIn && base ? baseThumb(id) : thumb, custom: !base
    };
  }
  /* built-in designs (with the owner's edits) + the owner's own products */
  function merge(site) {
    site = site || {}; var items = site.items || {}, out = [];
    (site.custom || []).forEach(function (c) { if (c && c.id && !c.h) out.push(mk(c, c.id, null)); });
    BASE.forEach(function (d) { var o = items[d.id] || {}; if (o.h) return; out.push(mk(o, d.id, d)); });
    return out;
  }
  /* every design including the hidden ones (for the owner's editor) */
  function all(site) {
    site = site || {}; var items = site.items || {}, out = [];
    (site.custom || []).forEach(function (c) { if (c && c.id) { var m = mk(c, c.id, null); m.hidden = !!c.h; out.push(m); } });
    BASE.forEach(function (d) { var o = items[d.id] || {}; var m = mk(o, d.id, d); m.hidden = !!o.h; m.edited = !!(o.t || o.d != null || o.c || o.s || (o.p && o.p.length) || o.h); out.push(m); });
    return out;
  }
  function extraCats(site) {
    var out = [], seen = {};
    ((site && site.cats) || []).forEach(function (c) { if (c && c[0] && !seen[c[0]]) { seen[c[0]] = 1; out.push([c[0], c[1] || c[0], c[1] || c[0]]); } });
    return out;
  }
  window.SIW_SITE = { KEY: KEY, base: BASE, read: read, write: write, img: img, merge: merge, all: all, mk: mk, builtIn: builtIn };

  /* ---- theme: apply at once from the saved copy (or ?theme=… for the owner's "preview") ---- */
  var site = read(), q = (location.search.match(/[?&]theme=([a-z0-9-]+)/) || [])[1];
  function paintTheme(id) { if (window.SIW_applyTheme) window.SIW_applyTheme(id || 'classic-teak'); }
  var OWNER_PAGE = !!window.SIW_OWNER_PAGE;      // the owner page never changes colour
  if (!OWNER_PAGE) paintTheme(q || site.theme);

  /* ---- catalogue: built-in designs + the owner's changes ---- */
  window.SWW_CATALOG_BASE = BASE;
  function use(s) { window.SWW_CATALOG = merge(s); window.SIW_EXTRA_CATS = extraCats(s); }
  use(site);

  /* ---- ask the server for the newest settings (does not block the page) ---- */
  function jsonp(url, params) {
    return new Promise(function (res, rej) {
      var cb = 'siw_cb_' + Math.random().toString(36).slice(2), s = document.createElement('script'), done = false;
      var qs = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
      var t = setTimeout(function () { if (!done) { done = true; cl(); rej(new Error('timeout')); } }, 15000);
      function cl() { clearTimeout(t); delete window[cb]; s.remove(); }
      window[cb] = function (d) { if (!done) { done = true; cl(); res(d); } };
      s.onerror = function () { if (!done) { done = true; cl(); rej(new Error('network')); } };
      s.src = url + (url.indexOf('?') > -1 ? '&' : '?') + qs + '&callback=' + cb; document.head.appendChild(s);
    });
  }
  function refresh() {
    var u = String(CFG.sheetUrl || '').trim(); if (!u || CFG.previewMode) return;
    jsonp(u, { action: 'site' }).then(function (d) {
      if (!d || !d.ok || !d.site) return;
      var n = d.site, o = read();
      if (JSON.stringify(n) === JSON.stringify(o)) return;
      write(n); if (!q) paintTheme(n.theme);
      use(n); if (window.SWW_setCatalog) window.SWW_setCatalog(window.SWW_CATALOG);
    }).catch(function () {});
  }
  if (!OWNER_PAGE) refresh();
  /* in the same browser (preview / owner testing) pick up changes made in another tab */
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY || OWNER_PAGE) return; var n = read(); if (!q) paintTheme(n.theme); use(n); if (window.SWW_setCatalog) window.SWW_setCatalog(window.SWW_CATALOG);
  });
})();
