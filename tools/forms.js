// The quote and contact forms. WordPress used to receive them; here they go to FORM_URL.
(function () {
  var url = "%FORM_URL%", base = "%BASE%";
  document.addEventListener("submit", function (e) {
    var f = e.target; if (!f.classList || !f.classList.contains("wpforms-form")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!f.reportValidity()) return;
    if (!url) return alert("This is a test copy of the website, so the form isn't connected yet and nothing was sent. Please call (248) 821-7424.");
    var b = f.querySelector("[type=submit]"); b.disabled = true;
    fetch(url, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw 0; location.href = base + "/thank-you/"; })
      .catch(function () { b.disabled = false; alert("Sorry, that didn't go through. Please try again or call (248) 821-7424."); });
  }, true);
})();
