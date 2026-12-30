/* Options on the product page (size, colour): keeps price, stock, photo, buttons and the address in step. */
(function () {
  'use strict';
  var box = document.querySelector('[data-product-options]');
  var data = document.querySelector('[data-product-variants]');
  if (!box || !data) return;
  var variants = JSON.parse(data.textContent), S = window.SNStrings;
  var note = box.querySelector('[data-option-note]');
  var gallery = document.querySelector('[data-gallery]');

  function chosen() {
    return Array.prototype.map.call(box.querySelectorAll('[data-option]'), function (f) { var i = f.querySelector('input:checked'); return i ? i.value : null; });
  }
  function update() {
    var want = chosen();
    box.querySelectorAll('[data-option]').forEach(function (f, i) { f.querySelector('[data-option-label]').textContent = want[i] || ''; });
    var v = variants.filter(function (x) { return x.options.every(function (o, i) { return o === want[i]; }); })[0];
    document.querySelectorAll('[data-product-button]').forEach(function (b) {
      var ok = !!(v && v.available);
      b.disabled = !ok;
      b.classList.remove('is-added');
      if (v) b.setAttribute('data-add-to-bag', v.id);
      b.textContent = ok ? S.addToBag : v ? S.soldOut : S.unavailable;
    });
    note.hidden = !!v; note.textContent = v ? '' : S.unavailable;
    if (!v) return;
    document.querySelectorAll('[data-variant-price-text]').forEach(function (el) { el.textContent = v.price; });
    document.querySelectorAll('[data-variant-compare]').forEach(function (el) { el.hidden = !v.was; el.textContent = v.was || ''; });
    document.querySelectorAll('[data-variant-id]').forEach(function (el) { el.value = v.id; });
    if (v.slide != null && gallery && gallery.snGo) gallery.snGo(v.slide);
    var url = new URL(location.href); url.searchParams.set('variant', v.id); history.replaceState(null, '', url);
  }
  box.addEventListener('change', update);
})();
