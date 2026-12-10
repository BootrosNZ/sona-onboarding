// SONA Wealth fact find: renderer, logic, validation and submit.
(function () {
  "use strict";

  const FORM = window.FACT_FIND;
  const CONFIG = window.SONA_CONFIG || {};
  const STORE_KEY = "sona-fact-find-v1";
  const pages = FORM.pages;

  let answers = load();
  let current = 0;

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };

  // ---------- persistence (best effort) ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(answers)); } catch { /* storage unavailable */ }
  }
  function clearSaved() {
    try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
  }

  const visible = (f) => !f.show || f.show(answers);
  const money = (v) => (v === "" || v == null ? "" : Number(v).toLocaleString("en-NZ"));
  const digits = (s) => String(s).replace(/[^\d.]/g, "");

  // ---------- rendering ----------
  const root = document.getElementById("app");

  const pad = (n) => String(n).padStart(2, "0");

  function render() {
    root.innerHTML = "";
    const page = pages[current];
    root.append(runhead(page), page.intro ? intro() : "");

    const step = el("section", { class: "step", "aria-labelledby": `h-${page.id}` });
    step.append(el("p", { class: "num", "aria-hidden": "true" }, pad(current + 1)));
    step.append(el("h2", { id: `h-${page.id}`, tabindex: "-1" }, page.title));
    if (page.image) step.append(el("img", { class: "band", src: page.image.src, alt: page.image.alt, loading: "lazy" }));

    const grid = el("div", { class: "grid" });
    page.fields.forEach((f) => { if (visible(f)) grid.append(field(f)); });
    step.append(grid, nav());
    root.append(step);
  }

  // Running head, as in the PDF templates, with the progress drawn on its rule.
  function runhead(page) {
    const pct = Math.round(((current + 1) / pages.length) * 100);
    return el("div", { class: "runhead" },
      el("div", { class: "runhead-text" },
        el("span", {}, page.intro ? "Fact find" : page.title),
        el("span", {}, `${pad(current + 1)} / ${pad(pages.length)}`)),
      el("div", { class: "track", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct,
        "aria-label": `Step ${current + 1} of ${pages.length}` }, el("span", { style: `width:${pct}%` })));
  }

  function intro() {
    return el("header", { class: "intro" },
      el("img", { class: "cover", src: "assets/cover.webp", alt: "" }),
      el("p", { class: "brandline" }, "SONA Wealth"),
      el("h1", {}, "Good to meet you"),
      el("div", { class: "letter" },
        el("figure", {},
          el("img", { class: "portrait", src: "assets/sam-portrait.webp", alt: "Sam Fulcher", width: 249, height: 293 }),
          el("figcaption", {}, el("strong", {}, "Sam Fulcher"), el("br"), "Financial Planner and Adviser, SONA Wealth")),
        el("div", {},
          el("p", {}, "Kia ora,"),
          el("p", {}, "Before we meet, I'd like to understand where you are today and where you want to get to. That way our time together is spent on your plan, not paperwork."),
          el("p", {}, "This takes 10 to 15 minutes. If you don't know a figure exactly, a best guess is fine, and everything you share stays confidential."),
          el("p", { class: "sign" }, "Sam"))));
  }

  function label(f, forId) {
    return el(forId ? "label" : "legend", { class: "q", for: forId },
      f.label, f.required ? el("span", { class: "req", "aria-hidden": "true" }, " *") : null);
  }

  function field(f) {
    const id = `f-${f.id}`;
    const wrap = el("div", { class: `field${f.half ? " half" : ""}`, "data-field": f.id });
    const hint = f.hint ? el("p", { class: "hint", id: `${id}-hint` }, f.hint) : "";
    const err = el("p", { class: "error", id: `${id}-err`, role: "alert" });
    const described = [hint && `${id}-hint`, `${id}-err`].filter(Boolean).join(" ");

    if (f.type === "note") return el("p", { class: "note full", html: f.text });
    if (f.type === "total") {
      wrap.classList.add("total");
      wrap.append(el("span", {}, f.label), el("strong", { id: "spend-total" }, `$${money(spendTotal())}`));
      return wrap;
    }

    const set = (v) => { answers[f.id] = v; save(); clearErr(wrap); };
    const reRender = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

    if (f.type === "radio" || f.type === "checkbox") {
      const fs = el("fieldset", { "aria-describedby": described });
      fs.append(label(f), hint);
      const opts = el("div", { class: `options${f.inline ? " inline" : ""}` });
      f.options.forEach((o, i) => {
        const oid = `${id}-${i}`;
        const checked = f.type === "radio" ? answers[f.id] === o : (answers[f.id] || []).includes(o);
        const input = el("input", { type: f.type, id: oid, name: f.id, value: o, checked,
          onchange: () => {
            if (f.type === "radio") set(o);
            else {
              let list = (answers[f.id] || []).filter((x) => x !== o);
              if (input.checked) list.push(o);
              set(list);
            }
            reRender();
            const again = document.getElementById(oid);
            if (again) again.focus({ preventScroll: true });
          } });
        opts.append(el("label", { class: "option", for: oid }, input, el("span", {}, o)));
      });
      fs.append(opts, err);
      wrap.append(fs);
      return wrap;
    }

    if (f.type === "consent") {
      const fs = el("fieldset", { "aria-describedby": described });
      fs.append(label(f));
      const input = el("input", { type: "checkbox", id, checked: answers[f.id] === true,
        onchange: () => set(input.checked) });
      fs.append(el("label", { class: "option consent", for: id }, input, el("span", {}, f.text)), err);
      wrap.append(fs);
      return wrap;
    }

    let input;
    if (f.type === "textarea") {
      input = el("textarea", { id, rows: 3, placeholder: f.placeholder, "aria-describedby": described,
        oninput: (e) => set(e.target.value) });
      input.value = answers[f.id] || "";
    } else if (f.type === "money") {
      input = el("input", { id, type: "text", inputmode: "numeric", "aria-describedby": described,
        oninput: (e) => {
          const raw = digits(e.target.value);
          set(raw);
          e.target.value = raw ? money(raw) : "";
          const t = document.getElementById("spend-total");
          if (t && f.group === "spending") t.textContent = `$${money(spendTotal())}`;
        } });
      input.value = money(answers[f.id]);
      const box = el("div", { class: "prefix" }, el("span", { "aria-hidden": "true" }, "$"), input);
      wrap.append(label(f, id), hint, box, err);
      return wrap;
    } else {
      const type = { text: "text", email: "email", tel: "tel", date: "date", number: "number" }[f.type];
      input = el("input", { id, type, placeholder: f.placeholder, autocomplete: f.autocomplete, min: f.min, max: f.max,
        inputmode: f.type === "number" ? "numeric" : undefined, "aria-describedby": described,
        oninput: (e) => {
          set(e.target.value);
          // Re-render only when the "Their ages" question should appear or disappear.
          if (f.id === "dependants" && String(Number(e.target.value) > 0) !== wrap.dataset.showAges) {
            reRender();
            document.getElementById(id).focus();
          }
        } });
      if (f.id === "dependants") wrap.dataset.showAges = String(Number(answers.dependants) > 0);
      input.value = answers[f.id] || "";
    }
    wrap.append(label(f, id), hint, input, err);
    return wrap;
  }

  function spendTotal() {
    return pages.find((p) => p.id === "spending").fields
      .filter((f) => f.group === "spending" && f.type === "money")
      .reduce((s, f) => s + (Number(answers[f.id]) || 0), 0);
  }

  function nav() {
    const last = current === pages.length - 1;
    return el("div", { class: "nav" },
      current > 0 ? el("button", { type: "button", class: "btn back", onclick: () => go(current - 1) }, el("span", { "aria-hidden": "true" }, "⟵ "), "Back") : el("span"),
      el("button", { type: "button", class: "btn primary", id: "next", onclick: last ? submit : next },
        last ? "Send my fact find" : "Continue", el("span", { class: "arrow", "aria-hidden": "true" }, "⟶")));
  }

  // ---------- validation ----------
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE = /^\+?[\d\s()-]{7,}$/;

  function problem(f) {
    const v = answers[f.id];
    const empty = v == null || v === "" || v === false || (Array.isArray(v) && v.length === 0);
    if (f.required && empty) {
      if (f.type === "consent") return "Please tick to continue.";
      if (f.type === "checkbox") return "Please choose at least one.";
      if (f.type === "radio") return "Please choose one.";
      return "Please fill this in.";
    }
    if (!empty && f.type === "email" && !EMAIL.test(v)) return "Please check this email address.";
    if (!empty && f.type === "tel" && !PHONE.test(v)) return "Please check this phone number.";
    if (!empty && f.type === "date" && new Date(v) > new Date()) return "This date is in the future.";
    return "";
  }

  function clearErr(wrap) {
    wrap.classList.remove("invalid");
    const e = wrap.querySelector(".error");
    if (e) e.textContent = "";
  }

  function validate() {
    let first = null;
    pages[current].fields.filter(visible).forEach((f) => {
      const msg = problem(f);
      const wrap = root.querySelector(`[data-field="${f.id}"]`);
      if (!wrap) return;
      if (msg) {
        wrap.classList.add("invalid");
        wrap.querySelector(".error").textContent = msg;
        first = first || wrap;
      } else clearErr(wrap);
    });
    if (first) {
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = first.querySelector("input, textarea");
      if (focusable) focusable.focus({ preventScroll: true });
    }
    return !first;
  }

  function next() { if (validate()) go(current + 1); }

  function go(i) {
    current = i;
    render();
    window.scrollTo({ top: 0 });
    const h = root.querySelector("h2");
    if (h && i > 0) h.focus({ preventScroll: true });
  }

  // ---------- submit ----------
  function payload() {
    const out = { form: FORM.title, submitted_at: new Date().toISOString() };
    pages.forEach((p) => p.fields.filter(visible).forEach((f) => {
      if (!f.label || f.type === "total") return;
      const v = answers[f.id];
      if (v == null || v === "" || (Array.isArray(v) && !v.length)) return;
      const key = `${p.title}: ${f.label}`;
      out[key] = Array.isArray(v) ? v.join(", ") : f.type === "money" ? `$${money(v)}` : v === true ? "Yes" : v;
    }));
    if (spendingNow(answers)) out["Spending: Monthly total"] = `$${money(spendTotal())}`;
    const trap = document.getElementById("hp-website");
    if (trap && trap.value) out._hp = trap.value;
    return out;
  }

  async function submit() {
    if (!validate()) return;
    const btn = document.getElementById("next");
    btn.disabled = true;
    btn.textContent = "Sending…";
    const data = payload();

    if (!CONFIG.submitEndpoint) {
      console.info("Preview mode: no submitEndpoint set. Payload:", data);
      return done(true);
    }
    try {
      // Sent as text/plain so the browser makes a simple request (Google Apps Script
      // doesn't answer CORS preflight checks). The body is still JSON.
      const res = await fetch(CONFIG.submitEndpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(data),
        redirect: "follow",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.ok !== true) throw new Error(`HTTP ${res.status}`);
      done(false);
    } catch (e) {
      console.error(e);
      btn.disabled = false;
      btn.textContent = "Send my fact find ⟶";
      const msg = root.querySelector(".send-error") || el("p", { class: "send-error", role: "alert" });
      msg.innerHTML = "Sorry, that didn't send. Please try again, or email <a href=\"mailto:sam@sona.nz\">sam@sona.nz</a>.";
      btn.closest(".nav").before(msg);
    }
  }

  function done(preview) {
    const name = answers.first_name;
    clearSaved();
    answers = {};
    root.innerHTML = "";
    root.append(el("div", { class: "runhead" },
      el("div", { class: "runhead-text" }, el("span", {}, "Thank you"), el("span", {}, "Done")),
      el("div", { class: "track" }, el("span", { style: "width:100%" }))));
    root.append(el("section", { class: "step thanks" },
      el("p", { class: "num", "aria-hidden": "true" }, "\u2713"),
      el("h2", { tabindex: "-1" }, name ? `Thank you, ${name}` : "Thank you"),
      el("div", { class: "letter" },
        el("figure", {}, el("img", { class: "portrait", src: "assets/sam-portrait.webp", alt: "Sam Fulcher", width: 249, height: 293 })),
        el("div", {},
          el("p", {}, "Your fact find is with me. I'll review it and prepare your financial plan."),
          el("p", {}, "Next step: book your financial planning call at a time that suits you."),
          el("a", { class: "btn primary", href: FORM.bookingUrl, target: "_blank", rel: "noopener" },
            "Book my planning call", el("span", { class: "arrow", "aria-hidden": "true" }, "\u27f6")),
          el("p", { class: "sign" }, "Sam Fulcher, SONA Wealth"),
          preview ? el("p", { class: "preview-note" }, "Preview mode: nothing was sent. Set submitEndpoint in index.html to go live.") : ""))));
    window.scrollTo({ top: 0 });
    root.querySelector("h2").focus({ preventScroll: true });
  }

  render();
})();
