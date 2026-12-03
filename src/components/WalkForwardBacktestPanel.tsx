import React, { useMemo, useState } from 'react';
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
  Loader2,
  TrendingUp,
  Award,
  Target,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  DollarSign,
  X,
} from 'lucide-react';
import { LotofacilDraw } from '../types/lotofacil';
import { CONCURSO_ATUAL, RECENT_DRAWS } from '../data/lotofacilData';
import {
  executarBacktestWalkForwardAsync,
  RelatorioWalkForward,
  ResultadoConcursoWalkForward,
  VALORES_PADRAO_LOTOFACIL,
} from '../services/walkForwardBacktestService';
import { ConcursoHistoricoSimples } from '../services/poolExclusionOptimizer';
import { useDebouncedSearch } from '../hooks/useDebouncedSearch';

interface WalkForwardBacktestPanelProps {
  latestDraw?: LotofacilDraw;
  drawsHistory?: LotofacilDraw[];
}

type TableStatusFilter = 'todos' | 'lucro' | 'premiado' | 'zerado' | 'pool_13_plus';
type ChartViewMode = 'ambos' | 'saldo' | 'pool';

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
}) => {
  const [tamanhoPool, setTamanhoPool] = useState<18 | 19 | 20>(18);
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
  const [relatorio, setRelatorio] = useState<RelatorioWalkForward | null>(null);

  const [chartView, setChartView] = useState<ChartViewMode>('ambos');
  const [tableFilter, setTableFilter] = useState<TableStatusFilter>('todos');
  const [expandedConcurso, setExpandedConcurso] = useState<number | null>(null);
  const [isTableExpanded, setIsTableExpanded] = useState<boolean>(true);

  const {
    query: searchContest,
    debouncedQuery: debouncedSearchContest,
    setQuery: setSearchContest,
    clearSearch,
  } = useDebouncedSearch<string>('', 300);

  // Consolida estritamente o histórico real carregado no estado global do app (sem dados sintéticos)
  const historicoRealConsolidado = useMemo<ConcursoHistoricoSimples[]>(() => {
    const map = new Map<number, number[]>();
    if (latestDraw && Array.isArray(latestDraw.dezenas) && latestDraw.dezenas.length === 15) {
      map.set(latestDraw.concurso, [...latestDraw.dezenas].sort((a, b) => a - b));
    }
    const source = drawsHistory && drawsHistory.length > 0 ? drawsHistory : RECENT_DRAWS;
    for (const d of source) {
      if (d && Number.isFinite(d.concurso) && Array.isArray(d.dezenas) && d.dezenas.length === 15) {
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

  const handleExecutarWalkForward = async () => {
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
        onProgress: (atual, total, percentual) => {
          setProgress({ atual, total, percentual });
        },
      });
      setRelatorio(resultado);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir a validação Walk-Forward com o histórico carregado.';
      setErrorMsg(message);
    } finally {
      setIsRunning(false);
    }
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

      if (q) {
        if (!item.concurso.toString().includes(q)) return false;
      }
      return true;
    });
  }, [relatorio, tableFilter, debouncedSearchContest]);

  const chartData = useMemo(() => {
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

  return (
    <div className="space-y-5">
      {/* 1. Barra de Configuração Limpa — Simulação Blindada (Zero Overfitting) */}
      <div className="bg-slate-950/90 rounded-2xl border border-amber-500/30 p-4 sm:p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Auditoria Walk-Forward (Dados até N-1)</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Base real carregada:{' '}
              <strong className="text-white">{historicoRealConsolidado.length}</strong> concursos
              {maxConcursosTestaveis > 0 && (
                <span className="text-emerald-400">
                  {' '}
                  • {concursosEfetivosJanela} avaliáveis (15 aquecimento)
                </span>
              )}
            </span>
          </div>

          <span className="text-[10px] font-mono text-slate-500">
            Zero vazamento futuro • Ciclo + Pool recalculados a cada concurso N
          </span>
        </div>

        {/* Controles principais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Tamanho do Pool */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Tamanho do Pool
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {([18, 19, 20] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setTamanhoPool(sz)}
                  className={`py-1.5 rounded-lg font-mono font-bold text-xs border transition cursor-pointer disabled:opacity-50 ${
                    tamanhoPool === sz
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm shadow-amber-400/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {sz} dez
                </button>
              ))}
            </div>
          </div>

          {/* Bilhetes por Concurso */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Bilhetes por Concurso
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[10, 15, 20, 30].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setMaxBilhetes(qty)}
                  className={`py-1.5 rounded-lg font-mono font-bold text-xs border transition cursor-pointer disabled:opacity-50 ${
                    maxBilhetes === qty
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm shadow-amber-400/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {qty}
                </button>
              ))}
            </div>
          </div>

          {/* Janela de Teste */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
              Janela de Teste
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {([50, 100] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setJanelaTeste(win)}
                  className={`py-1.5 rounded-lg font-mono font-bold text-xs border transition cursor-pointer disabled:opacity-50 ${
                    janelaTeste === win
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm shadow-amber-400/20'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {win} últimos
                </button>
              ))}
            </div>
          </div>

          {/* Toggle Rebalanceamento (Busca Local) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
              <SlidersHorizontal className="w-3 h-3 text-amber-400" />
              <span>Busca Local 1-opt</span>
            </span>
            <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
              <span className="text-[11px] font-semibold text-slate-200 leading-tight">
                Aplicar Rebalanceamento (Busca Local)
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

        {/* Ação + Barra de Progresso */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={isRunning || maxConcursosTestaveis === 0}
            onClick={handleExecutarWalkForward}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs transition shadow-lg shadow-amber-500/20 active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Testando concurso {progress.atual} de {progress.total || concursosEfetivosJanela}...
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
            <div className="flex-1 max-w-md space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-amber-300 font-bold">
                  Testando concurso {progress.atual} de {progress.total || concursosEfetivosJanela}...
                </span>
                <span className="text-white font-black tabular-nums">{progress.percentual}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-150"
                  style={{ width: `${progress.percentual}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-slate-400 font-mono">
              Custo/concurso:{' '}
              <strong className="text-white">
                {formatBRL(maxBilhetes * VALORES_PADRAO_LOTOFACIL.custoBilhete)}
              </strong>{' '}
              ({maxBilhetes} jogos × R$ {VALORES_PADRAO_LOTOFACIL.custoBilhete.toFixed(2).replace('.', ',')})
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Estado inicial antes da primeira execução */}
      {!relatorio && !isRunning && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-black text-white">
            Pronto para Auditoria Walk-Forward Real (Zero Overfitting)
          </h4>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            Para cada concurso <strong className="text-amber-300 font-mono">N</strong>, o simulador
            enxerga estritamente o passado até <strong className="text-amber-300 font-mono">N-1</strong>,
            recalcula o ciclo aberto, otimiza o pool por exclusão, gera o fechamento Padrão Ouro e só
            então revela o sorteio oficial para apurar premiação, ROI e assertividade do pool.
          </p>
        </div>
      )}

      {/* Resultados após execução */}
      {relatorio && (
        <div className="space-y-5">
          {/* 2. Painel com os 3 KPIs Principais */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* KPI 1: Taxa de Premiação (%) */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 shadow-lg ${
                relatorio.taxaPremiacaoPercent > 50
                  ? 'bg-gradient-to-br from-emerald-950/35 via-slate-950 to-slate-950 border-emerald-500/45'
                  : 'bg-slate-950/90 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-400" />
                  <span>Taxa de Premiação</span>
                </span>
                <span
                  className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full border ${
                    relatorio.taxaPremiacaoPercent > 50
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {relatorio.taxaPremiacaoPercent > 50 ? '✓ META > 50%' : 'META > 50%'}
                </span>
              </div>

              <div className="text-3xl font-black font-mono tabular-nums text-white">
                {relatorio.taxaPremiacaoPercent.toFixed(1)}%
              </div>

              <p className="text-xs text-slate-400 leading-snug">
                <strong className="text-emerald-300 font-mono">
                  {relatorio.taxaPremiacaoPercent.toFixed(1)}%
                </strong>{' '}
                dos {relatorio.totalConcursosAvaliados} concursos com pelo menos{' '}
                <strong className="text-white">≥ 11 pts</strong> em algum bilhete.
              </p>
            </div>

            {/* KPI 2: Taxa de Lucro / ROI (%) */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 shadow-lg ${
                relatorio.taxaLucroConcursosPercent > 50 || relatorio.saldoFinal >= 0
                  ? 'bg-gradient-to-br from-emerald-950/35 via-slate-950 to-slate-950 border-emerald-500/45'
                  : 'bg-gradient-to-br from-amber-950/25 via-slate-950 to-slate-950 border-amber-500/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  <span>Taxa de Lucro / ROI</span>
                </span>
                {relatorio.taxaLucroConcursosPercent > 50 ? (
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50">
                    ✓ &gt; 50% LUCRATIVOS
                  </span>
                ) : (
                  <span
                    className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full border ${
                      relatorio.roiFinanceiroTotalPercent >= 0
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    }`}
                  >
                    ROI {relatorio.roiFinanceiroTotalPercent >= 0 ? '+' : ''}
                    {relatorio.roiFinanceiroTotalPercent.toFixed(1)}%
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-3xl font-black font-mono tabular-nums text-white">
                  {relatorio.taxaLucroConcursosPercent.toFixed(1)}%
                </span>
                <span
                  className={`text-sm font-mono font-bold tabular-nums ${
                    relatorio.saldoFinal >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatBRL(relatorio.saldoFinal, true)}
                </span>
              </div>

              <div className="text-[11px] text-slate-400 font-mono flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-slate-800/80">
                <span>Custo: {formatBRL(relatorio.custoAcumulado)}</span>
                <span className="text-emerald-300 font-bold">
                  Retorno: {formatBRL(relatorio.retornoAcumulado)}
                </span>
              </div>
            </div>

            {/* KPI 3: Assertividade do Pool */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 shadow-lg ${
                relatorio.percentualPool13Mais > 50
                  ? 'bg-gradient-to-br from-emerald-950/30 via-slate-950 to-slate-950 border-emerald-500/40'
                  : 'bg-slate-950/90 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-amber-400" />
                  <span>Assertividade do Pool ({tamanhoPool}d)</span>
                </span>
                {relatorio.percentualPool13Mais > 50 && (
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50">
                    ✓ 13+ &gt; 50%
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono tabular-nums text-amber-300">
                  {relatorio.assertividadeMediaPool.toFixed(2)}
                </span>
                <span className="text-xs text-slate-400 font-mono">de 15 dezenas (média)</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-center">
                  <span className="text-[9px] uppercase text-slate-400 block font-bold">Pool 13+</span>
                  <span className="text-xs font-mono font-black text-emerald-300 tabular-nums">
                    {relatorio.percentualPool13Mais.toFixed(1)}%
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-center">
                  <span className="text-[9px] uppercase text-slate-400 block font-bold">Pool 14+</span>
                  <span className="text-xs font-mono font-black text-amber-300 tabular-nums">
                    {relatorio.percentualPool14Mais.toFixed(1)}%
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-center">
                  <span className="text-[9px] uppercase text-slate-400 block font-bold">Pool 15</span>
                  <span className="text-xs font-mono font-black text-yellow-300 tabular-nums">
                    {relatorio.percentualPool15.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Resumo de Premiações Acumuladas no Período (11 a 15 pts) */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                <span>
                  Premiações Acumuladas no Período ({relatorio.totalConcursosAvaliados} concursos)
                </span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Total de bilhetes premiados:{' '}
                <strong className="text-emerald-300">
                  {relatorio.totaisPremios.p11 +
                    relatorio.totaisPremios.p12 +
                    relatorio.totaisPremios.p13 +
                    relatorio.totaisPremios.p14 +
                    relatorio.totaisPremios.p15}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-xs">
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <span className="text-[10px] uppercase text-emerald-400 font-bold block">11 Pontos</span>
                <strong className="text-lg font-black text-emerald-300 tabular-nums">
                  {relatorio.totaisPremios.p11}x
                </strong>
                <span className="text-[10px] text-slate-500 block">
                  {formatBRL(relatorio.totaisPremios.p11 * VALORES_PADRAO_LOTOFACIL.premio11)}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <span className="text-[10px] uppercase text-cyan-400 font-bold block">12 Pontos</span>
                <strong className="text-lg font-black text-cyan-300 tabular-nums">
                  {relatorio.totaisPremios.p12}x
                </strong>
                <span className="text-[10px] text-slate-500 block">
                  {formatBRL(relatorio.totaisPremios.p12 * VALORES_PADRAO_LOTOFACIL.premio12)}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <span className="text-[10px] uppercase text-indigo-400 font-bold block">13 Pontos</span>
                <strong className="text-lg font-black text-indigo-300 tabular-nums">
                  {relatorio.totaisPremios.p13}x
                </strong>
                <span className="text-[10px] text-slate-500 block">
                  {formatBRL(relatorio.totaisPremios.p13 * VALORES_PADRAO_LOTOFACIL.premio13)}
                </span>
              </div>
              <div className="rounded-xl bg-amber-950/25 border border-amber-500/35 p-3">
                <span className="text-[10px] uppercase text-amber-400 font-bold block">14 Pontos</span>
                <strong className="text-lg font-black text-amber-300 tabular-nums">
                  {relatorio.totaisPremios.p14}x
                </strong>
                <span className="text-[10px] text-amber-400/75 block">
                  {formatBRL(relatorio.totaisPremios.p14 * VALORES_PADRAO_LOTOFACIL.premio14)}
                </span>
              </div>
              <div className="rounded-xl bg-yellow-950/30 border border-yellow-400/45 p-3 col-span-2 sm:col-span-1">
                <span className="text-[10px] uppercase text-yellow-300 font-bold block">15 Pontos</span>
                <strong className="text-lg font-black text-yellow-200 tabular-nums">
                  {relatorio.totaisPremios.p15}x
                </strong>
                <span className="text-[10px] text-yellow-300/80 block">
                  {formatBRL(relatorio.totaisPremios.p15 * VALORES_PADRAO_LOTOFACIL.premio15)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Gráfico de Evolução (Recharts) */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs sm:text-sm font-black text-white">
                  Evolução Walk-Forward ({relatorio.totalConcursosAvaliados} Concursos)
                </h4>
              </div>

              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px]">
                {(
                  [
                    { id: 'ambos', label: 'Saldo + Pool' },
                    { id: 'saldo', label: 'Saldo Acumulado (R$)' },
                    { id: 'pool', label: 'Acertos no Pool' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChartView(opt.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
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

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wfSaldoFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    interval="preserveStartEnd"
                  />
                  {(chartView === 'ambos' || chartView === 'saldo') && (
                    <YAxis
                      yAxisId="saldo"
                      stroke="#f59e0b"
                      tick={{ fontSize: 10, fill: '#fbbf24' }}
                      tickFormatter={(v) => `R$${v}`}
                    />
                  )}
                  {(chartView === 'ambos' || chartView === 'pool') && (
                    <YAxis
                      yAxisId="pool"
                      orientation={chartView === 'ambos' ? 'right' : 'left'}
                      domain={[6, 15]}
                      ticks={[8, 10, 12, 13, 14, 15]}
                      stroke="#10b981"
                      tick={{ fontSize: 10, fill: '#34d399' }}
                    />
                  )}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-950 border border-amber-500/40 rounded-xl p-3 shadow-2xl text-xs font-mono space-y-1">
                          <div className="font-black text-white">Concurso #{d.concurso}</div>
                          <div className="text-emerald-300">
                            Acertos no Pool: <strong>{d.acertosNoPool}/15</strong>
                          </div>
                          <div className="text-amber-300">
                            Melhor Bilhete: <strong>{d.melhorAcerto} pts</strong>
                          </div>
                          <div className={d.saldoConcurso >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            Saldo Concurso: <strong>{formatBRL(d.saldoConcurso, true)}</strong>
                          </div>
                          <div className={d.saldoAcumulado >= 0 ? 'text-emerald-300' : 'text-amber-200'}>
                            Saldo Acumulado: <strong>{formatBRL(d.saldoAcumulado, true)}</strong>
                          </div>
                        </div>
                      );
                    }}
                  />
                  {(chartView === 'ambos' || chartView === 'saldo') && (
                    <ReferenceLine yAxisId="saldo" y={0} stroke="#475569" strokeDasharray="4 4" />
                  )}
                  {(chartView === 'ambos' || chartView === 'pool') && (
                    <ReferenceLine yAxisId="pool" y={13} stroke="#10b981" strokeDasharray="3 3" />
                  )}
                  {(chartView === 'ambos' || chartView === 'pool') && (
                    <Bar
                      yAxisId="pool"
                      dataKey="acertosNoPool"
                      name="Acertos no Pool"
                      fill="#10b981"
                      fillOpacity={0.35}
                      radius={[4, 4, 0, 0]}
                      barSize={chartData.length > 60 ? 6 : 12}
                    />
                  )}
                  {(chartView === 'ambos' || chartView === 'saldo') && (
                    <Area
                      yAxisId="saldo"
                      type="monotone"
                      dataKey="saldoAcumulado"
                      name="Saldo Acumulado (R$)"
                      stroke="#f59e0b"
                      strokeWidth={2.2}
                      fill="url(#wfSaldoFill)"
                    />
                  )}
                  {chartView === 'pool' && (
                    <Line
                      yAxisId="pool"
                      type="monotone"
                      dataKey="melhorAcerto"
                      name="Melhor Bilhete"
                      stroke="#fbbf24"
                      strokeWidth={2}
                      dot={{ r: 2, fill: '#fbbf24' }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Tabela Compacta de Auditoria Concurso a Concurso (expansível/filtrável) */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsTableExpanded((prev) => !prev)}
                className="flex items-center gap-2 text-left cursor-pointer group"
              >
                <span className="text-xs sm:text-sm font-black text-white group-hover:text-amber-300 transition">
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
                    placeholder="Buscar concurso #..."
                    className="pl-8 pr-7 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-amber-400 w-40"
                  />
                  {searchContest && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white cursor-pointer"
                      aria-label="Limpar busca"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Filtros rápidos */}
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
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      tableFilter === f.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {isTableExpanded && (
              <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="sticky top-0 z-10 bg-slate-900 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Concurso #</th>
                      <th className="py-2.5 px-2 text-center">Acertos no Pool</th>
                      <th className="py-2.5 px-2 text-center">Melhor Bilhete</th>
                      <th className="py-2.5 px-3 text-right">Custo</th>
                      <th className="py-2.5 px-3 text-right">Retorno</th>
                      <th className="py-2.5 px-3 text-right">Saldo</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {detalhesFiltrados.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500 font-sans">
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
                          : 'Zerado';
                        const statusClass = row.lucrou
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                          : row.premiado
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                          : 'bg-slate-800 text-slate-400 border-slate-700';

                        return (
                          <React.Fragment key={row.concurso}>
                            <tr
                              onClick={() =>
                                setExpandedConcurso(isExpanded ? null : row.concurso)
                              }
                              className={`hover:bg-slate-800/50 transition cursor-pointer ${
                                row.lucrou
                                  ? 'bg-emerald-500/[0.04]'
                                  : row.melhorAcertoBilhete >= 14
                                  ? 'bg-amber-500/10'
                                  : ''
                              }`}
                            >
                              <td className="py-2.5 px-3 font-bold text-white whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5">
                                  {isExpanded ? (
                                    <ChevronUp className="w-3 h-3 text-amber-400" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3 text-slate-500" />
                                  )}
                                  #{row.concurso}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <span
                                  className={`inline-flex items-center justify-center px-2 py-0.5 rounded font-bold ${
                                    row.acertosNoPool >= 14
                                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                                      : row.acertosNoPool === 13
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-slate-800 text-slate-300'
                                  }`}
                                >
                                  {row.acertosNoPool}/15
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-center font-bold">
                                <span
                                  className={
                                    row.melhorAcertoBilhete >= 14
                                      ? 'text-amber-300 font-black'
                                      : row.melhorAcertoBilhete >= 11
                                      ? 'text-emerald-300'
                                      : 'text-slate-400'
                                  }
                                >
                                  {row.melhorAcertoBilhete} pts
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">
                                {formatBRL(row.custoTotal)}
                              </td>
                              <td className="py-2.5 px-3 text-right text-emerald-300 font-bold tabular-nums">
                                {formatBRL(row.retornoTotal)}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-bold tabular-nums ${
                                  row.saldo >= 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {formatBRL(row.saldo, true)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${statusClass}`}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="bg-slate-900/90">
                                <td colSpan={7} className="px-4 py-3 text-[11px] font-sans">
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="space-y-1">
                                      <div className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                                        Pool Gerado com Dados até #{row.concurso - 1} ({row.poolGerado.length}{' '}
                                        dezenas • {row.totalBilhetes} jogos)
                                      </div>
                                      <div className="flex flex-wrap gap-1 font-mono">
                                        {row.poolGerado.map((n) => (
                                          <span
                                            key={n}
                                            className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-200 font-bold text-[10px]"
                                          >
                                            {n.toString().padStart(2, '0')}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px] shrink-0">
                                      <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-300">
                                        11pts: {row.contagemAcertos.p11}
                                      </span>
                                      <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-cyan-300">
                                        12pts: {row.contagemAcertos.p12}
                                      </span>
                                      <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-indigo-300">
                                        13pts: {row.contagemAcertos.p13}
                                      </span>
                                      <span className="px-2 py-1 rounded bg-slate-950 border border-amber-500/40 text-amber-300">
                                        14pts: {row.contagemAcertos.p14}
                                      </span>
                                      <span className="px-2 py-1 rounded bg-slate-950 border border-yellow-400/50 text-yellow-200">
                                        15pts: {row.contagemAcertos.p15}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
