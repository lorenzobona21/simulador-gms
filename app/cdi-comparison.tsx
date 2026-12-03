"use client";

import { useState } from "react";
import type { MonthlyResult } from "@/src/domain/simulations";

type ComparisonTotals = {
  grossBalance: number;
  grossIncome: number;
  netBalance: number;
  netIncome: number;
  monthly: MonthlyResult[];
};

type CdiComparisonProps = {
  clientName: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  simulatedCdiLabel: string;
  simulation: ComparisonTotals;
  benchmark: ComparisonTotals;
};

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const compactMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1
});
const percent = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const SIMULATED_COLOR = "#c27a06";
const CDI_COLOR = "#13856a";

const CHART = { width: 760, height: 320, left: 78, right: 118, top: 22, bottom: 40 };

function formatIsoDateBr(value: string) {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

/** Rótulo "dez/26" para cada mês da projeção, a partir da data de aplicação. */
function monthLabels(startDate: string, count: number) {
  const [year, month] = startDate.split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year!, month! - 1 + index, 1);
    return `${monthNames[date.getMonth()]}/${String(date.getFullYear()).slice(2)}`;
  });
}

function niceTicks(min: number, max: number, count = 4) {
  const span = Math.max(max - min, 1);
  const rawStep = span / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const step = [1, 2, 2.5, 5, 10].map(factor => factor * magnitude).find(value => value >= rawStep) ?? rawStep;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) ticks.push(value);
  return ticks;
}

