/* New Year's strip for soheililabs.com. Shows from 26 Dec 2026 until the end
   of 2 Jan 2027, Central time, and does nothing outside that window, so the
   site returns to normal without another deploy. ?ny-now=<ISO time> previews
   another moment, for checking the countdown and the after-midnight text. */
(function () {
  var START = Date.parse('2026-12-26T06:00:00Z');   // 26 Dec, 00:00 Central
  var MIDNIGHT = Date.parse('2027-01-01T06:00:00Z'); // 1 Jan, 00:00 Central
  var END = Date.parse('2027-01-03T06:00:00Z');     // 3 Jan, 00:00 Central
  var KEY = 'sl-new-year-2027-dismissed';

  var offset = 0;
  var preview = /[?&]ny-now=([^&]+)/.exec(location.search);
  if (preview) {
    var t = Date.parse(decodeURIComponent(preview[1]));
    if (!isNaN(t)) offset = t - Date.now();
  }
  function now() { return Date.now() + offset; }

  if (now() < START || now() >= END) return;
  try { if (!preview && localStorage.getItem(KEY)) return; } catch (e) {}

  function countdown(ms) {
    var mins = Math.ceil(ms / 60000);
    if (mins <= 1) return 'Less than a minute to midnight, Central time';
    if (mins < 60) return mins + ' minutes to midnight, Central time';
    function n(v, one) { return v + ' ' + one + (v === 1 ? '' : 's'); }
    var d = Math.floor(mins / 1440), h = Math.floor(mins % 1440 / 60), m = mins % 60;
    var parts = d ? [n(d, 'day'), h && n(h, 'hour')] : [n(h, 'hour'), m && n(m, 'minute')];
    return parts.filter(Boolean).join(' ') + ' to midnight, Central time';
  }

  function build() {
    var strip = document.createElement('aside');
    strip.className = 'ny-strip';
    strip.setAttribute('aria-label', 'New Year message');
    strip.innerHTML =
      '<div class="wrap ny-row">' +
        '<span class="ny-year" aria-hidden="true">202<span class="ny-digit"><span>6</span><span>7</span></span></span>' +
        '<p class="ny-msg"></p>' +
        '<span class="ny-count"></span>' +
        '<a class="ny-link" href="/products.html">See what we built in 2026</a>' +
      '</div>' +
      '<button class="ny-close" type="button" aria-label="Close the New Year message">\u00d7</button>';

    var msg = strip.querySelector('.ny-msg');
    var count = strip.querySelector('.ny-count');
    function update() {
      var left = MIDNIGHT - now();
      if (left > 0) {
        msg.textContent = 'Thank you for building with us this year.';
        count.textContent = countdown(left);
      } else {
        msg.textContent = 'Happy New Year from Soheili Labs.';
        count.textContent = 'Here\u2019s to a useful 2027.';
      }
    }
    update();
    var timer = setInterval(update, 15000);

    strip.querySelector('.ny-close').addEventListener('click', function () {
      clearInterval(timer);
      try { localStorage.setItem(KEY, '1'); } catch (e) {}
      strip.remove();
      var main = document.getElementById('main');
      if (main) main.focus();
    });

    // Sits after the skip link, so "Skip to content" stays the first tab stop.
    var skip = document.querySelector('.skip-link');
    if (skip && skip.nextSibling) skip.parentNode.insertBefore(strip, skip.nextSibling);
    else document.body.insertBefore(strip, document.body.firstChild);

    // The year rolls once per visit, not on every page.
    var rolled = false;
    try { rolled = !!sessionStorage.getItem(KEY + '-rolled'); sessionStorage.setItem(KEY + '-rolled', '1'); } catch (e) {}
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rolled || reduce) {
      strip.classList.add('ny-rolled');
    } else {
      setTimeout(function () { strip.classList.add('ny-rolled'); }, 700);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
