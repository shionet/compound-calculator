const colors = ["#1f7a52", "#bd6b16", "#286ea8", "#b4485d", "#6e5aa8", "#2e8176"];
const moneyFieldNames = ["currentAsset", "salary", "expense"];

let scenarios = [
  createScenario({
    id: crypto.randomUUID(),
    name: "稳健投资",
    currentAsset: 300000,
    currentAge: 30,
    retirementAge: 60,
    endAge: 85,
    salary: 240000,
    expense: 120000,
    returnRate: 5,
    salaryGrowthRate: 4,
    expenseGrowthRate: 3,
  }),
];

let activeScenarioId = scenarios[0].id;

const form = document.querySelector("#scenarioForm");
const formMessage = document.querySelector("#formMessage");
const chart = document.querySelector("#assetChart");
const chartTooltip = document.querySelector("#chartTooltip");
const legend = document.querySelector("#chartLegend");
const summaryGrid = document.querySelector("#summaryGrid");

const inputs = {
  name: document.querySelector("#nameInput"),
  currentAsset: document.querySelector("#currentAssetInput"),
  currentAge: document.querySelector("#currentAgeInput"),
  retirementAge: document.querySelector("#retirementAgeInput"),
  endAge: document.querySelector("#endAgeInput"),
  salary: document.querySelector("#salaryInput"),
  expense: document.querySelector("#expenseInput"),
  returnRate: document.querySelector("#returnRateInput"),
  salaryGrowthRate: document.querySelector("#salaryGrowthRateInput"),
  expenseGrowthRate: document.querySelector("#expenseGrowthRateInput"),
};

document.querySelector("#addScenarioButton").addEventListener("click", () => {
  const source = getActiveScenario() ?? createScenario();
  const next = {
    ...source,
    id: crypto.randomUUID(),
    name: `方案 ${scenarios.length + 1}`,
  };

  scenarios = [...scenarios, next];
  activeScenarioId = next.id;
  fillForm(next);
  render();
});

document.querySelector("#cloneNoReturnButton").addEventListener("click", () => {
  const source = readForm();
  if (!source) {
    return;
  }

  const next = {
    ...source,
    id: crypto.randomUUID(),
    name: `${source.name}（无收益）`,
    returnRate: 0,
  };

  scenarios = [...scenarios, next];
  activeScenarioId = next.id;
  fillForm(next);
  render();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const next = readForm();
  if (!next) {
    return;
  }

  if (scenarios.some((scenario) => scenario.id === activeScenarioId)) {
    scenarios = scenarios.map((scenario) =>
      scenario.id === activeScenarioId ? { ...next, id: activeScenarioId } : scenario,
    );
  } else {
    scenarios = [{ ...next, id: activeScenarioId }];
  }

  fillForm({ ...next, id: activeScenarioId });
  render();
  formMessage.textContent = "已保存";
});

Object.entries(inputs).forEach(([fieldName, input]) => {
  if (fieldName === "name") {
    return;
  }

  input.addEventListener("focus", () => {
    input.value = input.value.replaceAll(",", "");
  });

  input.addEventListener("blur", () => {
    const value = parseInputNumber(input.value);
    if (!Number.isFinite(value)) {
      return;
    }
    input.value = formatInputValue(fieldName, value);
  });
});

window.addEventListener("resize", () => {
  hideTooltip();
  renderChart();
});

fillForm(scenarios[0]);
render();

function createScenario(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    name: "新方案",
    currentAsset: 300000,
    currentAge: 30,
    retirementAge: 60,
    endAge: 85,
    salary: 240000,
    expense: 120000,
    returnRate: 5,
    salaryGrowthRate: 4,
    expenseGrowthRate: 3,
    ...overrides,
  };
}

function getActiveScenario() {
  return scenarios.find((scenario) => scenario.id === activeScenarioId) ?? scenarios[0] ?? null;
}