export function CdiComparison({
  clientName,
  subtitle,
  startDate,
  endDate,
  simulatedCdiLabel,
  simulation,
  benchmark
}: CdiComparisonProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const labels = ["início", ...monthLabels(startDate, simulation.monthly.length)];
  const simulatedPoints = [simulation.monthly[0]?.opening ?? 0, ...simulation.monthly.map(month => month.closing)];
  const cdiPoints = [benchmark.monthly[0]?.opening ?? 0, ...benchmark.monthly.map(month => month.closing)];
  const pointCount = simulatedPoints.length;

  const ticks = niceTicks(Math.min(...simulatedPoints, ...cdiPoints), Math.max(...simulatedPoints, ...cdiPoints));
  const yMin = ticks[0] ?? 0;
  const yMax = ticks.at(-1) ?? 1;
  const plotWidth = CHART.width - CHART.left - CHART.right;
  const plotHeight = CHART.height - CHART.top - CHART.bottom;
  const x = (index: number) => CHART.left + (pointCount > 1 ? (index / (pointCount - 1)) * plotWidth : plotWidth / 2);
  const y = (value: number) => CHART.top + (1 - (value - yMin) / Math.max(yMax - yMin, 1)) * plotHeight;
  const path = (points: number[]) => points.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const labelEvery = pointCount > 14 ? 2 : 1;

  const grossDifference = simulation.grossBalance - benchmark.grossBalance;
  const netDifference = simulation.netBalance - benchmark.netBalance;
  const incomeAdvantage = benchmark.grossIncome > 0 ? (simulation.grossIncome / benchmark.grossIncome - 1) * 100 : 0;

  // Rótulos diretos no fim das linhas, afastados se ficarem muito próximos.
  let simulatedEndY = y(simulatedPoints.at(-1) ?? 0);
  let cdiEndY = y(cdiPoints.at(-1) ?? 0);
  if (Math.abs(simulatedEndY - cdiEndY) < 30) {
    const middle = (simulatedEndY + cdiEndY) / 2;
    const upper = simulatedEndY <= cdiEndY;
    simulatedEndY = middle + (upper ? -15 : 15);
    cdiEndY = middle + (upper ? 15 : -15);
  }

  const hover = hoverIndex === null ? null : {
    index: hoverIndex,
    simulated: simulatedPoints[hoverIndex] ?? 0,
    cdi: cdiPoints[hoverIndex] ?? 0
  };
  const tooltipWidth = 196;
  const tooltipX = hover
    ? Math.min(Math.max(x(hover.index) - tooltipWidth / 2, CHART.left), CHART.width - CHART.right + 40 - tooltipWidth)
    : 0;

  return (
    <article className="proposal-sheet comparison-sheet">
      <header className="proposal-header">
        <div className="proposal-brand">
          <img src="/brand/logo-gms-transparent.png" alt="GMS Securitizadora" />
          <div>
            <strong>GMS SECURITIZADORA</strong>
            <span>Comparativo com o CDI</span>
          </div>
        </div>
        <div className="proposal-client">
          <span>Preparado para</span>
          <strong>{clientName}</strong>
          <small>{subtitle}</small>
        </div>
      </header>

      <section className="comparison-hero">
        <div>
          <span>Investimento simulado · {simulatedCdiLabel}</span>
          <strong>{money.format(simulation.grossBalance)}</strong>
          <small>Rendimento bruto: {money.format(simulation.grossIncome)}</small>
        </div>
        <div>
          <span>Mesmo valor a 100% do CDI</span>
          <strong>{money.format(benchmark.grossBalance)}</strong>
          <small>Rendimento bruto: {money.format(benchmark.grossIncome)}</small>
        </div>
        <div className="comparison-difference">
          <span>Diferença no período</span>
          <strong>{grossDifference >= 0 ? "+" : "−"} {money.format(Math.abs(grossDifference))}</strong>
          <small>
            {percent.format(Math.abs(incomeAdvantage))}% {incomeAdvantage >= 0 ? "a mais" : "a menos"} de rendimento ·
            líquido de IR: {netDifference >= 0 ? "+" : "−"} {money.format(Math.abs(netDifference))}
          </small>
        </div>
      </section>

      <section className="proposal-chart">
        <div className="section-title-row">
          <div>
            <span className="eyebrow">EVOLUÇÃO</span>
            <h3>Saldo bruto mês a mês</h3>
          </div>
          <b>{formatIsoDateBr(startDate)} a {formatIsoDateBr(endDate)}</b>
        </div>

        <ul className="comparison-legend" aria-label="Legenda">
          <li><i style={{ background: SIMULATED_COLOR }} />Investimento simulado ({simulatedCdiLabel})</li>
          <li><i className="dashed" style={{ borderColor: CDI_COLOR }} />100% do CDI</li>
        </ul>

        <div className="line-chart">
          <svg
            viewBox={`0 0 ${CHART.width} ${CHART.height}`}
            role="img"
            aria-label={`Saldo do investimento simulado comparado a 100% do CDI. Saldo final simulado ${money.format(simulation.grossBalance)}, a 100% do CDI ${money.format(benchmark.grossBalance)}.`}
            onMouseLeave={() => setHoverIndex(null)}
          >
            {ticks.map(tick => (
              <g key={tick}>
                <line className="grid" x1={CHART.left} x2={CHART.width - CHART.right} y1={y(tick)} y2={y(tick)} />
                <text className="axis" x={CHART.left - 10} y={y(tick) + 4} textAnchor="end">
                  {compactMoney.format(tick)}
                </text>
              </g>
            ))}

            {labels.map((label, index) =>
              index % labelEvery === 0 || index === pointCount - 1 ? (
                <text key={`${label}-${index}`} className="axis" x={x(index)} y={CHART.height - 14} textAnchor="middle">
                  {label}
                </text>
              ) : null
            )}

            {hover && <line className="crosshair" x1={x(hover.index)} x2={x(hover.index)} y1={CHART.top} y2={CHART.top + plotHeight} />}

            <path d={path(cdiPoints)} fill="none" stroke={CDI_COLOR} strokeWidth={2} strokeDasharray="6 5" strokeLinejoin="round" />
            <path d={path(simulatedPoints)} fill="none" stroke={SIMULATED_COLOR} strokeWidth={2.5} strokeLinejoin="round" />

            {hover && (
              <>
                <circle cx={x(hover.index)} cy={y(hover.cdi)} r={5} fill={CDI_COLOR} stroke="#fff" strokeWidth={2} />
                <circle cx={x(hover.index)} cy={y(hover.simulated)} r={5} fill={SIMULATED_COLOR} stroke="#fff" strokeWidth={2} />
              </>
            )}

            <circle cx={x(pointCount - 1)} cy={y(cdiPoints.at(-1) ?? 0)} r={4} fill={CDI_COLOR} stroke="#fff" strokeWidth={2} />
            <circle cx={x(pointCount - 1)} cy={y(simulatedPoints.at(-1) ?? 0)} r={4} fill={SIMULATED_COLOR} stroke="#fff" strokeWidth={2} />
            <text className="end-label" x={x(pointCount - 1) + 10} y={simulatedEndY - 2}>Simulado</text>
            <text className="end-value" x={x(pointCount - 1) + 10} y={simulatedEndY + 12}>{compactMoney.format(simulatedPoints.at(-1) ?? 0)}</text>
            <text className="end-label" x={x(pointCount - 1) + 10} y={cdiEndY - 2}>100% CDI</text>
            <text className="end-value" x={x(pointCount - 1) + 10} y={cdiEndY + 12}>{compactMoney.format(cdiPoints.at(-1) ?? 0)}</text>

            {labels.map((label, index) => {
              const half = pointCount > 1 ? plotWidth / (pointCount - 1) / 2 : plotWidth / 2;
              return (
                <rect
                  key={`hit-${label}-${index}`}
                  className="hit-area"
                  x={x(index) - half}
                  y={CHART.top}
                  width={half * 2}
                  height={plotHeight}
                  onMouseEnter={() => setHoverIndex(index)}
                />
              );
            })}

            {hover && (
              <g className="chart-tooltip" transform={`translate(${tooltipX}, ${CHART.top + 4})`} pointerEvents="none">
                <rect width={tooltipWidth} height={70} rx={8} />
                <text x={12} y={20} className="tooltip-title">{labels[hover.index] === "início" ? `Início · ${formatIsoDateBr(startDate)}` : `Fim de ${labels[hover.index]}`}</text>
                <circle cx={16} cy={36} r={4} fill={SIMULATED_COLOR} />
                <text x={26} y={40}>Simulado</text>
                <text x={tooltipWidth - 12} y={40} textAnchor="end" className="tooltip-value">{money.format(hover.simulated)}</text>
                <circle cx={16} cy={55} r={4} fill={CDI_COLOR} />
                <text x={26} y={59}>100% CDI</text>
                <text x={tooltipWidth - 12} y={59} textAnchor="end" className="tooltip-value">{money.format(hover.cdi)}</text>
              </g>
            )}
          </svg>
        </div>
      </section>

      <section className="proposal-details">
        <div>
          <span className="eyebrow">DETALHAMENTO</span>
          <h3>Saldo bruto ao fim de cada mês</h3>
          <div className="monthly-table">
            <table>
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Simulado</th>
                  <th>100% CDI</th>
                  <th>Diferença</th>
                </tr>
              </thead>
              <tbody>
                {simulation.monthly.map((month, index) => {
                  const cdiClosing = benchmark.monthly[index]?.closing ?? 0;
                  const difference = month.closing - cdiClosing;
                  return (
                    <tr key={`${month.month}-${index}`}>
                      <td>{labels[index + 1]}</td>
                      <td>{money.format(month.closing)}</td>
                      <td>{money.format(cdiClosing)}</td>
                      <td>{difference >= 0 ? "+" : "−"} {money.format(Math.abs(difference))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <aside className="comparison-note">
          <span className="eyebrow">COMO LER</span>
          <p>
            As duas linhas partem do mesmo valor e recebem os mesmos aportes, nas mesmas datas. A única diferença é a taxa:
            a linha dourada usa a rentabilidade simulada ({simulatedCdiLabel}) e a tracejada verde aplica 100% do CDI,
            com a mesma curva de CDI projetada.
          </p>
        </aside>
      </section>
    </article>
  );
}
