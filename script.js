// Optional: put your key here so visitors don't have to enter one.
// WARNING: anything in this file is public once it is on GitHub.
const DEFAULT_API_KEY = "3ccacd1da0e9b06f0c345829da1eb201";

const API = "https://api.openweathermap.org";
const $ = (id) => document.getElementById(id);

// localStorage can be unavailable (e.g. blocked storage), so wrap it.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
};

let apiKey = store.get("owmKey") || DEFAULT_API_KEY;
let unit = store.get("unit") === "F" ? "F" : "C";
let data = null;       // last successful result, reused when the unit changes
let latestRequest = 0; // lets us ignore slow, out-of-date responses
let lastQuery = store.get("city") || "";
const charts = {};

/* ---------- Data ---------- */

async function getJSON(path, params) {
  const url = new URL(path, API);
  url.search = new URLSearchParams({ ...params, appid: apiKey });

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Network error. Check your internet connection.");
  }
  if (response.status === 401) {
    throw new Error("API key rejected. Check it, or wait a while if you just created it.");
  }
  if (response.status === 429) throw new Error("Too many requests. Wait a minute and try again.");
  if (!response.ok) throw new Error(`Weather service error (${response.status}).`);
  return response.json();
}

async function search(query) {
  lastQuery = query;
  if (!apiKey) {
    $("key-panel").open = true;
    showStatus("Add your API key first.", true);
    return;
  }

  const request = ++latestRequest;
  showStatus("Loading…");

  try {
    const [place] = await getJSON("/geo/1.0/direct", { q: query, limit: 1 });
    if (!place) throw new Error(`No city found for "${query}".`);

    const coords = { lat: place.lat, lon: place.lon, units: "metric" };
    const [current, forecast] = await Promise.all([
      getJSON("/data/2.5/weather", coords),
      getJSON("/data/2.5/forecast", coords),
    ]);
    if (request !== latestRequest) return;

    data = { place, current, forecast };
    store.set("city", query);
    showStatus("");
    render();
  } catch (error) {
    if (request !== latestRequest) return;
    $("dashboard").hidden = true;
    data = null;
    showStatus(error.message, true);
  }
}

/* ---------- Helpers ---------- */

const temp = (celsius) => Math.round(unit === "C" ? celsius : celsius * 9 / 5 + 32);
const speed = (ms) => unit === "C" ? `${Math.round(ms * 3.6)} km/h` : `${Math.round(ms * 2.237)} mph`;
const iconUrl = (code) => `https://openweathermap.org/img/wn/${code}@2x.png`;

// Shift by the city's UTC offset, then format as UTC, to show the city's local time.
function formatTime(unixSeconds, offset, options) {
  return new Date((unixSeconds + offset) * 1000)
    .toLocaleString("en-GB", { ...options, timeZone: "UTC" });
}

function showStatus(message, isError = false) {
  $("status").textContent = message;
  $("status").classList.toggle("error", isError);
}

// Turn the 3-hour entries into one summary per day, starting tomorrow.
function groupByDay(list, offset) {
  const dayKey = (t) => new Date((t + offset) * 1000).toISOString().slice(0, 10);
  const today = dayKey(Date.now() / 1000);
  const days = new Map();

  for (const item of list) {
    const key = dayKey(item.dt);
    if (key <= today) continue;
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(item);
  }

  return [...days.values()].slice(0, 5).map((items) => {
    // Use the reading closest to local noon for the day's icon.
    const hour = (i) => new Date((i.dt + offset) * 1000).getUTCHours();
    const noon = items.reduce((a, b) => Math.abs(hour(b) - 12) < Math.abs(hour(a) - 12) ? b : a);
    return {
      label: formatTime(items[0].dt, offset, { weekday: "short", day: "numeric", month: "short" }),
      high: temp(Math.max(...items.map((i) => i.main.temp_max))),
      low: temp(Math.min(...items.map((i) => i.main.temp_min))),
      rain: Math.round(Math.max(...items.map((i) => i.pop || 0)) * 100),
      icon: noon.weather[0].icon,
      description: noon.weather[0].description,
    };
  });
}