function readForm() {
  formMessage.textContent = "";

  const scenario = {
    id: activeScenarioId,
    name: inputs.name.value.trim() || "未命名方案",
    currentAsset: parseInputNumber(inputs.currentAsset.value),
    currentAge: parseInputNumber(inputs.currentAge.value),
    retirementAge: parseInputNumber(inputs.retirementAge.value),
    endAge: parseInputNumber(inputs.endAge.value),
    salary: parseInputNumber(inputs.salary.value),
    expense: parseInputNumber(inputs.expense.value),
    returnRate: parseInputNumber(inputs.returnRate.value),
    salaryGrowthRate: parseInputNumber(inputs.salaryGrowthRate.value),
    expenseGrowthRate: parseInputNumber(inputs.expenseGrowthRate.value),
  };

  const invalidNumber = Object.entries(scenario).some(([key, value]) => {
    return key !== "id" && key !== "name" && !Number.isFinite(value);
  });

  if (invalidNumber) {
    formMessage.textContent = "请填写完整参数";
    return null;
  }

  if (scenario.currentAge < 0 || scenario.currentAge > 120) {
    formMessage.textContent = "当前年龄需要在 0 到 120 岁之间";
    return null;
  }

  if (scenario.retirementAge < 0 || scenario.retirementAge > 120) {
    formMessage.textContent = "退休年龄需要在 0 到 120 岁之间";
    return null;
  }

  if (scenario.endAge < 0 || scenario.endAge > 130) {
    formMessage.textContent = "结束年龄需要在 0 到 130 岁之间";
    return null;
  }

  if (scenario.currentAge > scenario.retirementAge) {
    formMessage.textContent = "当前年龄不能大于退休年龄";
    return null;
  }

  if (scenario.retirementAge > scenario.endAge) {
    formMessage.textContent = "退休年龄不能大于结束年龄";
    return null;
  }

  return {
    ...scenario,
    currentAge: Math.round(scenario.currentAge),
    retirementAge: Math.round(scenario.retirementAge),
    endAge: Math.round(scenario.endAge),
  };
}

function fillForm(scenario) {
  Object.entries(inputs).forEach(([fieldName, input]) => {
    if (fieldName === "name") {
      input.value = scenario.name;
      return;
    }
    input.value = formatInputValue(fieldName, scenario[fieldName]);
  });
  formMessage.textContent = "";
}

function simulateScenario(scenario) {
  const points = [
    {
      age: scenario.currentAge,
      asset: scenario.currentAsset,
      investmentReturn: 0,
      salary: 0,
      expense: 0,
    },
  ];
  let asset = scenario.currentAsset;
  let salary = scenario.salary;
  let expense = scenario.expense;
  let totalSalary = 0;
  let totalInvestmentReturn = 0;

  for (let age = scenario.currentAge; age < scenario.endAge; age += 1) {
    const investmentReturn = asset * toRate(scenario.returnRate);
    const annualSalary = age < scenario.retirementAge ? salary : 0;
    const annualExpense = expense;

    asset += investmentReturn + annualSalary - annualExpense;
    totalSalary += annualSalary;
    totalInvestmentReturn += investmentReturn;
    points.push({
      age: age + 1,
      asset,
      investmentReturn,
      salary: annualSalary,
      expense: annualExpense,
    });

    if (age + 1 < scenario.retirementAge) {
      salary *= 1 + toRate(scenario.salaryGrowthRate);
    }
    expense *= 1 + toRate(scenario.expenseGrowthRate);
  }

  return {
    points,
    totalSalary,
    totalInvestmentReturn,
    finalAsset: asset,
  };
}

function toRate(percent) {
  return percent / 100;
}

function render() {
  hideTooltip();
  renderChart();
  renderLegend();
  renderSummaries();
}

function renderLegend() {
  legend.innerHTML = scenarios
    .map((scenario, index) => {
      const color = colors[index % colors.length];
      return `
        <span class="legend-item">
          <span class="legend-color" style="background:${color}"></span>
          <span>${escapeHtml(scenario.name)}</span>
        </span>
      `;
    })
    .join("");
}

