/**
 * Gráfico "GMS x 100% do CDI": rendimento acumulado mês a mês das duas aplicações.
 * Usado pela tela e pelo PDF, para os dois desenharem exatamente o mesmo gráfico.
 */

export const GMS_LINE_COLOR = "#c27a06";
export const CDI_LINE_COLOR = "#13856a";

const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export type ComparisonPoint = {
  label: string;
  x: number;
  gms: number;
  cdi: number;
  yGms: number;
  yCdi: number;
};

export type ComparisonChart = {
  width: number;
  height: number;
  plot: { left: number; right: number; top: number; bottom: number };
  ticks: { value: number; y: number }[];
  xLabels: { label: string; x: number }[];
  points: ComparisonPoint[];
  gmsPath: string;
  cdiPath: string;
  gapPath: string;
  final: { gms: number; cdi: number; difference: number; x: number; yGms: number; yCdi: number };
};

/** Rótulo "dez/26" para cada mês da projeção, a partir da data de aplicação. */
export function comparisonMonthLabels(startDate: string, count: number) {
  const [year, month] = startDate.split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year!, month! - 1 + index, 1);
    return `${monthNames[date.getMonth()]}/${String(date.getFullYear()).slice(2)}`;
  });
}

/** Rendimento acumulado ao fim de cada mês (sem contar o dinheiro aportado). */
export function cumulativeIncome(monthly: { income: number }[]) {
  let total = 0;
  return monthly.map(month => (total += month.income));
}

function niceTicks(max: number, count = 4) {
  const rawStep = Math.max(max, 1) / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const step = [1, 2, 2.5, 5, 10].map(factor => factor * magnitude).find(value => value >= rawStep) ?? rawStep;
  const ticks: number[] = [];
  for (let value = 0; value <= Math.ceil(max / step) * step + step / 2; value += step) ticks.push(value);
  return ticks;
}

export function buildComparisonChart(input: {
  startDate: string;
  gmsIncome: number[];
  cdiIncome: number[];
  width?: number;
  height?: number;
}): ComparisonChart {
  const width = input.width ?? 760;
  const height = input.height ?? 300;
  const plot = { left: 76, right: width - 150, top: 18, bottom: height - 38 };
  const labels = ["início", ...comparisonMonthLabels(input.startDate, input.gmsIncome.length)];
  const gms = [0, ...input.gmsIncome];
  const cdi = [0, ...input.cdiIncome.slice(0, input.gmsIncome.length)];
  while (cdi.length < gms.length) cdi.push(cdi.at(-1) ?? 0);

  const ticks = niceTicks(Math.max(...gms, ...cdi, 1));
  const yMax = ticks.at(-1) ?? 1;
  const count = gms.length;
  const x = (index: number) =>
    plot.left + (count > 1 ? (index / (count - 1)) * (plot.right - plot.left) : (plot.right - plot.left) / 2);
  const y = (value: number) => plot.bottom - (value / yMax) * (plot.bottom - plot.top);

  const points = gms.map((value, index) => ({
    label: labels[index] ?? "",
    x: x(index),
    gms: value,
    cdi: cdi[index] ?? 0,
    yGms: y(value),
    yCdi: y(cdi[index] ?? 0)
  }));
  const line = (key: "yGms" | "yCdi") =>
    points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)},${point[key].toFixed(1)}`).join(" ");
  const gapPath =
    points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)},${point.yGms.toFixed(1)}`).join(" ") +
    " " +
    [...points].reverse().map(point => `L${point.x.toFixed(1)},${point.yCdi.toFixed(1)}`).join(" ") +
    " Z";

  const labelEvery = count > 14 ? 2 : 1;
  const xLabels = points
    .filter((_, index) => index % labelEvery === 0 || index === count - 1)
    .map(point => ({ label: point.label, x: point.x }));
  const last = points.at(-1)!;

  return {
    width,
    height,
    plot,
    ticks: ticks.map(value => ({ value, y: y(value) })),
    xLabels,
    points,
    gmsPath: line("yGms"),
    cdiPath: line("yCdi"),
    gapPath,
    final: { gms: last.gms, cdi: last.cdi, difference: last.gms - last.cdi, x: last.x, yGms: last.yGms, yCdi: last.yCdi }
  };
}
