/* The wishlist page: fetches a card for each saree saved in this browser, then shop.js shows, sorts and counts them. */
(function () {
  'use strict';
  var KEY = 'sn-wishlist';
  var grid = document.querySelector('[data-wishlist-grid]');
  if (!grid) return;
  var list;
  try { list = JSON.parse(localStorage.getItem(KEY)); } catch (e) { list = null; }
  if (!Array.isArray(list)) list = [];
  var root = window.SNRoutes.root.replace(/\/$/, '');
  Promise.all(list.map(function (handle) {
    return fetch(root + '/products/' + encodeURIComponent(handle) + '?section_id=product-card-ajax')
      .then(function (r) { return r.ok ? r.text() : r.status === 404 ? null : ''; })
      .catch(function () { return ''; });
  })).then(function (cards) {
    // a saree removed from the shop (404) leaves the list; a failed request leaves it alone
    var kept = list.filter(function (h, i) { return cards[i] !== null; });
    if (kept.length !== list.length) { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* private mode */ } }
    cards.filter(Boolean).forEach(function (html) {
      var card = new DOMParser().parseFromString(html, 'text/html').querySelector('.product-card');
      if (card) grid.appendChild(card);
    });
    window.dispatchEvent(new StorageEvent('storage', { key: KEY })); // shop.js repaints
  });
})();
