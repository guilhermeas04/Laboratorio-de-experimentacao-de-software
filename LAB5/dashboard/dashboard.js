"use strict";

const data = window.LAB05;
const find = (id) => document.getElementById(id);
const select = (selector) => [...document.querySelectorAll(selector)];
const set = (id, value) => { find(id).textContent = value; };
const [vA, vB] = data.config.versions;
const primary = data.primary;
const metrics = {
  query_latency_ms: ["ms", 4, "Mediana de cinco execuções no servidor, antes da carga concorrente."],
  throughput_queries_per_second: ["consultas/s", 2, "Consultas concluídas por segundo durante a carga concorrente."],
  cpu_percent: ["% da cota", 2, "Uso médio de CPU do contêiner na janela amostrada."],
  memory_mb: ["MB", 2, "Memória média do contêiner na janela amostrada."],
  client_latency_ms: ["ms", 4, "Latência média medida pelo pgbench sob carga concorrente."],
  resource_window_seconds: ["s", 2, "Duração da janela de amostragem de CPU e memória."],
};
const colors = ["#285bd4", "#007a70"];
const canvas = find("chart");
const context = canvas.getContext("2d");
let view = "explorar";
let chartMode = "versions";
let pairs = [];
let chartPoints = [];
let chosen = null;

function number(value, digits = 2) {
  return Number.isFinite(value) ? value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }) : "—";
}

function signed(value, digits) {
  return Number.isFinite(value) ? (value > 0 ? "+" : "") + number(value, digits) : "—";
}

function element(tag, value, classes) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (classes) node.className = classes;
  return node;
}

function definitions(id, entries) {
  find(id).replaceChildren(...entries.map(([label, value]) => {
    const row = element("div");
    row.append(element("dt", label), element("dd", value));
    return row;
  }));
}

function matchingPairs() {
  const blocks = new Map();
  const metric = find("metric").value;
  for (const row of data.rows) {
    if (row.scenario !== find("scenario").value) continue;
    if (!blocks.has(row.block)) blocks.set(row.block, {});
    blocks.get(row.block)[row.version] = row;
  }
  return [...blocks.entries()].sort(([a], [b]) => a - b).map(([block, records]) => {
    const a = records[vA]?.[metric];
    const b = records[vB]?.[metric];
    const first = Object.values(records).find((row) => row.position === 1)?.version;
    const delta = Number.isFinite(a) && Number.isFinite(b) ? b - a : null;
    return {block, records, first, a, b, delta};
  }).filter((pair) => find("order").value === "all" || pair.first === find("order").value);
}

function redraw() {
  const metric = find("metric").value;
  const [unit, digits, description] = metrics[metric];
  pairs = matchingPairs();
  const complete = pairs.filter((pair) => pair.delta !== null);
  const mean = (name) => complete.length ? complete.reduce((sum, pair) => sum + pair[name], 0) / complete.length : null;
  const a = mean("a");
  const b = mean("b");
  const variation = a ? (b - a) / a * 100 : null;
  set("mean-a", number(a, digits));
  set("mean-b", number(b, digits));
  set("unit-a", unit);
  set("unit-b", unit);
  set("change", variation === null ? "—" : signed(variation, 2) + "%");
  set("pair-count", complete.length);
  set("pair-caption", `de ${pairs.length} blocos no recorte`);
  set("filter-count", `${pairs.length} blocos exibidos · médias dos pares completos`);
  set("metric-description", description);
  set("table-count", `${pairs.length} blocos no recorte`);
  set("th-a", `${vA} (${unit})`);
  set("th-b", `${vB} (${unit})`);
  set("th-delta", `17.12 − 15.20 (${unit})`);
  const rows = pairs.map((pair) => {
    const row = element("tr");
    for (const value of [pair.block, pair.first || "—", number(pair.a, digits), number(pair.b, digits), signed(pair.delta, digits)]) {
      row.append(element("td", value));
    }
    return row;
  });
  find("rows").replaceChildren(...rows);
  find("export").disabled = !pairs.length;
  if (!pairs.some((pair) => pair.block === chosen)) chosen = pairs[0]?.block ?? null;
  find("block").replaceChildren(...pairs.map(({block}) => new Option(`Bloco ${block}`, block)));
  find("block").disabled = !pairs.length;
  const fullPrimary = metric === primary.metric && find("scenario").value === primary.scenario && find("order").value === "all";
  set("reading", fullPrimary
    ? `Resultado primário · A redução observada de ${number(primary.practical_relevance.observed_relative_change_percent)}% ficou abaixo do limiar de 10%. A decisão confirmatória é indeterminada.`
    : "Recorte descritivo · Compare os valores e a dispersão. O contraste primário usa a latência no servidor em Total por cliente, com todas as ordens.");
  showBlock(chosen);
}

