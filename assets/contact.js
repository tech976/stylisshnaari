/* Stylissh Naari — contact form: accessible checks in the browser, then Shopify's contact form sends the message. */
(function () {
  'use strict';

  var form = document.querySelector('[data-contact-form]');
  if (!form) return;
  var status = form.querySelector('[data-contact-status]');
  var submit = form.querySelector('[data-contact-submit]');
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var rules = {
    name: function (v) { return v ? '' : 'Enter your full name.'; },
    email: function (v) { return !v ? 'Enter your email address.' : emailPattern.test(v) ? '' : 'Enter an email address like name@example.com.'; },
    order: function () { return ''; },
    topic: function (v) { return v ? '' : 'Choose what your enquiry is about.'; },
    message: function (v) { return !v ? 'Write your message.' : v.length < 10 ? 'Add a little more detail so we can help (at least 10 characters).' : ''; },
  };

  function check(input) {
    var rule = rules[input.getAttribute('data-rule')];
    if (!rule) return '';
    var message = rule(input.value.trim());
    var field = input.closest('[data-field]');
    var error = field.querySelector('[data-error]');
    field.classList.toggle('is-invalid', !!message);
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    error.textContent = message;
    error.hidden = !message;
    return message;
  }

  var inputs = Array.prototype.slice.call(form.querySelectorAll('[data-rule]'));
  inputs.forEach(function (input) {
    // Errors appear on submit or when leaving a field; once shown, they clear as soon as the value is fixed
    input.addEventListener('blur', function () { if (input.value.trim() || input.hasAttribute('aria-invalid')) check(input); });
    input.addEventListener('input', function () { if (input.hasAttribute('aria-invalid')) check(input); });
    input.addEventListener('change', function () { if (input.hasAttribute('aria-invalid')) check(input); });
  });

  if (!status.hidden) status.focus(); // Shopify's answer, after the page reloads

  form.addEventListener('submit', function (e) {
    var firstBad = null;
    inputs.forEach(function (input) { if (check(input) && !firstBad) firstBad = input; });
    if (firstBad) { e.preventDefault(); status.hidden = true; firstBad.focus(); return; }

    submit.disabled = true; submit.setAttribute('aria-busy', 'true'); submit.textContent = 'Sending…';
  });
})();