function renderSummaries() {
  if (!scenarios.length) {
    summaryGrid.innerHTML = `<div class="empty-state">暂无方案</div>`;
    return;
  }

  summaryGrid.innerHTML = scenarios
    .map((scenario, index) => {
      const result = simulateScenario(scenario);
      const color = colors[index % colors.length];
      const activeClass = scenario.id === activeScenarioId ? "当前编辑" : "编辑";

      return `
        <article class="summary-card">
          <div class="summary-card-header">
            <div class="scenario-name">
              <span class="scenario-dot" style="background:${color}"></span>
              <h3>${escapeHtml(scenario.name)}</h3>
            </div>
            <div>
              <button class="icon-button" type="button" data-action="edit" data-id="${scenario.id}" title="${activeClass}" aria-label="${activeClass}">✎</button>
              <button class="icon-button" type="button" data-action="remove" data-id="${scenario.id}" title="删除" aria-label="删除">×</button>
            </div>
          </div>
          <div class="summary-row"><span>结束资产</span><strong>${formatMoney(result.finalAsset)}</strong></div>
          <div class="summary-row"><span>总工资</span><strong>${formatMoney(result.totalSalary)}</strong></div>
          <div class="summary-row"><span>总投资收益</span><strong>${formatMoney(result.totalInvestmentReturn)}</strong></div>
          <div class="summary-row"><span>退休后年数</span><strong>${Math.max(0, scenario.endAge - scenario.retirementAge)} 年</strong></div>
        </article>
      `;
    })
    .join("");

  summaryGrid.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.id;
      const action = button.dataset.action;

      if (action === "edit") {
        activeScenarioId = id;
        fillForm(getActiveScenario());
        return;
      }

      scenarios = scenarios.filter((scenario) => scenario.id !== id);
      const nextActiveScenario = scenarios[0] ?? createScenario({ name: "方案 1" });
      activeScenarioId = nextActiveScenario.id;
      fillForm(nextActiveScenario);
      render();
    });
  });
}