/* ---------- Rendering ---------- */

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render() {
  const { place, current, forecast } = data;
  const offset = current.timezone;
  const clock = { hour: "2-digit", minute: "2-digit" };

  $("dashboard").hidden = false;
  $("place").textContent = [place.name, place.state, place.country].filter(Boolean).join(", ");
  $("local-time").textContent = "Updated " +
    formatTime(current.dt, offset, { weekday: "long", ...clock }) + " (city time)";
  $("temp").textContent = `${temp(current.main.temp)}°${unit}`;
  $("description").textContent = current.weather[0].description;
  $("icon").src = iconUrl(current.weather[0].icon);
  $("icon").alt = current.weather[0].description;

  const details = [
    ["Feels like", `${temp(current.main.feels_like)}°${unit}`],
    ["Humidity", `${current.main.humidity}%`],
    ["Wind", speed(current.wind.speed)],
    ["Pressure", `${current.main.pressure} hPa`],
    ["Visibility", current.visibility == null ? "n/a" : `${(current.visibility / 1000).toFixed(1)} km`],
    ["Sunrise", formatTime(current.sys.sunrise, offset, clock)],
    ["Sunset", formatTime(current.sys.sunset, offset, clock)],
  ];
  $("details").replaceChildren(...details.map(([label, value]) => {
    const wrapper = element("div");
    wrapper.append(element("dt", label), element("dd", value));
    return wrapper;
  }));

  const days = groupByDay(forecast.list, offset);
  $("forecast").replaceChildren(...days.map((day) => {
    const card = element("article", "", "day");
    const img = element("img");
    img.src = iconUrl(day.icon);
    img.alt = day.description;
    img.width = img.height = 64;
    card.append(
      element("strong", day.label),
      img,
      element("div", `${day.high}° / ${day.low}°`),
      element("small", day.description, "muted"),
    );
    return card;
  }));

  renderCharts(days, forecast.list, offset);
}

function drawChart(id, type, labels, datasets, yOptions = {}) {
  if (typeof Chart === "undefined") return; // CDN blocked: the rest still works
  charts[id]?.destroy();
  Chart.defaults.color = "#94a3b8";
  Chart.defaults.borderColor = "#334155";

  charts[id] = new Chart($(id), {
    type,
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: datasets.length > 1 } },
      scales: {
        x: { ticks: { maxTicksLimit: 8, maxRotation: 0 } },
        y: yOptions,
      },
    },
  });
}

function renderCharts(days, list, offset) {
  drawChart("temp-chart", "line",
    list.map((i) => formatTime(i.dt, offset, { weekday: "short", hour: "2-digit", minute: "2-digit" })),
    [{
      label: `Temperature (°${unit})`,
      data: list.map((i) => temp(i.main.temp)),
      borderColor: "#38bdf8",
      backgroundColor: "rgba(56, 189, 248, 0.15)",
      fill: true,
      tension: 0.35,
      pointRadius: 2,
    }]);

  const labels = days.map((d) => d.label);
  drawChart("range-chart", "bar", labels, [
    { label: `High (°${unit})`, data: days.map((d) => d.high), backgroundColor: "#fb923c" },
    { label: `Low (°${unit})`, data: days.map((d) => d.low), backgroundColor: "#38bdf8" },
  ]);

  drawChart("rain-chart", "bar", labels, [
    { label: "Chance (%)", data: days.map((d) => d.rain), backgroundColor: "#818cf8" },
  ], { min: 0, max: 100 });
}

/* ---------- Events ---------- */

function updateUnitButtons() {
  document.querySelectorAll("[data-unit]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.unit === unit)));
}

document.querySelectorAll("[data-unit]").forEach((button) =>
  button.addEventListener("click", () => {
    unit = button.dataset.unit;
    store.set("unit", unit);
    updateUnitButtons();
    if (data) render();
  }));

$("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = $("city").value.trim();
  if (query) search(query);
});

$("key-form").addEventListener("submit", (event) => {
  event.preventDefault();
  apiKey = $("api-key").value.trim();
  if (!apiKey) return;
  store.set("owmKey", apiKey);
  $("api-key").value = "";
  $("key-panel").open = false;
  search(lastQuery || "New Delhi");
});

updateUnitButtons();
if (apiKey) search(lastQuery || "New Delhi");
else $("key-panel").open = true;