function showBlock(block) {
  chosen = block;
  const pair = pairs.find((item) => item.block === block);
  const [unit, digits] = metrics[find("metric").value];
  if (pair) find("block").value = block;
  set("block-order", pair?.first ? `Ordem inicial · PostgreSQL ${pair.first}` : "Sem bloco disponível");
  const detail = (value, formatter) => Number.isFinite(value) ? `${formatter(value, digits)} ${unit}` : "—";
  definitions("block-values", [
    [vA, detail(pair?.a, number)], [vB, detail(pair?.b, number)], ["17.12 − 15.20", detail(pair?.delta, signed)],
  ]);
  const links = [vA, vB].filter((version) => pair?.records[version]?.source).map((version) => {
    const link = element("a", `Bruto ${version}`);
    link.href = `../data/raw/s02/${data.campaign}/${pair.records[version].source}`;
    return link;
  });
  find("raw-links").replaceChildren(...links);
  drawChart();
}

function drawChart() {
  if (view !== "explorar") return;
  const {width, height} = canvas.getBoundingClientRect();
  if (width < 100 || height < 100) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(ratio, ratio);
  const [unit, digits] = metrics[find("metric").value];
  const diff = chartMode === "difference";
  const series = diff ? [["delta", "17.12 − 15.20", "#5d46b3"]] : [["a", vA, colors[0]], ["b", vB, colors[1]]];
  find("legend").replaceChildren(...series.map(([, name, color]) => {
    const label = element("span");
    const dot = element("i", undefined, "dot");
    dot.style.backgroundColor = color;
    label.append(dot, document.createTextNode(name));
    return label;
  }));
  const values = pairs.flatMap((pair) => series.map(([key]) => pair[key])).filter(Number.isFinite);
  chartPoints = [];
  context.font = "12px Segoe UI, sans-serif";
  context.fillStyle = "#56647a";
  if (!values.length) {
    context.fillText("O recorte não tem medições disponíveis.", 15, 34);
    return;
  }
  const rawMin = Math.min(...values, ...(diff ? [0] : []));
  const rawMax = Math.max(...values, ...(diff ? [0] : []));
  const padding = (rawMax - rawMin || Math.abs(rawMax) || 1) * 0.09;
  const min = diff ? rawMin - padding : Math.max(0, rawMin - padding);
  const max = rawMax + padding;
  const left = 65, right = width - 11, top = 24, bottom = height - 28;
  const step = (right - left) / Math.max(pairs.length - 1, 1);
  const x = (index) => pairs.length === 1 ? (left + right) / 2 : left + index * step;
  const y = (value) => bottom - (value - min) / (max - min) * (bottom - top);
  const rule = (x1, y1, x2, y2, color) => {
    context.strokeStyle = color;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  };
  context.textAlign = "left";
  context.fillText(unit, 4, 13);
  context.textAlign = "right";
  for (let tick = 0; tick <= 4; tick++) {
    const value = min + (max - min) * tick / 4;
    rule(left, y(value), right, y(value), "#e0e8f3");
    context.fillText(number(value, Math.min(digits, 3)), left - 7, y(value) + 4);
  }
  if (diff) rule(left, y(0), right, y(0), "#7987a2");
  const chosenIndex = pairs.findIndex((pair) => pair.block === chosen);
  if (chosenIndex >= 0) rule(x(chosenIndex), top, x(chosenIndex), bottom, "#a3b5da");
  for (const [key, , color] of series) {
    let previous = null;
    pairs.forEach((pair, index) => {
      if (!Number.isFinite(pair[key])) {
        previous = null;
        return;
      }
      const point = [x(index), y(pair[key])];
      if (previous) rule(...previous, ...point, color);
      context.fillStyle = color;
      context.beginPath();
      context.arc(...point, pair.block === chosen ? 5 : 3, 0, 2 * Math.PI);
      context.fill();
      chartPoints.push({x: point[0], block: pair.block});
      previous = point;
    });
  }
  context.fillStyle = "#56647a";
  context.textAlign = "center";
  const every = Math.max(1, Math.ceil(26 / step));
  pairs.forEach((pair, index) => {
    if (index % every === 0) context.fillText(pair.block, x(index), bottom + 16);
  });
}

