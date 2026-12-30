/* Stylissh Naari — the bag, on Shopify's own cart.
   Buttons carry data-add-to-bag="<variant id>". Every change goes to Shopify (/cart/add, /cart/change), which answers
   with the drawer's fresh HTML (sections/bag-drawer.liquid), so names, prices and stock are always Shopify's.
   Checkout submits the cart form to Shopify's checkout. */
(function () {
  'use strict';
  var R = window.SNRoutes, S = window.SNStrings;
  var drawer = document.querySelector('[data-bag-drawer]');
  var overlay = document.querySelector('[data-bag-overlay]');
  var lastFocus = null, busy = Promise.resolve();
  if (!drawer) return;

  function paint(html, count) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    ['[data-bag-items]', '[data-bag-foot]'].forEach(function (sel) {
      var from = doc.querySelector(sel), to = drawer.querySelector(sel);
      if (from && to) { to.innerHTML = from.innerHTML; to.hidden = from.hidden; }
    });
    var n = count == null ? Number((doc.querySelector('[data-bag-count]') || {}).textContent || 0) : count;
    renderCount(n);
  }
  function renderCount(n) {
    document.querySelectorAll('[data-bag-count]').forEach(function (el) { el.textContent = n; });
    document.querySelectorAll('[data-bag-badge]').forEach(function (el) { el.hidden = n === 0; });
    document.querySelectorAll('.bag-icon').forEach(function (el) { el.setAttribute('aria-label', 'Bag, ' + n + (n === 1 ? ' item' : ' items')); });
  }
  function currentCount() { var el = document.querySelector('[data-bag-count]'); return el ? Number(el.textContent) || 0 : 0; }
  function say(message) {
    var note = drawer.querySelector('[data-bag-checkout-note]') || null;
    var foot = drawer.querySelector('[data-bag-foot]');
    if (note && foot && !foot.hidden) { note.textContent = message; note.classList.add('is-error'); }
    else { var p = document.createElement('p'); p.className = 'bag-drawer__note is-error'; p.setAttribute('role', 'alert'); p.textContent = message; drawer.querySelector('[data-bag-items]').appendChild(p); }
  }
  // One request at a time, so quick taps never race each other
  function send(url, body) {
    body.sections = ['bag-drawer'];
    body.sections_url = R.root;
    busy = busy.catch(function () {}).then(function () {
      return fetch(url + '.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.description || d.message || S.error); return d; }); });
    });
    return busy;
  }
  function refresh() {
    return fetch(R.root + '?section_id=bag-drawer').then(function (r) { if (!r.ok) throw new Error(); return r.text(); }).then(function (h) { paint(h); });
  }

  function openDrawer() {
    if (drawer.classList.contains('is-open')) return;
    lastFocus = document.activeElement;
    drawer.hidden = false; overlay.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('is-open'); overlay.classList.add('is-open'); });
    document.body.classList.add('no-scroll');
    setTimeout(function () { var c = drawer.querySelector('[data-bag-close]'); if (c) c.focus(); }, 60);
  }
  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.classList.remove('is-open'); overlay.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setTimeout(function () { drawer.hidden = true; overlay.hidden = true; }, 400);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function add(id, qty) {
    return send(R.cartAdd, { items: [{ id: Number(id), quantity: qty || 1 }] }).then(function (d) { paint(d.sections['bag-drawer']); });
  }
  function change(line, qty) {
    return send(R.cartChange, { id: line, quantity: qty }).then(function (d) {
      if (d.sections && d.sections['bag-drawer']) paint(d.sections['bag-drawer'], d.item_count);
      if (document.querySelector('[data-cart-page]')) window.location.reload();
      if (d.errors) say(typeof d.errors === 'string' ? d.errors : S.error);
    }).catch(function (e) {
      return refresh().catch(function () {}).then(function () {
        say(e.message || S.error);
        var page = document.querySelector('[data-cart-error]'); if (page) { page.textContent = e.message || S.error; page.classList.add('is-error'); }
      });
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-bag-open]')) { e.preventDefault(); openDrawer(); return; }
    if (t.closest('[data-bag-close]') || t.closest('[data-bag-overlay]')) { closeDrawer(); return; }

    var adder = t.closest('[data-add-to-bag]');
    if (adder && !adder.disabled) {
      var box = document.querySelector('[data-bag-quantity]');
      var qty = box && adder.hasAttribute('data-product-button') ? Math.max(1, parseInt(box.value, 10) || 1) : 1;
      var before = currentCount();
      renderCount(before + qty); // optimistic: the count changes immediately
      var label = adder.getAttribute('data-add-label') || adder.textContent;
      adder.textContent = S.added;
      adder.classList.add('is-added');
      setTimeout(function () { if (adder.classList.contains('is-added')) { adder.textContent = label; adder.classList.remove('is-added'); } }, 2000);
      add(adder.getAttribute('data-add-to-bag'), qty).then(openDrawer).catch(function (err) {
        renderCount(before); adder.textContent = label; adder.classList.remove('is-added');
        openDrawer(); say(err.message || S.error);
      });
      return;
    }
    var stepper = t.closest('[data-bag-step]');
    if (stepper) { change(stepper.getAttribute('data-line'), Number(stepper.getAttribute('data-bag-step'))); return; }
    var remover = t.closest('[data-bag-remove]');
    if (remover) change(remover.getAttribute('data-bag-remove'), 0);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
    if (e.key === 'Tab' && !drawer.hidden) {
      var f = Array.prototype.filter.call(drawer.querySelectorAll('a[href], button:not([disabled])'), function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  // Back from checkout, the browser may show a remembered page: ask Shopify again
  window.addEventListener('pageshow', function (e) { if (e.persisted) refresh().catch(function () {}); });

  renderCount(currentCount());
  window.SNBag = { add: add, count: currentCount, open: openDrawer, close: closeDrawer };
  if (/[?&]bag=open\b/.test(location.search)) openDrawer();
})();
