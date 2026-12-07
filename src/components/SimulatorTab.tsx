import React, { useState } from 'react';
import { GameTicket, SimulationResult, LotofacilDraw } from '../types/lotofacil';
import { RECENT_DRAWS, CONCURSO_ATUAL } from '../data/lotofacilData';
import { runSimulation, countMatches, VALOR_APOSTA_LOTOFACIL, FECHAMENTO_PRESETS } from '../services/combinatorics';
import { EspelhoAnalysisTab } from './EspelhoAnalysisTab';
import { CostBenefitCalculator } from './CostBenefitCalculator';
import { AnimatedDrawChecker } from './AnimatedDrawChecker';
import { EfficiencyReportModal } from './EfficiencyReportModal';
import { TotalizadorDeCustos } from './TotalizadorDeCustos';
import { EvolucaoSaldoChart } from './EvolucaoSaldoChart';
import { ModoDuelo } from './ModoDuelo';
import { SimulacaoBacktestD3Component } from './SimulacaoBacktestD3Component';
import { QuickBacktestD3Area } from './QuickBacktestD3Area';
import { MapaCalorProbabilidadeVolante10 } from './MapaCalorProbabilidadeVolante10';
import { AnaliseROISavedGames } from './AnaliseROISavedGames';
import { EstatisticasPerformanceGlobal } from './EstatisticasPerformanceGlobal';
import { exportAuditoriaSimuladorPDF } from '../services/auditoriaPdfGenerator';
import { AnimatedCurrencyValue, AnimatedNumberValue } from './AnimatedCurrencyValue';
import { AnimatedRoiCard } from './AnimatedRoiCard';
import { WalkForwardBacktestPanel } from './WalkForwardBacktestPanel';
import {
  Play,
  ShieldCheck,
  RotateCcw,
  TrendingUp,
  Minus,
  DollarSign,
  Award,
  Layers,
  Sparkles,
  CheckCircle2,
  Calendar,
  Calculator,
  Film,
  FileSpreadsheet,
  BarChart3,
  Download,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Swords,
  Zap,
  FileDown,
} from 'lucide-react';

const formatBRLScorecard = (val: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(val) ? val : 0);

interface SimulatorTabProps {
  tickets: GameTicket[];
  latestDraw?: LotofacilDraw;
  drawsHistory?: LotofacilDraw[];
  onGoToGenerator: () => void;
  onGoToGamesManager?: () => void;
}

