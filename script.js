// ====== 1. SET YOUR BACKEND URL HERE ======
// Local testing:   "http://127.0.0.1:8000"
// After deploying: "https://your-api.onrender.com"  (no trailing slash)
const API_URL = "https://crop-prediction-system-mx8m.onrender.com";

// ====== 2. FIELDS (keys must match your FastAPI `Features` model) ======
const SOIL_TYPE = [[1, "Sandy"], [2, "Loamy"], [3, "Clay"]];
const STAGE = [[1, "Seedling"], [2, "Vegetative"], [3, "Flowering"]];
const WATER = [[1, "River"], [2, "Groundwater"], [3, "Recycled"]];

const GROUPS = [
  { title: "Soil", short: "Soil", note: "What a soil test would tell you.", fields: [
    { key: "N", label: "Nitrogen", unit: "ppm", type: "int", ex: 90 },
    { key: "P", label: "Phosphorus", unit: "ppm", type: "int", ex: 42 },
    { key: "K", label: "Potassium", unit: "ppm", type: "int", ex: 43 },
    { key: "ph", label: "Soil pH", unit: "pH", type: "float", ex: 6.5 },
    { key: "soil_moisture", label: "Soil moisture", unit: "%", type: "float", ex: 30 },
    { key: "organic_matter", label: "Organic matter", unit: "%", type: "float", ex: 3 },
    { key: "soil_type", label: "Soil type", type: "select", options: SOIL_TYPE, ex: 2 },
  ]},
  { title: "Weather and air", note: "Typical conditions at your farm.", fields: [
    { key: "temperature", label: "Temperature", unit: "°C", type: "float", ex: 21 },
    { key: "humidity", label: "Humidity", unit: "%", type: "float", ex: 82 },
    { key: "rainfall", label: "Rainfall", unit: "mm", type: "float", ex: 203 },
    { key: "sunlight_exposure", label: "Sunlight", unit: "hrs/day", type: "float", ex: 7 },
    { key: "wind_speed", label: "Wind speed", unit: "km/h", type: "float", ex: 10 },
    { key: "co2_concentration", label: "CO₂ concentration", unit: "ppm", type: "float", ex: 410 },
    { key: "frost_risk", label: "Frost risk", unit: "index", type: "float", ex: 0.2 },
  ]},
  { title: "Water and fertilizer", note: "How the field is managed.", fields: [
    { key: "irrigation_frequency", label: "Irrigation", unit: "times/wk", type: "int", ex: 3 },
    { key: "water_source_type", label: "Water source", type: "select", options: WATER, ex: 2 },
    { key: "water_usage_efficiency", label: "Water use efficiency", unit: "L/kg", type: "float", ex: 5 },
    { key: "fertilizer_usage", label: "Fertilizer applied", unit: "kg/ha", type: "float", ex: 120 },
  ]},
  { title: "Crop and surroundings", note: "The field itself.", fields: [
    { key: "growth_stage", label: "Growth stage", type: "select", options: STAGE, ex: 2 },
    { key: "crop_density", label: "Crop density", unit: "plants/m²", type: "float", ex: 25 },
    { key: "pest_pressure", label: "Pest pressure", unit: "index", type: "float", ex: 3 },
    { key: "urban_area_proximity", label: "Distance to city", unit: "km", type: "float", ex: 15 },
  ]},
];
const ALL_FIELDS = GROUPS.flatMap(g => g.fields);
const $ = id => document.getElementById(id);
const LAST = GROUPS.length - 1;
let step = 0;

// ====== 3. BUILD FORM ======
function fieldHTML(f) {
  const control = f.type === "select"
    ? `<select id="${f.key}" required><option value="">Choose…</option>
        ${f.options.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>`
    : `<input id="${f.key}" type="number" inputmode="decimal" step="${f.type === "int" ? 1 : "any"}"
        class="${f.unit ? "has-unit" : ""}" required>${f.unit ? `<span class="unit">${f.unit}</span>` : ""}`;
  return `<div class="field"><label for="${f.key}">${f.label}</label>
    <div class="control">${control}</div>
    <span class="msg">${f.type === "int" ? "Enter a whole number." : f.type === "select" ? "Choose an option." : "Enter a value."}</span></div>`;
}

$("groups").innerHTML = GROUPS.map(g => `
  <section class="step" hidden><p class="note">${g.note}</p>
  <div class="grid">${g.fields.map(fieldHTML).join("")}</div></section>`).join("");
