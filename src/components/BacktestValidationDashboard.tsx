import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { TrendingUp, Activity, ShieldAlert } from 'lucide-react';
import type { RelatorioWalkForward } from '../services/walkForwardBacktestService';

export interface BacktestValidationDashboardProps {
  relatorio: RelatorioWalkForward;
  tamanhoPool: 17 | 18 | 19 | 20;
  maxBilhetes: number;
  onSelectContest?: (concurso: number) => void;
}

type ProgressionMetricMode = 'equity' | 'drawdown' | 'accuracy';

interface ProgressionPoint {
  passo: number;
  concurso: number;
  label: string;
  inSampleRange: string;
  inSampleTamanho: number;
  saldoAcumulado: number;
  picoSaldoAcumulado: number;
  drawdownAtual: number;
  saldoConcurso: number;
  acertosNoPool: number;
  precisaoPoolPercent: number;
  melhorAcertoBilhete: number;
}

const formatBRL = (value: number, signed = false): string => {
  const absFormatted = Math.abs(value).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-R$ ${absFormatted}`;
  if (signed && value > 0) return `+R$ ${absFormatted}`;
  return `R$ ${absFormatted}`;
};

export const BacktestValidationDashboard: React.FC<BacktestValidationDashboardProps> = ({
  relatorio,
  tamanhoPool,
  maxBilhetes,
  onSelectContest,
}) => {
  const [chartMetric, setChartMetric] = useState<ProgressionMetricMode>('equity');

  const progressionData = useMemo<ProgressionPoint[]>(() => {
    return relatorio.detalhes.map((step) => ({
      passo: step.passo,
      concurso: step.concurso,
      label: `#${step.concurso}`,
      inSampleRange: `#${step.inSampleInicio}–#${step.inSampleFim}`,
      inSampleTamanho: step.inSampleTamanho,
      saldoAcumulado: step.saldoAcumulado,
      picoSaldoAcumulado: step.picoSaldoAcumulado,
      drawdownAtual: step.drawdownAtual,
      saldoConcurso: Number(step.saldo.toFixed(2)),
      acertosNoPool: step.acertosNoPool,
      precisaoPoolPercent: step.precisaoPoolPercent,
      melhorAcertoBilhete: step.melhorAcertoBilhete,
    }));
  }, [relatorio.detalhes]);

  const profitFactorDisplay = Number.isFinite(relatorio.profitFactor)
    ? relatorio.profitFactor.toFixed(2)
    : '∞';

  const profitFactorStatus =
    !Number.isFinite(relatorio.profitFactor) || relatorio.profitFactor >= 1.5
      ? { label: 'Expectativa forte', className: 'text-emerald-400' }
      : relatorio.profitFactor >= 1.0
        ? { label: 'Positivo (≥ 1.0)', className: 'text-amber-300' }
        : { label: 'Abaixo do equilíbrio', className: 'text-rose-400' };

  const winRateStatus =
    relatorio.winRatePercent >= 40
      ? { label: 'Consistente', className: 'text-emerald-400' }
      : relatorio.winRatePercent >= 20
        ? { label: 'Moderado', className: 'text-amber-300' }
        : { label: 'Seletivo', className: 'text-slate-400' };

  const drawdownStatus =
    relatorio.maxDrawdownPercent <= 25
      ? { label: 'Risco controlado', className: 'text-emerald-400' }
      : relatorio.maxDrawdownPercent <= 55
        ? { label: 'Oscilação moderada', className: 'text-amber-300' }
        : { label: 'Rebaixamento elevado', className: 'text-rose-400' };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/90 overflow-hidden">
      {/* Cabeçalho do Dashboard de Validação */}
      <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="space-y-0.5">
          <h4 className="text-sm font-bold text-white tracking-tight">
            Painel de Validação Quantitativa Walk-Forward
          </h4>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
            <span>Janela: {relatorio.totalConcursosAvaliados} concursos</span>
            <span aria-hidden="true">·</span>
            <span>Pool: {tamanhoPool} dezenas</span>
            <span aria-hidden="true">·</span>
            <span>Lote: {maxBilhetes} bilhetes/concurso</span>
          </div>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-400">
          ROI acumulado:{' '}
          <strong
            className={
              relatorio.roiFinanceiroTotalPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }
          >
            {relatorio.roiFinanceiroTotalPercent >= 0 ? '+' : ''}
            {relatorio.roiFinanceiroTotalPercent.toFixed(1)}%
          </strong>
        </div>
      </div>

      {/* Linha de Cards de Métricas Resumo: Win Rate, Profit Factor, Max Drawdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800 border-b border-slate-800">
        {/* Card 1: Win Rate */}
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 inline-flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Win Rate</span>
            </span>
            <span className={`font-medium ${winRateStatus.className}`}>{winRateStatus.label}</span>
          </div>

          <div className="text-3xl font-bold font-mono tabular-nums text-white">
            {relatorio.winRatePercent.toFixed(1)}%
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
            <span>
              {relatorio.concursosLucrativos}/{relatorio.totalConcursosAvaliados} lucrativos
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-300">
              Premiados (≥11): {relatorio.taxaPremiacaoPercent.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Card 2: Profit Factor */}
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>Profit Factor</span>
            </span>
            <span className={`font-medium ${profitFactorStatus.className}`}>
              {profitFactorStatus.label}
            </span>
          </div>

          <div className="text-3xl font-bold font-mono tabular-nums text-amber-300">
            {profitFactorDisplay}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
            <span className="text-emerald-300">Ganhos {formatBRL(relatorio.grossProfit)}</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-300">Perdas {formatBRL(relatorio.grossLoss)}</span>
          </div>
        </div>

        {/* Card 3: Max Drawdown */}
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300 inline-flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Max Drawdown</span>
            </span>
            <span className={`font-medium ${drawdownStatus.className}`}>
              {drawdownStatus.label}
            </span>
          </div>

          <div className="text-3xl font-bold font-mono tabular-nums text-rose-400">
            {relatorio.maxDrawdown > 0 ? `-${formatBRL(relatorio.maxDrawdown)}` : formatBRL(0)}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
            <span>{relatorio.maxDrawdownPercent.toFixed(1)}% sobre o capital investido</span>
            <span aria-hidden="true">·</span>
            <span className={relatorio.saldoFinal >= 0 ? 'text-emerald-300' : 'text-slate-300'}>
              Saldo {formatBRL(relatorio.saldoFinal, true)}
            </span>
          </div>
        </div>
      </div>

      {/* Gráfico de Linha (Recharts) — Progressão de Performance na Janela de Concursos */}
      <div className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h5 className="text-xs sm:text-sm font-bold text-white">
              Progressão de Performance ({relatorio.totalConcursosAvaliados} Concursos Out-of-Sample)
            </h5>
            <p className="text-xs text-slate-400">
              {chartMetric === 'equity'
                ? 'Curva de saldo acumulado (R$) comparada ao pico histórico de capital'
                : chartMetric === 'drawdown'
                  ? 'Rebaixamento acumulado pico-a-vale (underwater curve) em R$'
                  : 'Acurácia individual do pool previsto (%) em cada concurso out-of-sample'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            {(
              [
                { id: 'equity', label: 'Saldo Acumulado' },
                { id: 'drawdown', label: 'Drawdown' },
                { id: 'accuracy', label: 'Acurácia Pool (%)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChartMetric(opt.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                  chartMetric === opt.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={progressionData}
              margin={{ top: 10, right: 16, left: 4, bottom: 0 }}
              onClick={(state) => {
                if (!onSelectContest) return;
                const idx =
                  typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : -1;
                if (idx >= 0 && idx < progressionData.length) {
                  onSelectContest(progressionData[idx].concurso);
                  return;
                }
                const label = typeof state?.activeLabel === 'string' ? state.activeLabel : '';
                const matched = progressionData.find((p) => p.label === label);
                if (matched) {
                  onSelectContest(matched.concurso);
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="label"
                stroke="#64748b"
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                interval="preserveStartEnd"
              />
              {chartMetric === 'equity' ? (
                <YAxis
                  stroke="#f59e0b"
                  tick={{ fontSize: 11, fill: '#fbbf24' }}
                  tickFormatter={(v: number) => `R$${v}`}
                />
              ) : chartMetric === 'drawdown' ? (
                <YAxis
                  stroke="#fb7185"
                  tick={{ fontSize: 11, fill: '#fda4af' }}
                  tickFormatter={(v: number) => `R$${v}`}
                />
              ) : (
                <YAxis
                  domain={[40, 100]}
                  ticks={[50, 60, 70, 80, 86.7, 93.3, 100]}
                  stroke="#10b981"
                  tick={{ fontSize: 11, fill: '#34d399' }}
                  tickFormatter={(v: number) => `${Math.round(v)}%`}
                />
              )}

              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const point = payload[0].payload as ProgressionPoint;
                  return (
                    <div className="bg-slate-950 border border-slate-700 rounded-xl p-3 shadow-xl text-xs font-mono tabular-nums space-y-1">
                      <div className="font-bold text-white">
                        Passo #{point.passo} · Out-of-Sample #{point.concurso}
                      </div>
                      <div className="text-slate-400">
                        Treino In-Sample: {point.inSampleRange} ({point.inSampleTamanho} conc.)
                      </div>
                      <div className="text-emerald-300">
                        Pool: <strong>{point.acertosNoPool}/15</strong> ({point.precisaoPoolPercent}
                        %) · Melhor: <strong>{point.melhorAcertoBilhete} pts</strong>
                      </div>
                      <div
                        className={
                          point.saldoConcurso >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }
                      >
                        Saldo do Passo: <strong>{formatBRL(point.saldoConcurso, true)}</strong>
                      </div>
                      <div
                        className={
                          point.saldoAcumulado >= 0 ? 'text-amber-300' : 'text-amber-200'
                        }
                      >
                        Saldo Acumulado: <strong>{formatBRL(point.saldoAcumulado, true)}</strong>
                      </div>
                      <div className="text-rose-300">
                        Drawdown Atual: <strong>{formatBRL(point.drawdownAtual)}</strong>
                      </div>
                    </div>
                  );
                }}
              />

              {chartMetric === 'equity' ? (
                <>
                  <ReferenceLine y={0} stroke="#475569" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="picoSaldoAcumulado"
                    name="Pico de Capital (R$)"
                    stroke="#334155"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="saldoAcumulado"
                    name="Saldo Acumulado (R$)"
                    stroke="#f59e0b"
                    strokeWidth={2.4}
                    dot={progressionData.length <= 45 ? { r: 2.5, fill: '#f59e0b' } : false}
                    activeDot={{ r: 5, fill: '#fbbf24' }}
                  />
                </>
              ) : chartMetric === 'drawdown' ? (
                <>
                  <ReferenceLine y={0} stroke="#475569" strokeDasharray="4 4" />
                  <Line
                    type="monotone"
                    dataKey="drawdownAtual"
                    name="Drawdown (R$)"
                    stroke="#fb7185"
                    strokeWidth={2.2}
                    dot={false}
                    activeDot={{ r: 5, fill: '#fb7185' }}
                  />
                </>
              ) : (
                <>
                  <ReferenceLine y={86.7} stroke="#10b981" strokeDasharray="3 3" />
                  <Line
                    type="monotone"
                    dataKey="precisaoPoolPercent"
                    name="Acurácia do Pool (%)"
                    stroke="#10b981"
                    strokeWidth={2.2}
                    dot={progressionData.length <= 45 ? { r: 2.5, fill: '#10b981' } : false}
                    activeDot={{ r: 5, fill: '#34d399' }}
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
