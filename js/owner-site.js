/* Owner page — Products & photos · Website look (50 themes) · Change password.
   Everything saved here is shown on the customer website. The owner page itself never changes colour. */
(function () {
  'use strict';
  var O = window.SIW_OWNER, S = window.SIW_SITE, TH = window.SIW_THEMES || [];
  if (!O || !S) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var BASE_CATS = [['living', 'Living Rooms'], ['kitchen', 'Kitchens'], ['wardrobe', 'Wardrobes'], ['bed', 'Beds'], ['ceiling', 'Ceilings'], ['sofa', 'Sofas'], ['table', 'Tables'], ['showcase', 'Showcase Units'], ['tv', 'TV Rooms'], ['pooja', 'Pooja Mandirs'], ['door', 'Doors']];
  var site = null, loading = null, view = { q: '', cat: 'all', v: 'all' }, ed = null, themeSel = null, themeMode = 'all', busy = false;

  /* ---------- small helpers ---------- */
  function toast(msg, bad) { var t = $('#otoast'); t.textContent = msg; t.className = 'otoast' + (bad ? ' bad' : ''); t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, bad ? 7000 : 3800); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28); }
  function newId() { return 'c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function liveNote() {
    var m = O.mode();
    return m === 'sheet' ? '' : '<div class="pr-demo"><b>Preview mode.</b> Your changes are saved in <u>this browser only</u> so you can try everything. Once the website is connected to Google, every change goes live for all customers.</div>';
  }
  function load() {
    if (site) return Promise.resolve(site);
    if (loading) return loading;
    loading = O.call('site_get').then(function (d) { site = d.site || {}; site.items = site.items || {}; site.custom = site.custom || []; site.cats = site.cats || []; loading = null; return site; }).catch(function (e) { loading = null; throw e; });
    return loading;
  }
  function persist(next) {
    return O.call('site_save', { site: next }).then(function (d) { site = d.site || next; site.items = site.items || {}; site.custom = site.custom || []; site.cats = site.cats || []; return site; });
  }
  function allCats() {
    var seen = {}, out = [];
    BASE_CATS.concat(site.cats || []).forEach(function (c) { if (!seen[c[0]]) { seen[c[0]] = 1; out.push([c[0], c[1]]); } });
    return out;
  }
  function catName(k) { var a = allCats().filter(function (c) { return c[0] === k; })[0]; return a ? a[1] : k; }

  /* ---------- tabs ---------- */
  function showTab(t) {
    $$('#otabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
    ['cust', 'prod', 'theme', 'pass'].forEach(function (k) { $('#tab-' + k).hidden = k !== t; });
    if (t === 'prod' || t === 'theme') load().then(function () { if (t === 'prod') renderProducts(); else renderThemes(); }).catch(function (e) { toast('Could not load your website settings: ' + e.message, true); });
    try { window.scrollTo({ top: 0 }); } catch (e) {}
  }
  $('#otabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showTab(b.dataset.t); });
  O.hooks.login.push(function () { site = null; showTab($('#otabs .on') ? $('#otabs .on').dataset.t : 'cust'); });
  O.hooks.logout.push(function () { site = null; closeEditor(); showTab('cust'); $$('#pw-form input').forEach(function (i) { i.value = ''; }); });

  /* =====================================================================
     PRODUCTS & PHOTOS
     ===================================================================== */
  function listItems() { return S.all(site); }
  function renderProducts() {
    var items = listItems(), q = view.q.trim().toLowerCase();
    var cats = allCats().filter(function (c) { return items.some(function (i) { return i.cat === c[0]; }); });
    var sel = $('#pr-cat'); sel.innerHTML = '<option value="all">All categories</option>' + cats.map(function (c) { return '<option value="' + esc(c[0]) + '"' + (view.cat === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('');
    $$('#pr-view button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === view.v); });
    var shown = items.filter(function (i) {
      if (view.cat !== 'all' && i.cat !== view.cat) return false;
      if (view.v === 'mine' && !i.custom) return false;
      if (view.v === 'edited' && !(i.edited && !i.hidden)) return false;
      if (view.v === 'hidden' ? !i.hidden : (i.hidden && view.v !== 'all')) return false;
      if (q && (i.title + ' ' + i.desc + ' ' + catName(i.cat)).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var live = items.filter(function (i) { return !i.hidden; }).length, hid = items.length - live;
    $('#pr-sub').innerHTML = 'Everything you change here appears on your customer website. <b>' + live + '</b> products are showing' + (hid ? ' · <b>' + hid + '</b> removed' : '') + '.' + liveNote();
    $('#pr-count').textContent = shown.length + (shown.length === 1 ? ' product' : ' products');
    $('#pr-grid').innerHTML = shown.length ? shown.map(function (i) {
      return '<button type="button" class="pr-card' + (i.hidden ? ' is-hidden' : '') + '" data-id="' + esc(i.id) + '"><span class="pr-img"><img src="' + esc(i.thumb) + '" alt="" loading="lazy"></span>' +
        '<span class="pr-meta"><b>' + esc(i.title) + '</b><small>' + esc(catName(i.cat)) + ' · ' + i.photos.length + ' photo' + (i.photos.length === 1 ? '' : 's') + '</small></span>' +
        (i.custom ? '<i class="pr-tag new">Added by you</i>' : i.hidden ? '<i class="pr-tag off">Removed</i>' : i.edited ? '<i class="pr-tag ed">Edited</i>' : '') + '</button>';
    }).join('') : '<p class="oempty">No products match. ' + (view.v === 'hidden' ? 'Nothing has been removed.' : 'Try another search or press “Add new product”.') + '</p>';
  }
  $('#pr-q').addEventListener('input', function () { view.q = this.value; renderProducts(); });
  $('#pr-cat').addEventListener('change', function () { view.cat = this.value; renderProducts(); });
  $('#pr-view').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { view.v = b.dataset.v; renderProducts(); } });
  $('#pr-grid').addEventListener('click', function (e) { var c = e.target.closest('.pr-card'); if (c) openEditor(c.dataset.id); });
  $('#pr-add').addEventListener('click', function () { load().then(function () { openEditor(null); }); });

  /* ---------- editor ---------- */
  function closeEditor() { $('#ed').hidden = true; $('#ed-scrim').hidden = true; document.body.classList.remove('ed-open'); ed = null; }
  function openEditor(id) {
    var existing = id ? listItems().filter(function (i) { return i.id === id; })[0] : null;
    var base = id ? S.base.filter(function (d) { return d.id === id; })[0] : null;
    var raw = id ? (base ? (site.items[id] || {}) : (site.custom.filter(function (c) { return c.id === id; })[0] || {})) : {};
    var refs = existing ? ((raw.p && raw.p.length) ? raw.p.slice() : (base ? S.builtIn(id) : [])) : [];
    ed = {
      id: id || newId(), isNew: !existing, base: base, hidden: !!(existing && existing.hidden),
      title: existing ? existing.title : '', desc: existing ? existing.desc : '', cat: existing ? existing.cat : 'living', style: existing ? existing.style : 'modern',
      photos: refs.map(function (r) { return { ref: r, src: S.img(r, 600), ar: null }; }), removed: [], uploading: 0, newCat: ''
    };
    if (base && !(raw.p && raw.p.length)) ed.photos.forEach(function (p) { p.ar = base.ar; });
    drawEditor(); $('#ed').hidden = false; $('#ed-scrim').hidden = false; document.body.classList.add('ed-open');
    setTimeout(function () { var t = $('#ed-title'); if (t && ed.isNew) t.focus(); }, 60);
  }
  function drawEditor() {
    var d = ed, cats = allCats();
    var photos = d.photos.map(function (p, i) {
      return '<li class="ph' + (p.busy ? ' busy' : '') + '" data-i="' + i + '"><img src="' + esc(p.src) + '" alt="Photo ' + (i + 1) + '">' + (i === 0 ? '<em>Cover</em>' : '') +
        (p.busy ? '<span class="ph-load">Uploading…</span>' : '<span class="ph-act"><button type="button" data-a="left" aria-label="Move earlier"' + (i === 0 ? ' disabled' : '') + '>‹</button><button type="button" data-a="cover" aria-label="Make cover photo"' + (i === 0 ? ' disabled' : '') + '>★</button><button type="button" data-a="right" aria-label="Move later"' + (i === d.photos.length - 1 ? ' disabled' : '') + '>›</button><button type="button" data-a="del" class="x" aria-label="Remove photo">✕</button></span>') + '</li>';
    }).join('');
    $('#ed-in').innerHTML =
      '<div class="oed-h"><h2>' + (d.isNew ? 'Add new product' : 'Edit product') + '</h2><button type="button" class="oed-x" id="ed-x" aria-label="Close">✕</button></div>' +
      '<div class="oed-b">' +
      (d.hidden ? '<p class="pr-flag">This product is <b>removed</b> from your website. Press “Show on website” to bring it back.</p>' : '') +
      '<label class="fld"><span>Product name</span><input id="ed-title" type="text" maxlength="120" value="' + esc(d.title) + '" placeholder="e.g. Teak Wardrobe with Mirror"></label>' +
      '<div class="oed-row"><label class="fld"><span>Category</span><select id="ed-cat">' + cats.map(function (c) { return '<option value="' + esc(c[0]) + '"' + (d.cat === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '<option value="__new"' + (d.cat === '__new' ? ' selected' : '') + '>＋ New category…</option></select></label>' +
      '<label class="fld"><span>Style</span><select id="ed-style"><option value="modern"' + (d.style === 'modern' ? ' selected' : '') + '>Modern</option><option value="heritage"' + (d.style === 'heritage' ? ' selected' : '') + '>Heritage</option></select></label></div>' +
      '<label class="fld" id="ed-newcat-w"' + (d.cat === '__new' ? '' : ' hidden') + '><span>New category name</span><input id="ed-newcat" type="text" maxlength="30" value="' + esc(d.newCat || '') + '" placeholder="e.g. Study Tables"></label>' +
      '<label class="fld"><span>Description <small>(shown with the photo)</small></span><textarea id="ed-desc" rows="3" maxlength="600" placeholder="Material, finish, size, what makes it special…">' + esc(d.desc) + '</textarea></label>' +
      '<div class="oed-ph"><div class="oed-ph-h"><b>Photos</b><span>The first photo is the cover. Use ‹ › to reorder, ★ to make a cover.</span></div>' +
      '<ul class="ph-list" id="ph-list">' + photos + '</ul>' +
      '<label class="ph-add"><input type="file" id="ph-file" accept="image/jpeg,image/png,image/webp" multiple hidden><span>＋ Add photos</span><small>JPG, PNG or WEBP · several at once</small></label></div>' +
      '<p class="form-err" id="ed-err" role="alert" hidden></p>' +
      '</div>' +
      '<div class="oed-f">' +
      '<button type="button" class="btn btn-brass" id="ed-save"><span>' + (d.isNew ? 'Add to website' : 'Save changes') + '</span></button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="ed-cancel">Cancel</button>' +
      (d.isNew ? '' : '<span class="oed-sp"></span>' +
        (d.base && d.base.edited !== false && hasOverride(d.id) ? '<button type="button" class="lnk-btn" id="ed-restore">Restore original</button>' : '') +
        (d.base ? (d.hidden ? '<button type="button" class="btn btn-ghost btn-sm" id="ed-show">Show on website</button>' : '<button type="button" class="btn btn-danger btn-sm" id="ed-del">Delete from website</button>')
                : '<button type="button" class="btn btn-danger btn-sm" id="ed-del">Delete product</button>')) +
      '</div>';
    var t = $('#ed-title'); if (t) t.addEventListener('input', function () { ed.title = this.value; });
    $('#ed-desc').addEventListener('input', function () { ed.desc = this.value; });
    $('#ed-style').addEventListener('change', function () { ed.style = this.value; });
    $('#ed-cat').addEventListener('change', function () { if (this.value === '__new') { $('#ed-newcat-w').hidden = false; $('#ed-newcat').focus(); ed.cat = '__new'; } else { $('#ed-newcat-w').hidden = true; ed.cat = this.value; } });
    $('#ed-newcat').addEventListener('input', function () { ed.newCat = this.value; });
  }
  function hasOverride(id) { var o = site.items[id]; return !!(o && Object.keys(o).length); }
  function edErr(m) { var e = $('#ed-err'); if (!e) return; e.textContent = m || ''; e.hidden = !m; if (m) e.scrollIntoView({ block: 'nearest' }); }

  /* photos: shrink on the owner's phone/computer first, then upload */
  function shrink(file, maxSide, q) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, maxSide / Math.max(w, h)), cw = Math.round(w * k), ch = Math.round(h * k);
        var c = document.createElement('canvas'); c.width = cw; c.height = ch; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); x.drawImage(im, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (!b) return rej(new Error('Could not read that photo.'));
          var fr = new FileReader(); fr.onload = function () { res({ data: String(fr.result).split(',')[1], mime: 'image/jpeg', ar: w / h, preview: fr.result }); }; fr.onerror = function () { rej(new Error('Could not read that photo.')); }; fr.readAsDataURL(b);
        }, 'image/jpeg', q);
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('“' + file.name + '” is not a photo this page can open.')); };
      im.src = url;
    });
  }
  function addFiles(files) {
    var local = O.mode() !== 'sheet';
    files = [].slice.call(files).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) return edErr('Please choose photo files (JPG, PNG or WEBP).');
    edErr('');
    files.forEach(function (f) {
      var slot = { ref: '', src: '', ar: null, busy: true }; ed.photos.push(slot); ed.uploading++; drawEditor();
      shrink(f, local ? 1000 : 1700, local ? .72 : .84).then(function (r) {
        slot.src = r.preview; slot.ar = r.ar;
        return O.call('upload', { name: f.name, mime: r.mime, data: r.data }).then(function (d) { slot.ref = d.ref || ('g:' + d.id); slot.busy = false; });
      }).catch(function (e) { ed.photos.splice(ed.photos.indexOf(slot), 1); edErr(e.message || 'Upload failed.'); }).then(function () { ed.uploading--; if (ed) drawEditor(); });
    });
  }
  $('#ed-in').addEventListener('change', function (e) { if (e.target.id === 'ph-file') { addFiles(e.target.files); e.target.value = ''; } });
  $('#ed-in').addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('#ed-x') || t.closest('#ed-cancel')) return closeEditor();
    if (t.closest('.ph-add')) { var fi = $('#ph-file'); if (fi && t.tagName !== 'INPUT') { e.preventDefault(); fi.click(); } return; }
    var b = t.closest('.ph-act button');
    if (b) {
      var i = +b.closest('.ph').dataset.i, a = b.dataset.a, p = ed.photos;
      if (a === 'del') { var r = p.splice(i, 1)[0]; if (r && r.ref) ed.removed.push(r.ref); }
      if (a === 'left' && i > 0) p.splice(i - 1, 0, p.splice(i, 1)[0]);
      if (a === 'right' && i < p.length - 1) p.splice(i + 1, 0, p.splice(i, 1)[0]);
      if (a === 'cover' && i > 0) p.unshift(p.splice(i, 1)[0]);
      return drawEditor();
    }
    if (t.closest('#ed-save')) return saveEditor();
    if (t.closest('#ed-del')) return deleteItem();
    if (t.closest('#ed-show')) return toggleHidden(false);
    if (t.closest('#ed-restore')) return restoreOriginal();
  });
  $('#ed-scrim').addEventListener('click', closeEditor);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ed) closeEditor(); });

  function sameRefs(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function coverAr(p) {
    if (p.ar) return Promise.resolve(p.ar);
    return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im.naturalWidth / im.naturalHeight); }; im.onerror = function () { res(.75); }; im.src = p.src; });
  }
  function usedRefs(next) {
    var u = {}; Object.keys(next.items).forEach(function (k) { (next.items[k].p || []).forEach(function (r) { u[r] = 1; }); });
    next.custom.forEach(function (c) { (c.p || []).forEach(function (r) { u[r] = 1; }); }); return u;
  }
  function dropFiles(refs, next) {          // remove unused uploaded photos from Google Drive
    var u = usedRefs(next); refs.forEach(function (r) { if (/^g:/.test(r) && !u[r]) O.call('photo_delete', { id: r.slice(2) }).catch(function () {}); });
  }
  function saveEditor() {
    if (busy) return; var d = ed;
    if (d.uploading) return edErr('Please wait — photos are still uploading.');
    var title = d.title.trim(); if (title.length < 2) { edErr('Please type the product name.'); $('#ed-title').focus(); return; }
    if (!d.photos.length) return edErr('Add at least one photo.');
    var cat = d.cat, next = JSON.parse(JSON.stringify(site)); next.items = next.items || {}; next.custom = next.custom || []; next.cats = next.cats || [];
    if (cat === '__new') {
      var nm = (d.newCat || '').trim(); if (nm.length < 2) { edErr('Type the new category name.'); return; }
      cat = slug(nm); if (!cat) return edErr('Please use letters or numbers in the category name.');
      if (!allCats().some(function (c) { return c[0] === cat; })) next.cats.push([cat, nm.slice(0, 40)]);
    }
    var refs = d.photos.map(function (p) { return p.ref; });
    busy = true; var btn = $('#ed-save'); btn.disabled = true; $('span', btn).textContent = 'Saving…'; edErr('');
    coverAr(d.photos[0]).then(function (ar) {
      var desc = d.desc.trim();
      if (!d.base) {
        var rec = { id: d.id, t: title, d: desc, c: cat, s: d.style, p: refs, ar: Math.round(ar * 1000) / 1000 };
        var k = next.custom.findIndex(function (c) { return c.id === d.id; });
        if (k >= 0) { rec.h = next.custom[k].h; next.custom[k] = rec; } else next.custom.unshift(rec);
      } else {
        var b = d.base, o = next.items[d.id] || {};
        o.t = title !== b.title ? title : undefined; o.d = desc !== b.desc ? desc : undefined; o.c = cat !== b.cat ? cat : undefined; o.s = d.style !== b.style ? d.style : undefined;
        if (!sameRefs(refs, S.builtIn(d.id))) { o.p = refs; o.ar = Math.round(ar * 1000) / 1000; } else { o.p = undefined; o.ar = undefined; }
        Object.keys(o).forEach(function (kk) { if (o[kk] === undefined) delete o[kk]; });
        if (Object.keys(o).length) next.items[d.id] = o; else delete next.items[d.id];
      }
      return persist(next);
    }).then(function () {
      dropFiles(d.removed, site); toast(d.isNew ? 'Added. It is now on your website.' : 'Saved. Your website is updated.'); closeEditor(); renderProducts();
    }).catch(function (e) { edErr(/Wrong password/i.test(e.message) ? 'Your session expired — please log in again.' : 'Could not save: ' + e.message); var b2 = $('#ed-save'); if (b2) { b2.disabled = false; $('span', b2).textContent = d.isNew ? 'Add to website' : 'Save changes'; } }).then(function () { busy = false; });
  }
  function toggleHidden(hide) {
    var d = ed, next = JSON.parse(JSON.stringify(site)); next.items = next.items || {};
    var o = next.items[d.id] || {}; if (hide) o.h = 1; else delete o.h;
    if (Object.keys(o).length) next.items[d.id] = o; else delete next.items[d.id];
    busy = true; persist(next).then(function () { toast(hide ? 'Removed from your website. You can bring it back from “Removed”.' : 'It is showing on your website again.'); closeEditor(); renderProducts(); }).catch(function (e) { edErr('Could not save: ' + e.message); }).then(function () { busy = false; });
  }
  function deleteItem() {
    var d = ed;
    if (d.base) { if (!confirm('Remove “' + d.title + '” from your website?\n\nYou can bring it back any time from the “Removed” list.')) return; return toggleHidden(true); }
    if (!confirm('Delete “' + d.title + '” and its photos for good?\n\nThis cannot be undone.')) return;
    var next = JSON.parse(JSON.stringify(site)), gone = next.custom.filter(function (c) { return c.id === d.id; })[0];
    next.custom = next.custom.filter(function (c) { return c.id !== d.id; });
    busy = true; persist(next).then(function () { dropFiles((gone && gone.p) || [], site); toast('Deleted.'); closeEditor(); renderProducts(); }).catch(function (e) { edErr('Could not delete: ' + e.message); }).then(function () { busy = false; });
  }
  function restoreOriginal() {
    var d = ed; if (!confirm('Put “' + d.base.title + '” back to the original text and photos?')) return;
    var next = JSON.parse(JSON.stringify(site)), old = (next.items[d.id] || {}).p || []; delete next.items[d.id];
    busy = true; persist(next).then(function () { dropFiles(old, site); toast('Restored to the original.'); closeEditor(); renderProducts(); }).catch(function (e) { edErr('Could not save: ' + e.message); }).then(function () { busy = false; });
  }

  /* =====================================================================
     WEBSITE LOOK — 50 themes
     ===================================================================== */
  var MODE_NAME = { dark: 'Dark', light: 'Light', mixed: 'Dark + cream', inverse: 'Light + dark bands' };
  function miniSite(t) {
    var dark = t.mode === 'dark', light = t.mode === 'light', inv = t.mode === 'inverse';
    var b2 = dark ? t.bg2 : light ? t.bg2 : t.cream;       // second band
    return '<span class="mini" style="background:' + t.bg + '"><i class="m-hdr" style="background:' + t.hero + '"><b style="background:' + t.ah + '"></b><b style="background:' + t.ah2 + '"></b></i>' +
      '<i class="m-hero" style="background:' + t.hero + '"><u style="background:' + t.ah2 + '"></u><u style="background:#ffffff55"></u><em style="background:' + t.a + '"></em></i>' +
      '<i class="m-band" style="background:' + t.bg + '"><u style="background:' + t.ink + '"></u><u style="background:' + t.muted + '"></u></i>' +
      '<i class="m-band" style="background:' + t.cream + '"><u style="background:' + t.dink + '"></u><u style="background:' + t.terra + '"></u><s style="background:' + t.paper + ';border-color:' + t.dmuted + '55"></s><s style="background:' + t.paper + ';border-color:' + t.dmuted + '55"></s></i></span>';
  }
  function currentTheme() { return (site && site.theme) || 'classic-teak'; }
  function renderThemes() {
    var cur = S.read && window.SIW_findTheme(currentTheme()), sel = window.SIW_findTheme(themeSel || currentTheme());
    $('#th-now').innerHTML = 'On your website now: <b>' + esc(cur.name) + '</b>' + (liveNote() ? '' : '');
    var f = $('#th-feature');
    f.innerHTML = '<div class="th-prev" id="th-prev"><div class="tp-hdr"><b>Satish <em>Interior</em> World</b><span class="tp-nav"><i></i><i></i><i></i></span><span class="tp-btn">Enquire Now</span></div>' +
      '<div class="tp-hero"><small>THE WORKSHOP</small><h3>Made in Bengaluru.<br><em>Built for your walls.</em></h3><span class="tp-btn big">Get a free quote</span></div>' +
      '<div class="tp-main"><div class="tp-col"><small>OUR MATERIALS</small><h4>Every board. <em>Every timber.</em></h4><p>Pick the right material and your interiors last longer.</p></div>' +
      '<div class="tp-cards"><div class="tp-card"><i></i><b>Plywood</b><small>MR · BWR · BWP</small></div><div class="tp-card"><i></i><b>Solid wood</b><small>Teak · Rosewood</small></div></div></div>' +
      '<div class="tp-band"><small>THE COLLECTION</small><h4>Every design, <em>every angle.</em></h4></div></div>' +
      '<div class="th-sidebar"><div><span class="th-mode">' + esc(MODE_NAME[sel.mode]) + '</span><h3>' + esc(sel.name) + '</h3><p>' + (sel.id === currentTheme() ? 'This is the look your customers see now.' : 'Preview only — nothing changes on the website until you press Apply.') + '</p></div>' +
      '<div class="th-act"><button type="button" class="btn btn-brass" id="th-apply"' + (sel.id === currentTheme() ? ' disabled' : '') + '><span>' + (sel.id === currentTheme() ? 'In use on website' : 'Apply to website') + '</span></button>' +
      '<a class="btn btn-ghost btn-sm" id="th-open" href="index.html?theme=' + esc(sel.id) + '" target="_blank" rel="noopener">Preview on the website ↗</a></div></div>';
    window.SIW_applyTheme(sel, $('#th-prev'));
    $$('#th-chips button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === themeMode); });
    var list = TH.filter(function (t) { return themeMode === 'all' || t.mode === themeMode; });
    $('#th-grid').innerHTML = list.map(function (t) {
      var on = t.id === (themeSel || currentTheme()), live = t.id === currentTheme();
      return '<button type="button" class="th-card' + (on ? ' sel' : '') + '" role="option" aria-selected="' + on + '" data-id="' + t.id + '">' + miniSite(t) + '<span class="th-name"><b>' + esc(t.name) + '</b><small>' + esc(MODE_NAME[t.mode]) + '</small></span>' + (live ? '<i class="th-live">In use</i>' : '') + '</button>';
    }).join('');
  }
  $('#th-chips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { themeMode = b.dataset.m; renderThemes(); } });
  $('#th-grid').addEventListener('click', function (e) { var c = e.target.closest('.th-card'); if (c) { themeSel = c.dataset.id; renderThemes(); var f = $('#th-feature'); if (f && f.getBoundingClientRect().top < 0) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
  $('#th-feature').addEventListener('click', function (e) {
    var a = e.target.closest('#th-apply'); if (!a || a.disabled || busy) return;
    var next = JSON.parse(JSON.stringify(site)); next.theme = themeSel || 'classic-teak'; busy = true; a.disabled = true; $('span', a).textContent = 'Applying…';
    persist(next).then(function () { toast('Done — your website now uses “' + window.SIW_findTheme(site.theme).name + '”.'); themeSel = null; renderThemes(); }).catch(function (er) { toast('Could not apply: ' + er.message, true); renderThemes(); }).then(function () { busy = false; });
  });

  /* =====================================================================
     PASSWORD
     ===================================================================== */
  function strength(p) {
    var s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  }
  $('#pw-new').addEventListener('input', function () {
    var p = this.value, m = $('#pw-meter'); if (!p) { m.textContent = ''; return; }
    var s = strength(p), t = s <= 1 ? 'Weak — add more letters and numbers' : s <= 3 ? 'Okay — a longer password is stronger' : 'Strong';
    m.innerHTML = '<span class="pm pm' + Math.min(4, s) + '"><i></i><i></i><i></i><i></i></span> ' + t;
  });
  $('#pw-form').addEventListener('submit', function (e) {
    e.preventDefault(); var err = $('#pw-err'), ok = $('#pw-ok'), btn = $('#pw-go'); err.hidden = true; ok.hidden = true;
    var o = $('#pw-old').value, n = $('#pw-new').value, n2 = $('#pw-new2').value;
    if (n.length < 8) { err.textContent = 'The new password must be at least 8 characters.'; err.hidden = false; return; }
    if (n !== n2) { err.textContent = 'The two new passwords are not the same.'; err.hidden = false; return; }
    if (n === o) { err.textContent = 'The new password is the same as the old one.'; err.hidden = false; return; }
    btn.disabled = true; $('span', btn).textContent = 'Saving…';
    O.call('password', { newKey: n }, o).then(function () {
      O.setKey(n); $('#pw-form').reset(); $('#pw-meter').textContent = ''; ok.textContent = 'Done. Your password is changed — use the new one next time you log in.'; ok.hidden = false; toast('Password changed.');
    }).catch(function (ex) { err.textContent = /Wrong password/i.test(ex.message) ? 'The current password is not correct.' : ex.message; err.hidden = false; }).then(function () { btn.disabled = false; $('span', btn).textContent = 'Save new password'; });
  });
})();
