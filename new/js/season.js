/* Christmas wording that changes by itself on the right day (US Eastern),
   the same clock and dates as /holiday-bar.js on the guide pages:
   - up to and including 4 Dec: printed copies still make it for Christmas;
   - 5-24 Dec: only the emailed PDF makes it, so say that instead;
   - from 25 Dec (and before 20 Oct): no Christmas wording at all.
   Elements opt in with data-season="before|after" text, or are hidden by
   data-season-hide when the season is over. Never throws. */
(function () {
  function easternToday() {
    try {
      var p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      var get = function (t) { return (p.find(function (x) { return x.type === t; }) || {}).value; };
      return get("year") + "-" + get("month") + "-" + get("day");
    } catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  try {
    var today = easternToday(), y = today.slice(0, 4);
    var phase = (today < y + "-10-20" || today > y + "-12-24") ? "off" : (today <= y + "-12-04" ? "before" : "after");
    var els = document.querySelectorAll("[data-season-before]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var txt = phase === "before" ? el.getAttribute("data-season-before") : phase === "after" ? el.getAttribute("data-season-after") : (el.getAttribute("data-season-off") || "");
      if (txt) { el.innerHTML = txt; el.hidden = false; }
      else if (el.hasAttribute("data-season-hide")) el.hidden = true;
      else el.innerHTML = "";
    }
  } catch (e) { /* wording only - never break the page */ }
})();