export const SimulatorTab: React.FC<SimulatorTabProps> = ({
  tickets,
  latestDraw = CONCURSO_ATUAL,
  drawsHistory = RECENT_DRAWS,
  onGoToGenerator,
  onGoToGamesManager,
}) => {
  const handleGoToGamesManager = () => {
    if (onGoToGamesManager) {
      onGoToGamesManager();
    } else {
      window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'jogos' }));
    }
  };
  const [activeSubTab, setActiveSubTab] = useState<
    | 'quick_backtest'
    | 'walk_forward'
    | 'auditoria_roi'
    | 'mapa_calor_volante_10'
    | 'backtest'
    | 'backtest_d3'
    | 'duelo_algoritmos'
    | 'evolucao_saldo'
    | 'calculadora'
    | 'animacao'
    | 'espelho'
  >('quick_backtest');
  const [isEfficiencyModalOpen, setIsEfficiencyModalOpen] = useState(false);
  const [simulationScope, setSimulationScope] = useState<
    'concurso_3803' | 'concurso_3802' | 'concurso_3801' | 'ultimos_15' | 'monte_carlo_1000'
  >('concurso_3803');
  const [results, setResults] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [pdfExportSuccess, setPdfExportSuccess] = useState<string | null>(null);

  // Generate synthetic random draws according to historical distribution for 1,000 simulation runs
  const generateMonteCarloDraws = (count: number): LotofacilDraw[] => {
    const list: LotofacilDraw[] = [];
    const pool = Array.from({ length: 25 }, (_, i) => i + 1);

    for (let c = 1; c <= count; c++) {
      // Fisher-yates shuffle
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const drawn = shuffled.slice(0, 15).sort((a, b) => a - b);
      list.push({
        concurso: latestDraw.concurso + c,
        data: `Simulação #${c}`,
        dezenas: drawn,
      });
    }
    return list;
  };

  const handleRunSimulation = () => {
    if (tickets.length === 0) return;
    setIsSimulating(true);

    setTimeout(() => {
      let drawsToTest: LotofacilDraw[] = [];
      const draw3803 = RECENT_DRAWS.find((d) => d.concurso === 3803) || latestDraw;
      const draw3802 = RECENT_DRAWS.find((d) => d.concurso === 3802) || latestDraw;
      const draw3801 = RECENT_DRAWS.find((d) => d.concurso === 3801) || latestDraw;

      if (simulationScope === 'concurso_3803') {
        drawsToTest = [draw3803];
      } else if (simulationScope === 'concurso_3802') {
        drawsToTest = [draw3802];
      } else if (simulationScope === 'concurso_3801') {
        drawsToTest = [draw3801];
      } else if (simulationScope === 'ultimos_15') {
        drawsToTest = RECENT_DRAWS.slice(0, 15);
      } else {
        drawsToTest = generateMonteCarloDraws(1000);
      }

      const res = runSimulation(tickets, drawsToTest);
      setResults(res);
      setIsSimulating(false);
    }, 200);
  };

  const handleExportAuditoriaPDF = () => {
    try {
      let apostaMinima = VALOR_APOSTA_LOTOFACIL;
      try {
        const saved = localStorage.getItem('lotosniper_roi_aposta_minima');
        const parsed = saved ? parseFloat(saved) : VALOR_APOSTA_LOTOFACIL;
        if (Number.isFinite(parsed) && parsed > 0) apostaMinima = parsed;
      } catch {}

      const scopeLabels: Record<typeof simulationScope, string> = {
        concurso_3803: 'Simulação Concurso #3803',
        concurso_3802: 'Simulação Concurso #3802',
        concurso_3801: 'Simulação Concurso #3801',
        ultimos_15: 'Simulação Últimos 15 Concursos',
        monte_carlo_1000: 'Monte Carlo (1.000 Sorteios)',
      };

      const fileName = exportAuditoriaSimuladorPDF({
        tickets,
        latestDraw,
        simulationResult: results,
        simulationScopeLabel: scopeLabels[simulationScope],
        apostaMinima,
        auditWindow: 20,
      });

      setPdfExportSuccess(`Relatório PDF "${fileName}" gerado e baixado com sucesso!`);
      setTimeout(() => setPdfExportSuccess(null), 4500);
    } catch (err) {
      console.error('Erro ao exportar PDF de Auditoria & Simulador:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            <span>Simulador de Alta Precisão & Backtesting Monte Carlo</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Validação matemática da sua matriz de bilhetes contra concursos reais da Caixa ou
            testes probabilísticos de Monte Carlo em larga escala.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportAuditoriaPDF}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition cursor-pointer shadow-sm active:scale-95"
            title="Exportar relatório profissional em PDF (branding LotoSniper, grade de resultados, dezenas premiadas e métricas ROI)"
          >
            <FileDown className="w-4 h-4 text-slate-950" />
            <span>Exportar PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setIsEfficiencyModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/40 border border-indigo-500/50 text-indigo-300 font-bold text-xs transition cursor-pointer shadow-sm"
            title="Relatório de Eficiência: ROI histórico de estratégias (18D vs 19D) ao longo dos últimos 200 concursos"
          >
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <span>Relatório de Eficiência (ROI 200)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('duelo_algoritmos')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer shadow-sm ${
              activeSubTab === 'duelo_algoritmos'
                ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white font-black border-rose-400 shadow-rose-500/25'
                : 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/40 text-rose-300'
            }`}
            title="Modo Duelo: Comparar Garantia 14 pts vs Filtro de IA e auditar fechamentos do backup"
          >
            <Swords className="w-4 h-4 text-rose-300" />
            <span>⚔️ Modo Duelo (14 Pts vs IA)</span>
          </button>

          {tickets.length > 0 && (
            <button
              type="button"
              onClick={handleGoToGamesManager}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs transition shadow-md shadow-emerald-500/20 active:scale-95 cursor-pointer whitespace-nowrap"
              title="Ir para Meus Jogos & Conferidor mantendo os jogos gerados"
            >
              <Download className="w-4 h-4 text-slate-950" />
              <span>Gerenciar & Conferir ({tickets.length})</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>
          )}

          {tickets.length > 0 ? (
            <button
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isSimulating ? 'Simulando...' : 'Executar Simulação'}</span>
            </button>
          ) : (
            <button
              onClick={onGoToGenerator}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
            >
              Gerar Jogos no Fechamento Primeiro
            </button>
          )}
        </div>
      </div>

      {/* Topo da Aba Auditoria & Simulador: Estatísticas de Performance Global (ROI Acumulado, Premiados Recentes & Recharts 5 Rodadas) */}
      <EstatisticasPerformanceGlobal
        tickets={tickets}
        latestDraw={latestDraw}
        onExportPDF={handleExportAuditoriaPDF}
        pdfExportSuccess={pdfExportSuccess}
      />

      {/* Subtab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 p-2.5 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <button
            onClick={() => setActiveSubTab('quick_backtest')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'quick_backtest'
                ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-slate-950 shadow-md shadow-emerald-500/25 font-black'
                : 'text-emerald-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>Quick Backtest (5 Sorteios)</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'quick_backtest'
                  ? 'bg-emerald-950 text-emerald-200 border border-emerald-400/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              ÁREA D3
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('walk_forward')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'walk_forward'
                ? 'bg-amber-400 text-slate-950 font-bold'
                : 'text-amber-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Validação Real (Walk-Forward 100 Concursos)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('auditoria_roi')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'auditoria_roi'
                ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25 font-black'
                : 'text-emerald-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Auditoria de Lucro Líquido & ROI</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'auditoria_roi'
                  ? 'bg-emerald-950 text-emerald-200 border border-emerald-400/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              ROI REAL
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('mapa_calor_volante_10')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer font-bold ${
              activeSubTab === 'mapa_calor_volante_10'
                ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/25 font-black'
                : 'text-amber-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 fill-current" />
            <span>Mapa de Calor 10 Concursos</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'mapa_calor_volante_10'
                  ? 'bg-amber-950 text-amber-200 border border-amber-400/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              VOLANTE 5×5
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('backtest')}

            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'backtest'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Simulador & Backtest Principal</span>
          </button>

          <button
            onClick={() => setActiveSubTab('backtest_d3')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'backtest_d3'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-md shadow-amber-500/25 font-black'
                : 'text-amber-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Simulação de Backtest (D3.js)</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'backtest_d3'
                  ? 'bg-amber-950 text-amber-200 border border-amber-400/40'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              10 A 100 CONC
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('duelo_algoritmos')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'duelo_algoritmos'
                ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md shadow-rose-500/25 font-black'
                : 'text-rose-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Swords className="w-4 h-4" />
            <span>Modo Duelo (Comparativo)</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'duelo_algoritmos'
                  ? 'bg-rose-950 text-rose-200 border border-rose-400/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              ACERTOS • BARRAS
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('evolucao_saldo')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'evolucao_saldo'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md shadow-emerald-500/25 font-black'
                : 'text-emerald-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Evolução do Saldo</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'evolucao_saldo'
                  ? 'bg-emerald-950 text-emerald-200 border border-emerald-400/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              50 CONCURSOS
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('calculadora')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'calculadora'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Calculadora Custo-Benefício (15 a 21)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('animacao')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'animacao'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-bold'
                : 'text-amber-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Sorteio Animado Bola a Bola</span>
          </button>

          <button
            onClick={() => setActiveSubTab('espelho')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition cursor-pointer ${
              activeSubTab === 'espelho'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25 font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <RotateCcw className="w-4 h-4 text-purple-400" />
            <span>Análise do Espelho</span>
            <span
              className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                activeSubTab === 'espelho'
                  ? 'bg-purple-950 text-purple-200 border border-purple-400/30'
                  : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
              }`}
            >
              10 NÃO ESCOLHIDAS
            </span>
          </button>
        </div>

        {tickets.length > 0 && (
          <div className="text-xs text-slate-400 font-mono px-2">
            Base: <strong className="text-white">{tickets.length}</strong> bilhetes salvos
          </div>
        )}
      </div>

      {/* Modal de Relatório de Eficiência */}
      <EfficiencyReportModal
        isOpen={isEfficiencyModalOpen}
        onClose={() => setIsEfficiencyModalOpen(false)}
      />

      {/* Render Subtab Views */}
      {activeSubTab === 'quick_backtest' ? (
        <div className="space-y-6">
          <AnaliseROISavedGames
            tickets={tickets}
            latestDraw={latestDraw}
          />
          <QuickBacktestD3Area
            tickets={tickets}
            latestDraw={latestDraw}
            onGoToGenerator={onGoToGenerator}
            onGoToGamesManager={handleGoToGamesManager}
          />
        </div>
      ) : activeSubTab === 'walk_forward' ? (
        <WalkForwardBacktestPanel latestDraw={latestDraw} drawsHistory={drawsHistory} />
      ) : activeSubTab === 'auditoria_roi' ? (
        <AnaliseROISavedGames
          tickets={tickets}
          latestDraw={latestDraw}
        />
      ) : activeSubTab === 'mapa_calor_volante_10' ? (
        <MapaCalorProbabilidadeVolante10 latestDraw={latestDraw} />
      ) : activeSubTab === 'backtest_d3' ? (

        <SimulacaoBacktestD3Component
          currentTickets={tickets}
          latestDraw={latestDraw}
        />
      ) : activeSubTab === 'duelo_algoritmos' ? (
        <ModoDuelo
          latestDraw={latestDraw}
          userSavedTickets={tickets}
          onApplyStrategy={(winningPool: number[]) => {
            onGoToGenerator();
          }}
        />
      ) : activeSubTab === 'evolucao_saldo' ? (
        <EvolucaoSaldoChart tickets={tickets} latestDraw={latestDraw} />
      ) : activeSubTab === 'calculadora' ? (
        <CostBenefitCalculator />
      ) : activeSubTab === 'animacao' ? (
        tickets.length > 0 ? (
          <AnimatedDrawChecker
            tickets={tickets}
            targetDraw={latestDraw}
          />
        ) : (
          <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-12 text-center space-y-4">
            <Sparkles className="w-12 h-12 text-amber-500/60 mx-auto" />
            <h3 className="text-lg font-bold text-white">Nenhum bilhete carregado para conferência animada</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Gere uma matriz na aba <strong>Fechamento & Desdobramentos</strong> para acompanhar a revelação bola a bola dos seus bilhetes.
            </p>
            <button
              onClick={onGoToGenerator}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
            >
              Ir para o Gerador de Fechamentos
            </button>
          </div>
        )
      ) : activeSubTab === 'espelho' ? (
        <EspelhoAnalysisTab
          tickets={tickets}
          latestDraw={latestDraw}
          onGoToGenerator={onGoToGenerator}
        />
      ) : tickets.length === 0 ? (
        <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-12 text-center space-y-4">
          <Layers className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">Nenhum bilhete carregado para simulação</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Acesse a aba <strong>Fechamento & Desdobramentos</strong> para gerar uma matriz de
            18 dezenas (24 jogos) ou use a <strong>IA Preditora</strong> para gerar apostas
            calibradas.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onGoToGenerator}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
            >
              Ir para o Gerador de Fechamentos
            </button>
            <button
              onClick={handleGoToGamesManager}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 font-bold text-xs transition cursor-pointer shadow-sm"
              title="Acessar Meus Jogos & Conferidor"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Gerenciar & Conferir</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Totalizador de Custos dos Jogos Gerados com Botão de Atalho 'Gerenciar & Conferir' */}
          <TotalizadorDeCustos
            preset={FECHAMENTO_PRESETS['18_14_15']}
            targetCount={tickets[0]?.dezenas?.length || 18}
            totalJogos={tickets.length}
            isGenerated={true}
            title="Totalizador de Custos dos Jogos Gerados"
            subtitle={`Investimento total calculado: ${tickets.length} jogos × ${formatBRLScorecard(VALOR_APOSTA_LOTOFACIL)} = ${formatBRLScorecard(
              tickets.length * VALOR_APOSTA_LOTOFACIL
            )}`}
            shortcutButtonLabel="Gerenciar & Conferir"
            onGoToGamesManager={handleGoToGamesManager}
          />

          {/* Quick Backtest Automático (Últimos 5 Concursos • D3.js Area Chart) */}
          <QuickBacktestD3Area
            tickets={tickets}
            latestDraw={latestDraw}
            onGoToGenerator={onGoToGenerator}
            onGoToGamesManager={handleGoToGamesManager}
          />

          {/* Simulation Scope Selector */}
          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold">Cenário de Teste:</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSimulationScope('concurso_3803')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    simulationScope === 'concurso_3803'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Concurso #3803 (13/10)
                </button>
                <button
                  onClick={() => setSimulationScope('concurso_3802')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    simulationScope === 'concurso_3802'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Concurso #3802 (11/10)
                </button>
                <button
                  onClick={() => setSimulationScope('concurso_3801')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    simulationScope === 'concurso_3801'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Concurso #3801 (09/10)
                </button>
                <button
                  onClick={() => setSimulationScope('ultimos_15')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    simulationScope === 'ultimos_15'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Últimos 15 Concursos
                </button>
                <button
                  onClick={() => setSimulationScope('monte_carlo_1000')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    simulationScope === 'monte_carlo_1000'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Monte Carlo (1.000 Sorteios)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-slate-400 font-mono">
                Bilhetes Prontos: <strong className="text-white">{tickets.length}</strong> (Custo oficial:{' '}
                <span className="text-emerald-400 font-bold">R$ {(tickets.length * VALOR_APOSTA_LOTOFACIL).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>)
              </div>
              <button
                type="button"
                onClick={handleGoToGamesManager}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-xs transition cursor-pointer shadow-sm active:scale-95"
                title="Acessar Meus Jogos & Conferidor"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Gerenciar & Conferir</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* Results Display */}
          {results && (() => {
            const roiPercentual =
              results.custoTotal > 0 ? (results.saldoLiquido / results.custoTotal) * 100 : 0;
            const isLucroPositivo = results.saldoLiquido > 0.005;
            const isLucroNeutro = Math.abs(results.saldoLiquido) <= 0.005;
            const simRefreshKey = `${simulationScope}-${tickets.length}-${results.custoTotal.toFixed(2)}-${results.premioTotal.toFixed(2)}`;

            return (
            <div className="space-y-6">
              {/* Grid Responsivo de Auditoria Financeira: Custo Total, Retorno Bruto, Lucro Líquido e ROI */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
                {/* Card 1: Custo Total */}
                <AnimatedRoiCard
                  refreshKey={simRefreshKey}
                  delay={0}
                  className="bg-slate-900 rounded-2xl border border-slate-800 p-4 flex flex-col justify-between gap-2.5 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-400">Custo Total</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold ${
                        results.custoTotal > 0 ? 'text-rose-400' : 'text-slate-400'
                      }`}
                    >
                      {results.custoTotal > 0 ? (
                        <ArrowDownRight className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : (
                        <Minus className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <span>Investido</span>
                    </span>
                  </div>
                  <strong className="text-white font-mono tabular-nums text-xl sm:text-2xl font-black tracking-tight">
                    <AnimatedCurrencyValue value={results.custoTotal} />
                  </strong>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span>{tickets.length} bilhete(s)</span>
                    <span className="text-slate-300">Base simulação</span>
                  </div>
                </AnimatedRoiCard>

                {/* Card 2: Retorno Bruto */}
                <AnimatedRoiCard
                  refreshKey={simRefreshKey}
                  delay={0.06}
                  className="bg-slate-900 rounded-2xl border border-emerald-500/25 p-4 flex flex-col justify-between gap-2.5 shadow-lg"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-400">Retorno Bruto (Prêmios)</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold ${
                        results.premioTotal > 0 ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {results.premioTotal > 0 ? (
                        <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Minus className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <span>Premiação</span>
                    </span>
                  </div>
                  <strong
                    className={`font-mono tabular-nums text-xl sm:text-2xl font-black tracking-tight ${
                      results.premioTotal > 0 ? 'text-emerald-400' : 'text-slate-200'
                    }`}
                  >
                    <AnimatedCurrencyValue value={results.premioTotal} />
                  </strong>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span>{results.acertos14}× 14pts</span>
                    <span className="text-emerald-400 font-semibold">
                      {results.acertos13 + results.acertos12 + results.acertos11} outros prêmios
                    </span>
                  </div>
                </AnimatedRoiCard>

                {/* Card 3: Lucro Líquido */}
                <AnimatedRoiCard
                  refreshKey={simRefreshKey}
                  delay={0.12}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 shadow-lg ${
                    isLucroPositivo
                      ? 'bg-emerald-950/35 border-emerald-500/50'
                      : isLucroNeutro
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-rose-950/30 border-rose-500/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">Lucro Líquido</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold ${
                        isLucroPositivo ? 'text-emerald-400' : isLucroNeutro ? 'text-amber-400' : 'text-rose-400'
                      }`}
                    >
                      {isLucroPositivo ? (
                        <>
                          <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Lucro</span>
                        </>
                      ) : isLucroNeutro ? (
                        <>
                          <Minus className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Neutro</span>
                        </>
                      ) : (
                        <>
                          <ArrowDownRight className="w-4 h-4 text-rose-400 shrink-0" />
                          <span>Déficit</span>
                        </>
                      )}
                    </span>
                  </div>
                  <strong
                    className={`font-mono tabular-nums text-xl sm:text-2xl font-black tracking-tight ${
                      isLucroPositivo ? 'text-emerald-300' : isLucroNeutro ? 'text-slate-200' : 'text-rose-400'
                    }`}
                  >
                    <AnimatedCurrencyValue value={results.saldoLiquido} signed />
                  </strong>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span>Prêmios − Custo</span>
                    <span className={isLucroPositivo ? 'text-emerald-400 font-bold' : isLucroNeutro ? 'text-slate-300' : 'text-rose-400 font-bold'}>
                      {isLucroPositivo ? 'Superávit' : isLucroNeutro ? 'Equilíbrio' : 'Negativo'}
                    </span>
                  </div>
                </AnimatedRoiCard>

                {/* Card 4: ROI (%) */}
                <AnimatedRoiCard
                  refreshKey={simRefreshKey}
                  delay={0.18}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 shadow-lg ${
                    isLucroPositivo
                      ? 'bg-emerald-950/25 border-emerald-500/45'
                      : isLucroNeutro
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-rose-950/20 border-rose-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">ROI (Retorno)</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold ${
                        isLucroPositivo ? 'text-emerald-400' : isLucroNeutro ? 'text-amber-400' : 'text-rose-400'
                      }`}
                    >
                      {isLucroPositivo ? (
                        <>
                          <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Alta</span>
                        </>
                      ) : isLucroNeutro ? (
                        <>
                          <Minus className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Estável</span>
                        </>
                      ) : (
                        <>
                          <ArrowDownRight className="w-4 h-4 text-rose-400 shrink-0" />
                          <span>Queda</span>
                        </>
                      )}
                    </span>
                  </div>
                  <strong
                    className={`font-mono tabular-nums text-xl sm:text-2xl font-black tracking-tight ${
                      isLucroPositivo ? 'text-emerald-300' : isLucroNeutro ? 'text-slate-200' : 'text-rose-400'
                    }`}
                  >
                    <AnimatedNumberValue value={roiPercentual} decimals={1} signed suffix="%" />
                  </strong>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums pt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span>Multiplicador</span>
                    <span className="text-slate-200 font-bold">
                      <AnimatedNumberValue
                        value={results.custoTotal > 0 ? results.premioTotal / results.custoTotal : 0}
                        decimals={2}
                        suffix="x"
                      />
                    </span>
                  </div>
                </AnimatedRoiCard>
              </div>

              {/* Resumo de Faixas de Acertos */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">14 Pontos (R$ 1.505)</span>
                  <strong className="text-amber-400 font-mono tabular-nums text-sm font-bold">
                    {results.acertos14} acertos
                  </strong>
                </div>

                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">13 Pontos (R$ 35)</span>
                  <strong className="text-teal-400 font-mono tabular-nums text-sm font-bold">
                    {results.acertos13} acertos
                  </strong>
                </div>

                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">11 e 12 Pontos</span>
                  <strong className="text-slate-300 font-mono tabular-nums text-sm font-bold">
                    {results.acertos11 + results.acertos12} acertos
                  </strong>
                </div>
              </div>

              {/* Single Contest Specific Detailed Hits Breakdown */}
              {simulationScope.startsWith('concurso_') && (() => {
                const concursoNum = simulationScope === 'concurso_3803' ? 3803 : simulationScope === 'concurso_3802' ? 3802 : 3801;
                const targetTestDraw = RECENT_DRAWS.find(d => d.concurso === concursoNum) || latestDraw;

                return (
                  <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-3">
                    <h3 className="text-base font-bold text-white flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-800 gap-1">
                      <span>Resultado do Conferidor no Concurso #{targetTestDraw.concurso} ({targetTestDraw.data})</span>
                      <span className="text-xs font-mono text-emerald-400">
                        Dezenas Sorteadas: {targetTestDraw.dezenas.map(n => n.toString().padStart(2, '0')).join(', ')}
                      </span>
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-1">
                      {tickets.map((t) => {
                        const matches = countMatches(t.dezenas, targetTestDraw.dezenas);
                        const isAwarded = matches >= 11;

                      return (
                        <div
                          key={t.id}
                          className={`p-3 rounded-xl border transition ${
                            matches >= 14
                              ? 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-400/40'
                              : matches >= 13
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : isAwarded
                              ? 'bg-slate-950/80 border-slate-800'
                              : 'bg-slate-950/40 border-slate-850 opacity-70'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-2">
                            <span className="font-mono font-bold text-white">
                              Bilhete #{t.index.toString().padStart(2, '0')}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-mono font-black text-xs ${
                                matches >= 14
                                  ? 'bg-amber-400 text-slate-950'
                                  : matches >= 11
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {matches} ACERTOS {matches >= 11 ? '★ PREMIADO' : ''}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {t.dezenas.map((num) => {
                              const wasDrawn = targetTestDraw.dezenas.includes(num);
                              return (
                                <span
                                  key={num}
                                  className={`inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded text-xs font-mono font-bold ${
                                    wasDrawn
                                      ? 'bg-emerald-500 text-slate-950 font-black'
                                      : 'bg-slate-800 text-slate-500'
                                  }`}
                                >
                                  {num.toString().padStart(2, '0')}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
            </div>
            );
          })()}

          {/* Componente Visual 'Evolução do Saldo' Recharts (Últimos 50 Concursos) */}
          <EvolucaoSaldoChart tickets={tickets} latestDraw={latestDraw} />
        </div>
      )}
    </div>
  );
};
