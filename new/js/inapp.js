/* ==========================================================================
   Crayonauts – getting TikTok visitors to the photo step
   --------------------------------------------------------------------------
   Inside the TikTok app, links open in TikTok's own browser. It shows our
   homepage, but blocks the order page (/new/create.html) with "Open this link
   in your browser" - Jonathan saw it on his Android phone on 11 Dec. In
   December 196 TikTok visitors landed and only 1 uploaded a photo.

   So when the page is open inside TikTok, a tap on any "upload / make the
   book" link does not go to the blocked page. Instead:
     - Android: it opens the same link in Chrome straight away (an intent
       link), and the sheet below stays up in case that does not work;
     - iPhone: a sheet with "Open in Safari" and "Copy link", plus the
       three-dot "Open in browser" tip.
   Everyone else (Safari, Chrome, Facebook, Instagram...) is untouched.

   Also: on phones, a "See 2 pages free" button stays at the bottom of the
   screen once the top button has scrolled away, for every visitor.
   Never throws; if anything here fails, the links work as before.
   ========================================================================== */
(function () {
  "use strict";

  // The styles live here too, so this whole feature is one file.
  try {
    var st = document.createElement("style");
    st.textContent = "/* ---------- Sticky \"See 2 pages free\" (phones only; new/js/inapp.js) ---------- */\n.sticky-cta {\n  position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;\n  padding: 10px 16px calc(10px + env(safe-area-inset-bottom));\n  background: rgba(253, 248, 240, .96); border-top: 1px solid var(--line);\n  display: flex; justify-content: center;\n}\n.sticky-cta[hidden] { display: none; }\n.sticky-cta .btn-primary { width: 100%; max-width: 420px; }\nbody:has(.sticky-cta) { padding-bottom: 92px; }\n@media (min-width: 960px) {\n  .sticky-cta { display: none !important; }\n  body:has(.sticky-cta) { padding-bottom: 0; }\n}\n\n/* ---------- \"Open in your browser\" sheet inside TikTok (new/js/inapp.js) ---------- */\n.inapp-sheet {\n  position: fixed; inset: 0; z-index: 100; background: rgba(36, 38, 54, .55);\n  display: flex; align-items: flex-end; justify-content: center;\n}\n.inapp-sheet[hidden] { display: none; }\n.inapp-card {\n  position: relative; width: 100%; max-width: 480px; box-sizing: border-box;\n  background: var(--cream); border-radius: var(--radius) var(--radius) 0 0;\n  padding: 24px 20px calc(20px + env(safe-area-inset-bottom));\n  display: flex; flex-direction: column; gap: 12px;\n}\n.inapp-card h2 { margin: 0; font-size: 21px; line-height: 1.25; padding-right: 32px; }\n.inapp-card p { margin: 0; line-height: 1.45; }\n.inapp-close {\n  position: absolute; top: 10px; right: 12px; width: 40px; height: 40px;\n  border: 0; background: transparent; font-size: 28px; color: var(--muted); cursor: pointer;\n}\n.inapp-copy {\n  border: 2px solid var(--ink); background: #fff; color: var(--ink); border-radius: 999px;\n  padding: 13px 16px; font: inherit; font-weight: 700; cursor: pointer;\n}\n";
    document.head.appendChild(st);
  } catch (e) { /* unstyled is still usable */ }

  var ua = navigator.userAgent || "";
  // TikTok's in-app browser marks itself in the user agent.
  var inTikTok = /musical_ly|Bytedance|BytedanceWebview|TikTok|trill_/i.test(ua);
  var isAndroid = /Android/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua);

  function absolute(href) {
    try { return new URL(href, location.href).href; } catch (e) { return href; }
  }
  function isCreateLink(a) {
    return !!(a && a.getAttribute && /create\.html/.test(a.getAttribute("href") || ""));
  }

  /* ---------- the sheet shown inside TikTok ---------- */
  var sheet = null;
  function showSheet(url) {
    try {
      if (!sheet) {
        sheet = document.createElement("div");
        sheet.className = "inapp-sheet";
        sheet.setAttribute("role", "dialog");
        sheet.setAttribute("aria-modal", "true");
        sheet.setAttribute("aria-labelledby", "inapp-title");
        sheet.innerHTML =
          '<div class="inapp-card">' +
            '<button type="button" class="inapp-close" aria-label="Close">&times;</button>' +
            '<h2 id="inapp-title">Open in your browser to upload a photo</h2>' +
            '<p>TikTok’s built-in browser can’t open the photo step. It takes one tap in ' +
              (isIOS ? "Safari" : "Chrome") + ', and your 2 free pages are waiting there.</p>' +
            '<a class="btn-primary inapp-open" href="#">Open in ' + (isIOS ? "Safari" : "Chrome") + '</a>' +
            '<button type="button" class="inapp-copy">Copy link</button>' +
            '<p class="tiny inapp-tip">Or tap <strong>•••</strong> at the top right and choose <strong>Open in browser</strong>.</p>' +
          '</div>';
        document.body.appendChild(sheet);
        sheet.querySelector(".inapp-close").addEventListener("click", function () { sheet.hidden = true; });
        sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.hidden = true; });
      }
      var open = sheet.querySelector(".inapp-open");
      open.setAttribute("href", outsideLink(url));
      var copy = sheet.querySelector(".inapp-copy");
      copy.textContent = "Copy link";
      copy.onclick = function () { copyText(url, copy); };
      sheet.hidden = false;
    } catch (e) { location.href = url; }
  }

  // The link that leaves TikTok for the phone's real browser.
  function outsideLink(url) {
    try {
      var u = new URL(url);
      if (isAndroid) {
        return "intent://" + u.host + u.pathname + u.search +
          "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" +
          encodeURIComponent(url) + ";end";
      }
      if (isIOS) return "x-safari-" + url; // x-safari-https://... opens Safari on recent iPhones
    } catch (e) {}
    return url;
  }

  function copyText(text, btn) {
    function done(ok) { btn.textContent = ok ? "Copied – now paste it in your browser" : text; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback()); });
        return;
      }
    } catch (e) {}
    done(fallback());
    function fallback() {
      try {
        var t = document.createElement("textarea");
        t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(t);
        return ok;
      } catch (e) { return false; }
    }
  }

  if (inTikTok) {
    document.addEventListener("click", function (e) {
      try {
        var a = e.target && e.target.closest ? e.target.closest("a") : null;
        if (!isCreateLink(a)) return;
        e.preventDefault();
        var url = absolute(a.getAttribute("href"));
        showSheet(url);
        if (isAndroid) location.href = outsideLink(url); // straight to Chrome; the sheet stays as a fallback
      } catch (err) { /* fall through to the normal link */ }
    }, true);
  }

  /* ---------- sticky "See 2 pages free" button on phones ---------- */
  try {
    var hero = document.querySelector(".hero-title");
    var heroBtn = hero && hero.parentNode ? hero.parentNode.querySelector("a.btn-primary") : null;
    if (heroBtn && "IntersectionObserver" in window) {
      var bar = document.createElement("div");
      bar.className = "sticky-cta";
      bar.hidden = true;
      var link = document.createElement("a");
      link.className = "btn-primary";
      link.textContent = "See 2 pages free";
      link.setAttribute("href", heroBtn.getAttribute("href")); // same tracked link as the top button
      bar.appendChild(link);
      document.body.appendChild(bar);
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { bar.hidden = en.isIntersecting; });
      }).observe(heroBtn);
    }
  } catch (e) { /* the page works without it */ }
})();
