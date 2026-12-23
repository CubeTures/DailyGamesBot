// Line charts, as SVG drawn at the width it has once it's on the page.

// Those on the page, by their data-chart.
let charts = [];

// `draw(width, height)` returns what's inside.
function chart(height, draw) {
  charts.push(draw);
  return html`<svg class="chart" height="${height}" data-chart="${charts.length - 1}"></svg>`;
}
function drawCharts() {
  view.querySelectorAll("[data-chart]").forEach((svg) => {
    svg.innerHTML = charts[svg.dataset.chart](svg.clientWidth, svg.height.baseVal.value);
  });
}

function linePath(points) {
  return "M" + points.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
}
function svgText(x, y, anchor, text) {
  return html`<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
}
// A line across at `y`, labelled at its left.
function gridLine(left, right, y, label, cls) {
  return html`<line class="grid ${cls}" x1="${left}" x2="${right}" y1="${y}" y2="${y}"/>
    ${svgText(left - 8, y + 4, "end", label)}`;
}
// Dates along the bottom, at the ends and evenly between if there's room.
function dayLabels(x, width, height, from, to) {
  const between = width < 460 ? [] : [1 / 3, 2 / 3].map((t) => Math.round(from + (to - from) * t));
  return [from, ...between, to].map((day) => {
    const anchor = day === to ? "end" : day === from ? "start" : "middle";
    return svgText(x(day), height - 4, anchor, formatDay(day));
  });
}

// Text as wide as it will be drawn: 16 letters can be 60 or 200 pixels.
const pen = document.createElement("canvas").getContext("2d");
function textWidth(text) {
  pen.font = "700 12px " + getComputedStyle(document.body).fontFamily;
  return pen.measureText(text).width;
}
function fitText(text, width) {
  if (textWidth(text) <= width) return text;
  while (text && textWidth(text + "…") > width) text = text.slice(0, -1);
  return text + "…";
}

// Where to write labels wanted at `ys` (in order) so that none overlap or
// pass `bottom`.
function spreadLabels(ys, gap, bottom) {
  const spread = [];
  ys.forEach((y, i) => { spread.push(i ? Math.max(y, spread[i - 1] + gap) : y); });
  const last = ys.length - 1;
  return spread.map((y, i) => Math.min(y, bottom - (last - i) * gap));
}