function renderChart() {
  const width = chart.clientWidth || 900;
  const height = chart.clientHeight || 480;
  const padding = {
    top: 28,
    right: 28,
    bottom: 46,
    left: width < 520 ? 66 : 92,
  };

  chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  chart.innerHTML = "";

  const simulated = scenarios.map((scenario) => ({
    scenario,
    result: simulateScenario(scenario),
  }));

  const allPoints = simulated.flatMap(({ result }) => result.points);
  if (!allPoints.length) {
    return;
  }

  const minAge = Math.min(...allPoints.map((point) => point.age));
  const maxAge = Math.max(...allPoints.map((point) => point.age));
  const minAsset = Math.min(0, ...allPoints.map((point) => point.asset));
  const maxAsset = Math.max(1, ...allPoints.map((point) => point.asset));
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const yTicks = makeTicks(minAsset, maxAsset, width < 620 ? 7 : 9);
  const xTicks = makeAgeTicks(minAge, maxAge, width < 620 ? 5 : 8);

  yTicks.forEach((tick) => {
    const y = scale(tick, minAsset, maxAsset, padding.top + plotHeight, padding.top);
    appendLine(padding.left, y, padding.left + plotWidth, y, "grid-line");
    appendText(padding.left - 10, y + 4, compactMoney(tick), "axis-text", "end");
  });

  xTicks.forEach((tick) => {
    const x = scale(tick, minAge, maxAge, padding.left, padding.left + plotWidth);
    appendLine(x, padding.top, x, padding.top + plotHeight, "grid-line");
    appendText(x, padding.top + plotHeight + 28, `${tick}岁`, "axis-text", "middle");
  });

  appendLine(padding.left, padding.top, padding.left, padding.top + plotHeight, "axis-line");
  appendLine(padding.left, padding.top + plotHeight, padding.left + plotWidth, padding.top + plotHeight, "axis-line");

  simulated.forEach(({ scenario, result }, index) => {
    const color = colors[index % colors.length];
    const pathData = result.points
      .map((point, pointIndex) => {
        const x = scale(point.age, minAge, maxAge, padding.left, padding.left + plotWidth);
        const y = scale(point.asset, minAsset, maxAsset, padding.top + plotHeight, padding.top);
        return `${pointIndex === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(" ");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", color);
    path.setAttribute("stroke-width", "3");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    chart.appendChild(path);

    result.points.forEach((point, pointIndex) => {
      const x = scale(point.age, minAge, maxAge, padding.left, padding.left + plotWidth);
      const y = scale(point.asset, minAsset, maxAsset, padding.top + plotHeight, padding.top);
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", y);
      dot.setAttribute("r", pointIndex === result.points.length - 1 ? "4" : "3");
      dot.setAttribute("fill", color);
      dot.setAttribute("class", "chart-dot");
      chart.appendChild(dot);

      const hitArea = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      hitArea.setAttribute("cx", x);
      hitArea.setAttribute("cy", y);
      hitArea.setAttribute("r", width < 620 ? "11" : "9");
      hitArea.setAttribute("fill", "transparent");
      hitArea.setAttribute("class", "chart-hit-area");
      hitArea.addEventListener("mouseenter", () => showTooltip({ scenario, point, color, x, y }));
      hitArea.addEventListener("mousemove", () => showTooltip({ scenario, point, color, x, y }));
      hitArea.addEventListener("mouseleave", hideTooltip);
      chart.appendChild(hitArea);
    });
  });
}

function showTooltip({ scenario, point, color, x, y }) {
  chartTooltip.innerHTML = `
    <div class="tooltip-title">
      <span class="tooltip-dot" style="background:${color}"></span>
      <strong>${escapeHtml(scenario.name)} · ${point.age}岁</strong>
    </div>
    <div class="tooltip-row"><span>当年资产</span><strong>${formatMoney(point.asset)}</strong></div>
    <div class="tooltip-row"><span>当年收益</span><strong>${formatMoney(point.investmentReturn)}</strong></div>
    <div class="tooltip-row"><span>当年工资</span><strong>${formatMoney(point.salary)}</strong></div>
    <div class="tooltip-row"><span>当年消费</span><strong>${formatMoney(point.expense)}</strong></div>
  `;

  chartTooltip.hidden = false;
  const wrapRect = chart.parentElement.getBoundingClientRect();
  const tooltipRect = chartTooltip.getBoundingClientRect();
  const left = clamp(x + 18, 8, wrapRect.width - tooltipRect.width - 8);
  const top = clamp(y - tooltipRect.height - 12, 8, wrapRect.height - tooltipRect.height - 8);
  chartTooltip.style.transform = `translate(${left}px, ${top}px)`;
}

function hideTooltip() {
  chartTooltip.hidden = true;
}

function scale(value, min, max, start, end) {
  if (max === min) {
    return (start + end) / 2;
  }
  return start + ((value - min) / (max - min)) * (end - start);
}

function makeTicks(min, max, count) {
  const range = niceNumber(max - min || 1);
  const step = niceNumber(range / Math.max(1, count - 1));
  const start = Math.floor(min / step) * step;
  const ticks = [];

  for (let value = start; value <= max + step; value += step) {
    ticks.push(value);
  }

  return ticks;
}

function makeAgeTicks(minAge, maxAge, count) {
  const span = Math.max(1, maxAge - minAge);
  const step = Math.max(1, Math.ceil(span / count));
  const ticks = [];

  for (let age = minAge; age <= maxAge; age += step) {
    ticks.push(age);
  }

  if (ticks[ticks.length - 1] !== maxAge) {
    ticks.push(maxAge);
  }

  return ticks;
}

function niceNumber(value) {
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  let niceFraction = 10;

  if (fraction <= 1) {
    niceFraction = 1;
  } else if (fraction <= 2) {
    niceFraction = 2;
  } else if (fraction <= 5) {
    niceFraction = 5;
  }

  return niceFraction * 10 ** exponent;
}

function appendLine(x1, y1, x2, y2, className) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", x1);
  line.setAttribute("y1", y1);
  line.setAttribute("x2", x2);
  line.setAttribute("y2", y2);
  line.setAttribute("class", className);
  chart.appendChild(line);
}

function appendText(x, y, value, className, anchor) {
  const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
  text.setAttribute("x", x);
  text.setAttribute("y", y);
  text.setAttribute("class", className);
  text.setAttribute("text-anchor", anchor);
  text.textContent = value;
  chart.appendChild(text);
}

function parseInputNumber(value) {
  const normalized = String(value).replace(/[,\s￥%]/g, "");
  if (!normalized) {
    return Number.NaN;
  }
  return Number(normalized);
}

function formatInputValue(fieldName, value) {
  if (!Number.isFinite(value)) {
    return "";
  }

  if (moneyFieldNames.includes(fieldName)) {
    return formatNumber(value, 0);
  }

  if (["currentAge", "retirementAge", "endAge"].includes(fieldName)) {
    return formatNumber(Math.round(value), 0);
  }

  return formatNumber(value, 2);
}

function formatMoney(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value, maximumFractionDigits) {
  return new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits,
  }).format(value);
}

function compactMoney(value) {
  const abs = Math.abs(value);
  if (abs >= 100000000) {
    return `${trimNumber(value / 100000000)}亿`;
  }
  if (abs >= 10000) {
    return `${trimNumber(value / 10000)}万`;
  }
  return trimNumber(value);
}

function trimNumber(value) {
  return Number(value.toFixed(1)).toString();
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}
