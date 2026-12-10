"use client";

import { useState } from "react";
import {
  buildComparisonChart,
  CDI_LINE_COLOR,
  cumulativeIncome,
  GMS_LINE_COLOR
} from "@/src/domain/cdi-comparison";

type ComparisonResult = {
  grossIncome: number;
  netIncome: number;
  monthly: { income: number }[];
};

type CdiComparisonSectionProps = {
  startDate: string;
  gmsCdiLabel: string;
  /** Taxa de comparação, ex.: "100% do CDI". */
  comparisonCdiLabel?: string;
  simulation: ComparisonResult;
  benchmark: ComparisonResult;
};

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const compactMoney = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1
});
const percent = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function signed(value: number, format: (value: number) => string) {
  return `${value >= 0 ? "+" : "−"}\u00a0${format(Math.abs(value))}`;
}

/** Seção final da apresentação: rendimento acumulado na GMS comparado à taxa escolhida (padrão 100% do CDI). */
export function CdiComparisonSection({
  startDate,
  gmsCdiLabel,
  comparisonCdiLabel = "100% do CDI",
  simulation,
  benchmark
}: CdiComparisonSectionProps) {
  const comparisonShort = comparisonCdiLabel.replace(" do CDI", " CDI");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const chart = buildComparisonChart({
    startDate,
    gmsIncome: cumulativeIncome(simulation.monthly),
    cdiIncome: cumulativeIncome(benchmark.monthly)
  });
  const { plot, final } = chart;
  const incomeAdvantage = benchmark.grossIncome > 0 ? (simulation.grossIncome / benchmark.grossIncome - 1) * 100 : 0;
  const netDifference = simulation.netIncome - benchmark.netIncome;

  // Rótulos no fim das linhas e a diferença entre elas, sem se sobreporem.
  const middle = (final.yGms + final.yCdi) / 2;
  const gmsLabelY = Math.min(final.yGms, middle - 22) - 6;
  const cdiLabelY = Math.max(final.yCdi, middle + 22) + 14;

  const hover = hoverIndex === null ? null : chart.points[hoverIndex];
  const tooltipWidth = 200;
  const tooltipX = hover ? Math.min(Math.max(hover.x - tooltipWidth / 2, plot.left), plot.right - tooltipWidth) : 0;
  const step = chart.points.length > 1 ? (plot.right - plot.left) / (chart.points.length - 1) : plot.right - plot.left;

  return (
    <section className="proposal-comparison">
      <div className="section-title-row">
        <div>
          <span className="eyebrow">COMPARATIVO</span>
          <h3>GMS × {comparisonCdiLabel}</h3>
        </div>
        <b>Rendimento acumulado</b>
      </div>

      <div className="comparison-stats">
        <div>
          <span>Na GMS · {gmsCdiLabel}</span>
          <strong>{money.format(simulation.grossIncome)}</strong>
        </div>
        <div>
          <span>A {comparisonCdiLabel}</span>
          <strong>{money.format(benchmark.grossIncome)}</strong>
        </div>
        <div className="comparison-gain">
          <span>A mais na GMS</span>
          <strong>{signed(final.difference, value => money.format(value))}</strong>
          <small>
            {percent.format(incomeAdvantage)}% a mais de rendimento · líquido de IR: {signed(netDifference, value => money.format(value))}
          </small>
        </div>
      </div>

      <ul className="comparison-legend" aria-label="Legenda">
        <li><i style={{ background: GMS_LINE_COLOR }} />GMS ({gmsCdiLabel})</li>
        <li><i className="dashed" style={{ borderColor: CDI_LINE_COLOR }} />{comparisonCdiLabel}</li>
        <li><i className="gap" />Diferença a favor da GMS</li>
      </ul>

      <div className="line-chart">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          role="img"
          aria-label={`Rendimento acumulado: GMS ${money.format(final.gms)}, ${comparisonCdiLabel} ${money.format(final.cdi)}, diferença ${money.format(final.difference)}.`}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {chart.ticks.map(tick => (
            <g key={tick.value}>
              <line className="grid" x1={plot.left} x2={plot.right} y1={tick.y} y2={tick.y} />
              <text className="axis" x={plot.left - 10} y={tick.y + 4} textAnchor="end">
                {tick.value === 0 ? "R$ 0" : compactMoney.format(tick.value)}
              </text>
            </g>
          ))}
          {chart.xLabels.map(label => (
            <text key={`${label.label}-${label.x}`} className="axis" x={label.x} y={chart.height - 12} textAnchor="middle">
              {label.label}
            </text>
          ))}

          <path d={chart.gapPath} fill={GMS_LINE_COLOR} fillOpacity={0.16} stroke="none" />
          {hover && <line className="crosshair" x1={hover.x} x2={hover.x} y1={plot.top} y2={plot.bottom} />}
          <path d={chart.cdiPath} fill="none" stroke={CDI_LINE_COLOR} strokeWidth={2} strokeDasharray="6 5" strokeLinejoin="round" />
          <path d={chart.gmsPath} fill="none" stroke={GMS_LINE_COLOR} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />

          <circle cx={final.x} cy={final.yCdi} r={4.5} fill={CDI_LINE_COLOR} stroke="#fff" strokeWidth={2} />
          <circle cx={final.x} cy={final.yGms} r={5} fill={GMS_LINE_COLOR} stroke="#fff" strokeWidth={2} />

          <path
            className="gap-bracket"
            d={`M${final.x + 12},${final.yGms} h6 V${final.yCdi} h-6 M${final.x + 18},${middle} h6`}
          />
          <text className="gap-value" x={final.x + 30} y={middle + 1}>{signed(final.difference, value => compactMoney.format(value))}</text>
          <text className="gap-caption" x={final.x + 30} y={middle + 15}>a mais na GMS</text>
          <text className="end-label" x={final.x + 12} y={gmsLabelY}>GMS · {compactMoney.format(final.gms)}</text>
          <text className="end-label muted" x={final.x + 12} y={cdiLabelY}>{comparisonShort} · {compactMoney.format(final.cdi)}</text>

          {hover && (
            <>
              <circle cx={hover.x} cy={hover.yCdi} r={5} fill={CDI_LINE_COLOR} stroke="#fff" strokeWidth={2} />
              <circle cx={hover.x} cy={hover.yGms} r={5} fill={GMS_LINE_COLOR} stroke="#fff" strokeWidth={2} />
            </>
          )}

          {chart.points.map((point, index) => (
            <rect
              key={`hit-${index}`}
              className="hit-area"
              x={point.x - step / 2}
              y={plot.top}
              width={step}
              height={plot.bottom - plot.top}
              onMouseEnter={() => setHoverIndex(index)}
            />
          ))}

          {hover && (
            <g className="chart-tooltip" transform={`translate(${tooltipX}, ${plot.top + 2})`} pointerEvents="none">
              <rect width={tooltipWidth} height={88} rx={8} />
              <text x={12} y={20} className="tooltip-title">
                {hover.label === "início" ? "Início" : `Até ${hover.label}`}
              </text>
              <circle cx={16} cy={37} r={4} fill={GMS_LINE_COLOR} />
              <text x={26} y={41}>GMS</text>
              <text x={tooltipWidth - 12} y={41} textAnchor="end" className="tooltip-value">{money.format(hover.gms)}</text>
              <circle cx={16} cy={56} r={4} fill={CDI_LINE_COLOR} />
              <text x={26} y={60}>{comparisonShort}</text>
              <text x={tooltipWidth - 12} y={60} textAnchor="end" className="tooltip-value">{money.format(hover.cdi)}</text>
              <text x={12} y={79}>Diferença</text>
              <text x={tooltipWidth - 12} y={79} textAnchor="end" className="tooltip-value">
                {signed(hover.gms - hover.cdi, value => money.format(value))}
              </text>
            </g>
          )}
        </svg>
      </div>

      <p className="comparison-note">
        Mesmo valor, mesmos aportes e mesmas datas nos dois casos, com a mesma curva de CDI projetada. A única diferença é a taxa.
      </p>
    </section>
  );
}
