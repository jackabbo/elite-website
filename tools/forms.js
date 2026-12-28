// The quote and contact forms. WordPress used to receive them; here Web3Forms emails them to the office.
// The access key is meant to be public: it can only send mail to the address it was made for.
(function () {
  var key = "%FORM_KEY%", base = "%BASE%", phone = "(248) 821-7424";
  function read(f) {
    var out = {}, trap = false;
    f.querySelectorAll(".wpforms-field").forEach(function (box) {
      if (/layout|hidden/.test(box.dataset.fieldType || "")) return;
      var l = box.querySelector(".wpforms-field-label");
      if (l && l.getAttribute("aria-hidden") === "true") { box.querySelectorAll("input").forEach(function (i) { if (i.value) trap = true; }); return; } // boxes people can't see; only robots fill them in
      var name = l ? l.textContent.replace(/\*/g, "").trim() : "";
      var v = []; box.querySelectorAll("input,textarea,select").forEach(function (i) {
        if (i.type === "hidden" || (/checkbox|radio/.test(i.type) && !i.checked)) return;
        if (i.value.trim()) v.push(i.type === "checkbox" ? "Yes" : i.value.trim());
      });
      if (name && v.length) out[name] = v.join(/address/i.test(name) && v.length > 1 ? ", " : " ");
    });
    return { fields: out, trap: trap };
  }
  document.addEventListener("submit", function (e) {
    var f = e.target; if (!f.classList || !f.classList.contains("wpforms-form")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!f.reportValidity()) return;
    if (!key) return alert("This is a test copy of the website, so the form isn't connected yet and nothing was sent. Please call " + phone + ".");
    try { send(f); } catch (err) { failed(); throw err; }
  }, true);
  function failed() { alert("Sorry, that didn't go through. Please try again or call " + phone + "."); }
  function send(f) {
    var r = read(f), d = r.fields, quote = /quote/.test(location.pathname), who = d["Name"] || [d["First Name"], d["Last Name"]].join(" ").trim();
    var body = JSON.stringify(Object.assign({ access_key: key, subject: (r.trap ? "[Possible spam] " : "") + (quote ? "Quote request" : "Website message") + " from " + who, from_name: "Elite Parking website", replyto: d["Email Address"] }, d));
    var b = f.querySelector("[type=submit]"), text = b.textContent; b.disabled = true; b.textContent = "Sending...";
    fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: body })
      .then(function (x) { return x.json(); }).then(function (x) { if (!x.success) throw 0; location.href = base + "/thank-you/"; })
      .catch(function () { b.disabled = false; b.textContent = text; failed(); });
  }
})();
