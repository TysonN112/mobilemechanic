import { mountExplorer } from "./explorer.js";
import { modelForListing, mountMarketModel } from "./market-models.js";
const $ = (s, p = document) => p.querySelector(s),
  $$ = (s, p = document) => [...p.querySelectorAll(s)];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const paths = {
  garage: "M3 10 12 3l9 7v10H3Z M8 20v-7h8v7",
  parts: "m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  market: "M5 7h14l2 14H3ZM8 8V6a4 4 0 0 1 8 0v2",
  learn: "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3ZM12 6v15",
  car: "m4 10 2-5h12l2 5M3 10h18v8H3ZM6 18v3m12-3v3M6 13h2m8 0h2",
  arrow: "M5 12h14m-5-5 5 5-5 5",
  chevron: "m9 5 7 7-7 7",
  plus: "M12 5v14M5 12h14",
  close: "m6 6 12 12M6 18 18 6",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  user: "M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  wrench:
    "m14 6-8 8a3 3 0 1 0 4 4l8-8a6 6 0 0 0 3-7l-4 4-4-4 4-4a6 6 0 0 0-3 7",
  spark: "m12 2 2 7 7 3-7 3-2 7-2-7-7-3 7-3Z",
  shield: "m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6ZM8 12l3 3 5-6",
  battery: "M4 6h16l1 2v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8Z M3 9h18 M5 6V3h4v3m6 0V3h4v3 M6 14h4m-2-2v4m6-2h4 M7 18h10",
  alternator: "M5 6h10l3 3v8l-3 3H5l-3-3V9Z M5 6V3h4v3m2 14v2h4v-2 M6 9v7m3-8v9m3-9v9 M15 10v6 M18 10h2m-2 6h2 M23 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M20 12v2",
  brakes:
    "M18 5.3a9 9 0 1 0 0 13.4 M16 7a6.5 6.5 0 1 0 0 10 M13.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z M11 7v.3m-5 4.7h.3m4.7 4.7v.3m-3.5-8.5.2.2m-.2 6.8.2-.2 M18 5h3v14h-3l-2-3V8Z M18.5 8v8 M15 9h1m-1 6h1",
  engine: "M6 6h11l2 3v9H6l-3-3V9h3Z M7 3h9v3H7Z M10 1.5h3 M20 10h2v6h-3 M1 10v5m0-2.5h2 M8 9h7l1 2v4H8Z M10 9v6m3-6v6 M7 18v2h3v-2m5 0v2h3v-2 M16 6l2-2h3",
  cooling: "M4 4h16v16H4ZM8 4v16m4-16v16m4-16v16M1 8h3m16 8h3",
  electrical: "m13 2-9 12h7l-1 8 10-13h-7Z",
  suspension: "m8 3 8 3-8 3 8 3-8 3 8 3-8 3M12 1v3m0 16v3",
  exterior: "M14 5h2a7 7 0 0 1 0 14h-2Z M14 8h2a4 4 0 0 1 0 8h-2 M3 5l7 2M2 9l8 1M2 13h8M3 17l7-1M5 21l5-3",
  interior: "M7 3h7v8l5 3v6H5V9h2ZM5 14h9",
  drivetrain: "M2 6h4l3 2h8l2 3v5l-2 2H9l-3 2H2Z M5 6v14 M9 8v10 M19 12h3v3h-3 M13 10v1m0 4v1m-3-3h1m4 0h1 M15 13a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z M2 10H1m1 6H1 M10 18v2h6v-2",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  heart: "M20 5c-3-3-6 0-8 2-2-2-5-5-8-2-5 5 2 11 8 15 6-4 13-10 8-15Z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  info: "M12 11v6m0-10v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  warning: "m12 3 10 18H2ZM12 9v5m0 3v1",
  check: "m5 12 4 4L19 6",
  message: "M3 3h18v14H8l-5 4ZM7 8h10m-10 4h7",
  location:
    "M19 9c0 6-7 12-7 12S5 15 5 9a7 7 0 1 1 14 0ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  clock: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
};
const partsNavIcon = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><g id="nav-gear"><path d="M-1.2-4.1 1.2-4.1 1.6-3.1 2.5-2.6 3.6-2.8 4.8-.7 4-.1 4 .9 4.8 1.6 3.6 3.7 2.5 3.4 1.6 3.9 1.2 5-1.2 5-1.6 3.9-2.5 3.4-3.6 3.7-4.8 1.6-4 .9-4-.1-4.8-.7-3.6-2.8-2.5-2.6-1.6-3.1Z"/><circle cy=".4" r="1.7"/></g></defs><use href="#nav-gear" transform="translate(6 6) scale(.85)"/><use href="#nav-gear" transform="translate(17 7) scale(.85)"/><use href="#nav-gear" transform="translate(11 17) scale(.85)"/></svg>`;
const icon = (name, cls = "") =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.parts}"/></svg>`;
const state = {
  user: null,
  vehicles: [],
  catalog: null,
  listings: [],
  page: location.hash.slice(1) || "garage",
  category: "all",
  q: "",
  marketQ: "",
  marketFilters: {},
  selected: null,
};
const guestVehicleKey = "mobilemechanic.guest-vehicles";
const loadGuestVehicles = () => {
  try {
    const vehicles = JSON.parse(
      sessionStorage.getItem(guestVehicleKey) || "[]",
    );
    return Array.isArray(vehicles) ? vehicles : [];
  } catch {
    return [];
  }
};
const saveGuestVehicles = (vehicles) =>
  sessionStorage.setItem(guestVehicleKey, JSON.stringify(vehicles));
let explorer = null,
  modalCleanup = null,
  previousFocus = null;
async function api(url, { method = "GET", body } = {}) {
  const res = await fetch("/api" + url, {
    method,
    headers:
      body instanceof FormData
        ? {}
        : body
          ? { "Content-Type": "application/json" }
          : {},
    body:
      body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    const e = new Error(data.error || "Request failed.");
    e.status = res.status;
    throw e;
  }
  return data;
}
function toast(s) {
  const el = $("#toast");
  el.textContent = s;
  el.style.display = "block";
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.style.display = "none"), 4500);
}
const active = () => state.vehicles.find((v) => v.active) || null;
const demo = () => state.catalog.configurations[0];
const vehicle = () => active() || demo();
const vehicleName = (v) => `${v.year} ${v.make} ${v.model}`;
const money = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v);
const component = (id) => state.catalog.components.find((c) => c.id === id);
const fitBadge = (f) =>
  `<span class="fitment ${f.status === "not compatible" ? "no" : f.status === "confirmed" ? "yes" : ""}">${icon(f.status === "confirmed" ? "check" : f.status === "not compatible" ? "close" : "info")}${esc(f.status === "confirmed" ? "Confirmed fit" : f.status === "not compatible" ? "Not compatible" : "Needs verification")}</span>`;
const sampleLabel = '<span class="badge">Sample listing</span>';
const empty = (title, description, button = "") =>
  `<div class="empty">${icon("parts")}<h2>${title}</h2><p>${description}</p>${button}</div>`;
