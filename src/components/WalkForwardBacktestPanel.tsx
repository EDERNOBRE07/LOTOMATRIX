import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import {
  ShieldCheck,
  Play,
  Square,
  Loader2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Search,
  Download,
  X,
} from 'lucide-react';
import type { LotofacilDraw } from '../types/lotofacil';
import { CONCURSO_ATUAL, RECENT_DRAWS } from '../data/lotofacilData';
import {
  executarBacktestWalkForwardAsync,
  VALORES_PADRAO_LOTOFACIL,
  type RelatorioWalkForward,
  type ResultadoConcursoWalkForward,
} from '../services/walkForwardBacktestService';
import type { ConcursoHistoricoSimples } from '../services/poolExclusionOptimizer';
import { useDebouncedSearch } from '../hooks/useDebouncedSearch';
import { BacktestValidationDashboard } from './BacktestValidationDashboard';

export interface WalkForwardRunMeta {
  tamanhoPool: 17 | 18 | 19 | 20;
  maxBilhetes: number;
}

interface WalkForwardBacktestPanelProps {
  latestDraw?: LotofacilDraw;
  drawsHistory?: LotofacilDraw[];
  externalReport?: RelatorioWalkForward | null;
  onReportReady?: (relatorio: RelatorioWalkForward, meta: WalkForwardRunMeta) => void;
  onSelectContest?: (concurso: number) => void;
  hideInlineAuditTable?: boolean;
}

type PoolSizeOption = 17 | 18 | 19 | 20;
type TableStatusFilter = 'todos' | 'lucro' | 'premiado' | 'zerado' | 'pool_13_plus';
type ChartViewMode = 'ambos' | 'saldo' | 'pool';

interface ChartPoint {
  concurso: number;
  label: string;
  saldoAcumulado: number;
  saldoConcurso: number;
  acertosNoPool: number;
  melhorAcerto: number;
  premiado: boolean;
  lucrou: boolean;
}

const POOL_SIZE_OPTIONS: readonly PoolSizeOption[] = [17, 18, 19, 20];
const TICKET_QTY_OPTIONS: readonly number[] = [10, 15, 20, 30];
const WINDOW_OPTIONS: readonly (50 | 100)[] = [50, 100];