function simulate() {
  const volume = find("volume");
  const days = find("days");
  const valid = volume.validity.valid && days.validity.valid;
  find("impact-error").hidden = valid;
  const delta = data.impact.difference_baseline_minus_comparison_ms;
  set("hours", valid ? number(delta * volume.valueAsNumber * days.valueAsNumber / 3_600_000) : "—");
  set("input-delta", `${number(delta, 5)} ms a menos por consulta no cenário primário.`);
}

for (const id of ["scenario", "metric", "order"]) find(id).addEventListener("change", redraw);
find("block").addEventListener("change", (event) => showBlock(Number(event.target.value)));
for (const button of select("[data-chart]")) button.addEventListener("click", () => {
  chartMode = button.dataset.chart;
  for (const item of select("[data-chart]")) item.setAttribute("aria-pressed", item === button);
  drawChart();
});
for (const button of select("[data-view]")) button.addEventListener("click", () => {
  view = button.dataset.view;
  for (const item of select("[data-view]")) {
    find(item.dataset.view).hidden = item !== button;
    if (item === button) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  drawChart();
});
canvas.addEventListener("click", (event) => {
  const x = event.clientX - canvas.getBoundingClientRect().left;
  const closest = chartPoints.reduce((best, point) => (
    best === null || Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best
  ), null);
  if (closest) showBlock(closest.block);
});
new ResizeObserver(drawChart).observe(canvas);
for (const id of ["volume", "days"]) find(id).addEventListener("input", simulate);
for (const button of select("[data-volume]")) button.addEventListener("click", () => {
  find("volume").value = button.dataset.volume;
  simulate();
});
find("export").addEventListener("click", () => {
  const metric = find("metric").value;
  const scenario = find("scenario").value;
  const header = ["cenario", "metrica", "bloco", "primeira_versao", vA, vB, "diferenca_17_menos_15"];
  const rows = pairs.map(({block, first, a, b, delta}) => [scenario, metric, block, first, a, b, delta]);
  const url = URL.createObjectURL(new Blob([[header, ...rows].map((row) => row.join(",")).join("\n")], {type: "text/csv;charset=utf-8"}));
  const link = element("a");
  link.href = url;
  link.download = `lab5-${scenario}-${metric}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

set("campaign", data.campaign);
set("quality", `${data.collection.successful_rounds} rodadas bem-sucedidas de ${data.collection.planned_rounds} planejadas e ${data.collection.failed_rounds} falhas registradas.`);
set("conclusion", `Na consulta primária, a redução média de ${number(primary.practical_relevance.observed_relative_change_percent)}% ficou abaixo do limiar prático de 10%.`);
definitions("inference", [
  ["Pares completos", primary.n_pairs],
  ["Diferença média 15.20 − 17.12", `${number(primary.mean_difference_a_minus_b, 4)} ms`],
  ["IC nominal de 95%", `${number(primary.ci_low, 4)} a ${number(primary.ci_high, 4)} ms`],
  ["Cohen d_z", number(primary.effect_size.cohens_dz, 3)],
  ["p nominal do teste t", number(primary.p_value, 4)],
  ["p de Shapiro–Wilk", number(primary.assumption_check.p_value, 4)],
]);
redraw();
simulate();