function openModal(title, body, { wide = false } = {}) {
  closeModal();
  previousFocus = document.activeElement;
  $("#modal-root").innerHTML =
    `<div class="dialog-backdrop"><section class="dialog ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1"><header class="dialog-header"><h2 id="dialog-title">${esc(title)}</h2><button class="icon-button quiet" data-action="close" aria-label="Close dialog">${icon("close")}</button></header><div class="dialog-body">${body}</div></section></div>`;
  document.body.classList.add("no-scroll");
  $(".dialog").focus();
}
function closeModal() {
  modalCleanup?.();
  modalCleanup = null;
  $("#modal-root").innerHTML = "";
  document.body.classList.remove("no-scroll");
  previousFocus?.focus?.();
}
document.addEventListener("keydown", (e) => {
  const dialog = $(".dialog");
  if (!dialog) return;
  if (e.key === "Escape") {
    closeModal();
    return;
  }
  if (e.key === "Tab") {
    const items = $$(
      'button,a[href],input,select,textarea,[tabindex="0"]',
      dialog,
    ).filter((e) => !e.disabled && e.offsetParent !== null);
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0],
      last = items.at(-1);
    if (
      e.shiftKey &&
      (document.activeElement === first || document.activeElement === dialog)
    ) {
      e.preventDefault();
      last.focus();
    } else if (
      !e.shiftKey &&
      (document.activeElement === last || document.activeElement === dialog)
    ) {
      e.preventDefault();
      first.focus();
    }
  }
});
function formHandler(id, handler) {
  const f = $(id);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const error = $(".form-error", f);
    if (error) error.textContent = "";
    const submit = $("button[type=submit]", f);
    if (submit) submit.disabled = true;
    try {
      await handler(Object.fromEntries(new FormData(f)), f);
    } catch (err) {
      if (error) error.textContent = err.message;
      else toast(err.message);
    } finally {
      if (submit) submit.disabled = false;
    }
  });
}
function field(label, name, value = "", type = "text", extra = "") {
  return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
}
function select(label, name, options, value = "", extra = "") {
  return `<label>${label}<select name="${name}" ${extra}>${options
    .map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(v)}" ${v === value ? "selected" : ""}>${esc(l)}</option>`;
    })
    .join("")}</select></label>`;
}
const area = (label, name, value = "", extra = "") =>
  `<label>${label}<textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`;
async function refresh() {
  state.user = await api("/me");
  const guestVehicles = loadGuestVehicles();
  state.vehicles = state.user
    ? [...(await api("/vehicles")), ...guestVehicles]
    : guestVehicles;
  state.listings = await api("/listings");
}
function navigate(page) {
  state.page = page;
  location.hash = page;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}
function render() {
  explorer?.destroy();
  explorer = null;
  const name = state.user?.name || "Your account";
  const v = vehicle();
  $("#app").innerHTML =
    `<div class="shell"><aside class="sidebar"><a class="brand" href="#garage"><span class="brand-mark" aria-hidden="true"><img src="/brand-mark.svg" alt="" width="36" height="36"></span><strong>MOBILE MECHANIC</strong></a><nav class="nav" aria-label="Main navigation">${["garage", "parts", "market", "learn"].map((p) => `<button data-page="${p}" class="${state.page === p ? "active" : ""}" ${state.page === p ? 'aria-current="page"' : ""}>${p === "parts" ? partsNavIcon : icon(p)}${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</nav><div class="sidebar-bottom"><button class="account" data-action="account"><span class="account-name">${esc(name)}</span>${icon("chevron")}</button></div></aside><div class="content${state.page === "parts" ? " parts-page" : ""}"><header class="topbar"><span class="breadcrumb">Your workspace <span class="muted"> / </span> <span class="breadcrumb-current">${esc(state.page[0].toUpperCase() + state.page.slice(1))}</span></span><a class="mobile-brand brand" href="#garage" aria-label="Mobile Mechanic garage"><span class="brand-mark" aria-hidden="true"><img src="/brand-mark.svg" alt="" width="36" height="36"></span></a><div class="top-actions"><span class="sample-pill">Sample catalog</span><button class="vehicle-switch" data-action="vehicles">${icon("car")}<span>${esc(active() ? active().nickname || vehicleName(v) : "Explore the demo MDX")}</span>${icon("chevron")}</button><button class="icon-button quiet theme-toggle" data-theme-toggle aria-label="Switch to ${document.documentElement.dataset.theme === "dark" ? "light" : "dark"} mode" title="Switch to ${document.documentElement.dataset.theme === "dark" ? "light" : "dark"} mode" aria-pressed="${document.documentElement.dataset.theme === "dark"}"><svg class="icon theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg class="icon theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z"/></svg></button><button class="icon-button quiet" data-action="account" aria-label="Account menu">${icon("user")}</button></div></header><main id="main">${state.page === "garage" ? garage() : state.page === "parts" ? partsPage() : state.page === "market" ? marketPage() : learnPage()}</main></div></div>`;
  $(".content").classList.toggle("learn-page", state.page === "learn");
  $(".content").classList.toggle("market-page", state.page === "market");
  if (state.page === "garage") {
    explorer = mountExplorer($("#model"), {
      selected: state.selected,
      onSelect: openPart,
      onViewState: showInteriorView,
      onModelState: (mode) => {
        state.modelMode = mode;
        const label = $(".model-label");
        if (!label) return;
        label.textContent = {
          loading: "Loading uploaded MDX…",
          uploaded: "Uploaded MDX · reference model",
          placeholder: "Schematic fallback · model unavailable",
          unavailable: "3D unavailable · use parts list",
        }[mode];
        label.setAttribute("role", "status");
        showPartFocus(state.selected);
      },
    });
    const panel = document.createElement("section");
    panel.id = "part-focus";
    panel.className = "card part-focus-panel";
    panel.setAttribute("aria-label", "Selected part");
    $(".side-stack").prepend(panel);
    showPartFocus(state.selected);
    const enter = document.createElement("button");
    enter.dataset.action = "enter-interior";
    enter.innerHTML = `${icon("interior")} Enter interior`;
    $(".model-controls").insertBefore(enter, $(".model-controls button"));
  }
  bindPage();
}
function garage() {
  const v = vehicle(),
    cs = state.catalog.components.filter(
      (c) => state.category === "all" || c.category_id === state.category,
    );
  return `<div class="page-heading"><div><h1>Your garage.</h1><p>Understand what’s inside. Feel confident about what’s next.</p></div><div class="heading-actions"><button class="quiet" data-action="vehicles">${icon("car")}<span class="label">Manage vehicles</span></button><button class="primary" data-action="add-vehicle">${icon("plus")}<span class="label">Add vehicle</span></button></div></div><div class="garage-grid"><section class="card explorer-card" aria-label="Vehicle explorer"><div class="vehicle-title"><div class="eyebrow">${active() ? "YOUR ACTIVE VEHICLE" : "EXAMPLE VEHICLE"}</div><h2>${esc(v.make)} ${esc(v.model)}</h2><small>${esc(v.year)} <span aria-hidden="true"> · </span> ${esc(v.trim)} <span aria-hidden="true"> · </span> ${esc(v.engine)}</small></div><span class="model-label">Schematic 3D placeholder</span><div class="model" id="model"></div><div class="model-controls"><span>${icon("info")} Drag to rotate · Pinch or scroll to zoom</span><button data-action="reset-model">${icon("reset")} Reset view</button></div><div class="system-tabs" aria-label="Explore vehicle system"><button data-system="all" class="${state.category === "all" ? "selected" : ""}">All systems</button>${state.catalog.categories.map((c) => `<button data-system="${c.id}" class="${state.category === c.id ? "selected" : ""}">${c.name}</button>`).join("")}</div></section><div class="side-stack"><section class="card vehicle-specs"><div class="mini-heading"><h3>Vehicle details</h3>${icon("car")}</div>${[
    ["Engine", v.engine],
    ["Drivetrain", v.drivetrain],
    [
      "Oil type",
      // Acura's 2017 MDX owner's guide specifies API-certified 0W-20 oil.
      // https://techinfo.honda.com/rjanisis/pubs/QS/AH/BTZ51717OG/enu/BTZ51717OG.pdf
      Number(v.year) === 2017 &&
      v.make?.trim().toLowerCase() === "acura" &&
      v.model?.trim().toLowerCase() === "mdx" &&
      /3\.5\s*l/i.test(v.engine)
        ? "SAE 0W-20 (API certified)"
        : "Check owner's manual",
    ],
    ["Configuration", active() ? "Owner confirmed" : "Demonstration"],
  ]
    .map(
      ([k, val]) =>
        `<div class="spec-row"><span>${k}</span><span>${esc(val)}</span></div>`,
    )
    .join(
      "",
    )}</section><section class="card assist-card"><div class="card-icon">${icon("spark")}</div><h2>Something feel<br class="desktop-only"> a little off?</h2><p>Describe a sound, a warning light, or just what doesn’t feel right. We’ll help you find a starting point.</p><button class="primary" data-action="symptoms"><span>Find a symptom</span></button></section></div></div><div class="section-heading"><h2>Explore your ${state.category === "all" ? "car" : state.category}.</h2><button class="text-button" data-page="parts">View all parts </button></div><div class="component-grid">${cs
    .slice(0, state.category === "all" ? 4 : 12)
    .map((c) => componentCard(c))
    .join(
      "",
    )}</div><div class="bottom-grid"><section class="card info-card"><h2>Common problems, explained.</h2><small>General examples for the demo configuration · not a frequency ranking</small>${state.catalog.issues.map((i) => `<button class="issue-row" data-issue="${i.id}"><span class="issue-dot">${icon(i.id === "battery" ? "battery" : i.id === "radiator" ? "cooling" : "brakes")}</span><span><strong>${esc(i.title)}</strong><small>General automotive issue · sample</small></span>${icon("chevron", "arrow")}</button>`).join("")}</section><section class="card info-card"><div class="mini-heading"><h2 style="margin:0">A little learning goes a long way.</h2></div><div class="lesson-teaser"><div class="lesson-art">${icon("engine")}</div><div><span class="eyebrow" >START WITH THE BASICS</span><h3>Meet the heart of your car.</h3><p>What your engine does, without the jargon.</p><button class="text-button" data-lesson="engine">Explore the lesson </button></div></div></section></div><p class="footer-note">${icon("shield")} Your VIN stays private. Vehicle model is a visual reference; its exact year and internal component locations are unverified. Sample catalog data is not verified fitment.</p>`;
}
function componentCard(c) {
  return `<button class="component-card" data-part="${c.id}"><span class="icon-wrap">${icon(c.category_id)}</span><span><strong>${esc(c.name)}</strong><small>${esc(state.catalog.categories.find((x) => x.id === c.category_id).name)} system</small></span>${icon("chevron", "arrow")}</button>`;
}
function partsPage() {
  return `<section class="parts-intro"><div><span class="eyebrow">The component library</span><h1>Know your car.<br>Part by part.</h1><p>Understand what each part does, spot common symptoms, and make your next step with confidence.</p></div><aside class="parts-help">${icon("spark")}<h2>Not sure where to start?</h2><p>Start with what you’re noticing. Our symptom guide helps you narrow it down.</p><button class="quiet" data-action="symptoms">Symptom finder</button></aside></section>
  <div class="parts-vehicle">${icon("car")}<div><strong>${active() ? esc(vehicleName(active())) : "Exploring the sample Acura MDX"}</strong><span>General component guides. Confirm exact fitment on individual listings.</span></div><button class="text-button" data-action="${active() ? "vehicles" : "add-vehicle"}">${active() ? "Change vehicle" : "Add your vehicle"}</button></div>
  <section class="parts-tools" aria-label="Find components"><label class="parts-search-label" for="parts-search">Find a component</label><div class="parts-search-row"><div class="searchbar">${icon("search")}<input id="parts-search" aria-label="Search parts" placeholder="Try battery, brake noise, or a part number" value="${esc(state.q)}"></div><select id="parts-category" aria-label="Filter part category"><option value="all">All systems</option>${state.catalog.categories.map((c) => `<option value="${c.id}" ${state.category === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div></section>
  <div class="library-grid parts-library" id="parts-results">${partsResults()}</div><p class="parts-footnote">${icon("info")} These guides explain common components and symptoms. They do not confirm a diagnosis or vehicle compatibility.</p>`;
}
function partsResults() {
  const q = state.q.trim().toLowerCase();
  const list = state.catalog.components.filter(
    (c) =>
      (state.category === "all" || c.category_id === state.category) &&
      [
        c.name,
        c.category_id,
        c.symptoms,
        ...state.catalog.parts
          .filter((p) => p.component_id === c.id)
          .map((p) => p.part_number),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  const heading = `<div class="parts-results-heading"><h2>${state.category === "all" ? "Explore components" : esc(state.catalog.categories.find(c => c.id === state.category)?.name || "Components")}</h2><span role="status" aria-live="polite">${list.length} component${list.length === 1 ? "" : "s"}${q ? " found" : ""}</span>${q || state.category !== "all" ? '<button class="text-button" data-action="clear-parts">Reset filters</button>' : ""}</div>`;
  return heading + (list.length
    ? list.map((c) => {
      const category = state.catalog.categories.find(x => x.id === c.category_id)?.name || c.category_id;
      return `<article class="card library-card part-guide"><div class="part-guide-art"><span class="part-category">${esc(category)}</span>${icon(c.category_id)}</div><div class="part-guide-body"><h2>${esc(c.name)}</h2><p>${esc(c.purpose)}</p><div class="part-symptoms"><span>Common signs</span><p>${esc(c.symptoms)}</p></div><button data-part="${c.id}" aria-label="Explore part: ${esc(c.name)}">Explore part</button></div></article>`;
    }).join("")
    : empty("No matching components", "Try a broader search, such as battery, brakes, or noise.", '<button data-action="clear-parts">Clear search and filters</button>'));

}
function marketModelMarkup(model) {
  return `<div class="market-model" data-model-state="loading"><div class="market-model-stage"><img class="model-poster" src="/models/parts/${model.file}.png" alt="${esc(model.label)} 3D reference"></div><div class="market-model-toolbar"><span role="status">Loading 3D preview...</span><div><button type="button" data-model-zoom-out aria-label="Zoom out" disabled>&minus;</button><button type="button" data-model-zoom-in aria-label="Zoom in" disabled>+</button><button type="button" data-model-reset disabled>Reset view</button></div></div></div><p class="model-reference">Generic 3D reference - appearance and fitment may differ.</p><p class="model-credit">Model: <a href="${model.source}" target="_blank" rel="noopener">${esc(model.author)}</a> &middot; <a href="${model.licenseURL}" target="_blank" rel="noopener">${model.license}</a>${model.file === "brake-pads" ? " - Converted for web by CodePawl" : ""}</p>`;
}
function productArt(l) {
  const model = modelForListing(l);
  if (model) return `<img class="listing-model-image" src="/models/parts/${model.file}.png" alt="Generic ${esc(model.label.toLowerCase())} 3D reference" loading="lazy"><span class="model-preview-badge">3D - Rotate &amp; zoom</span>`;
  if (l.photos?.length)
    return `<img class="listing-photo" src="/api/photos/${l.photos[0].id}" alt="${esc(l.title)}" loading="lazy">`;
  const type = l.category_id;
  return `<svg viewBox="0 0 160 120" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${type === "brakes" ? '<ellipse cx="77" cy="65" rx="45" ry="36" fill="#596779"/><ellipse cx="77" cy="65" rx="30" ry="24" fill="#28323e"/><ellipse cx="77" cy="65" rx="11" ry="9" fill="#8190a2"/><path d="m92 24 30 9 9 37-24 17-15-15Z" fill="#8895a5"/><path d="M44 44 39 53m5 24 8 9m25 9 8-3"/>' : type === "electrical" ? '<path d="m36 37 49-15 37 28v41L73 106 36 78Z" fill="#58677b"/><ellipse cx="72" cy="67" rx="29" ry="32" fill="#8291a3"/><ellipse cx="72" cy="67" rx="15" ry="20" fill="#283342"/><path d="m42 42 59 15m-57 2 57 15m-57 3 57 15M86 25l23 15"/>' : type === "interior" ? '<path d="m24 40 79-19 36 47-79 29Z" fill="#d2d2c1"/><path d="m24 40 36 57v12L24 53Zm36 57 79-29v12l-79 29" fill="#6d7f91"/><path d="m38 39 32 50m-20-53 32 50m-19-53 32 50m-19-53 32 50m-19-53 32 50" stroke="#8b998d" stroke-width="5"/>' : '<path d="m20 50 30-22 76 11 15 40-84 18-37-23Z" fill="#8fa9c3"/><path d="m32 53 25-11 61 7 7 23-66 12Z" fill="#e0ebf7"/><path d="m79 45 4 35m15-32 5 28" stroke="#657f9a"/>'}</svg>`;
}
function listingCard(l) {
  return `<article class="card"><button class="product-art" style="width:100%;border:0;border-radius:0" data-listing="${l.id}" aria-label="View ${esc(l.title)}">${productArt(l)}${l.sample ? sampleLabel : ""}</button><div class="product-body"><small>${esc(l.condition)} · ${esc(l.manufacturer)}</small><h2><a href="#market" data-listing="${l.id}">${esc(l.title)}</a></h2><p>${esc(l.location)}</p>${fitBadge(l.fitment)}<div class="product-bottom"><span class="price">${money(l.price)}</span><button class="icon-button quiet" data-save="${l.id}" aria-label="${l.saved ? "Unsave" : "Save"} ${esc(l.title)}" aria-pressed="${!!l.saved}" style="color:${l.saved ? "#86baff" : "inherit"}">${icon("heart")}</button></div></div></article>`;
}
function marketPage() {
  return `<div class="page-heading"><div><h1>Parts with a purpose.</h1><p>Explore listings. Check the details. Confirm the fit.</p></div><button class="primary" data-action="new-listing">${icon("plus")}<span class="label">Sell a part</span></button></div><div class="searchbar">${icon("search")}<input id="market-search" aria-label="Search marketplace" placeholder="Search parts, manufacturers, or part numbers…" value="${esc(state.marketQ)}"></div><div class="filters"><select id="market-category" aria-label="Marketplace category"><option value="">All categories</option>${state.catalog.categories.map((c) => `<option value="${c.id}">${c.name}</option>`).join("")}</select><select id="market-condition" aria-label="Condition"><option value="">Any condition</option><option>New</option><option>Used</option><option>Remanufactured</option></select><input id="market-price" type="number" min="0" placeholder="Max price ($)" aria-label="Maximum price"><input id="market-location" placeholder="City or location" aria-label="Seller location"><select id="market-rating" aria-label="Seller rating"><option value="">Any seller rating</option><option value="4">4+ stars</option><option value="3">3+ stars</option></select><select id="market-fit" aria-label="Vehicle compatibility"><option value="">All fitment states</option><option value="confirmed">Confirmed fit only</option><option value="needs verification">Needs verification</option><option value="not compatible">Not compatible</option></select><label><input id="market-saved" type="checkbox"> Saved listings only</label></div><div class="list-toolbar"><span id="listing-count"></span><span>Payments not connected · inquiry only</span></div><div class="market-grid" id="market-results"></div><p class="footer-note">${icon("info")} Sample products and seller claims are not manufacturer fitment data. Confirm the exact year, trim, engine, drivetrain and production date before buying.</p>`;
}
async function marketResults() {
  let list = state.listings.filter((l) => {
    const f = state.marketFilters;
    return (
      (!state.marketQ ||
        [l.title, l.description, l.part_number, l.manufacturer]
          .join(" ")
          .toLowerCase()
          .includes(state.marketQ.toLowerCase())) &&
      (!f.category || l.category_id === f.category) &&
      (!f.condition || l.condition === f.condition) &&
      (!f.price || l.price <= Number(f.price)) &&
      (!f.location ||
        l.location.toLowerCase().includes(f.location.toLowerCase())) &&
      (!f.fit || l.fitment.status === f.fit) &&
      (!f.saved || l.saved)
    );
  });
  if (state.marketFilters.rating) {
    const sellers = await Promise.all(
      [...new Set(list.map((l) => l.seller_id))].map((id) =>
        api("/sellers/" + id),
      ),
    );
    list = list.filter(
      (l) =>
        sellers.find((s) => s.id === l.seller_id)?.rating >=
        Number(state.marketFilters.rating),
    );
  }
  if (!$("#market-results")) return;
  $("#listing-count").textContent =
    `${list.length} listing${list.length === 1 ? "" : "s"}${active() ? " · comparing with " + vehicleName(active()) : " · no saved vehicle selected"}`;
  $("#market-results").innerHTML = list.length
    ? list.map(listingCard).join("")
    : empty(
        "No listings match.",
        "Try fewer filters. The small sample catalog does not cover every vehicle or part.",
      );
}
const lessonVideos = {
  battery: { id: "VnPRX5zQWLw", title: "How A Car Battery Works", creator: "The Engineering Mindset" },
  "brake-pads": { id: "X5mUOftPxAc", title: "How Brake Systems Work", creator: "Bendix Brakes" },
  alternator: { id: "jdSKlg80DjU", title: "How Alternators Work", creator: "The Engineering Mindset" },
  radiator: { id: "V7inC4lOpGs", title: "How Car Cooling System Works", creator: "Automotive System" },
  engine: { id: "ZQvfHyfgBtA", title: "How a Car Engine Works", creator: "Animagraffs" },
  strut: { id: "NrMEaVnKXeo", title: "How Shock Absorbers Work", creator: "TheOriginalGabriel" },
  transmission: { id: "u_y1S8C0Hmc", title: "Automatic Transmission, How it works?", creator: "Learn Engineering" },
  headlight: { id: "GKnyzRIELGM", title: "How Car Headlights Work" },
  "cabin-filter": { id: "KWGJUWYANrI", title: "What Does A Cabin Air Filter Do, And How Does Your Car's AC System Work?" },
};
function lessonVideo(componentId) {
  const video = lessonVideos[componentId];
  if (!video) return "";
  return `<section class="lesson-video" aria-label="Video explanation">
    <h3>Watch how it works</h3>
    <iframe src="https://www.youtube-nocookie.com/embed/${video.id}" title="${esc(video.title)}" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>
    <p>${esc(video.title)}${video.creator ? ` &middot; ${esc(video.creator)}` : ""}</p>
    <a href="https://www.youtube.com/watch?v=${video.id}" target="_blank" rel="noopener noreferrer">Watch on YouTube (opens in a new tab)</a>
  </section>`;
}
function learnPage() {
  return `<div class="page-heading"><div><h1>Learn</h1><p>Short lessons for the questions you’ve always wanted to ask.</p></div></div><div class="notice">${esc(vehicleName(vehicle()))} selected. These lessons explain general systems; use your exact vehicle’s owner manual for maintenance intervals and instructions.</div><div class="learn-grid">${state.catalog.lessons.map((l) => `<article class="card learn-card"><div class="lesson-art">${icon(["battery", "alternator"].includes(l.component_id) ? l.component_id : component(l.component_id).category_id)}</div><div class="product-body"><small>${l.minutes} min read · Basics</small><h2>${esc(l.title)}</h2><p>${esc(component(l.component_id).purpose)}</p><button class="text-button" data-lesson="${l.id}">Start learning ${icon("arrow")}</button></div></article>`).join("")}<article class="card library-card"><span class="card-icon">${icon("warning")}</span><h2>Warning lights & maintenance</h2><p>Learn what warning lights mean, how to record a concern, and where to find the right maintenance schedule.</p><button data-action="warning-lesson">Open guide ${icon("arrow")}</button></article><article class="card library-card"><span class="card-icon">${icon("learn")}</span><h2>Car words, made simple</h2><p>Torque, OEM, fitment and drivetrain — explained in everyday language.</p><button data-action="glossary">Open glossary ${icon("arrow")}</button></article></div>`;
}
function bindPage() {
  if ($("#parts-search")) {
    $("#parts-search").addEventListener("input", (e) => {
      state.q = e.target.value;
      $("#parts-results").innerHTML = partsResults();
    });
    $("#parts-category").addEventListener("change", (e) => {
      state.category = e.target.value;
      $("#parts-results").innerHTML = partsResults();
    });
  }
  if ($("#market-search")) {
    $("#market-search").addEventListener("input", (e) => {
      state.marketQ = e.target.value;
      marketResults().catch((e) => toast(e.message));
    });
    for (const key of [
      "category",
      "condition",
      "price",
      "location",
      "rating",
      "fit",
      "saved",
    ]) {
      const el = $("#market-" + key);
      if (key === "saved") el.checked = !!state.marketFilters[key];
      else el.value = state.marketFilters[key] || "";
      el.addEventListener(
        key === "price" || key === "location" ? "input" : "change",
        () => {
          state.marketFilters[key] = key === "saved" ? el.checked : el.value;
          marketResults().catch((e) => toast(e.message));
        },
      );
    }
    marketResults().catch((e) => toast(e.message));
  }
}
function needAuth(callback) {
  if (!state.user) {
    authModal("login", callback);
    return false;
  }
  return true;
}
function authModal(mode = "login", after) {
  const signup = mode === "register";
  openModal(
    signup ? "Make room for your car." : "Welcome back.",
    `<p>${signup ? "Create an account to save your garage and listings." : "Sign in to your private garage."}</p><form id="auth-form">${signup ? field("Display name", "name", "", "text", 'required maxlength="80" autocomplete="name"') : ""}${field("Email", "email", "", "email", 'required autocomplete="email"')}${field("Password" + (signup ? " (10 characters minimum)" : ""), "password", "", "password", `required ${signup ? 'minlength="10"' : ""} maxlength="128" autocomplete="${signup ? "new-password" : "current-password"}"`)}<div class="form-error" role="alert"></div><button class="primary" type="submit" style="width:100%">${signup ? "Create account" : "Sign in"} </button></form><p style="margin:20px 0 0;font-size:12px">${signup ? "Already have an account?" : "New here?"} <button class="text-button" id="auth-toggle">${signup ? "Sign in" : "Create an account"}</button></p><p class="help-text">Accounts are stored on this app’s server. No email verification or password recovery service is connected yet.</p>`,
  );
  $("#auth-toggle").onclick = () =>
    authModal(signup ? "login" : "register", after);
  formHandler("#auth-form", async (v) => {
    state.user = await api("/auth/" + mode, { method: "POST", body: v });
    await refresh();
    closeModal();
    render();
    toast(signup ? "Your account is ready." : "You’re signed in.");
    after?.();
  });
}
function accountModal() {
  if (!state.user) return authModal();
  openModal(
    "Your account",
    `<div class="profile-header"><span class="avatar">${esc(state.user.name.slice(0, 2).toUpperCase())}</span><div><h3 style="margin:0">${esc(state.user.name)}</h3><small>${esc(state.user.email)}</small></div></div><div class="account-list" style="margin-top:24px"><button data-action="vehicles">${icon("car")} My vehicles</button><button data-action="dashboard">${icon("market")} Selling dashboard</button><button data-action="messages">${icon("message")} Messages</button><button data-action="orders">${icon("parts")} Orders & reviews</button><button data-action="profile">${icon("user")} Profile & settings</button>${state.user.role === "admin" ? '<button data-action="admin">Administrator tools</button>' : ""}<button data-action="logout" class="danger">Sign out</button></div>`,
  );
}
function vehiclesModal() {
  openModal(
    "Your garage",
    `<p>Choose the vehicle you’re exploring. VINs stay in your private garage.</p>${state.vehicles.length ? state.vehicles.map((v) => `<div class="vehicle-list-item"><h3>${esc(v.nickname || vehicleName(v))} ${v.active ? '<span class="badge">Active</span>' : ""}</h3><p>${esc(vehicleName(v))} · ${esc(v.engine)} · ${esc(v.drivetrain)}</p><div class="dialog-actions" style="margin-top:12px">${!v.active ? `<button data-activate="${v.id}" class="primary">Select</button>` : ""}<button data-edit-vehicle="${v.id}">Edit</button><button data-remove-vehicle="${v.id}" class="danger">Remove</button></div></div>`).join("") : empty("Your garage is ready.", "Add your first car to make this space yours.")}<button class="primary" data-action="add-vehicle" style="margin-top:18px">${icon("plus")} Add a vehicle</button>`,
  );
}
let vehicleDraft = null;
function vehicleForm(v = null) {
  vehicleDraft = { ...v };
  const d = v || {
    make: "",
    model: "",
    year: "",
    trim: "",
    engine: "",
    drivetrain: "",
  };
  openModal(
    v ? "Edit your vehicle" : "Add your vehicle",
    `<div class="steps"><span class="done"></span><span></span></div><p>Enter a VIN to look up details, or fill them in manually. Only the example MDX has sample catalog content. ${state.user ? "" : "No account needed. Guest vehicles are saved in this browser tab until it closes."}</p><div class="notice">VIN format validation checks length and allowed characters. It does not prove vehicle identity. Confirm decoded details before saving.</div><form id="vehicle-form">${field("VIN (optional · private)", "vin", d.vin || "", "text", 'maxlength="17" minlength="17" pattern="[A-HJ-NPR-Za-hj-npr-z0-9]{17}" autocomplete="off" placeholder="17 characters; no I, O or Q"')}<div style="display:flex;gap:8px;margin:-5px 0 20px"><button id="decode-vin" type="button">${icon("search")} Decode VIN</button><button id="scan-vin" type="button">${icon("camera")} Scan barcode</button></div><div id="vin-status" role="status" class="help-text"></div><div class="form-grid">${field("Make", "make", d.make, "text", "required")}${field("Model", "model", d.model, "text", "required")}${field("Year", "year", d.year, "number", 'required min="1981" max="2028"')}${field("Trim (confirm)", "trim", d.trim, "text", "required")}${field("Engine (confirm)", "engine", d.engine, "text", "required")}${field("Drivetrain (confirm)", "drivetrain", d.drivetrain, "text", "required")}${field("Mileage (optional)", "mileage", d.mileage ?? "", "number", 'min="0" max="2000000"')}${field("Nickname (optional)", "nickname", d.nickname || "", "text", 'maxlength="80"')}${field("Production date (optional)", "production_start", d.production_start || "", "date")}</div><div class="form-error" role="alert"></div><button type="submit" class="primary">Review vehicle </button></form>`,
  );
  $('#vehicle-form input[name="vin"]').focus();
  $("#decode-vin").onclick = async () => {
    const f = $("#vehicle-form"),
      vin = f.elements.vin.value.trim().toUpperCase();
    const status = $("#vin-status");
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
      status.textContent = "Enter 17 characters without I, O or Q.";
      return;
    }
    $("#decode-vin").disabled = true;
    status.textContent = "Looking up your VIN with NHTSA…";
    try {
      const data = await api("/vin/decode", { method: "POST", body: { vin } });
      for (const [k, val] of Object.entries(data.details))
        if (val) f.elements[k].value = val;
      status.textContent = `Decoded by ${data.source}: ${data.decoded.join(", ")}. ${data.warning} Confirm blank or uncertain fields manually.`;
    } catch (e) {
      status.textContent = e.message;
    } finally {
      if ($("#decode-vin")) $("#decode-vin").disabled = false;
    }
  };
  $("#scan-vin").onclick = () => scanVIN();
  formHandler("#vehicle-form", async (data) => {
    data.vin = data.vin.toUpperCase().trim();
    data.mileage = data.mileage === "" ? null : Number(data.mileage);
    vehicleDraft = { ...data, id: v?.id };
    vehicleReview();
  });
}
function vehicleReview() {
  const d = vehicleDraft;
  openModal(
    "Review your vehicle",
    `<div class="steps"><span class="done"></span><span class="done"></span></div><p>Confirm the exact configuration. These details help prevent incorrect compatibility assumptions.</p><dl class="detail-facts">${Object.entries(
      d,
    )
      .filter(([k, v]) => k !== "id" && v !== "" && v != null)
      .map(
        ([k, v]) =>
          `<div><dt>${esc(k.replaceAll("_", " "))}${k === "vin" ? " · PRIVATE" : ""}</dt><dd>${esc(v)}</dd></div>`,
      )
      .join(
        "",
      )}</dl><div class="notice">Vehicle details are owner confirmed. A decoded VIN does not verify whether a replacement part fits. Model-specific coverage outside the sample configuration is not yet available.</div><form id="review-vehicle"><label class="check-row"><input type="checkbox" required> I’ve checked the trim, engine and drivetrain.</label><div class="form-error" role="alert"></div><div class="dialog-actions"><button type="button" id="back-vehicle">Edit details</button><button type="submit" class="primary">Save vehicle ${icon("check")}</button></div></form>`,
  );
  $("#back-vehicle").onclick = () => vehicleForm(d);
  formHandler("#review-vehicle", async () => {
    const { id, ...body } = d;
    if (!state.user) {
      const guestVehicles = loadGuestVehicles();
      const saved = id
        ? guestVehicles.map((vehicle) =>
            vehicle.id === id
              ? { ...vehicle, ...body, id, configuration_id: id }
              : vehicle,
          )
        : [
            ...guestVehicles.map((vehicle) => ({ ...vehicle, active: false })),
            {
              ...body,
              id: `guest:${crypto.randomUUID()}`,
              configuration_id: null,
              active: true,
            },
          ];
      if (!id) {
        saved[saved.length - 1].configuration_id = saved[saved.length - 1].id;
      }
      saveGuestVehicles(saved);
      state.vehicles = saved;
    } else if (id?.startsWith("guest:")) {
      const guestVehicles = loadGuestVehicles();
      const saved = guestVehicles.map((vehicle) =>
        vehicle.id === id
          ? { ...vehicle, ...body, id, configuration_id: id }
          : vehicle,
      );
      saveGuestVehicles(saved);
      state.vehicles = [...(await api("/vehicles")), ...saved];
    } else {
      state.vehicles = await api("/vehicles" + (id ? "/" + id : ""), {
        method: id ? "PUT" : "POST",
        body,
      });
      state.vehicles = [...state.vehicles, ...loadGuestVehicles()];
    }
    state.listings = await api("/listings");
    closeModal();
    render();
    toast(
      state.user
        ? "Vehicle saved to your private garage."
        : "Vehicle saved in this browser tab.",
    );
  });
}
async function scanVIN() {
  const status = $("#vin-status");
  if (!("BarcodeDetector" in window)) {
    status.textContent =
      "Barcode scanning is not supported in this browser. Enter the VIN manually; printed-text OCR is not connected.";
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
    });
    const video = document.createElement("video");
    video.className = "camera";
    video.autoplay = true;
    video.playsInline = true;
    video.srcObject = stream;
    status.replaceChildren(video);
    await video.play();
    const detector = new window.BarcodeDetector({
      formats: ["code_39", "code_128", "qr_code"],
    });
    let stopped = false;
    const oldCleanup = modalCleanup;
    let timeout;
    const stop = () => {
      stopped = true;
      clearTimeout(timeout);
      stream.getTracks().forEach((t) => t.stop());
      oldCleanup?.();
    };
    modalCleanup = stop;
    const scan = async () => {
      if (stopped) return;
      try {
        const codes = await detector.detect(video);
        const vin = codes
          .map((c) => c.rawValue.toUpperCase().replace(/[^A-Z0-9]/g, ""))
          .find((v) => /^[A-HJ-NPR-Z0-9]{17}$/.test(v));
        if (vin) {
          $("#vehicle-form").elements.vin.value = vin;
          stop();
          status.textContent =
            "VIN captured. Select Decode VIN, then review the details.";
          return;
        }
      } catch {}
      timeout = setTimeout(scan, 400);
    };
    scan();
    setTimeout(() => {
      if (!stopped) {
        stop();
        status.textContent =
          "Could not read the label. Improve lighting and retry, or type the VIN manually. Printed-text OCR is not connected.";
      }
    }, 20000);
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    status.textContent =
      e.name === "NotAllowedError"
        ? "Camera permission denied. You can enter the VIN manually."
        : "Camera unavailable. Use manual VIN entry.";
  }
}
function showInteriorView(view) {
  const panel = $("#part-focus");
  if (!panel) return;
  const inside = view !== "exterior";
  const button = $('[data-action="enter-interior"]');
  if (button) {
    button.disabled = ["loading", "entering", "interior", "exiting"].includes(
      view,
    );
    button.innerHTML = `${icon("interior")} ${view === "entering" ? "Opening door…" : view === "interior" ? "Inside the cabin" : view === "exiting" ? "Leaving cabin…" : "Enter interior"}`;
  }
  const hint = $(".model-controls > span");
  if (hint)
    hint.innerHTML = `${icon("info")} ${view === "interior" ? "Drag to look around · Reset view to step outside" : "Drag to rotate · Pinch or scroll to zoom"}`;
  if (!inside) {
    showPartFocus(state.selected);
    return;
  }
  if (["loading", "entering", "interior"].includes(view)) state.selected = null;
  panel.hidden = false;
  $(".side-stack .assist-card").hidden = true;
  const titles = {
    loading: "Preparing the cabin…",
    entering: "Come on in.",
    interior: "Make yourself at home.",
    exiting: "Stepping outside…",
    unavailable: "Interior unavailable",
  };
  const descriptions = {
    loading: "The vehicle model is loading.",
    entering: "Opening the front passenger door and taking you inside.",
    interior:
      "Drag to look around the seats, dashboard and cabin. Take your time exploring.",
    exiting: "Returning to the exterior and closing the door.",
    unavailable:
      "The interior needs the 3D model. Reload to try again, or explore the component guides below.",
  };
  panel.innerHTML = `<div class="eyebrow">${view === "interior" ? "Inside the MDX" : "Explore the interior"}</div><h2>${titles[view]}</h2><p>${descriptions[view]}</p><button class="primary" data-action="reset-model">${icon("arrow")} Back outside</button>`;
}
function showPartFocus(id) {
  const panel = $("#part-focus");
  if (!panel) return;
  const c = component(id);
  panel.hidden = !c;
  $(".side-stack .assist-card").hidden = !!c;
  $$(".component-card[data-part]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.part === id)),
  );
  if (!c) {
    panel.innerHTML = "";
    return;
  }
  const note =
    state.modelMode !== "uploaded"
      ? "Illustrative location · not a repair diagram"
      : id === "brake-pads"
        ? "Front wheel hidden to reveal the model’s brake assembly. Layout is unverified."
        : id === "headlight"
          ? "Headlight mesh highlighted. Model year is unverified."
          : "Approximate area only. This file has no separate mesh for this component.";
  panel.innerHTML = `<div class="eyebrow">Exploring this part</div><h2>${esc(c.name)}</h2><p>${esc(c.purpose)}</p><div class="focus-location">${icon("location")}<span>${esc(c.location)}</span></div><small>${esc(note)}</small><div class="dialog-actions"><button class="primary" data-part-details="${id}">Part details </button><button data-part-symptoms="${id}" aria-label="Investigate ${esc(c.name)} symptoms">${icon("spark")} Symptoms</button></div><button class="text-button" data-action="reset-model">${icon("reset")} Back to whole car</button>`;
}
function openPart(id, { details = false } = {}) {
  const c = component(id);
  if (!c) return;
  state.selected = id;
  explorer?.select(id);
  if (state.page === "garage" && !details) {
    closeModal();
    showPartFocus(id);
    const model = $("#model");
    const bounds = model.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight - 75) {
      model.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
    return;
  }
  openModal(
    c.name,
    `<span class="badge">${esc(c.category_id)} · General component guide</span><p class="lead" style="margin-top:18px">${esc(c.purpose)}</p><h3>Where it lives</h3><p>${esc(c.location)}</p><small>Hotspot locations are illustrative. The uploaded model does not contain every internal component.</small><h3>Works with</h3><p>${esc(c.related)}</p><h3>What you might notice</h3><p>${esc(c.symptoms)}.</p><div class="notice">A symptom can have several causes. Understand the concern and confirm the cause before buying a replacement.</div><div class="dialog-actions"><button data-lesson="${id}">${icon("learn")} Learn more</button><button class="primary" id="part-symptoms">${icon("spark")} Investigate symptoms</button><button id="part-market">${icon("market")} Find listings</button></div>`,
  );
  $("#part-symptoms").onclick = () => symptomsModal({ part: id });
  $("#part-market").onclick = () => {
    state.marketQ = "";
    state.marketFilters = { category: c.category_id };
    closeModal();
    navigate("market");
  };
}
function lessonModal(id) {
  const l = state.catalog.lessons.find((x) => x.id === id);
  if (!l) return;
  openModal(
    l.title,
    `<span class="eyebrow">${l.minutes} MIN READ · GENERAL EDUCATION</span><div class="lesson-art" style="margin:20px 0">${icon(["battery", "alternator"].includes(l.component_id) ? l.component_id : component(l.component_id).category_id)}</div><div class="lesson-body">${esc(l.body)}</div>${lessonVideo(l.component_id)}<h3>Keep exploring</h3><button data-part="${l.component_id}">${icon("parts")} Open component guide</button><p class="help-text" style="margin-top:25px">Supporting reference: <a href="${esc(l.source_url)}" target="_blank" rel="noopener">${esc(l.source_title)}</a>. The reference applies to the 2017 MDX; this lesson is a general explanation.</p>`,
  );
}
function issueModal(id) {
  const i = state.catalog.issues.find((x) => x.id === id);
  const cfg = state.catalog.configurations.find(
    (c) => c.id === i.configuration_id,
  );
  openModal(
    i.title,
    `<span class="badge">Demonstration content</span><p style="margin-top:15px">${esc(i.kind)}. This is not evidence of a model-specific defect or its frequency.</p><small>Example configuration: ${esc(vehicleName(cfg))} · ${esc(cfg.engine)} · ${esc(cfg.drivetrain)}</small><h3>Typical symptoms</h3><p>${esc(i.symptoms)}</p><h3>What could be happening</h3><p>${esc(i.explanation)}</p><h3>Suggested next checks</h3><p>${esc(i.checks)}</p><div class="dialog-actions"><button data-part="${i.component_id}">Explore component</button><button class="primary" data-action="symptoms">Investigate symptoms</button></div><p class="help-text" style="margin-top:22px">Supporting general reference: <a href="${esc(i.source_url)}" target="_blank" rel="noopener">${esc(i.source_title)}</a><br>Last reviewed: ${esc(i.reviewed)} · Source does not establish model-specific prevalence. No documented model-specific problems have been added yet.</p>`,
  );
}
const symptomKinds = [
  "Trouble starting",
  "Unusual noises",
  "Warning lights",
  "Fluid leaks",
  "Overheating",
  "Vibration",
  "Braking concerns",
  "Reduced performance",
];
let symptomDraft = {
  kind: "",
  description: "",
  when: "",
  where: "",
  light: "Not sure",
};
function symptomsModal({ part } = {}) {
  symptomDraft = { ...symptomDraft, part };
  openModal(
    "Let’s find a starting point.",
    `<div class="steps"><span class="done"></span><span></span><span></span></div><p>What have you noticed? This guide helps you prepare for a check, not confirm a diagnosis.</p><div class="symptom-choices">${symptomKinds.map((k) => `<button data-symptom-kind="${k}" class="${symptomDraft.kind === k ? "selected" : ""}">${icon(k === "Braking concerns" ? "brakes" : k === "Overheating" ? "cooling" : k === "Trouble starting" ? "battery" : "info")}${k}</button>`).join("")}</div><form id="symptom-start">${area("Describe what’s happening", "description", symptomDraft.description, 'placeholder="For example: a clicking sound when I try to start…" maxlength="2000"')}<div class="form-error" role="alert"></div><button class="primary" type="submit">A few more details </button></form>`,
  );
  $$("[data-symptom-kind]").forEach(
    (b) =>
      (b.onclick = () => {
        symptomDraft.kind = b.dataset.symptomKind;
        $$("[data-symptom-kind]").forEach((x) =>
          x.classList.toggle("selected", x === b),
        );
      }),
  );
  formHandler("#symptom-start", async (v) => {
    symptomDraft.description = v.description;
    if (!symptomDraft.kind && !v.description.trim())
      throw Error("Choose a concern or describe a symptom.");
    symptomFollowup();
  });
}
function symptomFollowup() {
  openModal(
    "A few details can help.",
    `<div class="steps"><span class="done"></span><span class="done"></span><span></span></div><p>${esc(symptomDraft.kind || "Your concern")}: ${esc(symptomDraft.description || "Let’s narrow down when it happens.")}</p><form id="symptom-followup">${select("When does it happen?", "when", ["When starting", "At idle", "While accelerating", "While braking", "At speed", "All the time", "Not sure"], symptomDraft.when)}${select("Where do you notice it?", "where", ["Under the hood", "Near a wheel", "Inside the cabin", "Under the vehicle", "Not sure"], symptomDraft.where)}${select("Is a warning light on?", "light", ["Not sure", "No warning light", "Check-engine light", "Battery / charging light", "Brake warning light", "High temperature / oil pressure"], symptomDraft.light)}${select("Any immediate safety concern?", "danger", ["None noticed", "Reduced braking or soft pedal", "Steam / overheating", "Smoke or fuel smell", "Severe vibration / control problem"])}<div class="form-error" role="alert"></div><div class="dialog-actions"><button type="button" id="symptom-back">Back</button><button type="submit" class="primary">See possible causes </button></div></form>`,
  );
  $("#symptom-back").onclick = () => symptomsModal({ part: symptomDraft.part });
  formHandler("#symptom-followup", async (v) => {
    symptomDraft = { ...symptomDraft, ...v };
    symptomResults();
  });
}
function symptomResults() {
  const d = symptomDraft,
    content = [d.kind, d.description, d.light, d.danger]
      .join(" ")
      .toLowerCase();
  const urgent =
    /overheat|steam|smoke|fuel smell|reduced braking|soft pedal|high temperature|oil pressure|control problem|grind|brake warning/.test(
      content,
    );
  let ids = /start|click|battery|charging/.test(content)
    ? ["battery", "alternator"]
    : /brak|squeal/.test(content)
      ? ["brake-pads", "strut"]
      : /heat|coolant|leak/.test(content)
        ? ["radiator", "engine"]
        : /vibrat|noise/.test(content)
          ? ["strut", "brake-pads", "transmission"]
          : ["engine", "battery"];
  if (d.part && !ids.includes(d.part)) ids.unshift(d.part);
  openModal(
    "Possible causes. Clear next steps.",
    `<div class="steps"><span class="done"></span><span class="done"></span><span class="done"></span></div>${urgent ? '<div class="notice urgent"><strong>Stop safely and arrange professional help.</strong><br>Do not continue driving with reduced braking, overheating, smoke, an oil-pressure warning, or loss of control. Never open a hot coolant cap.</div>' : ""}<div class="notice warning">This is a rule-based educational guide, not a diagnosis. Several faults can cause the same symptom. Do not buy a part based only on this list.</div><p class="help-text">${esc(d.kind || d.description)} · ${esc(d.when)} · ${esc(d.where)} · ${esc(d.light)}</p><h3>Start with observations</h3><p>Park somewhere safe. Record when the concern happens and any dashboard messages. Look for obvious leaks from a safe distance. Avoid hot, moving or high-voltage components.</p>${ids
      .map((id) => {
        const c = component(id);
        return `<section class="cause"><h3>${esc(c.name)}</h3><p>${esc(c.purpose)} Possible related signs: ${esc(c.symptoms)}.</p><p><strong>Next check:</strong> ${esc(c.checks)}</p><div class="dialog-actions" style="margin-top:12px"><button data-highlight="${id}">Show in explorer</button><button data-lesson="${id}">Learn about it</button></div></section>`;
      })
      .join(
        "",
      )}<p class="help-text">A qualified technician can confirm the cause with inspection and testing. The catalog below is for research after that check.</p><label class="check-row"><input id="understand-causes" type="checkbox"> I understand these causes are unconfirmed.</label><button class="primary" id="symptom-market" disabled>Research replacement listings </button><p class="help-text" style="margin-top:15px">General safety reference: <a href="https://techinfo.honda.com/rjanisis/pubs/QS/AH/BTZ51717OG/enu/BTZ51717OG.pdf" target="_blank" rel="noopener">2017 Acura MDX Owner’s Guide</a>. Consult your exact model’s manual.</p>`,
  );
  $("#understand-causes").onchange = (e) =>
    ($("#symptom-market").disabled = !e.target.checked);
  $("#symptom-market").onclick = () => {
    state.marketQ = "";
    state.marketFilters = { category: component(ids[0]).category_id };
    closeModal();
    navigate("market");
  };
}
async function listingModal(id) {
  openModal(
    "Opening listing…",
    '<p class="loading">Loading listing details…</p>',
    { wide: true },
  );
  try {
    const l = await api("/listings/" + id);
    const model = modelForListing(l);
    openModal(
      l.title,
      `<div class="detail-grid"><div>${model ? marketModelMarkup(model) : `<div class="product-art">${productArt(l)}${l.sample ? sampleLabel : ""}</div>`}${l.photos.length ? `<div class="photo-strip">${l.photos.map((p) => `<a href="/api/photos/${p.id}" target="_blank"><img src="/api/photos/${p.id}" alt="${esc(l.title)} photo" loading="lazy"></a>`).join("")}</div>` : ""}<p class="help-text" style="margin-top:13px">${model ? "3D reference only - not a photo of the item for sale" : l.photos.length ? "Seller-uploaded photos" : "Illustration only - no product photo uploaded"}</p></div><div><span class="price">${money(l.price)}</span><p>${esc(l.condition)} · ${l.quantity} available</p>${fitBadge(l.fitment)}<p class="help-text">${esc(l.fitment.basis)}</p><div class="notice"><strong>Seller’s compatibility statement</strong><br>${esc(l.compatibility_basis)}<br>This is separate from verified fitment data.</div></div></div><h3>About this part</h3><p>${esc(l.description)}</p><dl class="detail-facts">${[
        ["Manufacturer", l.manufacturer],
        ["Part number", l.part_number],
        ["Known defects", l.defects],
        ["Location", l.location],
        ["Delivery", l.fulfillment],
        ["Returns", l.return_policy],
      ]
        .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
        .join(
          "",
        )}</dl><button class="quiet" data-seller="${l.seller_id}">${icon("user")} ${esc(l.seller_name)} ${icon("chevron")}</button>${l.sample ? '<div class="notice warning">Sample listing: not available to purchase. No payment or seller message will be sent for this item.</div>' : '<div class="notice">Payments are not connected. Contact the seller to ask about availability and fitment. This app cannot place or complete an order.</div>'}<div class="dialog-actions"><button data-save="${l.id}">${icon("heart")} ${l.saved ? "Unsave" : "Save"} listing</button>${l.seller_id === state.user?.id ? `<button class="primary" data-edit-listing="${l.id}">Edit your listing</button>` : `<button class="primary" id="inquire">${icon("message")} Ask seller a question</button>`}<button id="report-listing" class="quiet">Report listing</button></div>`,
      { wide: true },
    );
    if (model) {
      const viewer = mountMarketModel($(".market-model"), model);
      modalCleanup = () => viewer.destroy();
    }
    if ($("#inquire"))
      $("#inquire").onclick = () => {
        if (l.sample) {
          toast("Sample seller — messaging is disabled for this listing.");
          return;
        }
        if (!needAuth(() => listingModal(id))) return;
        inquiryModal(l);
      };
    $("#report-listing").onclick = () => reportModal("listing", id);
  } catch (e) {
    openModal("Listing unavailable", `<p>${esc(e.message)}</p>`);
  }
}
function inquiryModal(l) {
  openModal(
    "Ask the seller",
    `<p>About ${esc(l.title)}. Keep your VIN and personal contact information out of messages.</p><form id="inquiry-form">${area("Your message", "body", "Is this part available? Can you help confirm the exact part number and compatibility?", 'required maxlength="5000"')}<div class="form-error" role="alert"></div><button type="submit" class="primary">Send inquiry ${icon("message")}</button></form>`,
  );
  formHandler("#inquiry-form", async (v) => {
    await api("/conversations", {
      method: "POST",
      body: { listing_id: l.id, ...v },
    });
    toast("Inquiry saved and sent to the seller’s inbox.");
    messagesModal();
  });
}
async function sellerModal(id) {
  openModal("Seller profile", "<p>Loading seller…</p>");
  try {
    const s = await api("/sellers/" + id);
    openModal(
      s.name,
      `<div class="profile-header"><span class="avatar">${esc(s.name.slice(0, 2).toUpperCase())}</span><div><h3 style="margin:0">${esc(s.name)}</h3><small>Joined ${esc(s.created_at.slice(0, 10))}</small></div></div>${s.sample ? '<div class="notice">Sample seller profile. Inventory and reviews are demonstration data. There are no actual completed sales.</div>' : ""}<div class="detail-facts" style="margin:20px 0"><div><dt>Completed sales</dt><dd>${s.sales}</dd></div><div><dt>Buyer rating</dt><dd>${s.rating ? s.rating.toFixed(1) + " / 5" : "No ratings yet"} · ${s.reviews.length} reviews</dd></div></div><button id="contact-seller">${icon("message")} Contact seller</button><h3>Buyer reviews</h3>${s.reviews.length ? s.reviews.map((r) => `<article class="review"><span class="stars" aria-label="${r.rating} out of 5">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span><small> ${esc(r.author)} ${r.sample ? "· Sample review" : ""}</small><p>${esc(r.body)}</p><small>Accuracy ${r.accuracy}/5 · Communication ${r.communication}/5 · Shipping ${r.shipping}/5</small>${r.response ? `<div class="notice">Seller response: ${esc(r.response)}</div>` : ""}<button class="text-button" data-report-review="${r.id}">Report review</button>${state.user?.id === s.id ? `<button class="text-button" data-review-response="${r.id}">Respond</button>` : ""}</article>`).join("") : '<p class="muted">No reviews yet. Reviews require an eligible completed purchase. No sample reviews are presented as real purchases.</p>'}<h3>Active listings</h3><div class="market-grid">${s.listings.map(listingCard).join("") || empty("No active listings.", "Check back later.")}</div>`,
      { wide: true },
    );
    $("#contact-seller").onclick = () => {
      if (!s.listings.length) {
        toast("This seller has no active listing to inquire about.");
        return;
      }
      listingModal(s.listings[0].id);
    };
  } catch (e) {
    toast(e.message);
  }
}
async function dashboard() {
  if (!needAuth(dashboard)) return;
  openModal("Your selling dashboard", "<p>Loading your inventory…</p>");
  try {
    const ls = await api("/listings?mine=1");
    openModal(
      "Your selling dashboard",
      `<div class="notice">Manage your own inventory. Marking a listing sold does not create a completed order or review eligibility.</div><button class="primary" data-action="new-listing">${icon("plus")} Create listing</button>${ls.length ? ls.map((l) => `<div class="order-row"><h3>${esc(l.title)}</h3><p>${money(l.price)} · ${esc(l.status)} · Quantity ${l.quantity}</p><button data-edit-listing="${l.id}">Edit inventory & photos</button></div>`).join("") : empty("Your first listing starts here.", "Add a part with a clear description and honest compatibility information.")}`,
    );
  } catch (e) {
    toast(e.message);
  }
}
async function listingForm(id) {
  if (!needAuth(() => listingForm(id))) return;
  let l = id
    ? await api("/listings/" + id)
    : {
        condition: "Used",
        quantity: 1,
        status: "active",
        fulfillment: "Shipping or local pickup",
        currency: "USD",
        configuration_id: active()?.configuration_id || "",
      };
  const configs = [
    ...state.catalog.configurations,
    ...state.vehicles.map((v) => ({ ...v, id: v.configuration_id })),
  ];
  const unique = [...new Map(configs.map((c) => [c.id, c])).values()];
  openModal(
    id ? "Edit your listing" : "Give a part its next chapter.",
    `<p>Be specific about the part and honest about what you know. Fitment claims stay labeled as seller statements.</p><form id="listing-form">${field("Listing title", "title", l.title, "text", 'required maxlength="180"')}${area("Description", "description", l.description, 'required maxlength="5000"')}<div class="form-grid">${select(
      "Category",
      "category_id",
      state.catalog.categories.map((c) => [c.id, c.name]),
      l.category_id,
    )}${select("Condition", "condition", ["New", "Used", "Remanufactured"], l.condition)}${field("Manufacturer", "manufacturer", l.manufacturer, "text", "required")}${field("Part number", "part_number", l.part_number, "text", "required")}${field("Price (USD)", "price", l.price, "number", 'required min="0.01" max="1000000" step="0.01"')}${field("Quantity", "quantity", l.quantity, "number", 'required min="0" max="10000"')}${field("City / region (public)", "location", l.location, "text", 'required placeholder="No home address"')}${select("Delivery options", "fulfillment", ["Shipping", "Local pickup", "Shipping or local pickup"], l.fulfillment)}${select("Availability", "status", ["active", "archived", "sold"], l.status)}${select("Claimed vehicle configuration", "configuration_id", [["", "Unknown — ask before buying"], ...unique.map((c) => [c.id, vehicleName(c) + " · " + c.trim + " · " + c.engine + " · " + c.drivetrain])], l.configuration_id)}</div>${field("Known defects (or “None known”)", "defects", l.defects, "text", "required")}${area("Basis for compatibility (seller statement)", "compatibility_basis", l.compatibility_basis, 'required placeholder="Explain what you checked and what still needs confirmation."')}${area("Return policy", "return_policy", l.return_policy, "required")}<div class="form-error" role="alert"></div><div class="dialog-actions"><button type="button" id="preview-listing">Preview</button><button type="submit" class="primary">${id ? "Save changes" : "Create listing"}</button></div></form>${id ? `<h3>Listing photos</h3><p class="help-text">JPEG, PNG or WebP · 5 MB maximum · up to six. Use photos you own; avoid VINs and personal information. Public when the listing is active.</p><div id="listing-photos">${photoEditor(l)}</div><form id="photo-form"><label>Upload photo<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required></label><div class="form-error" role="alert"></div><button type="submit">${icon("camera")} Upload photo</button></form>` : '<p class="help-text" style="margin-top:18px">Create your listing first, then upload and reorder photos.</p>'}`,
    { wide: true },
  );
  $("#preview-listing").onclick = () => {
    const f = $("#listing-form");
    if (!f.reportValidity()) return;
    const d = Object.fromEntries(new FormData(f));
    let preview = $("#listing-preview");
    if (!preview) {
      preview = document.createElement("section");
      preview.id = "listing-preview";
      preview.className = "notice";
      f.append(preview);
    }
    preview.innerHTML = `<span class="eyebrow">UNSAVED PREVIEW</span><h3>${esc(d.title)}</h3><p>${esc(d.description)}</p><strong>${money(d.price)}</strong><p>${esc(d.condition)} · ${esc(d.defects)}</p><p>Seller fitment statement: ${esc(d.compatibility_basis)}</p><p>Returns: ${esc(d.return_policy)}</p>`;
    preview.scrollIntoView({ block: "nearest" });
  };
  formHandler("#listing-form", async (v) => {
    v.configuration_id = v.configuration_id || null;
    const saved = await api("/listings" + (id ? "/" + id : ""), {
      method: id ? "PUT" : "POST",
      body: v,
    });
    state.listings = await api("/listings");
    render();
    toast("Listing saved.");
    listingForm(saved.id);
  });
  if (id) {
    formHandler("#photo-form", async (v, f) => {
      await api("/listings/" + id + "/photos", {
        method: "POST",
        body: new FormData(f),
      });
      toast("Photo uploaded.");
      listingForm(id);
    });
    $$("[data-photo-left]").forEach(
      (b) =>
        (b.onclick = async () => {
          try {
            const ids = l.photos.map((p) => p.id);
            const i = ids.indexOf(b.dataset.photoLeft);
            if (i > 0) [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
            await api("/listings/" + id + "/photos", {
              method: "PUT",
              body: { ids },
            });
            listingForm(id);
          } catch (e) {
            toast(e.message);
          }
        }),
    );
  }
}
function photoEditor(l) {
  return `<div class="photo-strip">${l.photos?.map((p, i) => `<div class="photo-cell"><img src="/api/photos/${p.id}" alt="Listing photo ${i + 1}"><br>${i ? `<button type="button" data-photo-left="${p.id}" aria-label="Move photo ${i + 1} earlier">← Move earlier</button>` : "<small>Cover photo</small>"}</div>`).join("") || "<small>No photos yet.</small>"}</div>`;
}
async function messagesModal(id) {
  if (!needAuth(() => messagesModal(id))) return;
  openModal("Messages", "<p>Loading your inbox…</p>");
  try {
    if (!id) {
      const cs = await api("/conversations");
      openModal(
        "Your inbox",
        `<p class="help-text">Messages are private to the buyer and seller. Email notifications and live updates are not connected. Reopen a conversation to refresh.</p>${cs.length ? cs.map((c) => `<button class="issue-row" data-conversation="${c.id}">${icon("message")} ${esc(c.title)} ${icon("chevron")}</button>`).join("") : empty("No conversations yet.", "Ask a seller a question from a real listing to start a conversation.")}`,
      );
    } else {
      const ms = await api("/conversations/" + id);
      openModal(
        "Conversation",
        `<div>${ms.map((m) => `<div class="message ${m.sender_id === state.user.id ? "mine" : ""}"><small>${esc(m.name)} · ${esc(m.created_at)}</small>${esc(m.body)}</div>`).join("")}</div><form id="message-form">${area("Reply", "body", "", 'required maxlength="5000"')}<div class="form-error" role="alert"></div><button class="primary" type="submit">Send message</button></form>`,
      );
      formHandler("#message-form", async (v) => {
        await api("/conversations/" + id, { method: "POST", body: v });
        messagesModal(id);
      });
    }
  } catch (e) {
    toast(e.message);
  }
}
async function ordersModal() {
  if (!needAuth(ordersModal)) return;
  const orders = await api("/orders");
  openModal(
    "Orders & purchase-linked reviews",
    `<div class="notice">Payments are not connected. You cannot place orders here yet. Only a trusted payment integration can create eligible completed purchases; marking a listing sold does not qualify.</div>${orders.length ? orders.map((o) => `<div class="order-row"><h3>${esc(o.title)}</h3><p>${esc(o.status)} · ${esc(o.created_at)}</p>${o.buyer_id === state.user.id && o.status === "completed" && !o.reviewed ? `<button data-review-order="${o.id}">Review purchase</button>` : ""}${o.reviewed ? "<small>Review submitted</small>" : ""}</div>`).join("") : empty("No orders yet.", "No payment has been taken. Your eligible purchases will appear here once payments are connected.")}`,
  );
}
function reviewForm(orderId) {
  openModal(
    "Review your purchase",
    `<p>Share your experience. One review is allowed per completed eligible purchase.</p><form id="review-form">${[
      "rating",
      "accuracy",
      "communication",
      "shipping",
    ]
      .map((k) =>
        select(
          k === "rating" ? "Overall rating" : k[0].toUpperCase() + k.slice(1),
          k,
          [
            ["5", "5 — Excellent"],
            ["4", "4 — Good"],
            ["3", "3 — Okay"],
            ["2", "2 — Poor"],
            ["1", "1 — Very poor"],
          ],
        ),
      )
      .join(
        "",
      )}${area("Your feedback", "body", "", 'required maxlength="5000"')}<div class="form-error" role="alert"></div><button type="submit" class="primary">Submit review</button></form>`,
  );
  formHandler("#review-form", async (v) => {
    await api("/reviews", {
      method: "POST",
      body: { ...v, order_id: orderId },
    });
    toast("Review submitted.");
    ordersModal();
  });
}
function reportModal(type, id) {
  if (!needAuth(() => reportModal(type, id))) return;
  openModal(
    "Report a concern",
    `<p>Tell the administrator what should be checked.</p><form id="report-form">${area("Reason for reporting", "reason", "", 'required maxlength="5000"')}<div class="form-error" role="alert"></div><button type="submit" class="primary">Submit report</button></form>`,
  );
  formHandler("#report-form", async (v) => {
    await api("/reports", {
      method: "POST",
      body: { ...v, target_type: type, target_id: id },
    });
    closeModal();
    toast("Report saved for administrator review.");
  });
}
async function adminModal() {
  const d = await api("/admin");
  openModal(
    "Administrator tools",
    `<h3>Reported content</h3>${d.reports.map((r) => `<section class="order-row"><strong>${esc(r.target_type)} · ${esc(r.status)}</strong><p>${esc(r.reason)}</p>${r.status === "open" ? `<button data-moderate="${r.id}" data-mod-action="dismiss">Dismiss</button> <button data-moderate="${r.id}" data-mod-action="${r.target_type === "listing" ? "archive listing" : "remove review"}">${r.target_type === "listing" ? "Archive listing" : "Remove review"}</button>` : ""}</section>`).join("") || "<p>No reports.</p>"}<h3>Vehicle data, sources & lessons</h3><p class="help-text">Edit structured records below. Changes affect shared content.</p>${["configurations", "sources", "lessons"].map((k) => `<h3>${k}</h3>${d[k].map((r) => `<button class="issue-row" data-admin-edit="${r.id}" data-kind="${k}">${esc(r.title || vehicleName(r))} ${icon("chevron")}</button>`).join("")}`).join("")}`,
    { wide: true },
  );
  $$("[data-moderate]").forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          await api("/admin/reports/" + b.dataset.moderate, {
            method: "POST",
            body: { action: b.dataset.modAction },
          });
          adminModal();
        } catch (e) {
          toast(e.message);
        }
      }),
  );
  $$("[data-admin-edit]").forEach(
    (b) =>
      (b.onclick = () => {
        const kind = b.dataset.kind,
          r = d[kind].find((r) => r.id === b.dataset.adminEdit);
        const keys =
          kind === "configurations"
            ? ["make", "model", "year", "trim", "engine", "drivetrain"]
            : kind === "sources"
              ? ["title", "url", "reviewed"]
              : ["title", "body", "minutes"];
        openModal(
          "Edit " + kind,
          `<form id="admin-edit">${keys.map((k) => (k === "body" ? area(k, k, r[k], "required") : field(k, k, r[k], ["year", "minutes"].includes(k) ? "number" : "text", "required"))).join("")}<div class="form-error" role="alert"></div><button type="submit" class="primary">Save record</button></form>`,
        );
        formHandler("#admin-edit", async (v) => {
          await api(`/admin/${kind}/${r.id}`, { method: "PUT", body: v });
          state.catalog = await api("/catalog");
          render();
          toast("Record updated.");
          adminModal();
        });
      }),
  );
}
const actions = {
  "clear-parts": () => { state.q = ""; state.category = "all"; render(); $("#parts-search")?.focus(); },
  "enter-interior": () => {
    state.selected = null;
    explorer?.enterInterior();
  },
  close: closeModal,
  account: accountModal,
  vehicles: vehiclesModal,
  "add-vehicle": () => vehicleForm(),
  "reset-model": () => {
    state.selected = null;
    explorer?.reset();
    if ($("#model")?.dataset.view !== "exiting") showPartFocus(null);
  },
  symptoms: () => symptomsModal(),
  dashboard,
  "new-listing": () => listingForm(),
  messages: () => messagesModal(),
  orders: ordersModal,
  admin: adminModal,
  logout: async () => {
    await api("/auth/logout", { method: "POST", body: {} });
    await refresh();
    closeModal();
    render();
    toast("Signed out.");
  },
  profile: () => {
    openModal(
      "Profile & settings",
      `<form id="profile-form">${field("Public display name", "name", state.user.name, "text", 'required maxlength="80"')}<p class="help-text">Your email, VINs, garage and messages are private. Only your display name, public listings and purchase-linked reviews appear on seller profiles.</p><div class="notice">The app respects your device’s reduced-motion setting. Password reset, email verification and account deletion require an administrator until those services are integrated.</div><div class="form-error" role="alert"></div><button class="primary" type="submit">Save profile</button></form>`,
    );
    formHandler("#profile-form", async (v) => {
      state.user = await api("/me", { method: "PATCH", body: v });
      closeModal();
      render();
      toast("Profile updated.");
    });
  },
  "warning-lesson": () =>
    openModal(
      "Warning lights & maintenance",
      `<div class="lesson-body">A warning light is a message, not a diagnosis. Record the exact symbol, color and whether it flashes. Check your owner’s manual for the required action.\n\nOil pressure, overheating, reduced braking, smoke or loss of control need a safe stop and professional help. Do not open a hot coolant cap.\n\nMaintenance is planned care. Use the schedule for your exact year, engine and driving conditions; a general parts catalog cannot set your service interval.\n\nA check-engine light can have many causes. Record symptoms and have fault codes interpreted with inspection rather than buying a part based only on a code.</div><p class="help-text" style="margin-top:20px">Reference: <a href="https://techinfo.honda.com/rjanisis/pubs/QS/AH/BTZ51717OG/enu/BTZ51717OG.pdf" target="_blank" rel="noopener">2017 MDX Owner’s Guide</a>. Confirm your own vehicle’s instructions.</p>`,
    ),
  glossary: () =>
    openModal(
      "Car words, made simple.",
      `<div class="lesson-body"><strong>OEM:</strong> Original equipment manufacturer — the company that supplied the original part.\n\n<strong>Aftermarket:</strong> A replacement made outside the original vehicle supply chain. Quality and fit vary.\n\n<strong>Fitment:</strong> Whether a specific part works with an exact vehicle configuration. Make and model alone are not enough.\n\n<strong>Drivetrain:</strong> The system that carries engine power to the wheels.\n\n<strong>Torque:</strong> Twisting force, such as what turns a wheel or tightens a bolt.\n\n<strong>Trim:</strong> A vehicle’s equipment version. Different trims can use different parts.\n\n<strong>Remanufactured:</strong> A used assembly rebuilt to a supplier’s specification. Ask about the process and warranty.</div>`,
    ),
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button,a");
  if (!b) return;
  try {
    if (b.dataset.action) {
      e.preventDefault();
      await actions[b.dataset.action]?.();
    } else if (b.dataset.page) {
      closeModal();
      navigate(b.dataset.page);
    } else if (b.dataset.part) openPart(b.dataset.part);
    else if (b.dataset.partDetails)
      openPart(b.dataset.partDetails, { details: true });
    else if (b.dataset.partSymptoms)
      symptomsModal({ part: b.dataset.partSymptoms });
    else if (b.dataset.lesson) lessonModal(b.dataset.lesson);
    else if (b.dataset.issue) issueModal(b.dataset.issue);
    else if (b.dataset.system) {
      state.category = b.dataset.system;
      state.selected = null;
      if (state.category === "interior") {
        $$("[data-system]").forEach((tab) =>
          tab.classList.toggle("selected", tab === b),
        );
        $(".section-heading h2").textContent = "Explore your interior.";
        $(".component-grid").innerHTML = state.catalog.components
          .filter((c) => c.category_id === "interior")
          .map(componentCard)
          .join("");
        explorer?.enterInterior();
      } else render();
    } else if (b.dataset.listing) {
      e.preventDefault();
      listingModal(b.dataset.listing);
    } else if (b.dataset.seller) sellerModal(b.dataset.seller);
    else if (b.dataset.save) {
      if (!needAuth()) return;
      const r = await api("/listings/" + b.dataset.save + "/save", {
        method: "POST",
        body: {},
      });
      state.listings = await api("/listings");
      toast(r.saved ? "Listing saved." : "Listing removed from saved.");
      if (state.page === "market") marketResults();
      b.setAttribute("aria-pressed", String(r.saved));
    } else if (b.dataset.activate) {
      if (b.dataset.activate.startsWith("guest:")) {
        const guestVehicles = loadGuestVehicles().map((vehicle) => ({
          ...vehicle,
          active: vehicle.id === b.dataset.activate,
        }));
        saveGuestVehicles(guestVehicles);
        const serverVehicles = state.user
          ? (await api("/vehicles")).map((vehicle) => ({
              ...vehicle,
              active: false,
            }))
          : [];
        state.vehicles = state.user
          ? [...serverVehicles, ...guestVehicles]
          : guestVehicles;
      } else {
        state.vehicles = await api(
          "/vehicles/" + b.dataset.activate + "/active",
          { method: "PATCH", body: {} },
        );
        state.vehicles = [
          ...state.vehicles,
          ...loadGuestVehicles().map((vehicle) => ({
            ...vehicle,
            active: false,
          })),
        ];
      }
      state.listings = await api("/listings");
      render();
      vehiclesModal();
    } else if (b.dataset.editVehicle)
      vehicleForm(state.vehicles.find((v) => v.id === b.dataset.editVehicle));
    else if (b.dataset.removeVehicle) {
      const v = state.vehicles.find((v) => v.id === b.dataset.removeVehicle);
      openModal(
        "Remove vehicle?",
        `<p>Remove ${esc(v.nickname || vehicleName(v))} from your private garage?</p><div class="dialog-actions"><button data-action="vehicles">Keep vehicle</button><button class="danger" id="confirm-remove">Remove vehicle</button></div>`,
      );
      $("#confirm-remove").onclick = async () => {
        try {
          if (v.id.startsWith("guest:")) {
            const guestVehicles = loadGuestVehicles().filter(
              (vehicle) => vehicle.id !== v.id,
            );
            if (
              v.active &&
              guestVehicles.length &&
              !guestVehicles.some((vehicle) => vehicle.active)
            )
              guestVehicles[0].active = true;
            saveGuestVehicles(guestVehicles);
            state.vehicles = state.user
              ? [...(await api("/vehicles")), ...guestVehicles]
              : guestVehicles;
          } else {
            state.vehicles = await api("/vehicles/" + v.id, {
              method: "DELETE",
              body: {},
            });
            state.vehicles = [...state.vehicles, ...loadGuestVehicles()];
          }
          state.listings = await api("/listings");
          render();
          vehiclesModal();
          toast("Vehicle removed.");
        } catch (e) {
          toast(e.message);
        }
      };
    } else if (b.dataset.editListing) listingForm(b.dataset.editListing);
    else if (b.dataset.conversation) messagesModal(b.dataset.conversation);
    else if (b.dataset.highlight) {
      state.selected = b.dataset.highlight;
      closeModal();
      navigate("garage");
      toast("Related component highlighted in the schematic.");
    } else if (b.dataset.reviewOrder) reviewForm(b.dataset.reviewOrder);
    else if (b.dataset.reportReview)
      reportModal("review", b.dataset.reportReview);
    else if (b.dataset.reviewResponse) {
      openModal(
        "Respond to review",
        `<form id="response-form">${area("Your public response", "response", "", 'required maxlength="5000"')}<div class="form-error" role="alert"></div><button type="submit" class="primary">Save response</button></form>`,
      );
      formHandler("#response-form", async (v) => {
        await api("/reviews/" + b.dataset.reviewResponse + "/response", {
          method: "POST",
          body: v,
        });
        closeModal();
        toast("Response saved.");
      });
    }
  } catch (err) {
    toast(err.message);
  }
});
window.addEventListener("hashchange", () => {
  const p = location.hash.slice(1);
  if (["garage", "parts", "market", "learn"].includes(p) && state.page !== p) {
    state.page = p;
    render();
  }
});
async function init() {
  try {
    state.catalog = await api("/catalog");
    await refresh();
    if (!["garage", "parts", "market", "learn"].includes(state.page))
      state.page = "garage";
    render();
  } catch (e) {
    $("#app").innerHTML =
      `<main><h1>Couldn’t open your garage.</h1><p>${esc(e.message)}</p><button id="retry">Try again</button></main>`;
    $("#retry").onclick = init;
  }
}
init();