const formatBRL = (value: number, signed = false): string => {
  const absFormatted = Math.abs(value).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-R$ ${absFormatted}`;
  if (signed && value > 0) return `+R$ ${absFormatted}`;
  return `R$ ${absFormatted}`;
};

export const WalkForwardBacktestPanel: React.FC<WalkForwardBacktestPanelProps> = ({
  latestDraw = CONCURSO_ATUAL,
  drawsHistory = RECENT_DRAWS,
  externalReport = null,
  onReportReady,
  onSelectContest,
  hideInlineAuditTable = false,
}) => {
  const [tamanhoPool, setTamanhoPool] = useState<PoolSizeOption>(18);
  const [maxBilhetes, setMaxBilhetes] = useState<number>(15);
  const [janelaTeste, setJanelaTeste] = useState<50 | 100>(100);
  const [aplicarRebalanceamento, setAplicarRebalanceamento] = useState<boolean>(false);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ atual: number; total: number; percentual: number }>({
    atual: 0,
    total: 0,
    percentual: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [internalRelatorio, setInternalRelatorio] = useState<RelatorioWalkForward | null>(null);
  const relatorio = internalRelatorio ?? externalReport;

  const [chartView, setChartView] = useState<ChartViewMode>('ambos');
  const [tableFilter, setTableFilter] = useState<TableStatusFilter>('todos');
  const [expandedConcurso, setExpandedConcurso] = useState<number | null>(null);
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(true);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const {
    query: searchContest,
    debouncedQuery: debouncedSearchContest,
    setQuery: setSearchContest,
    clearSearch,
  } = useDebouncedSearch<string>('', 300);

  // Consolida estritamente o histórico real carregado no estado global do app (sem dados sintéticos)
  const historicoRealConsolidado = useMemo<ConcursoHistoricoSimples[]>(() => {
    const map = new Map<number, number[]>();
    if (Array.isArray(latestDraw.dezenas) && latestDraw.dezenas.length === 15) {
      map.set(latestDraw.concurso, [...latestDraw.dezenas].sort((a, b) => a - b));
    }
    const source = drawsHistory.length > 0 ? drawsHistory : RECENT_DRAWS;
    for (const d of source) {
      if (Number.isFinite(d.concurso) && Array.isArray(d.dezenas) && d.dezenas.length === 15) {
        if (!map.has(d.concurso)) {
          map.set(d.concurso, [...d.dezenas].sort((a, b) => a - b));
        }
      }
    }
    return Array.from(map.entries())
      .map(([concurso, dezenas]) => ({ concurso, dezenas }))
      .sort((a, b) => a.concurso - b.concurso);
  }, [latestDraw, drawsHistory]);

  const maxConcursosTestaveis = Math.max(0, historicoRealConsolidado.length - 15);
  const concursosEfetivosJanela = Math.min(janelaTeste, maxConcursosTestaveis);

  const handleExecutarWalkForward = async (): Promise<void> => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMsg(null);
    setIsRunning(true);
    setExpandedConcurso(null);
    setProgress({ atual: 0, total: concursosEfetivosJanela, percentual: 0 });

    try {
      const resultado = await executarBacktestWalkForwardAsync({
        historicoCompleto: historicoRealConsolidado,
        quantidadeConcursos: janelaTeste,
        tamanhoPool,
        maxBilhetesPorConcurso: maxBilhetes,
        aplicarRebalanceamento,
        signal: controller.signal,
        onProgress: (atual, total, percentual) => {
          setProgress({ atual, total, percentual });
        },
      });
      setInternalRelatorio(resultado);
      onReportReady?.(resultado, { tamanhoPool, maxBilhetes });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMsg('Validação interrompida pelo usuário.');
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Não foi possível concluir a validação Walk-Forward com o histórico carregado.';
        setErrorMsg(message);
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsRunning(false);
    }
  };

  const handleCancelarWalkForward = (): void => {
    abortControllerRef.current?.abort();
  };

  const handleExportWalkForwardReport = (): void => {
    if (!relatorio) return;
    const linhas: string[] = [
      'LOTOSNIPER - AUDITORIA WALK-FORWARD REAL (ZERO OVERFITTING)',
      `Pool: ${tamanhoPool} dezenas | Bilhetes/Concurso: ${maxBilhetes} | Rebalanceamento 1-opt: ${aplicarRebalanceamento ? 'Sim' : 'Não'}`,
      `Concursos Avaliados: ${relatorio.totalConcursosAvaliados} | Taxa de Premiação: ${relatorio.taxaPremiacaoPercent.toFixed(1)}% | Taxa de Lucro: ${relatorio.taxaLucroConcursosPercent.toFixed(1)}%`,
      `Assertividade Média do Pool: ${relatorio.assertividadeMediaPool.toFixed(2)}/15 | Pool 13+: ${relatorio.percentualPool13Mais.toFixed(1)}% | Pool 14+: ${relatorio.percentualPool14Mais.toFixed(1)}% | Pool 15: ${relatorio.percentualPool15.toFixed(1)}%`,
      `Custo Acumulado: ${formatBRL(relatorio.custoAcumulado)} | Retorno Acumulado: ${formatBRL(relatorio.retornoAcumulado)} | Saldo Final: ${formatBRL(relatorio.saldoFinal, true)} | ROI: ${relatorio.roiFinanceiroTotalPercent.toFixed(1)}%`,
      '',
      'Concurso | Pool Hits | Melhor | 11 | 12 | 13 | 14 | 15 | Custo | Retorno | Saldo | Status',
    ];

    for (const row of relatorio.detalhes) {
      const status = row.lucrou ? 'Lucro' : row.premiado ? 'Premiado' : 'Zerado';
      linhas.push(
        `#${row.concurso} | ${row.acertosNoPool}/15 | ${row.melhorAcertoBilhete} pts | ${row.contagemAcertos.p11} | ${row.contagemAcertos.p12} | ${row.contagemAcertos.p13} | ${row.contagemAcertos.p14} | ${row.contagemAcertos.p15} | ${formatBRL(row.custoTotal)} | ${formatBRL(row.retornoTotal)} | ${formatBRL(row.saldo, true)} | ${status}`
      );
    }

    const blob = new Blob([linhas.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lotosniper_walk_forward_${relatorio.totalConcursosAvaliados}c_pool${tamanhoPool}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Tabela ordenada do mais recente para o mais antigo com filtros e busca com debounce
  const detalhesFiltrados = useMemo<ResultadoConcursoWalkForward[]>(() => {
    if (!relatorio) return [];
    const reversed = [...relatorio.detalhes].reverse();
    const q = debouncedSearchContest.trim().replace('#', '');

    return reversed.filter((item) => {
      if (tableFilter === 'lucro' && !item.lucrou) return false;
      if (tableFilter === 'premiado' && !item.premiado) return false;
      if (tableFilter === 'zerado' && item.premiado) return false;
      if (tableFilter === 'pool_13_plus' && item.acertosNoPool < 13) return false;
      if (q && !item.concurso.toString().includes(q)) return false;
      return true;
    });
  }, [relatorio, tableFilter, debouncedSearchContest]);

  const chartData = useMemo<ChartPoint[]>(() => {
    if (!relatorio) return [];
    return relatorio.detalhes.map((d) => ({
      concurso: d.concurso,
      label: `#${d.concurso}`,
      saldoAcumulado: Number(d.saldoAcumulado.toFixed(2)),
      saldoConcurso: Number(d.saldo.toFixed(2)),
      acertosNoPool: d.acertosNoPool,
      melhorAcerto: d.melhorAcertoBilhete,
      premiado: d.premiado,
      lucrou: d.lucrou,
    }));
  }, [relatorio]);

  const totalBilhetesPremiados = relatorio
    ? relatorio.totaisPremios.p11 +
      relatorio.totaisPremios.p12 +
      relatorio.totaisPremios.p13 +
      relatorio.totaisPremios.p14 +
      relatorio.totaisPremios.p15
    : 0;

  return (
    <div className="space-y-6">
      {/* 1. Painel de Configuração — Validação Blindada (Dados Estritamente até N-1) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-950/90 p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 pb-4 border-b border-slate-800/80">
          <div className="space-y-1">
            <h4 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Validação Real Walk-Forward (Dados até N-1)
            </h4>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span>
                Base carregada:{' '}
                <strong className="font-mono tabular-nums text-slate-200">
                  {historicoRealConsolidado.length}
                </strong>{' '}
                concursos reais
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Janela avaliável:{' '}
                <strong className="font-mono tabular-nums text-emerald-400">
                  {concursosEfetivosJanela}
                </strong>{' '}
                (15 de aquecimento)
              </span>
              <span aria-hidden="true">·</span>
              <span>Ciclo e pool recalculados sem vazamento futuro</span>
            </div>
          </div>

          {relatorio !== null ? (
            <button
              type="button"
              onClick={handleExportWalkForwardReport}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>Exportar Auditoria (TXT)</span>
            </button>
          ) : null}
        </div>

        {/* Grade de Parâmetros */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 text-xs">
          {/* Tamanho do Pool */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">Tamanho do Pool</span>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
              {POOL_SIZE_OPTIONS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setTamanhoPool(sz)}
                  className={`py-2 px-2 rounded-lg font-mono tabular-nums font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                    tamanhoPool === sz
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {sz}d
                </button>
              ))}
            </div>
          </div>

          {/* Bilhetes por Concurso */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">Bilhetes por Concurso</span>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
              {TICKET_QTY_OPTIONS.map((qty) => (
                <button
                  key={qty}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setMaxBilhetes(qty)}
                  className={`py-2 px-2 rounded-lg font-mono tabular-nums font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                    maxBilhetes === qty
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {qty}
                </button>
              ))}
            </div>
          </div>

          {/* Janela de Teste */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">Janela de Teste</span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
              {WINDOW_OPTIONS.map((win) => (
                <button
                  key={win}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setJanelaTeste(win)}
                  className={`py-2 px-3 rounded-lg font-mono tabular-nums font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                    janelaTeste === win
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {win} últimos
                </button>
              ))}
            </div>
          </div>

          {/* Rebalanceamento 1-opt */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">
              Otimização Pós-Fechamento
            </span>
            <label className="flex items-center justify-between gap-3 h-[42px] px-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer select-none">
              <span className="text-xs font-medium text-slate-200 truncate">
                Busca Local 1-opt (Rebalancear)
              </span>
              <input
                type="checkbox"
                disabled={isRunning}
                checked={aplicarRebalanceamento}
                onChange={(e) => setAplicarRebalanceamento(e.target.checked)}
                className="w-4 h-4 rounded border-slate-600 bg-slate-950 accent-amber-400 cursor-pointer shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Ação Principal + Progresso */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isRunning || maxConcursosTestaveis === 0}
              onClick={() => {
                void handleExecutarWalkForward();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    Testando {progress.atual} de {progress.total || concursosEfetivosJanela}
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Executar Walk-Forward</span>
                </>
              )}
            </button>

            {isRunning ? (
              <button
                type="button"
                onClick={handleCancelarWalkForward}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-950/30 hover:bg-rose-950/50 text-rose-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Cancelar</span>
              </button>
            ) : null}
          </div>

          {isRunning ? (
            <div className="flex-1 max-w-md space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-amber-300">
                  Concurso {progress.atual}/{progress.total || concursosEfetivosJanela}
                </span>
                <span className="text-white font-bold">{progress.percentual}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${Math.min(1, progress.percentual / 100)})` }}
                />
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 font-mono tabular-nums">
              Custo estimado/concurso:{' '}
              <strong className="text-slate-100">
                {formatBRL(maxBilhetes * VALORES_PADRAO_LOTOFACIL.custoBilhete)}
              </strong>{' '}
              ({maxBilhetes} jogos × R${' '}
              {VALORES_PADRAO_LOTOFACIL.custoBilhete.toFixed(2).replace('.', ',')})
            </div>
          )}
        </div>

        {errorMsg !== null ? (
          <div
            role="alert"
            className="rounded-xl bg-rose-950/30 border border-rose-500/40 px-4 py-3 text-xs text-rose-200 flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : null}
      </section>

      {/* Estado Inicial */}
      {relatorio === null && !isRunning ? (
        <section className="rounded-2xl border border-slate-800 bg-slate-950/60 px-6 py-10 text-center space-y-3">
          <ShieldCheck className="w-7 h-7 text-amber-400 mx-auto" />
          <h4 className="text-sm font-bold text-white">
            Pronto para Auditoria Walk-Forward Real
          </h4>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            Para cada concurso <strong className="text-slate-200 font-mono">N</strong>, o motor lê
            apenas os resultados até <strong className="text-slate-200 font-mono">N-1</strong>,
            recalcula as dezenas faltantes do ciclo, otimiza o pool por exclusão, monta o fechamento
            Padrão Ouro e só então revela o sorteio oficial para auditar acertos, ROI e taxa de
            premiação.
          </p>
        </section>
      ) : null}

      {/* Resultados da Auditoria */}
      {relatorio !== null ? (
        <div className="space-y-6">
          {/* Painel Visual Quantitativo (Win Rate, Profit Factor, Max Drawdown + Recharts LineChart) */}
          <BacktestValidationDashboard
            relatorio={relatorio}
            tamanhoPool={tamanhoPool}
            maxBilhetes={maxBilhetes}
            onSelectContest={(concurso) => {
              setExpandedConcurso(concurso);
              setIsTableExpanded(true);
              onSelectContest?.(concurso);
            }}
          />

          {/* 2. Painel de KPIs Complementares (Premiação, ROI e Cobertura do Pool) */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/90 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800">
              {/* KPI 1: Taxa de Premiação */}
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-300">Taxa de Premiação</span>
                  <span
                    className={`font-mono font-semibold ${
                      relatorio.taxaPremiacaoPercent > 50 ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {relatorio.taxaPremiacaoPercent > 50 ? 'Acima de 50%' : 'Meta > 50%'}
                  </span>
                </div>

                <div className="text-3xl font-bold font-mono tabular-nums text-white">
                  {relatorio.taxaPremiacaoPercent.toFixed(1)}%
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Concursos com pelo menos <strong className="text-slate-200">11 pontos</strong> em
                  algum bilhete nos{' '}
                  <strong className="font-mono tabular-nums text-slate-200">
                    {relatorio.totalConcursosAvaliados}
                  </strong>{' '}
                  sorteios avaliados.
                </p>
              </div>

              {/* KPI 2: Taxa de Lucro & ROI */}
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-300">Taxa de Lucro / ROI</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      relatorio.roiFinanceiroTotalPercent >= 0
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    ROI {relatorio.roiFinanceiroTotalPercent >= 0 ? '+' : ''}
                    {relatorio.roiFinanceiroTotalPercent.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-3xl font-bold font-mono tabular-nums text-white">
                    {relatorio.taxaLucroConcursosPercent.toFixed(1)}%
                  </span>
                  <span
                    className={`text-sm font-mono font-semibold tabular-nums ${
                      relatorio.saldoFinal >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatBRL(relatorio.saldoFinal, true)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
                  <span>Custo {formatBRL(relatorio.custoAcumulado)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">
                    Retorno {formatBRL(relatorio.retornoAcumulado)}
                  </span>
                </div>
              </div>

              {/* KPI 3: Assertividade do Pool */}
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-300">
                    Assertividade do Pool ({tamanhoPool}d)
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      relatorio.percentualPool13Mais > 50 ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    13+: {relatorio.percentualPool13Mais.toFixed(1)}%
                  </span>
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums text-amber-300">
                    {relatorio.assertividadeMediaPool.toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">de 15 dezenas</span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-400">
                  <span>
                    13+:{' '}
                    <strong className="text-emerald-300">
                      {relatorio.percentualPool13Mais.toFixed(1)}%
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    14+:{' '}
                    <strong className="text-amber-300">
                      {relatorio.percentualPool14Mais.toFixed(1)}%
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    15:{' '}
                    <strong className="text-yellow-300">
                      {relatorio.percentualPool15.toFixed(1)}%
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Faixa Horizontal de Premiações Acumuladas (11 a 15 Pontos) */}
            <div className="border-t border-slate-800 px-5 py-4 space-y-3 bg-slate-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-200">
                  Premiações Acumuladas ({relatorio.totalConcursosAvaliados} concursos)
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  Total de bilhetes premiados:{' '}
                  <strong className="text-emerald-300">{totalBilhetesPremiados}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-1 font-mono tabular-nums text-xs">
                <div>
                  <span className="text-slate-400 block">11 Pontos</span>
                  <strong className="text-base font-bold text-emerald-300">
                    {relatorio.totaisPremios.p11}x
                  </strong>
                  <span className="text-[11px] text-slate-500 block">
                    {formatBRL(relatorio.totaisPremios.p11 * VALORES_PADRAO_LOTOFACIL.premio11)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">12 Pontos</span>
                  <strong className="text-base font-bold text-cyan-300">
                    {relatorio.totaisPremios.p12}x
                  </strong>
                  <span className="text-[11px] text-slate-500 block">
                    {formatBRL(relatorio.totaisPremios.p12 * VALORES_PADRAO_LOTOFACIL.premio12)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">13 Pontos</span>
                  <strong className="text-base font-bold text-indigo-300">
                    {relatorio.totaisPremios.p13}x
                  </strong>
                  <span className="text-[11px] text-slate-500 block">
                    {formatBRL(relatorio.totaisPremios.p13 * VALORES_PADRAO_LOTOFACIL.premio13)}
                  </span>
                </div>
                <div>
                  <span className="text-amber-400 block">14 Pontos</span>
                  <strong className="text-base font-bold text-amber-300">
                    {relatorio.totaisPremios.p14}x
                  </strong>
                  <span className="text-[11px] text-amber-400/80 block">
                    {formatBRL(relatorio.totaisPremios.p14 * VALORES_PADRAO_LOTOFACIL.premio14)}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-yellow-300 block">15 Pontos</span>
                  <strong className="text-base font-bold text-yellow-200">
                    {relatorio.totaisPremios.p15}x
                  </strong>
                  <span className="text-[11px] text-yellow-300/80 block">
                    {formatBRL(relatorio.totaisPremios.p15 * VALORES_PADRAO_LOTOFACIL.premio15)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Gráfico de Evolução Walk-Forward (Recharts) */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/90 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Evolução Walk-Forward ({relatorio.totalConcursosAvaliados} Concursos)
                </h4>
                <p className="text-xs text-slate-400">
                  Saldo acumulado (R$) e cobertura do pool otimizado concurso a concurso
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                {(
                  [
                    { id: 'ambos', label: 'Saldo + Pool' },
                    { id: 'saldo', label: 'Saldo (R$)' },
                    { id: 'pool', label: 'Acertos no Pool' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChartView(opt.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                      chartView === opt.id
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
                <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wfSaldoFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    interval="preserveStartEnd"
                  />
                  {chartView === 'ambos' || chartView === 'saldo' ? (
                    <YAxis
                      yAxisId="saldo"
                      stroke="#f59e0b"
                      tick={{ fontSize: 11, fill: '#fbbf24' }}
                      tickFormatter={(v: number) => `R$${v}`}
                    />
                  ) : null}
                  {chartView === 'ambos' || chartView === 'pool' ? (
                    <YAxis
                      yAxisId="pool"
                      orientation={chartView === 'ambos' ? 'right' : 'left'}
                      domain={[6, 15]}
                      ticks={[8, 10, 12, 13, 14, 15]}
                      stroke="#10b981"
                      tick={{ fontSize: 11, fill: '#34d399' }}
                    />
                  ) : null}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const d = payload[0].payload as ChartPoint;
                      return (
                        <div className="bg-slate-950 border border-slate-700 rounded-xl p-3 shadow-xl text-xs font-mono tabular-nums space-y-1">
                          <div className="font-bold text-white">Concurso #{d.concurso}</div>
                          <div className="text-emerald-300">
                            Acertos no Pool: <strong>{d.acertosNoPool}/15</strong>
                          </div>
                          <div className="text-amber-300">
                            Melhor Bilhete: <strong>{d.melhorAcerto} pts</strong>
                          </div>
                          <div
                            className={d.saldoConcurso >= 0 ? 'text-emerald-400' : 'text-rose-400'}
                          >
                            Saldo Concurso: <strong>{formatBRL(d.saldoConcurso, true)}</strong>
                          </div>
                          <div
                            className={
                              d.saldoAcumulado >= 0 ? 'text-emerald-300' : 'text-amber-200'
                            }
                          >
                            Saldo Acumulado: <strong>{formatBRL(d.saldoAcumulado, true)}</strong>
                          </div>
                        </div>
                      );
                    }}
                  />
                  {chartView === 'ambos' || chartView === 'saldo' ? (
                    <ReferenceLine yAxisId="saldo" y={0} stroke="#475569" strokeDasharray="4 4" />
                  ) : null}
                  {chartView === 'ambos' || chartView === 'pool' ? (
                    <ReferenceLine yAxisId="pool" y={13} stroke="#10b981" strokeDasharray="3 3" />
                  ) : null}
                  {chartView === 'ambos' || chartView === 'pool' ? (
                    <Bar
                      yAxisId="pool"
                      dataKey="acertosNoPool"
                      name="Acertos no Pool"
                      fill="#10b981"
                      fillOpacity={0.35}
                      radius={[4, 4, 0, 0]}
                      barSize={chartData.length > 60 ? 6 : 12}
                    />
                  ) : null}
                  {chartView === 'ambos' || chartView === 'saldo' ? (
                    <Area
                      yAxisId="saldo"
                      type="monotone"
                      dataKey="saldoAcumulado"
                      name="Saldo Acumulado (R$)"
                      stroke="#f59e0b"
                      strokeWidth={2.2}
                      fill="url(#wfSaldoFill)"
                    />
                  ) : null}
                  {chartView === 'pool' ? (
                    <Line
                      yAxisId="pool"
                      type="monotone"
                      dataKey="melhorAcerto"
                      name="Melhor Bilhete"
                      stroke="#fbbf24"
                      strokeWidth={2}
                      dot={{ r: 2, fill: '#fbbf24' }}
                    />
                  ) : null}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 4. Tabela de Auditoria Concurso a Concurso (omitida quando renderizada externamente no Audit Log) */}
          {!hideInlineAuditTable ? (
          <section className="rounded-2xl border border-slate-800 bg-slate-950/90 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsTableExpanded((prev) => !prev)}
                className="flex items-center gap-2 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 rounded"
              >
                <span className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                  Auditoria Concurso a Concurso ({detalhesFiltrados.length} de{' '}
                  {relatorio.totalConcursosAvaliados})
                </span>
                {isTableExpanded ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Busca com debounce */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchContest}
                    onChange={(e) => setSearchContest(e.target.value)}
                    placeholder="Buscar concurso..."
                    aria-label="Buscar concurso na tabela de auditoria"
                    className="pl-8 pr-7 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-amber-400 w-40"
                  />
                  {searchContest.length > 0 ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                      aria-label="Limpar busca"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>

                {/* Filtros de status */}
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                  {(
                    [
                      { id: 'todos', label: 'Todos' },
                      { id: 'lucro', label: 'Lucro' },
                      { id: 'premiado', label: 'Premiados' },
                      { id: 'zerado', label: 'Zerados' },
                      { id: 'pool_13_plus', label: 'Pool ≥ 13' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTableFilter(f.id)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                        tableFilter === f.id
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {isTableExpanded ? (
              <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="sticky top-0 z-10 bg-slate-900 text-slate-400 font-semibold border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Concurso (Out-of-Sample)</th>
                      <th className="py-2.5 px-3">Treino (In-Sample)</th>
                      <th className="py-2.5 px-3 text-right">Acurácia Pool</th>
                      <th className="py-2.5 px-3 text-right">Melhor Bilhete</th>
                      <th className="py-2.5 px-3 text-right">Custo</th>
                      <th className="py-2.5 px-3 text-right">Retorno</th>
                      <th className="py-2.5 px-3 text-right">Saldo</th>
                      <th className="py-2.5 px-4 text-right">Resultado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                    {detalhesFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-500 font-sans">
                          Nenhum concurso corresponde aos filtros selecionados.
                        </td>
                      </tr>
                    ) : (
                      detalhesFiltrados.map((row) => {
                        const isExpanded = expandedConcurso === row.concurso;
                        const statusLabel = row.lucrou
                          ? 'Lucro'
                          : row.premiado
                            ? 'Premiado'
                            : 'Sem prêmio';
                        const statusClass = row.lucrou
                          ? 'text-emerald-400 font-bold'
                          : row.premiado
                            ? 'text-amber-300 font-semibold'
                            : 'text-slate-500';
                        const drawnSet = new Set(row.dezenasSorteadas);

                        return (
                          <React.Fragment key={row.concurso}>
                            <tr
                              onClick={() =>
                                setExpandedConcurso(isExpanded ? null : row.concurso)
                              }
                              className={`hover:bg-slate-800/50 transition-colors cursor-pointer ${
                                row.melhorAcertoBilhete >= 14
                                  ? 'bg-amber-500/10'
                                  : row.lucrou
                                    ? 'bg-emerald-500/[0.04]'
                                    : ''
                              }`}
                            >
                              <td className="py-2.5 px-4 font-bold text-white whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5">
                                  {isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                                  )}
                                  #{row.concurso}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">
                                #{row.inSampleInicio}–#{row.inSampleFim} ({row.inSampleTamanho})
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold">
                                <span
                                  className={
                                    row.acertosNoPool >= 14
                                      ? 'text-amber-300'
                                      : row.acertosNoPool === 13
                                        ? 'text-emerald-300'
                                        : 'text-slate-300'
                                  }
                                >
                                  {row.acertosNoPool}/15 ({row.precisaoPoolPercent.toFixed(0)}%)
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold">
                                <span
                                  className={
                                    row.melhorAcertoBilhete >= 14
                                      ? 'text-amber-300'
                                      : row.melhorAcertoBilhete >= 11
                                        ? 'text-emerald-300'
                                        : 'text-slate-400'
                                  }
                                >
                                  {row.melhorAcertoBilhete} pts
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right text-slate-400">
                                {formatBRL(row.custoTotal)}
                              </td>
                              <td className="py-2.5 px-3 text-right text-emerald-300 font-semibold">
                                {formatBRL(row.retornoTotal)}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-bold ${
                                  row.saldo >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {formatBRL(row.saldo, true)}
                              </td>
                              <td className={`py-2.5 px-4 text-right font-sans ${statusClass}`}>
                                {statusLabel}
                              </td>
                            </tr>
                            {isExpanded ? (
                              <tr className="bg-slate-900/80">
                                <td colSpan={8} className="px-4 py-3.5 text-xs font-sans">
                                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                    <div className="space-y-2">
                                      <div className="text-xs text-slate-300">
                                        Pool gerado com dados até{' '}
                                        <strong className="font-mono text-amber-300">
                                          #{row.concurso - 1}
                                        </strong>{' '}
                                        · {row.poolGerado.length} dezenas · {row.totalBilhetes}{' '}
                                        jogos (verde = sorteada em #{row.concurso})
                                      </div>
                                      <div className="flex flex-wrap gap-1.5 font-mono tabular-nums">
                                        {row.poolGerado.map((n) => {
                                          const acertou = drawnSet.has(n);
                                          return (
                                            <span
                                              key={n}
                                              className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-[11px] font-bold border ${
                                                acertou
                                                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                                  : 'bg-slate-950 border-slate-800 text-slate-400'
                                              }`}
                                            >
                                              {n.toString().padStart(2, '0')}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-[11px] text-slate-300 shrink-0">
                                      <span className="text-emerald-300">
                                        11pts: {row.contagemAcertos.p11}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="text-cyan-300">
                                        12pts: {row.contagemAcertos.p12}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="text-indigo-300">
                                        13pts: {row.contagemAcertos.p13}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="text-amber-300 font-bold">
                                        14pts: {row.contagemAcertos.p14}
                                      </span>
                                      <span aria-hidden="true" className="text-slate-600">
                                        ·
                                      </span>
                                      <span className="text-yellow-200 font-bold">
                                        15pts: {row.contagemAcertos.p15}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            ) : null}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