$("progress").innerHTML = GROUPS.map(() => "<span></span>").join("");

function go(n) {
  step = n;
  document.querySelectorAll(".step").forEach((el, i) => (el.hidden = i !== n));
  document.querySelectorAll(".progress span").forEach((el, i) => el.classList.toggle("on", i <= n));
  $("count").textContent = `Step ${n + 1} of ${GROUPS.length}`;
  $("stepTitle").textContent = GROUPS[n].title;
  $("back").hidden = n === 0;
  $("next").hidden = n === LAST;
  $("submit").hidden = n !== LAST;
}

// ====== 4. VALIDATE ======
function read(fields) {
  const values = {};
  let ok = true;
  for (const f of fields) {
    const el = $(f.key), raw = el.value.trim(), num = Number(raw);
    let valid = raw !== "" && Number.isFinite(num);
    if (valid && f.type !== "float") valid = Number.isInteger(num);
    el.closest(".field").classList.toggle("invalid", !valid);
    if (!valid) ok = false;
    values[f.key] = num;
  }
  return ok ? values : null;
}
const focusInvalid = () =>
  document.querySelector(".field.invalid")?.scrollIntoView({ behavior: "smooth", block: "center" });

// ====== 5. API ======
async function predict(values) {
  const res = await fetch(`${API_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  if (!res.ok) throw new Error(`The server replied with ${res.status}. ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

// ====== 6. RESULT ======
const pct = p => (p * 100).toFixed(1) + "%";
const show = id => ["empty", "output", "error"].forEach(x => ($(x).hidden = x !== id));

function showResult(data) {
  const probs = data.Probability || [];
  const classes = data.Classes;                  // optional, see backend note
  const crop = String(data.Crop_Prediction_type);
  const top = probs.length ? Math.max(...probs) : 0;

  $("crop").textContent = crop;
  $("ring").style.setProperty("--p", top * 100);
  $("ringText").textContent = Math.round(top * 100) + "%";

  let rows = [{ name: crop, p: top }];
  if (classes && classes.length === probs.length) {
    rows = classes.map((c, i) => ({ name: c, p: probs[i] })).sort((a, b) => b.p - a.p).slice(0, 5);
  }
  $("bars").hidden = !probs.length;
  $("bars").innerHTML = rows.map(r => `<div class="bar-row">
    <div class="row-top"><span>${r.name}</span><span>${pct(r.p)}</span></div>
    <div class="track"><div class="fill" data-w="${r.p * 100}"></div></div></div>`).join("");

  show("output");
  $("packet").classList.add("grown");
  requestAnimationFrame(() => requestAnimationFrame(() =>
    document.querySelectorAll(".fill").forEach(el => (el.style.width = el.dataset.w + "%"))));
  if (matchMedia("(max-width: 900px)").matches) $("packet").scrollIntoView({ behavior: "smooth" });
}

function showError(msg) {
  $("error").innerHTML = `<h2>Couldn't get a prediction</h2><p>${msg}</p>`;
  $("packet").classList.remove("grown");
  show("error");
}

// ====== 7. EVENTS ======
$("next").addEventListener("click", () => {
  if (read(GROUPS[step].fields)) go(step + 1); else focusInvalid();
});
$("back").addEventListener("click", () => go(step - 1));

$("form").addEventListener("submit", async e => {
  e.preventDefault();
  if (step < LAST) return $("next").click();     // Enter key on earlier steps
  for (let i = 0; i < GROUPS.length; i++) {
    if (!read(GROUPS[i].fields)) { go(i); return focusInvalid(); }
  }
  const values = read(ALL_FIELDS);
  const btn = $("submit");
  btn.disabled = true;
  btn.textContent = "Predicting…";
  const slow = setTimeout(() => (btn.textContent = "Waking up the server…"), 4000);
  try {
    showResult(await predict(values));
  } catch (err) {
    showError(err instanceof TypeError
      ? "Can't reach the prediction server. Check that it is running and that API_URL in script.js is correct."
      : err.message);
  } finally {
    clearTimeout(slow);
    btn.disabled = false;
    btn.textContent = "Predict crop";
  }
});

$("example").addEventListener("click", () => {
  ALL_FIELDS.forEach(f => ($(f.key).value = f.ex));
  document.querySelectorAll(".field.invalid").forEach(el => el.classList.remove("invalid"));
});

go(0);
