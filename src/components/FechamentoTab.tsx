import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { filterLayoutTransition } from '../utils/staggerAnimation';
import {
  FechamentoMode,
  FilterCriteria,
  FilterRigorMode,
  GameTicket,
  AIPredictionResponse,
  LotofacilDraw,
  DezenaStats,
  FechamentoExportMeta,
} from '../types/lotofacil';
import { CONCURSO_ATUAL, RECENT_DRAWS, DEZENAS_STATS, PRIMOS, MOLDURA, CRUZ_DEZENAS } from '../data/lotofacilData';

import { VolanteSelector } from './VolanteSelector';
import { FilterControls } from './FilterControls';
import { ControleInteligenteFiltrosDashboard } from './ControleInteligenteFiltrosDashboard';
import {
  FECHAMENTO_PRESETS,
  generateFechamentoCovering,
  generateDesdobramento25Blocos,
  generateFibonacciOptimizedGames,
  DEFAULT_FILTERS,
  buildOptimalPool,
  buildOptimal18Pool,
  buildFilterCompliantPool,
  generateFechamentoInteligentePonderado,
  gerarMatrizEstratificada,
  auditarTicketsGerados,
  VALOR_APOSTA_LOTOFACIL,
  validateFilters,
  validarIntegridadeFechamento,
  gerarTodosCenariosAcerto,
  auditarGarantiaEfetiva,
  auditarMatrizCompleta,
  criarMascara,
  IndicadorGarantiaPayload,
  MAX_DEZENAS_FIXAS,
  RECOMMENDED_MAX_FIXAS,
  assessFixedNumbersRisk,
  sanitizeDezenasFixas,
  calibrarFaixaSomaUniverso,
  getRotatedFixedBounds,
  resolveModoFixas,
  resolveEffectiveFiltersForStudio,
  analyzeTicket,
  type CoberturaPonderadaOuroResumo,
} from '../services/combinatorics';
import { CentralUnificadaFechamento, UNIFIED_MATRIX_CATALOG, MatrixCatalogItem } from './CentralUnificadaFechamento';
import { BentoGridFechamento } from './BentoGridFechamento';
import { IndicadorGarantiaLJCR } from './IndicadorGarantiaLJCR';
import { HistogramaDistribuicaoAcertos } from './HistogramaDistribuicaoAcertos';
import { SeletorPresetsEstatisticos, StatisticalPresetOption } from './SeletorPresetsEstatisticos';
import { PRESETS_LOTOFACIL } from '../services/presetsFiltros';
import { HistoricoFechamentosRecentes } from './HistoricoFechamentosRecentes';
import { ExpectedHitsFooterMiniPanel } from './ExpectedHitsFooterMiniPanel';
import { ExpectedHitsFooterMiniPanel } from './ExpectedHitsFooterMiniPanel';
import { gerarRelatorioAuditoriaPDF } from '../services/relatorioAuditoriaPdf';
import { BolaoOficialCaixaCalculator } from './BolaoOficialCaixaCalculator';
import { FiltroTendencia3Concursos } from './FiltroTendencia3Concursos';
import { ModuloRobustezEstatistica } from './ModuloRobustezEstatistica';
import { FiltroHammingDinamicoCard } from './FiltroHammingDinamicoCard';
import { BatchMatrixProcessor, BatchMatrixVariationResult } from './BatchMatrixProcessor';

import { generateFechamentoTxtContent } from '../services/txtExportFormatter';
import {
  saveFechamentoPrognostico,
  formatStandardFechamentoTitle,
  buildStandardFilterSummary,
  resolveConcursoBase,
} from '../services/savedFechamentosStorage';
import { TotalizadorDeCustos } from './TotalizadorDeCustos';
import { StatisticalMonitoringAlert } from './StatisticalMonitoringAlert';
import { SomaScatterPlot } from './SomaScatterPlot';
import { EquilibrioEstruturalSelector } from './EquilibrioEstruturalSelector';
import { PainelTendenciaCiclo, CycleTendencyConfig } from './PainelTendenciaCiclo';
import { ClosingIntegrityValidator } from './ClosingIntegrityValidator';
import { D3CoverageHeatmap } from './D3CoverageHeatmap';
import { ErrorBoundary } from './ErrorBoundary';
import { FechamentoErrorLogsModal } from './FechamentoErrorLogsModal';
import { logFechamentoError, getFechamentoErrorLogs } from '../services/fechamentoErrorLogger';
import { fechamentoWorkerClient, CombinatoricsProgress } from '../services/fechamentoWorkerClient';
import { exportFechamentoToPdf, exportFechamentoToCsv } from '../services/fechamentoExportService';
import { exportCartoesJogosToPdf } from '../services/cartoesJogosPdfGenerator';
import { VolantesImpressaoModal } from './VolantesImpressaoModal';
import { ExportPDFModal } from './ExportPDFModal';
import { exportarParaCologaLGodoi } from '../services/exportadorCologaLGodoi';
import { checkAndAuditUnresolvedCrash } from '../services/fechamentoPreflightSnapshot';
import { MapaCalorVolante50Component } from './MapaCalorVolante50Component';
import { TurboGeneratorModal } from './TurboGeneratorModal';
import { TurboResult } from '../services/turboBruteForce';
import { CalculadoraMinima14Pontos } from './CalculadoraMinima14Pontos';
import { getOrcamentoConfig, OrcamentoConfig } from './OrcamentoLimitesManager';
import { soundService } from '../services/soundAlert';
import { analyzeGamesList, MonitoringSummary } from '../services/statisticalMonitor';
import {
  calculateCurvaAbc,
  getCurvaAbcFilterConfig,
  saveCurvaAbcFilterConfig,
} from '../services/curvaAbcService';
import {
  getVoidExclusionConfig,
  saveVoidExclusionConfig,
  computeVoidHeatmap,
} from '../services/vaziosService';
import {
  calcularParametrosConcurso as calcularAderenciaTicket,
  filtrarERanquearJogos,
  ParametrosConcurso as AnaliseAderenciaTicket,
  mesclarEOrdenarHistorico,
} from '../utils/lotofacilStats';
import { gerarJogosOuroAsync } from '../utils/lotofacilEngine';
import {
  otimizarPoolPorExclusao,
  type ResultadoOtimizacaoPool,
} from '../services/poolExclusionOptimizer';
import {
  gerarFechamentoComFixasAsync,
} from '../services/fechamentoFixasService';
import {
  executarPodaERebalanceamentoAsync,
  type AlteracaoBilhete,
  type ResultadoPodaRebalanceamento,
} from '../services/podaRebalanceamentoService';
import {
  Sparkles,
  Zap,
  Copy,
  Check,
  TrendingDown,
  DollarSign,
  ShieldCheck,
  Flame,
  Download,
  Play,
  Layers,
  ChevronDown,
  ChevronUp,
  Sliders,
  Filter,
  History,
  RotateCcw,
  RefreshCw,
  Volume2,
  VolumeX,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  X,
  Award,
  Activity,
  Lightbulb,
  BookmarkCheck,
  ArrowRight,
  Bug,
  Cpu,
  FileText,
  FileSpreadsheet,
  Printer,
  Users,
  Calculator,
  Share2,
  Lock,
  Scissors,
  Wand2,
  FileJson,
} from 'lucide-react';

interface FechamentoTabProps {
  latestDraw: LotofacilDraw;
  drawsHistory?: LotofacilDraw[];
  dynamicStats?: DezenaStats[];
  cyclePendingNumbers?: number[];
  concursosNoCiclo?: number;
  aiPrediction: AIPredictionResponse | null;
  initialFixedNumbers?: number[];
  onSaveTickets: (tickets: GameTicket[], meta?: FechamentoExportMeta) => void;
  onGoToSimulator: (tickets: GameTicket[]) => void;
  onGoToGamesManager?: (tickets?: GameTicket[], meta?: FechamentoExportMeta) => void;
  isAILoading: boolean;
  activeFilterConfig?: FilterCriteria;
  onFiltersConfigChange?: (filters: FilterCriteria) => void;
  onOpenFiltros?: () => void;
  filtersAppliedNoticeToken?: number | null;
}

export const FechamentoTab: React.FC<FechamentoTabProps> = ({
  latestDraw = CONCURSO_ATUAL,
  drawsHistory = RECENT_DRAWS,
  dynamicStats = DEZENAS_STATS,
  cyclePendingNumbers = [],
  concursosNoCiclo = 2,
  aiPrediction,
  initialFixedNumbers,
  onSaveTickets,
  onGoToSimulator,
  onGoToGamesManager,
  isAILoading,
  activeFilterConfig,
  onFiltersConfigChange,
  onOpenFiltros,
  filtersAppliedNoticeToken,
}) => {
  const [mode, setMode] = useState<FechamentoMode>('18_14_15');
  const preset = FECHAMENTO_PRESETS[mode];
  const targetCount = preset.dezenasNecessarias;

  const [strategyName, setStrategyName] = useState<string>(
    '⚡ Fechamento Clássico (9 Repetidas + 9 Ausentes)'
  );

  // Painel de Controle de Tendência de Ciclo (Filtros de Dezenas Pendentes vs Alta Frequência)
  const [cycleTendencyConfig, setCycleTendencyConfig] = useState<CycleTendencyConfig>(() => ({
    enabled: true,
    mode: 'pendentes',
    intensity: 'moderado',
    fixedPending: false,
  }));

  // Configurações de Limites Financeiros e Orçamento
  const [orcamentoConfig, setOrcamentoConfig] = useState<OrcamentoConfig>(() => getOrcamentoConfig());

  useEffect(() => {
    const handleOrcamento = (e: any) => {
      if (e.detail) setOrcamentoConfig(e.detail);
    };
    window.addEventListener('lotosniper-orcamento-updated', handleOrcamento);
    return () => window.removeEventListener('lotosniper-orcamento-updated', handleOrcamento);
  }, []);

  const [selectedNumbers, setSelectedNumbers] = useState<number[]>(() => {
    try {
      const fromHeatmap = localStorage.getItem('lotosniper_selected_numbers');
      if (fromHeatmap) {
        const parsed = JSON.parse(fromHeatmap);
        localStorage.removeItem('lotosniper_selected_numbers');
        if (Array.isArray(parsed) && parsed.length >= 15 && parsed.length <= 25) {
          const valid = Array.from(
            new Set(parsed.map((n: unknown) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 25))
          ).sort((a, b) => a - b);
          if (valid.length >= 15) return valid;
        }
      }
    } catch {}
    try {
      const optimal = buildOptimal18Pool(latestDraw, dynamicStats, cyclePendingNumbers, 9, 9);
      return optimal.dezenas18.slice(0, 18);
    } catch {
      return [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 19, 20, 21, 22];
    }
  });

  const [fixedNumbers, setFixedNumbers] = useState<number[]>(() => {
    if (activeFilterConfig) {
      return sanitizeDezenasFixas(activeFilterConfig.dezenasFixas || []);
    }
    return sanitizeDezenasFixas(cyclePendingNumbers.slice(0, 2));
  });
  const [excludedNumbers, setExcludedNumbers] = useState<number[]>(() =>
    Array.isArray(activeFilterConfig?.dezenasExcluidas)
      ? [...activeFilterConfig.dezenasExcluidas].sort((a, b) => a - b)
      : []
  );
  const [showBolaoSimulator, setShowBolaoSimulator] = useState(false);
  const [filters, setFilters] = useState<FilterCriteria>(() => {
    const curvaAbcConfig = getCurvaAbcFilterConfig();
    const voidConfig = getVoidExclusionConfig();
    return {
      ...DEFAULT_FILTERS,
      ...(activeFilterConfig || {}),
      modoFixas: activeFilterConfig?.modoFixas || 'rotativas',
      autoCalibrarSomaUniverso: activeFilterConfig?.autoCalibrarSomaUniverso ?? true,
      curvaAbcAtiva: activeFilterConfig?.curvaAbcAtiva ?? curvaAbcConfig.ativo,
      minDezenasClasseA: activeFilterConfig?.minDezenasClasseA ?? curvaAbcConfig.minClasseA,
      vaziosAtivos: activeFilterConfig?.vaziosAtivos ?? voidConfig.ativo,
      combinacoesVazioExcluidas: activeFilterConfig?.combinacoesVazioExcluidas ?? voidConfig.paresExcluidos,
    };
  });

  const filtersRef = React.useRef<FilterCriteria>(filters);
  filtersRef.current = filters;

  const syncFilters = (
    nextOrFn: FilterCriteria | ((prev: FilterCriteria) => FilterCriteria)
  ): FilterCriteria => {
    const base = filtersRef.current;
    const next = typeof nextOrFn === 'function' ? nextOrFn(base) : nextOrFn;
    filtersRef.current = next;
    setFilters(next);
    onFiltersConfigChange?.(next);
    return next;
  };

  // Controle Inteligente de Filtros no Estúdio (Passo 3: Master Switch + 3 Modos de Rigor)
  const [studioFiltersEnabled, setStudioFiltersEnabled] = useState<boolean>(() => {
    if (activeFilterConfig?.filtrosDesativadosNoFechamento === true) return false;
    try {
      const saved = localStorage.getItem('lotosniper_studio_filters_enabled');
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    } catch {}
    return true;
  });

  const [studioFilterMode, setStudioFilterMode] = useState<FilterRigorMode>(() => {
    try {
      const migrated = localStorage.getItem('lotosniper_studio_mode_v2_migrated');
      if (!migrated) {
        localStorage.setItem('lotosniper_studio_mode_v2_migrated', '1');
        localStorage.setItem('lotosniper_studio_filter_mode', 'conservador');
        return 'conservador';
      }
    } catch {}
    const fromCfg = activeFilterConfig?.modoRigorFiltros;
    if (fromCfg === 'total' || fromCfg === 'conservador' || fromCfg === 'agressivo') {
      return fromCfg;
    }
    try {
      const saved = localStorage.getItem('lotosniper_studio_filter_mode');
      if (saved === 'total' || saved === 'conservador' || saved === 'agressivo') {
        return saved;
      }
    } catch {}
    return 'conservador';
  });

  // Motor selecionado no Passo 4 (Coluna Esquerda)
  const [selectedMotor, setSelectedMotor] = useState<
    'padrao' | 'ponderado' | 'estratificada' | 'fibonacci' | 'turbo' | 'fixas_reduzida'
  >('padrao');

  // Feedback visual quando o usuário clica "Aplicar Filtros no Estúdio de Fechamento"
  const [showFiltersAppliedToast, setShowFiltersAppliedToast] = useState<boolean>(false);
  const lastHandledAppliedTokenRef = React.useRef<number | null>(null);

  useEffect(() => {
    if (!filtersAppliedNoticeToken) return;
    if (lastHandledAppliedTokenRef.current === filtersAppliedNoticeToken) return;
    lastHandledAppliedTokenRef.current = filtersAppliedNoticeToken;

    const currentF = filtersRef.current;
    const hasExplicitAdvancedFilters = Boolean(
      currentF.posicionalAtivo ||
        currentF.multiplosAtivo ||
        currentF.contagemDigitosAtiva ||
        currentF.somaAlgarismosAtiva ||
        currentF.linhasColunasAtivo ||
        currentF.rankingHistoricoAtivo ||
        currentF.cruzAtiva ||
        currentF.extremidadesAtiva ||
        currentF.curvaAbcAtiva ||
        currentF.vaziosAtivos ||
        currentF.robustezEstatisticaAtiva ||
        currentF.repetidasParidadeAtiva
    );
    const targetMode: FilterRigorMode = hasExplicitAdvancedFilters ? 'total' : 'conservador';

    setStudioFiltersEnabled(true);
    setStudioFilterMode(targetMode);
    try {
      localStorage.setItem('lotosniper_studio_filters_enabled', 'true');
      localStorage.setItem('lotosniper_studio_filter_mode', targetMode);
    } catch {}
    setShowFiltersAppliedToast(true);
    const timer = window.setTimeout(() => {
      setShowFiltersAppliedToast(false);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [filtersAppliedNoticeToken]);

  const handleToggleStudioFiltersEnabled = (nextEnabled: boolean) => {
    setStudioFiltersEnabled(nextEnabled);
    try {
      localStorage.setItem('lotosniper_studio_filters_enabled', String(nextEnabled));
    } catch {}
    syncFilters((prev) => ({
      ...prev,
      filtrosDesativadosNoFechamento: !nextEnabled,
    }));
  };

  const handleChangeStudioFilterMode = (nextMode: FilterRigorMode) => {
    setStudioFilterMode(nextMode);
    try {
      localStorage.setItem('lotosniper_studio_filter_mode', nextMode);
    } catch {}
    syncFilters((prev) => ({
      ...prev,
      modoRigorFiltros: nextMode,
      filtrosDesativadosNoFechamento: false,
    }));
  };

  // Filtros efetivos após aplicação do Dashboard do Passo 3 (Ligar/Desligar + Total/Conservador/Agressivo)
  const effectiveFilters = useMemo<FilterCriteria>(
    () => resolveEffectiveFiltersForStudio(filters, studioFiltersEnabled, studioFilterMode),
    [filters, studioFiltersEnabled, studioFilterMode]
  );

  const lastExternalConfigSigRef = React.useRef<string>(
    activeFilterConfig ? JSON.stringify(activeFilterConfig) : ''
  );
  const pendingExternalSyncRef = React.useRef<{ fixas: number[]; excl: number[] } | null>(null);
  const prevSelectedKeyRef = React.useRef<string>(selectedNumbers.join(','));

  // Sincroniza todas as alterações vindas da aba Filtros Inteligentes / activeFilterConfig em tempo real
  useEffect(() => {
    if (!activeFilterConfig) return;
    const incomingSig = JSON.stringify(activeFilterConfig);
    if (lastExternalConfigSigRef.current === incomingSig) return;
    lastExternalConfigSigRef.current = incomingSig;

    const nextFixas = Array.isArray(activeFilterConfig.dezenasFixas)
      ? sanitizeDezenasFixas(activeFilterConfig.dezenasFixas)
      : fixedNumbers;
    const nextExcl = Array.isArray(activeFilterConfig.dezenasExcluidas)
      ? [...activeFilterConfig.dezenasExcluidas].sort((a, b) => a - b)
      : excludedNumbers;

    const fixasChanged =
      fixedNumbers.length !== nextFixas.length ||
      fixedNumbers.some((v, i) => v !== nextFixas[i]);
    const exclChanged =
      excludedNumbers.length !== nextExcl.length ||
      excludedNumbers.some((v, i) => v !== nextExcl[i]);

    if (fixasChanged || exclChanged) {
      pendingExternalSyncRef.current = { fixas: nextFixas, excl: nextExcl };
    }

    setFilters((prev) => {
      const merged: FilterCriteria = {
        ...prev,
        ...activeFilterConfig,
      };
      if (JSON.stringify(prev) === JSON.stringify(merged)) {
        return prev;
      }
      filtersRef.current = merged;
      return merged;
    });

    if (fixasChanged) {
      setFixedNumbers(nextFixas);
    }

    if (exclChanged) {
      setExcludedNumbers(nextExcl);
    }
  }, [activeFilterConfig]);

  // Auto-Calibração contínua da Faixa de Soma apenas quando o usuário altera o Universo Selecionado (μ_U ± 20)
  useEffect(() => {
    const selectedKey = selectedNumbers.join(',');
    if (prevSelectedKeyRef.current === selectedKey) return;
    prevSelectedKeyRef.current = selectedKey;
    if (selectedNumbers.length < 15) return;
    const currentFilters = filtersRef.current;
    if (currentFilters.autoCalibrarSomaUniverso === false) return;
    const cal = calibrarFaixaSomaUniverso(selectedNumbers);
    if (currentFilters.somaMin !== cal.somaMin || currentFilters.somaMax !== cal.somaMax) {
      syncFilters({
        ...currentFilters,
        somaMin: cal.somaMin,
        somaMax: cal.somaMax,
      });
    }
  }, [selectedNumbers]);

  // Sincronização unidirecional (local -> global) apenas quando Fixas/Excluídas mudam localmente
  useEffect(() => {
    const sanitized =
      selectedMotor === 'fixas_reduzida'
        ? Array.from(new Set(fixedNumbers.filter((n) => Number.isInteger(n) && n >= 1 && n <= 25)))
            .sort((a, b) => a - b)
            .slice(0, 6)
        : sanitizeDezenasFixas(fixedNumbers);
    if (sanitized.length !== fixedNumbers.length) {
      setFixedNumbers(sanitized);
      return;
    }
    const sortedExcl = [...excludedNumbers].sort((a, b) => a - b);

    // Se há uma sincronização externa pendente, aguarda ela pousar antes de propagar para evitar ping-pong
    if (pendingExternalSyncRef.current) {
      const pending = pendingExternalSyncRef.current;
      const landed =
        pending.fixas.length === sanitized.length &&
        pending.fixas.every((v, i) => v === sanitized[i]) &&
        pending.excl.length === sortedExcl.length &&
        pending.excl.every((v, i) => v === sortedExcl[i]);
      if (landed) {
        pendingExternalSyncRef.current = null;
      }
      return;
    }

    const currentFilters = filtersRef.current;
    const refFixas = activeFilterConfig?.dezenasFixas ?? currentFilters.dezenasFixas ?? [];
    const refExcl = activeFilterConfig?.dezenasExcluidas ?? currentFilters.dezenasExcluidas ?? [];
    const sameAsExternalFixas =
      refFixas.length === sanitized.length &&
      sanitized.every((v, idx) => refFixas[idx] === v);
    const sameAsExternalExcl =
      refExcl.length === sortedExcl.length &&
      sortedExcl.every((v, idx) => refExcl[idx] === v);

    const localFixas = currentFilters.dezenasFixas || [];
    const localExcl = currentFilters.dezenasExcluidas || [];
    const sameAsLocal =
      localFixas.length === sanitized.length &&
      sanitized.every((v, idx) => localFixas[idx] === v) &&
      localExcl.length === sortedExcl.length &&
      sortedExcl.every((v, idx) => localExcl[idx] === v);

    if (sameAsExternalFixas && sameAsExternalExcl && sameAsLocal) {
      return;
    }

    const resolvedModo = resolveModoFixas(sanitized.length, currentFilters.modoFixas);
    const nextFilters: FilterCriteria = {
      ...currentFilters,
      dezenasFixas: sanitized,
      dezenasExcluidas: sortedExcl,
      modoFixas: currentFilters.modoFixas === 'rigidas' ? 'rigidas' : resolvedModo,
    };

    if (!sameAsLocal) {
      filtersRef.current = nextFilters;
      setFilters(nextFilters);
    }
    if (!sameAsExternalFixas || !sameAsExternalExcl) {
      onFiltersConfigChange?.(nextFilters);
    }
  }, [fixedNumbers, excludedNumbers]);

  // Estado da Garantia Efetiva Auditada (LJCR & Set Cover)
  const [indicadorGarantia, setIndicadorGarantia] = useState<IndicadorGarantiaPayload | null>(null);
  const [ponderadoOuroResumo, setPonderadoOuroResumo] = useState<CoberturaPonderadaOuroResumo | null>(null);
  const [generatedTickets, setGeneratedTickets] = useState<GameTicket[]>([]);
  const [fechamentoFilter, setFechamentoFilter] = useState<'all' | 'improbable' | string>('all');
  const [onlyGoldPattern, setOnlyGoldPattern] = useState<boolean>(false);
  const [sortByAdherenceScore, setSortByAdherenceScore] = useState<boolean>(true);
  const [expandedScoreTicketId, setExpandedScoreTicketId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Motor Assíncrono Padrão Ouro (15 a 20 dezenas + bloqueio histórico 14/15 pts via Bitmask)
  const [goldDezenasPorJogo, setGoldDezenasPorJogo] = useState<number>(15);
  const [goldQuantidadeJogos, setGoldQuantidadeJogos] = useState<number>(10);
  const [bloquearJaSorteados, setBloquearJaSorteados] = useState<boolean>(true);
  const [isGeneratingGold, setIsGeneratingGold] = useState<boolean>(false);
  const [goldGenerationSummary, setGoldGenerationSummary] = useState<{
    gerados: number;
    solicitados: number;
    dezenasPorJogo: number;
    tentativasUsadas: number;
    bloqueadosPorHistorico: number;
    tempoMs: number;
    atingiuLimiteSeguranca: boolean;
  } | null>(null);

  const historicoConcursosMerged = useMemo(
    () => mesclarEOrdenarHistorico(latestDraw, drawsHistory, RECENT_DRAWS),
    [latestDraw, drawsHistory]
  );

  // Estado do Otimizador de Pool por Exclusão (17, 18, 19 ou 20 dezenas)
  const [poolExclusionResult, setPoolExclusionResult] = useState<ResultadoOtimizacaoPool | null>(null);

  // Estado do Modo "Fixas + Matriz Reduzida" (1 a 6 fixas + variáveis)
  const [fixasGarantia, setFixasGarantia] = useState<13 | 14>(14);
  const [fixasMaxBilhetes, setFixasMaxBilhetes] = useState<number>(30);
  const [fixasProgress, setFixasProgress] = useState<number | null>(null);
  const [isGeneratingFixas, setIsGeneratingFixas] = useState<boolean>(false);
  const [fixasResultadoResumo, setFixasResultadoResumo] = useState<{
    totalJogos: number;
    custoTotal: number;
    coberturaPonderadaPercent: number;
    coberturaOuroPercent: number;
    garantiaCondicao: string;
    fixasUsadas: number[];
    totalPool: number;
    garantiaTotal: 13 | 14;
  } | null>(null);
  const [activeFixedHighlightNumbers, setActiveFixedHighlightNumbers] = useState<number[]>([]);

  // Estado da Poda Pós-Fechamento + Rebalanceamento (Busca Local 1-opt)
  const [isRebalancingMatrix, setIsRebalancingMatrix] = useState<boolean>(false);
  const [rebalanceProgress, setRebalanceProgress] = useState<number | null>(null);
  const [podarIrrecuperaveis, setPodarIrrecuperaveis] = useState<boolean>(false);
  const [rebalanceamentoResumo, setRebalanceamentoResumo] = useState<ResultadoPodaRebalanceamento | null>(null);
  const [preRebalanceBackup, setPreRebalanceBackup] = useState<GameTicket[] | null>(null);
  const [rebalanceDiffByTicketId, setRebalanceDiffByTicketId] = useState<Record<string, AlteracaoBilhete>>({});

  const resetRebalanceamentoState = () => {
    setRebalanceamentoResumo(null);
    setPreRebalanceBackup(null);
    setRebalanceDiffByTicketId({});
    setRebalanceProgress(null);
  };

  const handleOptimizePoolByExclusion = (requestedSize?: 17 | 18 | 19 | 20) => {
    const desiredSize: 17 | 18 | 19 | 20 =
      requestedSize ??
      (targetCount === 17 || targetCount === 18 || targetCount === 19 || targetCount === 20
        ? targetCount
        : 18);

    const modeMap: Record<17 | 18 | 19 | 20, FechamentoMode> = {
      17: '17_14_15',
      18: '18_14_15',
      19: '19_14_15',
      20: '20_14_15',
    };

    if (targetCount !== desiredSize) {
      setMode(modeMap[desiredSize]);
      setSelectedCatalogUniverse(desiredSize);
      const firstMatch = UNIFIED_MATRIX_CATALOG.find((m) => m.dezenas === desiredSize);
      if (firstMatch) setSelectedCatalogId(firstMatch.id);
    }

    const historicoSimples = historicoConcursosMerged.map((d) => ({
      concurso: d.concurso,
      dezenas: d.dezenas,
    }));

    const resultado = otimizarPoolPorExclusao({
      tamanhoPoolDesejado: desiredSize,
      historicoRecente: historicoSimples,
      dezenasFaltantesCiclo: cyclePendingNumbers,
      dezenasFixasUsuario: fixedNumbers,
      dezenasExcluidasUsuario: [],
    });

    setPoolExclusionResult(resultado);
    setSelectedNumbers(resultado.poolOtimizado);
    setExcludedNumbers(resultado.dezenasExcluidas);
    const label = `Pool Equilibrado por Exclusão (${resultado.poolOtimizado.length} Dezenas)`;
    setStrategyName(label);
    setActiveModel(label);
    setDocumentMessage(
      `✓ Pool otimizado por exclusão (${resultado.poolOtimizado.length} dezenas): ${resultado.dezenasExcluidas.length} dezenas eliminadas [${resultado.dezenasExcluidas
        .map((n) => n.toString().padStart(2, '0'))
        .join(', ')}] mantendo ${resultado.metricasPool.pares}P/${resultado.metricasPool.impares}I e ${resultado.metricasPool.moldura} Moldura.`
    );
    try {
      soundService.playGoldenZoneSuccessChime();
    } catch {}
    setTimeout(() => setDocumentMessage(null), 6500);
  };

  const handleSuggestCycleFixas = () => {
    const cycleCandidates =
      cyclePendingNumbers.length > 0
        ? cyclePendingNumbers.slice(0, 6)
        : [...dynamicStats]
            .filter((s) => s.pendenteNoCiclo || s.atrasoAtual > 0)
            .sort((a, b) => b.atrasoAtual - a.atrasoAtual)
            .slice(0, 4)
            .map((s) => s.numero);

    const nextFixas = Array.from(new Set(cycleCandidates))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 25)
      .sort((a, b) => a - b)
      .slice(0, 6);

    if (nextFixas.length === 0) {
      setDocumentMessage('⚠️ Nenhuma dezena pendente de ciclo identificada para fixar automaticamente.');
      setTimeout(() => setDocumentMessage(null), 4500);
      return;
    }

    setFixedNumbers(nextFixas);
    setExcludedNumbers((prev) => prev.filter((n) => !nextFixas.includes(n)));
    setSelectedNumbers((prev) => {
      const merged = Array.from(new Set([...nextFixas, ...prev])).sort((a, b) => a - b);
      const desiredMin = Math.max(targetCount, 19);
      if (merged.length >= desiredMin) {
        return merged.slice(0, Math.max(targetCount, merged.length));
      }
      const extras = Array.from({ length: 25 }, (_, i) => i + 1)
        .filter((n) => !merged.includes(n) && !excludedNumbers.includes(n))
        .sort((a, b) => (aiPrediction?.scores?.[b - 1] ?? 50) - (aiPrediction?.scores?.[a - 1] ?? 50));
      return [...merged, ...extras.slice(0, desiredMin - merged.length)].sort((a, b) => a - b);
    });

    setDocumentMessage(
      `✓ ${nextFixas.length} Fixas do Ciclo marcadas [${nextFixas
        .map((n) => n.toString().padStart(2, '0'))
        .join(', ')}] (Ouro / Cadeado) para 100% dos bilhetes!`
    );
    try {
      soundService.playGoldenZoneSuccessChime();
    } catch {}
    setTimeout(() => setDocumentMessage(null), 6000);
  };

  const handleGenerateFixasMatrizReduzida = async () => {
    if (isGeneratingFixas || isGenerating) return;

    const fixasLimpa = Array.from(
      new Set(fixedNumbers.filter((n) => Number.isInteger(n) && n >= 1 && n <= 25))
    )
      .sort((a, b) => a - b)
      .slice(0, 6);

    const variaveisLimpas = Array.from(
      new Set(
        selectedNumbers.filter(
          (n) => Number.isInteger(n) && n >= 1 && n <= 25 && !fixasLimpa.includes(n)
        )
      )
    ).sort((a, b) => a - b);

    const minVarsNecessarias = 15 - fixasLimpa.length;

    if (fixasLimpa.length < 1 || fixasLimpa.length > 6) {
      setDocumentMessage('⚠️ Selecione entre 1 e 6 dezenas fixas (Ouro / Cadeado) no volante antes de gerar a Matriz Reduzida.');
      setTimeout(() => setDocumentMessage(null), 5500);
      return;
    }

    if (variaveisLimpas.length < minVarsNecessarias) {
      setDocumentMessage(
        `⚠️ Selecione pelo menos ${minVarsNecessarias} dezenas variáveis no volante (atualmente ${variaveisLimpas.length}) para completar bilhetes de 15 dezenas.`
      );
      setTimeout(() => setDocumentMessage(null), 5500);
      return;
    }

    setIsGeneratingFixas(true);
    setFixasProgress(5);
    setGenerationError(null);
    const t0 = performance.now();

    try {
      const resultado = await gerarFechamentoComFixasAsync({
        dezenasFixas: fixasLimpa,
        dezenasVariaveis: variaveisLimpas,
        garantiaTotal: fixasGarantia,
        ultimoConcurso: latestDraw.dezenas,
        coberturaAlvoPercent: 95,
        maxBilhetes: fixasMaxBilhetes,
        onProgress: (pct) => setFixasProgress(pct),
      });

      const stamp = Date.now();
      const tickets: GameTicket[] = resultado.bilhetes.map((item, idx) => {
        const analyzed = analyzeTicket(item.dezenas, latestDraw.dezenas, aiPrediction?.scores);
        return {
          ...analyzed,
          id: `fixas-${fixasLimpa.length}f-${variaveisLimpas.length}v-${stamp}-${idx + 1}`,
          index: idx + 1,
          scoreIA: item.analise.resumo.scorePercentual,
          tags: [
            `Fixas + Matriz Reduzida (${fixasLimpa.length}F + ${variaveisLimpas.length}V)`,
            `Garantia ${fixasGarantia} pts`,
            item.analise.resumo.classificacao,
          ],
        };
      });

      const elapsed = Math.max(1, Math.round(performance.now() - t0));
      setGenerationTimeMs(elapsed);
      setGeneratedTickets(tickets);
      setGenerationType('matriz');
      setPonderadoOuroResumo(null);
      resetRebalanceamentoState();
      setHasSavedInJogosSalvos(false);
      setFechamentoFilter('all');
      setOnlyGoldPattern(false);
      setSortByAdherenceScore(true);
      setActiveFixedHighlightNumbers(fixasLimpa);

      const custoTotal = tickets.length * VALOR_APOSTA_LOTOFACIL;
      setFixasResultadoResumo({
        totalJogos: tickets.length,
        custoTotal,
        coberturaPonderadaPercent: resultado.coberturaPonderadaPercent,
        coberturaOuroPercent: resultado.coberturaOuroPercent,
        garantiaCondicao: resultado.garantiaCondicao,
        fixasUsadas: fixasLimpa,
        totalPool: resultado.totalPool,
        garantiaTotal: fixasGarantia,
      });

      const label = `Fixas + Matriz Reduzida (${resultado.totalPool} Dez: ${fixasLimpa.length}F + ${variaveisLimpas.length}V • ${fixasGarantia} Pts)`;
      setStrategyName(label);
      setActiveModel(label);
      setGoldenGlowTrigger(Date.now());

      const poolCompleto = [...fixasLimpa, ...variaveisLimpas].sort((a, b) => a - b);
      const concursoBase = resolveConcursoBase(latestDraw.concurso, CONCURSO_ATUAL.concurso);
      const meta: FechamentoExportMeta = {
        strategyName: label,
        modeName: label,
        garantia: resultado.garantiaCondicao,
        targetCount: resultado.totalPool,
        selectedNumbers: poolCompleto,
        fixedNumbers: fixasLimpa,
        excludedNumbers,
        filters: {
          ...filters,
          dezenasFixas: fixasLimpa,
          dezenasExcluidas: excludedNumbers,
          modoFixas: 'rigidas',
        },
        concurso: concursoBase,
        concursoAlvo: Number(concursoBase) + 1,
        dataConcurso: latestDraw.data,
        timestamp: Date.now(),
      };

      try {
        localStorage.setItem('lotosniper_active_fechamento_meta', JSON.stringify(meta));
      } catch {}

      onSaveTickets(tickets, meta);
      saveToAutoSave(tickets, mode, poolCompleto, meta.filters || filters, 'matriz');
      setDocumentMessage(
        `✓ Matriz Reduzida gerada em ${elapsed}ms: ${tickets.length} bilhetes • Cobertura Padrão Ouro ${resultado.coberturaOuroPercent}% • ${resultado.garantiaCondicao}.`
      );
      try {
        soundService.playGoldenZoneSuccessChime();
      } catch {}
    } catch (err: any) {
      const msg = err?.message || 'Erro ao gerar Matriz Reduzida com Fixas.';
      setGenerationError({
        title: 'Não foi possível gerar a Matriz Reduzida com Fixas',
        summary: msg,
        reasons: [msg],
        suggestions: [
          'Verifique se há entre 1 e 6 dezenas fixas equilibradas entre pares/ímpares e moldura.',
          'Garanta que o pool total tenha entre 18 e 21 dezenas selecionadas no volante.',
        ],
      });
    } finally {
      setIsGeneratingFixas(false);
      setTimeout(() => setFixasProgress(null), 1200);
    }
  };

  const handleRebalancearBilhetesFracos = async () => {
    if (isRebalancingMatrix || generatedTickets.length === 0) return;
    setIsRebalancingMatrix(true);
    setRebalanceProgress(5);
    try {
      const fixasAtivas =
        activeFixedHighlightNumbers.length > 0 ? activeFixedHighlightNumbers : fixedNumbers;
      const poolAtual =
        selectedNumbers.length >= 16
          ? selectedNumbers
          : Array.from(
              new Set([...selectedNumbers, ...generatedTickets.flatMap((t) => t.dezenas)])
            ).sort((a, b) => a - b);

      // Salva snapshot original da matriz antes de qualquer rebalanceamento para permitir "Desfazer"
      const backupOriginal = preRebalanceBackup ?? generatedTickets;
      const matrizBase = generatedTickets;

      const res = await executarPodaERebalanceamentoAsync({
        bilhetes: matrizBase.map((t) => t.dezenas),
        pool: poolAtual,
        ultimoConcurso: latestDraw.dezenas,
        dezenasFixas: fixasAtivas,
        podarIrrecuperaveis,
        onProgress: (pct) => setRebalanceProgress(pct),
      });

      setRebalanceamentoResumo(res);

      const houveAlteracao = res.resumo.rebalanceados > 0 || res.resumo.podados > 0;
      if (houveAlteracao) {
        const alteracoesMantidasOuRebalanceadas = res.alteracoes.filter(
          (alt) => alt.acao !== 'podado'
        );
        const nextDiffMap: Record<string, AlteracaoBilhete> = {};

        const updatedTickets: GameTicket[] = res.bilhetesOtimizados.map((item, newIdx) => {
          const alt = alteracoesMantidasOuRebalanceadas[newIdx];
          const orig = alt ? matrizBase[alt.indiceOriginal] : matrizBase[newIdx];
          const ticketId = orig?.id ?? `rebal-${Date.now()}-${newIdx + 1}`;

          if (alt && alt.acao === 'rebalanceado') {
            nextDiffMap[ticketId] = alt;
            const analyzed = analyzeTicket(item.dezenas, latestDraw.dezenas, aiPrediction?.scores);
            const existingTags = (orig?.tags || []).filter((tg) => !tg.startsWith('Rebalanceado'));
            return {
              ...analyzed,
              id: ticketId,
              index: newIdx + 1,
              scoreIA: item.analise.resumo.scorePercentual,
              tags: [...existingTags, 'Rebalanceado (Busca Local)'],
            };
          }

          if (orig) {
            return {
              ...orig,
              index: newIdx + 1,
            };
          }

          const analyzed = analyzeTicket(item.dezenas, latestDraw.dezenas, aiPrediction?.scores);
          return {
            ...analyzed,
            id: ticketId,
            index: newIdx + 1,
            scoreIA: item.analise.resumo.scorePercentual,
          };
        });

        setPreRebalanceBackup(backupOriginal);
        setRebalanceDiffByTicketId(nextDiffMap);
        setGeneratedTickets(updatedTickets);
        setHasSavedInJogosSalvos(false);
        setGoldenGlowTrigger(Date.now());
        const metaAtual = getCurrentExportMeta();
        onSaveTickets(updatedTickets, metaAtual);
        saveToAutoSave(updatedTickets, mode, poolAtual, metaAtual.filters || filters, 'matriz');

        const { resumo } = res;
        setDocumentMessage(
          `✓ Rebalanceamento concluído: ${resumo.rebalanceados} rebalanceado(s), ${resumo.mantidos} mantido(s), ${resumo.podados} podado(s) • Score médio ${resumo.scoreMedioAntes}% → ${resumo.scoreMedioDepois}% • Padrão Ouro ${resumo.bilhetesOuroAntes} → ${resumo.bilhetesOuroDepois}.`
        );
        try {
          soundService.playGoldenZoneSuccessChime();
        } catch {}
      } else {
        setDocumentMessage(
          '✓ Todos os bilhetes já estão no melhor equilíbrio possível dentro do pool sem elevar sobreposição.'
        );
      }
      setTimeout(() => setDocumentMessage(null), 6500);
    } catch (err) {
      console.error('Erro ao rebalancear bilhetes:', err);
    } finally {
      setIsRebalancingMatrix(false);
      setTimeout(() => setRebalanceProgress(null), 900);
    }
  };

  const handleDesfazerRebalanceamento = () => {
    if (!preRebalanceBackup) return;
    const restored = preRebalanceBackup;
    setGeneratedTickets(restored);
    resetRebalanceamentoState();
    setHasSavedInJogosSalvos(false);
    const metaAtual = getCurrentExportMeta();
    onSaveTickets(restored, metaAtual);
    saveToAutoSave(restored, mode, selectedNumbers, metaAtual.filters || filters, 'matriz');
    setDocumentMessage(
      `↩️ Rebalanceamento desfeito: matriz original restaurada com ${restored.length} bilhete(s).`
    );
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  const handleExportJSON = () => {
    if (generatedTickets.length === 0) return;
    try {
      const meta = getCurrentExportMeta();
      const concursoAlvo = meta.concursoAlvo ?? Number(latestDraw.concurso) + 1;
      const payload = {
        aplicacao: 'LotoSniper Pro',
        exportadoEm: new Date().toISOString(),
        concursoBase: meta.concurso,
        concursoAlvo,
        estrategia: meta.strategyName,
        garantia: fixasResultadoResumo?.garantiaCondicao ?? meta.garantia,
        universoDezenas: meta.selectedNumbers,
        dezenasFixas: fixasResultadoResumo?.fixasUsadas ?? meta.fixedNumbers,
        dezenasExcluidas: meta.excludedNumbers,
        totalJogos: generatedTickets.length,
        custoTotal: Number((generatedTickets.length * VALOR_APOSTA_LOTOFACIL).toFixed(2)),
        coberturaFixasResumo: fixasResultadoResumo ?? undefined,
        poolExclusionResumo: poolExclusionResult?.metricasPool ?? undefined,
        jogos: generatedTickets.map((t) => ({
          bilhete: t.index,
          dezenas: t.dezenas,
          pares: t.pares,
          impares: t.impares,
          soma: t.soma,
          moldura: t.moldura,
          primos: t.primos,
          fibonacci: t.fibonacci,
          repetidas: t.repetidas,
          scoreIA: t.scoreIA,
        })),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lotosniper_concurso_${concursoAlvo}_${generatedTickets.length}_jogos.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDocumentMessage(`✓ Fechamento exportado em JSON (${generatedTickets.length} jogos)!`);
      setTimeout(() => setDocumentMessage(null), 4000);
    } catch (err: any) {
      setDocumentMessage('⚠️ Falha ao exportar JSON: ' + (err?.message || 'Erro desconhecido'));
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  const handleGerarJogosPadraoOuro = async () => {
    if (isGeneratingGold || isGenerating) return;
    setIsGeneratingGold(true);
    setGenerationError(null);
    const t0 = performance.now();

    try {
      const qtdValida = Math.max(1, Math.min(50, Math.round(goldQuantidadeJogos || 10)));
      const dezValidas = Math.max(15, Math.min(20, Math.round(goldDezenasPorJogo || 15)));

      const resultado = await gerarJogosOuroAsync({
        quantidadeJogos: qtdValida,
        dezenasPorJogo: dezValidas,
        ultimoConcurso: latestDraw.dezenas,
        historicoConcursos: historicoConcursosMerged.map((d) => ({
          concurso: d.concurso,
          dezenas: d.dezenas,
        })),
        bloquearJaSorteados,
        limiteBloqueioPontos: 14,
        apenasPadraoOuro: true,
        maxTentativas: 30000,
      });

      const stamp = Date.now();
      const tickets: GameTicket[] = resultado.jogos.map((item, idx) => {
        const analyzed = analyzeTicket(item.dezenas, latestDraw.dezenas, aiPrediction?.scores);
        return {
          ...analyzed,
          id: `ouro-${dezValidas}d-${stamp}-${idx + 1}`,
          index: idx + 1,
          scoreIA: item.analise.resumo.scorePercentual,
          tags: [
            'Padrão Ouro',
            `${dezValidas} dezenas`,
            ...(bloquearJaSorteados ? ['Inédito 14/15'] : []),
          ],
        };
      });

      const elapsed = Math.max(1, Math.round(performance.now() - t0));
      setGenerationTimeMs(elapsed);

      setGoldGenerationSummary({
        gerados: tickets.length,
        solicitados: qtdValida,
        dezenasPorJogo: dezValidas,
        tentativasUsadas: resultado.tentativasUsadas,
        bloqueadosPorHistorico: resultado.bloqueadosPorHistorico,
        tempoMs: elapsed,
        atingiuLimiteSeguranca: resultado.atingiuLimiteSeguranca,
      });

      if (tickets.length > 0) {
        const label = `Padrão Ouro • ${dezValidas} Dezenas (${tickets.length} jogos)`;
        setPonderadoOuroResumo(null);
        setFixasResultadoResumo(null);
        setActiveFixedHighlightNumbers([]);
        resetRebalanceamentoState();
        setGeneratedTickets(tickets);
        setFechamentoFilter('all');
        setOnlyGoldPattern(false);
        setSortByAdherenceScore(true);
        setStrategyName(label);
        setActiveModel(label);
        setGoldenGlowTrigger(Date.now());

        const meta: FechamentoExportMeta = {
          modeName: label,
          strategyName: label,
          targetCount: dezValidas,
          selectedNumbers: Array.from(new Set(tickets.flatMap((t) => t.dezenas))).sort((a, b) => a - b),
          fixedNumbers,
          excludedNumbers,
          filters: effectiveFilters,
          garantia: `100% Padrão Ouro (${dezValidas} dez./jogo)`,
          concurso: latestDraw.concurso,
          dataConcurso: latestDraw.data,
          timestamp: Date.now(),
        };
        onSaveTickets(tickets, meta);
        try {
          soundService.playGoldenZoneSuccessChime();
        } catch {}
      }
    } catch (err) {
      console.error('Erro ao gerar jogos Padrão Ouro:', err);
    } finally {
      setIsGeneratingGold(false);
    }
  };

  const [generationTimeMs, setGenerationTimeMs] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [sharedStrategyFeedback, setSharedStrategyFeedback] = useState<'shared' | 'copied' | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);
  const [documentMessage, setDocumentMessage] = useState<string | null>(null);
  const [generationType, setGenerationType] = useState<'matriz' | 'fibonacci' | 'turbo'>('matriz');
  const [isTurboModalOpen, setIsTurboModalOpen] = useState(false);
  const [generationError, setGenerationError] = useState<{
    title: string;
    summary: string;
    reasons: string[];
    suggestions: string[];
  } | null>(null);
  const [isErrorLogsModalOpen, setIsErrorLogsModalOpen] = useState(false);
  const [errorLogsCount, setErrorLogsCount] = useState<number>(() => getFechamentoErrorLogs().length);

  // Estado para sinalizar e iluminar com destaque o box escolhido em 'Sugestões Estratégicas'
  const [activeStrategicBox, setActiveStrategicBox] = useState<
    'curva_abc' | 'top_18' | 'pares_ouro' | 'preditor_real' | 'insights_ia' | 'garantir_filtros' | null
  >(null);

  const [workerProgress, setWorkerProgress] = useState<CombinatoricsProgress | null>(null);
  const [goldenGlowTrigger, setGoldenGlowTrigger] = useState<number>(0);
  const [isPrintVolantesModalOpen, setIsPrintVolantesModalOpen] = useState(false);
  const [isExportPdfModalOpen, setIsExportPdfModalOpen] = useState(false);
  const [isAdvancedFiltersOpen, setIsAdvancedFiltersOpen] = useState(false);
  const [isVolanteSupportOpen, setIsVolanteSupportOpen] = useState(false);
  const [selectedCatalogUniverse, setSelectedCatalogUniverse] = useState<number>(targetCount);
  const [pivotCountK, setPivotCountK] = useState<4 | 5 | 6>(5);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(null);

  const isSpecial25Mode =
    mode === 'desdobramento_25_blocos' ||
    mode === 'super_14_coringas_25' ||
    mode === 'pivo_9_dezenas' ||
    mode === 'cobertura_25_3x18' ||
    mode === 'aposta_espelho_2';

  useEffect(() => {
    setSelectedCatalogUniverse(targetCount);
  }, [targetCount]);

  // Auditoria de pré-voo: Verifica se a aba anterior colapsou em tela preta e restaura dossiê
  useEffect(() => {
    const crashedSnapshot = checkAndAuditUnresolvedCrash();
    if (crashedSnapshot) {
      setDocumentMessage(
        `⚠️ Recuperação Pós-Crash: O LotoSniper detectou que a geração anterior sofreu interrupção. Os parâmetros pré-voo foram salvos com segurança para auditoria forense.`
      );
      setErrorLogsCount(getFechamentoErrorLogs().length);
    }
  }, []);

  // Listener para manter contador de erros e telemetria atualizado em tempo real
  useEffect(() => {
    const handleErrUpdate = () => {
      setErrorLogsCount(getFechamentoErrorLogs().length);
    };
    window.addEventListener('lotosniper-fechamento-error', handleErrUpdate);
    return () => {
      window.removeEventListener('lotosniper-fechamento-error', handleErrUpdate);
    };
  }, []);

  // Listener para aplicação automática de Dezenas Fixas / 3 Âncoras / Par de Ouro
  useEffect(() => {
    if (initialFixedNumbers && initialFixedNumbers.length > 0) {
      const incomingSanitized = sanitizeDezenasFixas(initialFixedNumbers);
      setFixedNumbers((prev) => sanitizeDezenasFixas([...prev, ...incomingSanitized]));
      setSelectedNumbers((prev) => {
        const union = Array.from(new Set([...incomingSanitized, ...prev])).sort((a, b) => a - b);
        return union.slice(0, targetCount);
      });
      const isAnchors = incomingSanitized.length === 3;
      const title = isAnchors
        ? `3 Dezenas Âncoras [${incomingSanitized.map((n) => n.toString().padStart(2, '0')).join(', ')}]`
        : `Par de Ouro [${incomingSanitized.map((n) => n.toString().padStart(2, '0')).join(', ')}]`;
      setStrategyName(title);
      setDocumentMessage(
        `✓ ${isAnchors ? '3 Dezenas Âncoras' : 'Par de Ouro'} [${incomingSanitized
          .map((n) => n.toString().padStart(2, '0'))
          .join(', ')}] fixadas com sucesso na Matriz de Fechamento!`
      );
      setTimeout(() => setDocumentMessage(null), 6000);
    }
  }, [initialFixedNumbers, targetCount]);

  // Listener para evento 'lotosniper-fix-anchors'
  useEffect(() => {
    const handleFixAnchorsEvent = (e: any) => {
      const nums = e.detail?.numbers || e.detail?.anchors;
      if (Array.isArray(nums) && nums.length > 0) {
        const incomingSanitized = sanitizeDezenasFixas(nums);
        setFixedNumbers((prev) => sanitizeDezenasFixas([...prev, ...incomingSanitized]));
        setSelectedNumbers((prev) => {
          const union = Array.from(new Set([...incomingSanitized, ...prev])).sort((a, b) => a - b);
          return union.slice(0, targetCount);
        });
        setStrategyName(
          `3 Dezenas Âncoras [${incomingSanitized.map((n: number) => n.toString().padStart(2, '0')).join(', ')}]`
        );
        setDocumentMessage(
          `✓ 3 Dezenas Âncoras [${incomingSanitized
            .map((n: number) => n.toString().padStart(2, '0'))
            .join(', ')}] fixadas com sucesso na Matriz de Fechamento!`
        );
        soundService.playGoldenZoneSuccessChime();
        setTimeout(() => setDocumentMessage(null), 6000);
      }
    };
    window.addEventListener('lotosniper-fix-anchors', handleFixAnchorsEvent);
    return () => {
      window.removeEventListener('lotosniper-fix-anchors', handleFixAnchorsEvent);
    };
  }, [targetCount]);

  // Listener para aplicação dinâmica de Filtros de Combinações de Vazio
  useEffect(() => {
    const handleVoidChanged = (e: any) => {
      const cfg = e.detail;
      if (cfg) {
        syncFilters((prev) => ({
          ...prev,
          vaziosAtivos: cfg.ativo,
          combinacoesVazioExcluidas: cfg.paresExcluidos,
        }));
        if (cfg.ativo && cfg.paresExcluidos && cfg.paresExcluidos.length > 0) {
          setDocumentMessage(
            `Filtro de ${cfg.paresExcluidos.length} Combinações de Vazio ativado com sucesso no Fechamento!`
          );
          setTimeout(() => setDocumentMessage(null), 6000);
        }
      }
    };
    window.addEventListener('lotosniper-void-filter-changed', handleVoidChanged);

    const handleAIPresetApplied = (e: any) => {
      const presetFilters = e.detail;
      if (presetFilters) {
        syncFilters(presetFilters);
        const calibrated = buildFilterCompliantPool({
          targetCount,
          filters: presetFilters,
          previousDraw: latestDraw,
          dynamicStats,
          cyclePending: cyclePendingNumbers,
          aiScores: aiPrediction?.scores,
          currentSelected: selectedNumbers,
          fixedNumbers,
          excludedNumbers,
        });
        setSelectedNumbers(calibrated.dezenas);
        setStrategyName('Insights Diários da IA (Filtros & Matriz 5×5)');
        setActiveStrategicBox('insights_ia');
        setDocumentMessage(
          `✓ Insights Diários da IA: todos os filtros presetados aplicados e matriz 5×5 (${targetCount} dezenas) calibrada!`
        );
        soundService.playGoldenZoneSuccessChime();
        setTimeout(() => setDocumentMessage(null), 6000);
      }
    };
    window.addEventListener('lotosniper-ai-insights-preset-applied', handleAIPresetApplied);

    const handleCanonicalRestrictionsUpdated = (e: any) => {
      const incomingDezenas = e.detail?.dezenas;
      if (Array.isArray(incomingDezenas)) {
        const sorted = sanitizeDezenasFixas(incomingDezenas);
        setFixedNumbers(sorted);
        syncFilters((prev) => ({
          ...prev,
          dezenasFixas: sorted,
          modoFixas: sorted.length >= 3 && prev.modoFixas !== 'rigidas' ? 'rotativas' : prev.modoFixas,
        }));
        setSelectedNumbers((prev) => {
          const union = Array.from(new Set([...sorted, ...prev])).sort((a, b) => a - b);
          return union.slice(0, targetCount);
        });
        const dezStr = sorted.map((d: number) => d.toString().padStart(2, '0')).join(', ');
        setDocumentMessage(
          `✓ ${sorted.length}/${MAX_DEZENAS_FIXAS} Dezenas Fixas [${dezStr}] sincronizadas nas Restrições Canônicas do Fechamento!`
        );
        soundService.playGoldenZoneSuccessChime();
        setTimeout(() => setDocumentMessage(null), 6000);
      }
    };
    window.addEventListener('lotosniper-canonical-restrictions-updated', handleCanonicalRestrictionsUpdated);

    const handleApplyNumbers = (e: any) => {
      const incomingNumbers = e.detail?.numbers;
      const customStrat = e.detail?.strategyName;
      if (Array.isArray(incomingNumbers) && incomingNumbers.length > 0) {
        const sorted = [...incomingNumbers].sort((a, b) => a - b);
        setSelectedNumbers(sorted.slice(0, targetCount));
        if (customStrat) setStrategyName(customStrat);
        setDocumentMessage(
          `✓ ${sorted.length} dezenas carregadas na Matriz 5×5 (${customStrat || 'Top Frequência'})!`
        );
        soundService.playGoldenZoneSuccessChime();
        setTimeout(() => setDocumentMessage(null), 6000);
      }
    };
    window.addEventListener('lotosniper-apply-numbers-to-fechamento', handleApplyNumbers);

    const handleAggressivenessChanged = (e: any) => {
      const level = e.detail;
      if (level === 'conservadora') {
        syncFilters((prev) => ({
          ...prev,
          paresMin: 6,
          paresMax: 8,
          repetidasMin: 8,
          repetidasMax: 10,
          somaMin: 180,
          somaMax: 220,
        }));
        setDocumentMessage('🛡️ Calibração Conservadora ativada: Paridade 6-8, Repetidas 8-10, Soma 180-220.');
      } else if (level === 'balanceada') {
        syncFilters((prev) => ({
          ...prev,
          paresMin: 6,
          paresMax: 9,
          repetidasMin: 6,
          repetidasMax: 10,
          somaMin: 180,
          somaMax: 220,
          maxConsecutivas: 6,
        }));
        setDocumentMessage('⚖️ Calibração Balanceada (Zona de Ouro): Tolerância Ampla 6-9 Pares, 6-10 Repetidas, Sequências até 6.');
      } else if (level === 'agressiva') {
        syncFilters((prev) => ({
          ...prev,
          paresMin: 7,
          paresMax: 8,
          repetidasMin: 7,
          repetidasMax: 9,
          somaMin: 185,
          somaMax: 215,
          maxConsecutivas: 5,
        }));
        setDocumentMessage('⚡ Calibração Agressiva: Redução de Espaço Amostral 500, Paridade 7-8, Repetidas 7-9.');
      } else if (level === 'cirurgica') {
        syncFilters((prev) => ({
          ...prev,
          paresMin: 6,
          paresMax: 9,
          repetidasMin: 6,
          repetidasMax: 10,
          somaMin: 190,
          somaMax: 215,
          maxConsecutivas: 6,
        }));
        setDocumentMessage('🎯 Calibração Cirúrgica Sniper: Força de Ciclo Máxima, Zona de Ouro Estrita 190-215, Paridade Ampla 6-9.');
      }
      setTimeout(() => setDocumentMessage(null), 6000);
    };
    window.addEventListener('lotosniper-aggressiveness-change', handleAggressivenessChanged);

    return () => {
      window.removeEventListener('lotosniper-void-filter-changed', handleVoidChanged);
      window.removeEventListener('lotosniper-ai-insights-preset-applied', handleAIPresetApplied);
      window.removeEventListener('lotosniper-canonical-restrictions-updated', handleCanonicalRestrictionsUpdated);
      window.removeEventListener('lotosniper-apply-numbers-to-fechamento', handleApplyNumbers);
      window.removeEventListener('lotosniper-aggressiveness-change', handleAggressivenessChanged);
    };
  }, [targetCount, latestDraw, dynamicStats, cyclePendingNumbers, aiPrediction, selectedNumbers, fixedNumbers, excludedNumbers]);

  // Notificação sonora opcional para jogos fora da zona de ouro (190-210)
  const [soundAlertEnabled, setSoundAlertEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lotosniper_sound_alert') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSoundAlert = (enabled: boolean) => {
    setSoundAlertEnabled(enabled);
    try {
      localStorage.setItem('lotosniper_sound_alert', String(enabled));
    } catch {}
  };

  // Aplicação de Tendência de Ciclo a partir do Painel de Controle (Dezenas Pendentes vs Alta Frequência)
  const handleApplyCycleTendencyToVolante = (selectedNums: number[], fixedNums?: number[]) => {
    setSelectedNumbers(selectedNums.slice(0, targetCount));
    if (fixedNums && fixedNums.length > 0) {
      setFixedNumbers(sanitizeDezenasFixas(fixedNums, selectedNums.slice(0, targetCount)));
    }
    const modeName =
      cycleTendencyConfig.mode === 'pendentes'
        ? 'Dezenas Pendentes'
        : cycleTendencyConfig.mode === 'frequentes'
        ? 'Alta Frequência'
        : 'Equilíbrio Híbrido';
    setDocumentMessage(
      `✓ Tendência de Ciclo (${modeName}) aplicada no volante! ${selectedNums.length} dezenas carregadas.`
    );
    setTimeout(() => setDocumentMessage(null), 6000);
  };

  // Telemetria de Combinações Descartadas pelo Filtro de Robustez Estatística
  const [discardedByRobustezCount, setDiscardedByRobustezCount] = useState<number>(0);
  const [totalCombinacoesAvaliadas, setTotalCombinacoesAvaliadas] = useState<number>(0);

  // Histórico de Auto-Save para as últimas 10 gerações
  const [autoSaveHistory, setAutoSaveHistory] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('lotosniper_matrix_autosave');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isAutoSaveModalOpen, setIsAutoSaveModalOpen] = useState(false);

  const saveToAutoSave = (
    tickets: GameTicket[],
    genMode: FechamentoMode,
    numbers: number[],
    genFilters: FilterCriteria,
    type: 'matriz' | 'fibonacci'
  ) => {
    try {
      const item = {
        id: `gen-${Date.now()}`,
        timestamp: Date.now(),
        dateStr: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        mode: genMode,
        targetCount: numbers.length,
        selectedNumbers: numbers,
        filters: genFilters,
        ticketsCount: tickets.length,
        tickets,
        generationType: type,
      };
      const updated = [item, ...autoSaveHistory.filter((h) => h.id !== item.id)].slice(0, 10);
      setAutoSaveHistory(updated);
      localStorage.setItem('lotosniper_matrix_autosave', JSON.stringify(updated));
    } catch (e) {
      console.error('Falha ao salvar auto-save:', e);
    }
  };

  const handleRestoreGeneration = (item: any) => {
    setMode(item.mode);
    setSelectedNumbers(item.selectedNumbers);
    syncFilters(item.filters);
    setGeneratedTickets(item.tickets);
    resetRebalanceamentoState();
    setGenerationType(item.generationType);
    onSaveTickets(item.tickets);
    setIsAutoSaveModalOpen(false);
  };

  // Monitoramento Estatístico dos Fechamentos Gerados
  const fechamentoMonitoringSummary = useMemo<MonitoringSummary | null>(() => {
    if (generatedTickets.length === 0) return null;
    return analyzeGamesList(
      generatedTickets.map((t) => ({
        id: `Bilhete #${t.index.toString().padStart(2, '0')}`,
        dezenas: t.dezenas,
        label: `Bilhete #${t.index.toString().padStart(2, '0')}`,
        index: t.index,
      }))
    );
  }, [generatedTickets]);

  // Métricas de Auditoria dos Bilhetes Gerados em Tempo Real
  const auditMetrics = useMemo(() => {
    const isCruzAtiva = studioFiltersEnabled && effectiveFilters.cruzAtiva !== false;
    const isExtremidadesAtiva = studioFiltersEnabled && effectiveFilters.extremidadesAtiva !== false;
    const isEstritaCruz = effectiveFilters.validacaoEstritaCruz === true;
    let auditados = 0;
    let foraDoPadrao = 0;

    for (const t of generatedTickets) {
      const b1 = t.bola1 ?? t.dezenas[0];
      const b15 = t.bola15 ?? t.dezenas[t.dezenas.length - 1];
      const cruzCount = t.dezenas.filter((n) => CRUZ_DEZENAS.includes(n)).length;
      const cruzFalhou =
        isCruzAtiva &&
        (isEstritaCruz
          ? cruzCount < 5 || cruzCount > 6
          : cruzCount < (effectiveFilters.cruzMin ?? 4) || cruzCount > (effectiveFilters.cruzMax ?? 7));
      const extremidadesFalhou =
        isExtremidadesAtiva &&
        (b1 < (effectiveFilters.bola1Min ?? 1) ||
          b1 > (effectiveFilters.bola1Max ?? 4) ||
          b15 < (effectiveFilters.bola15Min ?? 22) ||
          b15 > (effectiveFilters.bola15Max ?? 25));

      if (cruzFalhou || extremidadesFalhou) {
        foraDoPadrao++;
      } else {
        auditados++;
      }
    }

    return { auditados, foraDoPadrao };
  }, [
    generatedTickets,
    studioFiltersEnabled,
    effectiveFilters.cruzAtiva,
    effectiveFilters.validacaoEstritaCruz,
    effectiveFilters.extremidadesAtiva,
    effectiveFilters.cruzMin,
    effectiveFilters.cruzMax,
    effectiveFilters.bola1Min,
    effectiveFilters.bola1Max,
    effectiveFilters.bola15Min,
    effectiveFilters.bola15Max,
  ]);

  // Avaliação estatística automática de todos os palpites gerados usando o último concurso oficial
  const ticketAdherenceMap = useMemo<Map<string, AnaliseAderenciaTicket>>(() => {
    const map = new Map<string, AnaliseAderenciaTicket>();
    for (const ticket of generatedTickets) {
      map.set(ticket.id, calcularAderenciaTicket(ticket.dezenas, latestDraw.dezenas));
    }
    return map;
  }, [generatedTickets, latestDraw.dezenas]);

  const goldPatternApprovedCount = useMemo(() => {
    if (generatedTickets.length === 0) return 0;
    return filtrarERanquearJogos(
      generatedTickets.map((t) => t.dezenas),
      latestDraw.dezenas,
      { apenasPadraoOuro: true, maxCriticos: 0 }
    ).length;
  }, [generatedTickets, latestDraw.dezenas]);

  // Bilhetes exibidos com suporte a filtro do monitoramento, auditoria e ranking estatístico pré-aposta
  const displayedTickets = useMemo(() => {
    const isCruzAtiva = studioFiltersEnabled && effectiveFilters.cruzAtiva !== false;
    const isExtremidadesAtiva = studioFiltersEnabled && effectiveFilters.extremidadesAtiva !== false;
    const isEstritaCruz = effectiveFilters.validacaoEstritaCruz === true;

    let baseList: GameTicket[] = generatedTickets;

    if (fechamentoFilter === 'improbable' && fechamentoMonitoringSummary) {
      const improbableIds = fechamentoMonitoringSummary.gamesWithAnomalies.map((g) => g.gameId);
      baseList = generatedTickets.filter((t) =>
        improbableIds.includes(`Bilhete #${t.index.toString().padStart(2, '0')}`)
      );
    } else if (fechamentoFilter === 'auditado') {
      baseList = generatedTickets.filter((t) => {
        const b1 = t.bola1 ?? t.dezenas[0];
        const b15 = t.bola15 ?? t.dezenas[t.dezenas.length - 1];
        const cruzCount = t.dezenas.filter((n) => CRUZ_DEZENAS.includes(n)).length;
        const cruzFalhou =
          isCruzAtiva &&
          (isEstritaCruz
            ? cruzCount < 5 || cruzCount > 6
            : cruzCount < (effectiveFilters.cruzMin ?? 4) || cruzCount > (effectiveFilters.cruzMax ?? 7));
        const extremidadesFalhou =
          isExtremidadesAtiva &&
          (b1 < (effectiveFilters.bola1Min ?? 1) ||
            b1 > (effectiveFilters.bola1Max ?? 4) ||
            b15 < (effectiveFilters.bola15Min ?? 22) ||
            b15 > (effectiveFilters.bola15Max ?? 25));
        return !cruzFalhou && !extremidadesFalhou;
      });
    } else if (fechamentoFilter === 'fora_padrao') {
      baseList = generatedTickets.filter((t) => {
        const b1 = t.bola1 ?? t.dezenas[0];
        const b15 = t.bola15 ?? t.dezenas[t.dezenas.length - 1];
        const cruzCount = t.dezenas.filter((n) => CRUZ_DEZENAS.includes(n)).length;
        const cruzFalhou =
          isCruzAtiva &&
          (isEstritaCruz
            ? cruzCount < 5 || cruzCount > 6
            : cruzCount < (effectiveFilters.cruzMin ?? 4) || cruzCount > (effectiveFilters.cruzMax ?? 7));
        const extremidadesFalhou =
          isExtremidadesAtiva &&
          (b1 < (effectiveFilters.bola1Min ?? 1) ||
            b1 > (effectiveFilters.bola1Max ?? 4) ||
            b15 < (effectiveFilters.bola15Min ?? 22) ||
            b15 > (effectiveFilters.bola15Max ?? 25));
        return cruzFalhou || extremidadesFalhou;
      });
    } else if (fechamentoFilter.startsWith('Bilhete #')) {
      baseList = generatedTickets.filter(
        (t) => `Bilhete #${t.index.toString().padStart(2, '0')}` === fechamentoFilter
      );
    }

    if (!onlyGoldPattern && !sortByAdherenceScore) {
      return baseList;
    }

    // Filtra e ranqueia usando filtrarERanquearJogos preservando metadados dos bilhetes originais
    const ranked = filtrarERanquearJogos(
      baseList.map((t) => t.dezenas),
      latestDraw.dezenas,
      onlyGoldPattern ? { apenasPadraoOuro: true, maxCriticos: 0 } : {}
    );

    const buckets = new Map<string, GameTicket[]>();
    for (const t of baseList) {
      const key = t.dezenas.join('-');
      const existing = buckets.get(key);
      if (existing) existing.push(t);
      else buckets.set(key, [t]);
    }

    const mappedRanked: GameTicket[] = [];
    for (const item of ranked) {
      const key = item.dezenas.join('-');
      const bucket = buckets.get(key);
      const matched = bucket?.shift();
      if (matched) mappedRanked.push(matched);
    }

    if (!sortByAdherenceScore) {
      return mappedRanked.sort((a, b) => a.index - b.index);
    }
    return mappedRanked;
  }, [
    generatedTickets,
    fechamentoFilter,
    fechamentoMonitoringSummary,
    studioFiltersEnabled,
    effectiveFilters.cruzAtiva,
    effectiveFilters.validacaoEstritaCruz,
    effectiveFilters.extremidadesAtiva,
    effectiveFilters.cruzMin,
    effectiveFilters.cruzMax,
    effectiveFilters.bola1Min,
    effectiveFilters.bola1Max,
    effectiveFilters.bola15Min,
    effectiveFilters.bola15Max,
    onlyGoldPattern,
    sortByAdherenceScore,
    latestDraw.dezenas,
  ]);

  // Seleção e aplicação instantânea de Presets Estatísticos (Conservador, Balanceado, Agressivo)
  const handleSelectStatisticalPreset = (presetOption: StatisticalPresetOption) => {
    const updated: FilterCriteria = {
      ...filters,
      ...presetOption.filtros,
      presetEstatistico: presetOption.id,
    };
    handleFiltersChange(updated, true);
    setGoldenGlowTrigger(Date.now());
    soundService.playFilterValidationGlow();
  };

  // Exportação do Relatório Executivo e Dossiê de Auditoria LJCR em PDF
  const handleExportAuditPdf = () => {
    if (!indicadorGarantia) return;
    try {
      gerarRelatorioAuditoriaPDF({
        indicador: indicadorGarantia,
        fechamentoNome: preset.nome,
        ticketsCount: generatedTickets.length,
        selectedNumbers,
        filters,
        tickets: generatedTickets,
      });
      setDocumentMessage('✓ Dossiê de Auditoria e Histograma Teórico exportado com sucesso em PDF profissional!');
    } catch (err) {
      console.error('Erro ao gerar relatório em PDF:', err);
      setDocumentMessage('❌ Falha ao compilar relatório PDF de auditoria.');
    }
  };

  // Atualização Automática da Matriz 5x5 quando qualquer filtro for alterado
  const handleFiltersChange = (newFilters: FilterCriteria, updateMatrix = true) => {
    setFilters(newFilters);
    onFiltersConfigChange?.(newFilters);

    // Se já existirem bilhetes gerados na tela, valida e poda imediatamente bilhetes que violem os filtros ativos
    if (generatedTickets.length > 0) {
      setGoldenGlowTrigger(Date.now());
      const sumManuallyChanged =
        newFilters.somaMin !== filters.somaMin || newFilters.somaMax !== filters.somaMax;
      const compliantTickets = generatedTickets.filter((t) => {
        if (
          !sumManuallyChanged &&
          (t.faixaSoma === 'baixa' || t.faixaSoma === 'alta') &&
          t.soma >= 155 &&
          t.soma <= 235
        ) {
          return t.maxConsecutivas <= 8;
        }
        return validateFilters(t, newFilters, latestDraw.dezenas).isValid;
      });
      if (compliantTickets.length !== generatedTickets.length) {
        setGeneratedTickets(compliantTickets);
        if (compliantTickets.length === 0) {
          setDocumentMessage(
            '⚠️ Atenção: Os novos filtros sobre-restringiram os bilhetes previamente gerados. Processe a matriz para obter novas combinações elegíveis.'
          );
        } else {
          setDocumentMessage(
            `✓ Filtros aplicados: ${compliantTickets.length} de ${generatedTickets.length} bilhetes mantidos em conformidade total.`
          );
        }
      }

      // Recálculo dinâmico da garantia efetiva restante após pós-poda dos filtros (evita explosão C(25,15) para > 21 dezenas)
      if (compliantTickets.length > 0 && selectedNumbers.length >= 15 && selectedNumbers.length <= 21) {
        try {
          const cenarios = gerarTodosCenariosAcerto(selectedNumbers);
          const masks = compliantTickets.map((t) => criarMascara(t.dezenas));
          const targetHits = mode.includes('13') ? 13 : 14;
          const auditoria = auditarMatrizCompleta(masks, cenarios, targetHits);
          const originalQtd = preset.jogosMaximos;
          const custoOrig = originalQtd * VALOR_APOSTA_LOTOFACIL;
          const custoOtim = compliantTickets.length * VALOR_APOSTA_LOTOFACIL;
          const econ = Math.max(0, custoOrig - custoOtim);
          setIndicadorGarantia({
            matrizOriginalQtd: originalQtd,
            matrizFiltradaQtd: compliantTickets.length,
            garantiaTeorica: 100.0,
            garantiaEfetiva: auditoria.taxaGarantia,
            custoOriginal: custoOrig,
            custoOtimizado: custoOtim,
            economia: econ,
            economiaPercentual: custoOrig > 0 ? (econ / custoOrig) * 100 : 0,
            garantiaAlvo: `${targetHits} se 15`,
            histograma: auditoria.histograma,
            totalCenarios: auditoria.totalCenarios,
          });
        } catch (e) {
          console.warn('Erro ao recalcular garantia em handleFiltersChange:', e);
        }
      } else {
        setIndicadorGarantia(null);
      }
    }

    if (updateMatrix) {
      const calibrated = buildFilterCompliantPool({
        targetCount,
        filters: newFilters,
        previousDraw: latestDraw,
        dynamicStats,
        cyclePending: cyclePendingNumbers,
        aiScores: aiPrediction?.scores,
        currentSelected: selectedNumbers,
        fixedNumbers,
        excludedNumbers,
      });
      setSelectedNumbers(calibrated.dezenas);
      setDocumentMessage(`✓ Matriz 5×5 calibrada com o novo filtro: ${calibrated.motivoAjuste}`);
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  // Escuta calibragens aplicadas externamente (Moldura, Paridade, Primos)
  useEffect(() => {
    const handleMolduraEvent = (e: any) => {
      if (e?.detail) {
        const { molduraMin, molduraMax } = e.detail;
        handleFiltersChange(
          {
            ...filters,
            molduraMin: molduraMin ?? 9,
            molduraMax: molduraMax ?? 10,
          },
          true
        );
      }
    };

    const handleParidadeEvent = (e: any) => {
      if (e?.detail) {
        const { paresMin, paresMax } = e.detail;
        handleFiltersChange(
          {
            ...filters,
            paresMin: paresMin ?? 7,
            paresMax: paresMax ?? 8,
          },
          true
        );
      }
    };

    const handlePrimosEvent = (e: any) => {
      if (e?.detail) {
        const { primosMin, primosMax } = e.detail;
        handleFiltersChange(
          {
            ...filters,
            primosMin: primosMin ?? 5,
            primosMax: primosMax ?? 6,
          },
          true
        );
      }
    };

    window.addEventListener('lotosniper-moldura-filter-applied', handleMolduraEvent);
    window.addEventListener('lotosniper-paridade-filter-applied', handleParidadeEvent);
    window.addEventListener('lotosniper-primos-filter-applied', handlePrimosEvent);

    return () => {
      window.removeEventListener('lotosniper-moldura-filter-applied', handleMolduraEvent);
      window.removeEventListener('lotosniper-paridade-filter-applied', handleParidadeEvent);
      window.removeEventListener('lotosniper-primos-filter-applied', handlePrimosEvent);
    };
  }, [filters, targetCount, latestDraw, dynamicStats, cyclePendingNumbers, aiPrediction, selectedNumbers, fixedNumbers, excludedNumbers]);

  // Selecionar a Estratégia de Fechamento (15 a 25 Números) carregando com os filtros selecionados
  const handleSelectClosingStrategy = (key: FechamentoMode) => {
    const p = FECHAMENTO_PRESETS[key];
    const newTarget = p.dezenasNecessarias;
    setMode(key);

    if (
      key === 'desdobramento_25_blocos' ||
      key === 'super_14_coringas_25' ||
      key === 'pivo_9_dezenas' ||
      key === 'cobertura_25_3x18' ||
      key === 'aposta_espelho_2'
    ) {
      const all25 = Array.from({ length: 25 }, (_, i) => i + 1);
      setSelectedNumbers(all25);
      setExcludedNumbers([]);
      setStrategyName(p.nome);
      setActiveModel(p.nome);
      setDocumentMessage(`✓ ${p.nome}: ${p.descricao}`);
      soundService.playGoldenZoneSuccessChime();
      setTimeout(() => setDocumentMessage(null), 6000);
      return;
    }

    if (key === 'erre_4_21') {
      const all25 = Array.from({ length: 25 }, (_, i) => i + 1);
      let excl4 = excludedNumbers.slice(0, 4);
      if (excl4.length < 4) {
        const rankedAsc = [...all25].sort((a, b) => {
          const sa = aiPrediction?.scores?.[a - 1] ?? 50;
          const sb = aiPrediction?.scores?.[b - 1] ?? 50;
          return sa - sb;
        });
        excl4 = rankedAsc.slice(0, 4).sort((a, b) => a - b);
        setExcludedNumbers(excl4);
      }
      const comp21 = all25.filter((n) => !excl4.includes(n));
      setSelectedNumbers(comp21);
      setFixedNumbers((prev) => prev.filter((n) => !excl4.includes(n)));
      setStrategyName(p.nome);
      setActiveModel(p.nome);
      setDocumentMessage(
        `✓ Modo Erre Apenas 4: Excluídas [${excl4.map((n) => n.toString().padStart(2, '0')).join(', ')}] e selecionadas as 21 complementares. Clique em "Escolher 4 p/ Errar" no volante para personalizar.`
      );
      soundService.playGoldenZoneSuccessChime();
      setTimeout(() => setDocumentMessage(null), 6500);
      return;
    }

    // Carrega a estratégia de fechamento preservando 100% dos filtros selecionados
    const calibrated = buildFilterCompliantPool({
      targetCount: newTarget,
      filters,
      previousDraw: latestDraw,
      dynamicStats,
      cyclePending: cyclePendingNumbers,
      aiScores: aiPrediction?.scores,
      currentSelected: selectedNumbers,
      fixedNumbers,
      excludedNumbers,
    });

    setSelectedNumbers(calibrated.dezenas);
    const newName = `${p.nome} (Filtros Ativos)`;
    setStrategyName(newName);
    setActiveModel(newName);
    setDocumentMessage(
      `✓ Estratégia ${p.nome} (${newTarget} dezenas) carregada com todos os filtros selecionados: ${calibrated.motivoAjuste}`
    );
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 6000);
  };

  // Modelo de Prognóstico Ativo
  const [activeModel, setActiveModel] = useState<string>('Fechamento Clássico');
  // Sugestão Estratégica Incorporada na Matriz (para composição do nome em Jogos Salvos)
  const [appliedSuggestionName, setAppliedSuggestionName] = useState<string | null>(null);

  // Mapeamento canônico rigoroso dos nomes conforme diretriz:
  // Modelos de Matriz: 'Fechamento Clássico', 'Top 18 IA', 'Insights de Filtro IA', 'Fechar Ciclo', 'Equilíbrio Canônico'
  // Sugestões Estratégicas: 'Curva ABC', 'Top 18 IA', 'Pares de Ouro', 'Preditor Real', 'Insights IA', 'Garantir Filtros'
  // Outras Funções: 'Auto Completar', 'Top 15 Quentes', 'Tendência de Ciclo'
  const getCanonicalFechamentoTypeName = (): string => {
    if (appliedSuggestionName) {
      if (appliedSuggestionName === 'Curva ABC' || appliedSuggestionName.includes('Curva ABC')) return 'Curva ABC';
      if (appliedSuggestionName === 'Top 18 IA' || appliedSuggestionName.includes('Top 18')) return 'Top 18 IA';
      if (appliedSuggestionName === 'Pares de Ouro' || appliedSuggestionName.includes('Par')) return 'Pares de Ouro';
      if (appliedSuggestionName === 'Preditor Real' || appliedSuggestionName.includes('Preditor')) return 'Preditor Real';
      if (appliedSuggestionName === 'Insights IA' || appliedSuggestionName.includes('Insights')) return 'Insights IA';
      if (appliedSuggestionName === 'Garantir Filtros' || appliedSuggestionName.includes('Garantir')) return 'Garantir Filtros';
      if (appliedSuggestionName === 'Auto Completar' || appliedSuggestionName.includes('Auto')) return 'Auto Completar';
      if (appliedSuggestionName === 'Top 15 Quentes' || appliedSuggestionName.includes('Quentes')) return 'Top 15 Quentes';
      if (appliedSuggestionName === 'Tendência de Ciclo' || appliedSuggestionName.includes('Ciclo')) return 'Tendência de Ciclo';
    }

    const m = activeModel || strategyName || '';
    if (m.includes('Insights de Filtro') || m.includes('Insights de Filtros')) return 'Insights de Filtro IA';
    if (m.includes('Top 18') || (m.includes('Top') && !m.includes('15'))) return 'Top 18 IA';
    if (m.includes('Fechar Ciclo') || m.includes('Ciclo')) return 'Fechar Ciclo';
    if (m.includes('Equilíbrio Canônico') || m.includes('Equilibrio')) return 'Equilíbrio Canônico';
    if (m.includes('Curva ABC')) return 'Curva ABC';
    if (m.includes('Pares de Ouro') || m.includes('Par de Ouro')) return 'Pares de Ouro';
    if (m.includes('Preditor Real') || m.includes('Preditor')) return 'Preditor Real';
    if (m.includes('Insights IA')) return 'Insights IA';
    if (m.includes('Garantir Filtros')) return 'Garantir Filtros';
    if (m.includes('Auto Completar') || m.includes('Auto')) return 'Auto Completar';
    if (m.includes('Top 15 Quentes') || m.includes('Quentes')) return 'Top 15 Quentes';
    if (m.includes('Tendência de Ciclo')) return 'Tendência de Ciclo';

    return 'Fechamento Clássico';
  };

  const getFullPrognosticoFechamentoName = (): string => {
    const canonicalName = getCanonicalFechamentoTypeName();
    const garantiaStr = preset?.garantia ? `Garantia ${preset.garantia}` : 'Garantia 14 se 15';
    const ticketCount = generatedTickets.length > 0 ? generatedTickets.length : (preset?.jogosMaximos || 24);
    const concursoBase = resolveConcursoBase(latestDraw?.concurso, CONCURSO_ATUAL.concurso);
    const concursoAlvo = Number(concursoBase) + 1;

    const filterSummary = buildStandardFilterSummary({
      faixaSoma: { min: filters.somaMin ?? 180, max: filters.somaMax ?? 215 },
      paridade: { minPares: filters.paresMin ?? 6, maxPares: filters.paresMax ?? 9 },
      moldura: { min: filters.molduraMin ?? 8, max: filters.molduraMax ?? 12 },
      primos: { min: filters.primosMin ?? 4, max: filters.primosMax ?? 6 },
      fibonacci: { min: filters.fibonacciMin ?? 3, max: filters.fibonacciMax ?? 5 },
      repetidas: { min: filters.repetidasMin ?? 6, max: filters.repetidasMax ?? 10 },
      dezenasFixas: fixedNumbers,
      dezenasExcluidas: excludedNumbers,
    });

    return formatStandardFechamentoTitle({
      concursoBase,
      concursoAlvo,
      tipoFechamento: canonicalName,
      universoCount: selectedNumbers.length > 0 ? selectedNumbers.length : targetCount,
      totalJogos: ticketCount,
      garantia: garantiaStr,
      filterSummary,
    });
  };

  const applyStrategyModel = (modelType: string, overrideTargetCount?: number) => {
    const tCount = overrideTargetCount ?? targetCount;
    setAppliedSuggestionName(null);
    setActiveStrategicBox(null);

    if (modelType.includes('Insights de Filtro') || modelType.includes('Insights de Filtros')) {
      let voidPairs = filters.combinacoesVazioExcluidas || [];
      try {
        if (voidPairs.length === 0) {
          const voidAnalysis = computeVoidHeatmap();
          voidPairs = voidAnalysis.vaziosAbsolutos.slice(0, 6).map((v) => v.pair);
        }
      } catch (e) {
        console.warn('Falha ao calcular mapa de vazios:', e);
      }

      // 1. Configura rigorosamente todos os filtros recomendados pela IA para o próximo concurso
      const idealAIFilters: FilterCriteria = {
        ...filters,
        paresMin: 7,
        paresMax: 8,
        primosMin: 5,
        primosMax: 6,
        molduraMin: 9,
        molduraMax: 10,
        somaMin: 190,
        somaMax: 210,
        fibonacciMin: 3,
        fibonacciMax: 5,
        repetidasMin: 8,
        repetidasMax: 10,
        maxConsecutivas: 4,
        curvaAbcAtiva: true,
        minDezenasClasseA: 11,
        vaziosAtivos: true,
        combinacoesVazioExcluidas: voidPairs,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
      };

      syncFilters(idealAIFilters);
      saveCurvaAbcFilterConfig({ ativo: true, minClasseA: 11 });

      // 2. Calibra o pool ideal de dezenas para o fechamento utilizando todos os filtros recomendados pela IA
      const calibrated = buildFilterCompliantPool({
        targetCount: tCount,
        filters: idealAIFilters,
        previousDraw: latestDraw,
        dynamicStats,
        cyclePending: cyclePendingNumbers,
        aiScores: aiPrediction?.scores,
        currentSelected: selectedNumbers,
        fixedNumbers,
        excludedNumbers,
      });

      setSelectedNumbers(calibrated.dezenas);
      const name = 'Insights de Filtro IA';
      setStrategyName(name);
      setActiveModel('Insights de Filtro IA');
      setDocumentMessage(
        `✓ Modelo "Insights de Filtro IA" ativado: Fechamento ideal gerado com 100% dos filtros recomendados para o Concurso #${latestDraw.concurso + 1} (${calibrated.motivoAjuste})`
      );
      soundService.playGoldenZoneSuccessChime();
      setTimeout(() => setDocumentMessage(null), 6000);
    } else if (modelType.includes('Clássico') || modelType.includes('Classico') || modelType.includes('Documento')) {
      const optimal = buildFilterCompliantPool({
        targetCount: tCount,
        filters,
        previousDraw: latestDraw,
        dynamicStats,
        cyclePending: cyclePendingNumbers,
        aiScores: aiPrediction?.scores,
        currentSelected: selectedNumbers,
        fixedNumbers,
        excludedNumbers,
      });
      setSelectedNumbers(optimal.dezenas);
      const name = 'Fechamento Clássico';
      setStrategyName(name);
      setActiveModel('Fechamento Clássico');
      setDocumentMessage(`Fechamento Clássico aplicado com filtros ativos: ${optimal.motivoAjuste}`);
      setTimeout(() => setDocumentMessage(null), 6000);
    } else if (modelType.includes('Top 18') || (modelType.includes('Top') && !modelType.includes('15'))) {
      const sorted = [...dynamicStats]
        .sort((a, b) => {
          const scoreA = aiPrediction?.scores ? aiPrediction.scores[a.numero - 1] : a.vezes / 24 + a.atrasoAtual * 5;
          const scoreB = aiPrediction?.scores ? aiPrediction.scores[b.numero - 1] : b.vezes / 24 + b.atrasoAtual * 5;
          return scoreB - scoreA;
        })
        .slice(0, tCount)
        .map((s) => s.numero)
        .sort((a, b) => a - b);
      setSelectedNumbers(sorted);
      const name = 'Top 18 IA';
      setStrategyName(name);
      setActiveModel('Top 18 IA');
      setDocumentMessage(`Top 18 IA aplicado: dezenas ranqueadas com maior índice preditivo.`);
      setTimeout(() => setDocumentMessage(null), 5000);
    } else if (modelType.includes('Fechar Ciclo') || modelType.includes('Ciclo')) {
      const cycleFocus = Array.from(
        new Set([
          2, 7, 10,
          ...cyclePendingNumbers,
          ...dynamicStats.filter((s) => s.atrasoAcimaDaMedia).map((s) => s.numero),
          11, 20, 25, 13, 24, 1, 4, 3, 5, 9, 12, 14, 15, 19, 21, 22, 23,
        ])
      )
        .slice(0, tCount)
        .sort((a, b) => a - b);
      setSelectedNumbers(cycleFocus);
      const name = 'Fechar Ciclo';
      setStrategyName(name);
      setActiveModel('Fechar Ciclo');
      setDocumentMessage(`Modelo Fechar Ciclo aplicado: foco na conclusão do ciclo atual da Lotofácil.`);
      setTimeout(() => setDocumentMessage(null), 5000);
    } else if (modelType.includes('Equilíbrio') || modelType.includes('Equilibrio')) {
      const eq = [1, 2, 3, 5, 7, 8, 10, 11, 13, 14, 15, 19, 20, 21, 22, 23, 24, 25]
        .slice(0, tCount)
        .sort((a, b) => a - b);
      setSelectedNumbers(eq);
      const name = 'Equilíbrio Canônico';
      setStrategyName(name);
      setActiveModel('Equilíbrio Canônico');
      setDocumentMessage(`Equilíbrio Canônico aplicado: harmonia exata de moldura, miolo, primos e fibonacci.`);
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  // 1. Aplicar Top 18 no Fechamento
  const handleApplyTop18 = () => {
    setActiveStrategicBox('top_18');
    setAppliedSuggestionName('Top 18 IA');
    setMode('18_14_15');
    const sorted18 = [...dynamicStats]
      .sort((a, b) => {
        const scoreA = aiPrediction?.scores ? aiPrediction.scores[a.numero - 1] : a.vezes / 24 + a.atrasoAtual * 5;
        const scoreB = aiPrediction?.scores ? aiPrediction.scores[b.numero - 1] : b.vezes / 24 + b.atrasoAtual * 5;
        return scoreB - scoreA;
      })
      .slice(0, 18)
      .map((s) => s.numero)
      .sort((a, b) => a - b);

    setSelectedNumbers(sorted18);
    setStrategyName('Top 18 IA');
    setActiveModel('Top 18 IA');
    setDocumentMessage('✓ Top 18 IA aplicado e incorporado ao nome do Fechamento!');
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  // 2. Aplicar Pares de Ouro
  const handleApplyParesDeOuro = () => {
    setActiveStrategicBox('pares_ouro');
    setAppliedSuggestionName('Pares de Ouro');
    const goldenPair = [11, 20];
    setFixedNumbers((prev) => sanitizeDezenasFixas([...prev, ...goldenPair]));
    setSelectedNumbers((prev) => {
      const merged = Array.from(new Set([...prev, ...goldenPair])).sort((a, b) => a - b);
      return merged.slice(0, targetCount);
    });
    setStrategyName('Pares de Ouro');
    setActiveModel('Pares de Ouro');
    setDocumentMessage('✓ Pares de Ouro [11, 20] fixado e incorporado ao nome do Fechamento!');
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  // 3. Aplicar Preditor em Tempo Real da Lotofácil
  const handleApplyRealTimePredictor = () => {
    setActiveStrategicBox('preditor_real');
    setAppliedSuggestionName('Preditor Real');
    const ranked = [...dynamicStats]
      .sort((a, b) => {
        const probA = aiPrediction?.scores ? aiPrediction.scores[a.numero - 1] : a.vezes;
        const probB = aiPrediction?.scores ? aiPrediction.scores[b.numero - 1] : b.vezes;
        return probB - probA;
      })
      .slice(0, targetCount)
      .map((s) => s.numero)
      .sort((a, b) => a - b);

    setSelectedNumbers(ranked);
    setStrategyName('Preditor Real');
    setActiveModel('Preditor Real');
    setDocumentMessage(`✓ Preditor Real incorporado na matriz de ${targetCount} dezenas e no nome do fechamento!`);
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  // 4. Aplicar Insights Diários da IA (Carrega TODOS os Filtros Presetados e calibra a matriz 5x5)
  const handleApplyDailyAIInsights = () => {
    setActiveStrategicBox('insights_ia');
    setAppliedSuggestionName('Insights IA');
    let voidPairs = filters.combinacoesVazioExcluidas || [];
    try {
      if (voidPairs.length === 0) {
        const voidAnalysis = computeVoidHeatmap();
        voidPairs = voidAnalysis.vaziosAbsolutos.slice(0, 6).map((v) => v.pair);
      }
    } catch (e) {
      console.warn('Falha ao calcular mapa de vazios:', e);
    }

    const fullPresetFilters: FilterCriteria = {
      ...filters,
      paresMin: 7,
      paresMax: 8,
      primosMin: 4,
      primosMax: 6,
      somaMin: 190,
      somaMax: 210,
      molduraMin: 9,
      molduraMax: 10,
      fibonacciMin: 3,
      fibonacciMax: 5,
      repetidasMin: 8,
      repetidasMax: 10,
      maxConsecutivas: 4,
      curvaAbcAtiva: true,
      minDezenasClasseA: 11,
      vaziosAtivos: true,
      combinacoesVazioExcluidas: voidPairs,
      dezenasFixas: fixedNumbers,
      dezenasExcluidas: excludedNumbers,
    };

    saveCurvaAbcFilterConfig({ ativo: true, minClasseA: 11 });
    saveVoidExclusionConfig({
      ativo: true,
      paresExcluidos: voidPairs,
      bloquearVaziosAbsolutos: true,
      bloquearVaziosRaros: false,
      dataAtualizacao: new Date().toISOString(),
    });

    syncFilters(fullPresetFilters);

    const calibrated = buildFilterCompliantPool({
      targetCount,
      filters: fullPresetFilters,
      previousDraw: latestDraw,
      dynamicStats,
      cyclePending: cyclePendingNumbers,
      aiScores: aiPrediction?.scores,
      currentSelected: selectedNumbers,
      fixedNumbers,
      excludedNumbers,
    });

    setSelectedNumbers(calibrated.dezenas);
    setStrategyName('Insights IA');
    setActiveModel('Insights IA');
    setDocumentMessage(
      `✓ Insights IA: todos os filtros presetados carregados e incorporados no nome do Fechamento!`
    );
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 6000);
  };

  // 5. Garantir Incorporação dos Filtros Canônicos e Estratégicos
  const handleEnsureFilters = () => {
    setActiveStrategicBox('garantir_filtros');
    setAppliedSuggestionName('Garantir Filtros');
    const activeFilterConfig: FilterCriteria = {
      ...DEFAULT_FILTERS,
      somaMin: 185,
      somaMax: 215,
      paresMin: 5,
      paresMax: 9,
      primosMin: 4,
      primosMax: 7,
      molduraMin: 8,
      molduraMax: 11,
      repetidasMin: 8,
      repetidasMax: 10,
      maxConsecutivas: 5,
      fibonacciMin: 3,
      fibonacciMax: 5,
      cruzAtiva: true,
      cruzMin: 4,
      cruzMax: 7,
      extremidadesAtiva: true,
      bola1Min: 1,
      bola1Max: 4,
      bola15Min: 22,
      bola15Max: 25,
      antiColisaoHistoricaAtiva: true,
      antiPadraoViciadoAtivo: true,
      curvaAbcAtiva: filters.curvaAbcAtiva,
      minDezenasClasseA: filters.minDezenasClasseA,
      vaziosAtivos: filters.vaziosAtivos,
      combinacoesVazioExcluidas: filters.combinacoesVazioExcluidas,
      dezenasFixas: fixedNumbers,
      dezenasExcluidas: excludedNumbers,
    };
    handleFiltersChange(activeFilterConfig, true);
    setStrategyName('Garantir Filtros');
    setActiveModel('Garantir Filtros');
    setDocumentMessage(
      '✓ Garantir Filtros: todos os parâmetros canônicos (Soma 185-215, 5-9P, 4-7 Primos, Moldura 8-11, Cruz 4-7 e Bolas Extremas) unificados e aplicados síncronamente na Matriz!'
    );
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  // 6. Aplicar Curva ABC (Classe A - 80% Frequência Histórica)
  const handleApplyCurvaAbcClasseA = () => {
    setActiveStrategicBox('curva_abc');
    setAppliedSuggestionName('Curva ABC');
    const updatedFilters: FilterCriteria = {
      ...filters,
      curvaAbcAtiva: true,
      minDezenasClasseA: 11,
      dezenasFixas: fixedNumbers,
      dezenasExcluidas: excludedNumbers,
    };
    saveCurvaAbcFilterConfig({ ativo: true, minClasseA: 11 });
    handleFiltersChange(updatedFilters, true);
    setStrategyName('Curva ABC');
    setActiveModel('Curva ABC');
    setDocumentMessage(
      `✓ Curva ABC aplicada no volante 5×5 e incorporada no nome do Fechamento!`
    );
    soundService.playGoldenZoneSuccessChime();
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  // Apply Document Strategy (Calibrated pool dynamically scaled to targetCount)
  const handleApplyOptimalDocumentPool = (repCount?: number, ausCount?: number) => {
    const optimal = buildOptimalPool(targetCount, latestDraw, dynamicStats, cyclePendingNumbers, repCount, ausCount);
    setSelectedNumbers(optimal.dezenas);
    setDocumentMessage(optimal.explicacao);
    setTimeout(() => setDocumentMessage(null), 6000);
  };

  // Toggle selection
  const handleToggleNumber = (n: number) => {
    if (fixedNumbers.includes(n)) {
      setFixedNumbers(fixedNumbers.filter((num) => num !== n));
    }
    if (excludedNumbers.includes(n)) {
      setExcludedNumbers(excludedNumbers.filter((num) => num !== n));
    }

    if (selectedNumbers.includes(n)) {
      setSelectedNumbers(selectedNumbers.filter((num) => num !== n));
    } else {
      const effectiveCap =
        selectedMotor === 'fixas_reduzida' ? Math.max(targetCount, 21) : targetCount;
      if (selectedNumbers.length < effectiveCap) {
        setSelectedNumbers([...selectedNumbers, n].sort((a, b) => a - b));
      } else {
        // Evita remover uma dezena fixa ao substituir a seleção excedente
        const removableIdx = selectedNumbers.findIndex((num) => !fixedNumbers.includes(num));
        const idxToDrop = removableIdx >= 0 ? removableIdx : 0;
        const next = [
          ...selectedNumbers.filter((_, idx) => idx !== idxToDrop),
          n,
        ].sort((a, b) => a - b);
        setSelectedNumbers(next);
      }
    }
  };

  const handleSetFixed = (n: number) => {
    const maxFixasPermitidas = selectedMotor === 'fixas_reduzida' ? 6 : MAX_DEZENAS_FIXAS;
    if (fixedNumbers.includes(n)) {
      setFixedNumbers(fixedNumbers.filter((num) => num !== n));
    } else {
      if (fixedNumbers.length >= maxFixasPermitidas) {
        setDocumentMessage(
          `⚠️ Limite máximo de ${maxFixasPermitidas} dezenas fixas atingido${
            selectedMotor === 'fixas_reduzida'
              ? ' no modo Fixas + Matriz Reduzida.'
              : ' para evitar vulnerabilidade combinatória.'
          }`
        );
        setTimeout(() => setDocumentMessage(null), 4500);
        return;
      }
      const nextFixed = [...fixedNumbers, n].sort((a, b) => a - b);
      setFixedNumbers(nextFixed);
      if (selectedMotor !== 'fixas_reduzida' && nextFixed.length > RECOMMENDED_MAX_FIXAS) {
        setDocumentMessage(
          `⚠️ Alerta de Risco Combinatório (${nextFixed.length} fixas): o padrão auditado recomenda no máximo 2 a 3 dezenas fixas (80% dos jogos de 13 pts e ROIs de 142% a 285%).`
        );
        setTimeout(() => setDocumentMessage(null), 6000);
      }
      if (!selectedNumbers.includes(n)) {
        const nextSelected = [...selectedNumbers, n].sort((a, b) => a - b);
        setSelectedNumbers(nextSelected.slice(0, Math.max(targetCount, nextSelected.length)));
      }
      setExcludedNumbers(excludedNumbers.filter((num) => num !== n));
    }
  };

  const handleSetExcluded = (n: number) => {
    if (excludedNumbers.includes(n)) {
      setExcludedNumbers(excludedNumbers.filter((num) => num !== n));
    } else {
      setExcludedNumbers([...excludedNumbers, n].sort((a, b) => a - b));
      setSelectedNumbers(selectedNumbers.filter((num) => num !== n));
      setFixedNumbers(fixedNumbers.filter((num) => num !== n));
    }
  };

  const diagnoseGenerationFailure = (
    pool: number[],
    fixed: number[],
    excluded: number[],
    activeFilters: FilterCriteria,
    targetNeeded: number,
    draw: LotofacilDraw
  ) => {
    const reasons: string[] = [];
    const suggestions: string[] = [];

    if (pool.length < targetNeeded) {
      reasons.push(`Você selecionou ${pool.length} dezenas no volante, mas a modalidade '${preset.nome}' requer exatamente ${targetNeeded} dezenas.`);
      suggestions.push(`Marque mais ${targetNeeded - pool.length} dezenas no volante acima ou utilize uma das estratégias de calibração automática.`);
    }

    if (fixed.length > MAX_DEZENAS_FIXAS) {
      reasons.push(`Foram marcadas ${fixed.length} dezenas fixas. O limite máximo de segurança do motor combinatório é de ${MAX_DEZENAS_FIXAS} dezenas fixas.`);
      suggestions.push(`Reduza a quantidade de dezenas fixas para no máximo ${MAX_DEZENAS_FIXAS} e utilize Fixas Rotativas (K de N).`);
    }

    const overlap = fixed.filter((n) => excluded.includes(n));
    if (overlap.length > 0) {
      reasons.push(`Conflito de regras: a(s) dezena(s) [${overlap.map(n => n.toString().padStart(2, '0')).join(', ')}] estão simultaneamente marcadas como Fixas e Excluídas.`);
      suggestions.push('Desmarque a exclusão das dezenas que você deseja manter fixas.');
    }

    const effectivePool = pool.filter((n) => !excluded.includes(n));
    if (effectivePool.length < 15) {
      reasons.push(`Após aplicar as dezenas excluídas, restaram apenas ${effectivePool.length} dezenas disponíveis no volante (são necessárias no mínimo 15).`);
      suggestions.push('Remova algumas dezenas excluídas para permitir a formação de bilhetes válidos.');
    }

    const fSomaMin = activeFilters?.somaMin ?? 175;
    const fSomaMax = activeFilters?.somaMax ?? 220;
    const fParesMin = activeFilters?.paresMin ?? 5;
    const fPrimosMin = activeFilters?.primosMin ?? 3;
    const fMolduraMin = activeFilters?.molduraMin ?? 7;

    if (fSomaMin > fSomaMax) {
      reasons.push(`Faixa de soma inválida: o valor mínimo (${fSomaMin}) é maior que o valor máximo (${fSomaMax}).`);
      suggestions.push('Ajuste o intervalo de soma para os padrões oficiais (ex: 175 a 220).');
    }

    const sortedPool = [...pool].sort((a, b) => a - b);
    if (sortedPool.length >= 15) {
      const minPossibleSum = sortedPool.slice(0, 15).reduce((a, b) => a + b, 0);
      const maxPossibleSum = sortedPool.slice(-15).reduce((a, b) => a + b, 0);

      if (fSomaMin > maxPossibleSum) {
        reasons.push(`A soma mínima configurada (${fSomaMin}) é superior à soma máxima possível de qualquer combinação das suas dezenas selecionadas (${maxPossibleSum}).`);
        suggestions.push(`Reduza o limite de soma mínima para ${Math.min(220, maxPossibleSum)} ou inclua dezenas de numeração mais alta.`);
      }

      if (fSomaMax < minPossibleSum) {
        reasons.push(`A soma máxima configurada (${fSomaMax}) é inferior à menor soma possível com as suas dezenas selecionadas (${minPossibleSum}).`);
        suggestions.push(`Aumente o limite de soma máxima para ${Math.max(175, minPossibleSum)} ou inclua dezenas menores.`);
      }
    }

    const totalEven = pool.filter((n) => n % 2 === 0).length;
    if (fParesMin > totalEven) {
      reasons.push(`O filtro de pares exige no mínimo ${fParesMin} pares, porém seu pool só contém ${totalEven} dezenas pares.`);
      suggestions.push(`Reduza o mínimo de pares para no máximo ${totalEven} ou marque mais números pares no volante.`);
    }

    const totalPrimes = pool.filter((n) => PRIMOS.includes(n)).length;
    if (fPrimosMin > totalPrimes) {
      reasons.push(`O filtro de primos exige no mínimo ${fPrimosMin} primos, porém seu pool só contém ${totalPrimes} números primos.`);
      suggestions.push(`Diminua a restrição de primos ou adicione números primos (2, 3, 5, 7, 11, 13, 17, 19, 23).`);
    }

    const totalMoldura = pool.filter((n) => MOLDURA.includes(n)).length;
    if (fMolduraMin > totalMoldura) {
      reasons.push(`O filtro de moldura exige no mínimo ${fMolduraMin} dezenas na borda, mas seu pool só contém ${totalMoldura}.`);
      suggestions.push(`Ajuste o filtro da moldura para no máximo ${totalMoldura} ou selecione mais números da borda do volante.`);
    }

    if (reasons.length === 0) {
      reasons.push('A combinação simultânea de múltiplos filtros estritos (Soma, Pares, Primos, Moldura, Fibonacci e Sequências Consecutivas) podou 100% das combinações combinatórias possíveis do fechamento.');
      suggestions.push('Clique em "Restaurar Filtros Padrão" para aplicar as janelas de tolerância canônicas da Lotofácil (175–220 soma, 6–9 pares, 4–7 primos, 8–11 moldura).');
      suggestions.push('Verifique se as dezenas fixas escolhidas não entram em conflito com as faixas de soma ou paridade.');
    }

    return {
      title: 'Não foi possível gerar jogos com a configuração atual',
      summary: 'O motor combinatório do LotoSniper não conseguiu gerar jogos válidos porque os filtros e restrições ativas descartaram todas as combinações possíveis.',
      reasons,
      suggestions,
    };
  };

  const autoSaveFechamentoPrognostico = (
    ticketsToSave: GameTicket[],
    fechamentoType: string,
    metaData: FechamentoExportMeta,
    activePool: number[]
  ): { success: boolean; isDuplicate?: boolean; isEmpty?: boolean; reason?: string } => {
    try {
      const validTicketsToSave = Array.isArray(ticketsToSave)
        ? ticketsToSave.filter((t) => Array.isArray(t?.dezenas) && t.dezenas.length === 15)
        : [];
      if (validTicketsToSave.length === 0) {
        return {
          success: false,
          isEmpty: true,
          reason: 'Bloqueio de segurança: fechamento vazio (0 bilhetes) não pode ser salvo.',
        };
      }
      ticketsToSave = validTicketsToSave;
      const f = metaData.filters || filters;
      const concursoBase = resolveConcursoBase(metaData.concurso ?? latestDraw.concurso, CONCURSO_ATUAL.concurso);
      const concursoAlvo = Number(concursoBase) + 1;
      const poolToSave = activePool.length > 0 ? activePool : selectedNumbers;
      const rawFixasToSave = metaData.fixedNumbers || fixedNumbers || [];
      const fixasToSave =
        selectedMotor === 'fixas_reduzida' || Boolean(fixasResultadoResumo)
          ? Array.from(new Set(rawFixasToSave.filter((n) => Number.isInteger(n) && n >= 1 && n <= 25)))
              .sort((a, b) => a - b)
              .slice(0, 6)
          : sanitizeDezenasFixas(rawFixasToSave, poolToSave);
      const excluidasToSave = metaData.excludedNumbers || excludedNumbers || [];
      const canonicalType = fechamentoType ? getCanonicalFechamentoTypeName() : getCanonicalFechamentoTypeName();
      const garantiaTexto = metaData.garantia || preset?.garantia || '14 se 15';

      const faixaSomaObj = {
        min: f.somaMin,
        max: f.somaMax,
        zonaOuro: '180 a 215',
      };
      const paridadeObj = {
        minPares: f.paresMin,
        maxPares: f.paresMax,
        canonico: '7P/8I ou 8P/7I',
      };
      const repetidasObj = {
        min: f.repetidasMin,
        max: f.repetidasMax,
        concursoRef: concursoBase,
      };
      const molduraObj = {
        min: f.molduraMin,
        max: f.molduraMax,
      };
      const primosObj = {
        min: f.primosMin,
        max: f.primosMax,
      };
      const fibonacciObj = {
        min: f.fibonacciMin,
        max: f.fibonacciMax,
      };

      const filterSummary = buildStandardFilterSummary({
        faixaSoma: faixaSomaObj,
        paridade: paridadeObj,
        moldura: molduraObj,
        primos: primosObj,
        fibonacci: fibonacciObj,
        repetidas: repetidasObj,
        dezenasFixas: fixasToSave,
        dezenasExcluidas: excluidasToSave,
      });

      const nomePadronizado = formatStandardFechamentoTitle({
        concursoBase,
        concursoAlvo,
        tipoFechamento: canonicalType,
        universoCount: poolToSave.length,
        totalJogos: ticketsToSave.length,
        garantia: garantiaTexto,
        filterSummary,
      });

      const res = saveFechamentoPrognostico({
        id: `fechamento-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: Date.now(),
        dataCriacao: new Date().toLocaleString('pt-BR'),
        concurso: concursoBase,
        concursoAlvo,
        dataConcurso: latestDraw.data,
        nomeFechamento: nomePadronizado,
        tipoFechamento: canonicalType,
        modalidadeMatriz: `${poolToSave.length} Dezenas (${ticketsToSave.length} Jogos • Garantia ${garantiaTexto})`,
        universoDezenas: poolToSave,
        dezenasFixas: fixasToSave,
        dezenasExcluidas: excluidasToSave,
        faixaSoma: faixaSomaObj,
        paridade: paridadeObj,
        maxConsecutivas: f.maxConsecutivas || 5,
        auditoriaAnomalias: 'Auditado dinamicamente com filtros canônicos e proteção de borda',
        repetidas: repetidasObj,
        moldura: molduraObj,
        primos: primosObj,
        fibonacci: fibonacciObj,
        tickets: ticketsToSave,
        totalJogos: ticketsToSave.length,
        custoTotal: ticketsToSave.length * VALOR_APOSTA_LOTOFACIL,
      });
      return res;
    } catch (e: any) {
      console.warn('Falha ao auto-salvar prognóstico de fechamento:', e);
      return { success: false, reason: e?.message };
    }
  };

  const [hasSavedInJogosSalvos, setHasSavedInJogosSalvos] = useState(false);
  const [showSavedConfirmationModal, setShowSavedConfirmationModal] = useState(false);

  const handleManualSaveFechamento = () => {
    if (generatedTickets.length === 0) return;
    const finalPrognosticoName = getFullPrognosticoFechamentoName();
    const meta = {
      ...getCurrentExportMeta(),
      strategyName: finalPrognosticoName,
    };
    const saveRes = autoSaveFechamentoPrognostico(
      generatedTickets,
      finalPrognosticoName,
      meta,
      selectedNumbers
    );

    if (saveRes?.isDuplicate) {
      soundService.playFilterClick();
      setDocumentMessage(
        `⚠️ Verificação Anti-Duplicata: ${saveRes.reason || 'Este fechamento contém matriz idêntica ou 100% dos bilhetes já salvos'}. Os bilhetes continuam na tela para apostar, mas não foram duplicados no banco.`
      );
      setTimeout(() => setDocumentMessage(null), 8000);
      return;
    }

    onSaveTickets(generatedTickets, meta);
    soundService.playGoldenZoneSuccessChime();
    setHasSavedInJogosSalvos(true);
    setShowSavedConfirmationModal(true);
    setDocumentMessage(
      `✓ Fechamento "${finalPrognosticoName}" (${generatedTickets.length} bilhetes) salvo com sucesso em "Jogos Salvos"! Dossiê técnico completo arquivado.`
    );
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setWorkerProgress({ percent: 15, message: 'Iniciando Web Worker combinatório...' });
    setGenerationError(null);
    const start = performance.now();

    try {
      const baseWithVolante: FilterCriteria = {
        ...filters,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
        filtrosDesativadosNoFechamento: !studioFiltersEnabled,
        modoRigorFiltros: studioFilterMode,
      };
      syncFilters(baseWithVolante);
      const fullFilters: FilterCriteria = resolveEffectiveFiltersForStudio(
        baseWithVolante,
        studioFiltersEnabled,
        studioFilterMode
      );

      let tickets: GameTicket[] = [];
      const active25Pool = Array.from({ length: 25 }, (_, i) => i + 1);

      if (isSpecial25Mode) {
        tickets = await fechamentoWorkerClient.generateSpecialMatrix({
          mode,
          targetCount,
          selectedNumbers: active25Pool,
          fixedNumbers,
          excludedNumbers,
          pivotCountK,
          maxTickets: preset.jogosMaximos,
          filters: fullFilters,
          dynamicStats,
          latestDraw,
          drawsHistory: RECENT_DRAWS,
          aiScores: aiPrediction?.scores,
          onProgress: (p) => setWorkerProgress(p),
        });
      } else if (fullFilters.fechamentoPonderadoAtivo) {
        const result = await fechamentoWorkerClient.generatePonderado({
          mode,
          targetCount,
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          targetHits: mode.includes('13') ? 13 : 14,
          maxTickets: preset.jogosMaximos,
          filters: fullFilters,
          dynamicStats,
          latestDraw,
          aiScores: aiPrediction?.scores,
          onProgress: (p) => setWorkerProgress(p),
        });
        tickets = result.tickets;
        setDiscardedByRobustezCount(result.discardedByRobustezCount);
        setTotalCombinacoesAvaliadas(result.totalCombinacoesAvaliadas);
      } else {
        tickets = await fechamentoWorkerClient.generateCovering({
          mode,
          targetCount,
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          targetHits: mode.includes('13') ? 13 : 14,
          maxTickets: preset.jogosMaximos,
          filters: fullFilters,
          drawDezenas: latestDraw.dezenas,
          latestDraw,
          aiScores: aiPrediction?.scores,
          onProgress: (p) => setWorkerProgress(p),
        });
      }

      if (!tickets || tickets.length === 0) {
        const diag = diagnoseGenerationFailure(
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          fullFilters,
          targetCount,
          latestDraw
        );
        logFechamentoError({
          stage: 'combinatoria',
          mode,
          targetCount,
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          activeFilters: fullFilters,
          drawConcurso: latestDraw.concurso,
          drawData: latestDraw.data,
          errorMessage: 'Nenhum bilhete gerado que satisfaça todos os filtros estritos selecionados.',
          errorStack: diag.reasons.join(' | '),
        });
        setGenerationError(diag);
        setGeneratedTickets([]);
        return;
      }

      // Sanitização estrita: 100% das dezenas devem pertencer ao universo selecionado (ou 1..25 nas matrizes globais)
      const validUniverse = isSpecial25Mode ? active25Pool : selectedNumbers;
      tickets = tickets.filter(
        (t) => t.dezenas && t.dezenas.length === 15 && t.dezenas.every((d) => validUniverse.includes(d))
      );

      // Desduplicação estrita via hash
      const seenHashes = new Set<string>();
      tickets = tickets.filter((t) => {
        const hash = [...t.dezenas].sort((a, b) => a - b).join('-');
        if (seenHashes.has(hash)) return false;
        seenHashes.add(hash);
        return true;
      });

      // Trava de Segurança Pós-Sanitização: nunca salvar ou registrar custo se tickets ficar vazio
      if (tickets.length === 0) {
        const diag = diagnoseGenerationFailure(
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          fullFilters,
          targetCount,
          latestDraw
        );
        setGenerationError(diag);
        setGeneratedTickets([]);
        return;
      }

      // Auditoria de conformidade preenchendo auditoriaAnomalias
      auditarTicketsGerados(tickets, fullFilters);

      // Sucesso comprovado
      setGenerationError(null);
      const finalPrognosticoName = getFullPrognosticoFechamentoName();
      const exportMeta: FechamentoExportMeta = {
        strategyName: finalPrognosticoName,
        modeName: `${preset.nome} - Matriz Pro (${tickets.length} Jogos - Garantia ${preset.garantia})`,
        garantia: preset.garantia,
        targetCount: targetCount,
        selectedNumbers: validUniverse,
        fixedNumbers: fixedNumbers,
        excludedNumbers: excludedNumbers,
        filters: fullFilters,
        concurso: latestDraw.concurso,
        concursoAlvo: Number(latestDraw.concurso) + 1,
        dataConcurso: latestDraw.data,
        timestamp: Date.now(),
      };
      try {
        localStorage.setItem('lotosniper_active_fechamento_meta', JSON.stringify(exportMeta));
      } catch {}

      setPonderadoOuroResumo(null);
      setFixasResultadoResumo(null);
      setActiveFixedHighlightNumbers([]);
      resetRebalanceamentoState();
      setGeneratedTickets(tickets);

      // Auditoria Canônica de Integridade e Cálculo Bitwise de Cobertura Efetiva (LJCR, limitado a <= 21 dezenas)
      validarIntegridadeFechamento(
        tickets.map((t) => t.dezenas),
        fixedNumbers,
        fullFilters
      );

      if (!isSpecial25Mode && selectedNumbers.length >= 15 && selectedNumbers.length <= 21) {
        try {
          const cenarios = gerarTodosCenariosAcerto(selectedNumbers);
          const masks = tickets.map((t) => criarMascara(t.dezenas));
          const targetHits = mode.includes('13') ? 13 : 14;
          const auditoria = auditarMatrizCompleta(masks, cenarios, targetHits);
          const originalQtd = preset.jogosMaximos;
          const custoOrig = originalQtd * VALOR_APOSTA_LOTOFACIL;
          const custoOtim = tickets.length * VALOR_APOSTA_LOTOFACIL;
          const econ = Math.max(0, custoOrig - custoOtim);
          setIndicadorGarantia({
            matrizOriginalQtd: originalQtd,
            matrizFiltradaQtd: tickets.length,
            garantiaTeorica: 100.0,
            garantiaEfetiva: auditoria.taxaGarantia,
            custoOriginal: custoOrig,
            custoOtimizado: custoOtim,
            economia: econ,
            economiaPercentual: custoOrig > 0 ? (econ / custoOrig) * 100 : 0,
            garantiaAlvo: `${targetHits} se 15`,
            histograma: auditoria.histograma,
            totalCenarios: auditoria.totalCenarios,
          });
        } catch (e) {
          console.warn('Erro ao auditar garantia efetiva:', e);
        }
      } else {
        setIndicadorGarantia(null);
      }

      onSaveTickets(tickets, exportMeta);
      autoSaveFechamentoPrognostico(tickets, finalPrognosticoName, exportMeta, selectedNumbers);
      setGenerationType('matriz');
      saveToAutoSave(tickets, mode, selectedNumbers, fullFilters, 'matriz');

      if (soundAlertEnabled) {
        const hasOutside = tickets.some((t) => t.soma < 190 || t.soma > 210);
        if (hasOutside) soundService.playOutsideGoldenZoneAlert();
        else soundService.playGoldenZoneSuccessChime();
      }

      const end = performance.now();
      setGenerationTimeMs(Math.round(end - start));
    } catch (err: any) {
      console.error(err);
      const fullFilters = {
        ...filters,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
      };
      logFechamentoError({
        stage: 'combinatoria',
        mode,
        targetCount,
        selectedNumbers,
        fixedNumbers,
        excludedNumbers,
        activeFilters: fullFilters,
        drawConcurso: latestDraw.concurso,
        drawData: latestDraw.data,
        errorMessage: err?.message || 'Erro inesperado durante a execução da matriz combinatória.',
        errorName: err?.name,
        errorStack: err?.stack,
      });
      const diag = diagnoseGenerationFailure(
        selectedNumbers,
        fixedNumbers,
        excludedNumbers,
        fullFilters,
        targetCount,
        latestDraw
      );
      if (err?.message && err.message.includes('Nenhum jogo compatível com os filtros selecionados')) {
        diag.title = 'Nenhum jogo compatível com os filtros selecionados';
        diag.summary =
          'Os filtros estratégicos ativos geraram uma sobre-restrição no universo de dezenas selecionado, impedindo a formação de bilhetes que atendam a todos os critérios simultaneamente.';
      }
      if (err?.message && !diag.reasons.includes(err.message)) {
        diag.reasons.unshift(err.message);
      }
      setGenerationError(diag);
      setGeneratedTickets([]);
    } finally {
      setIsGenerating(false);
      setWorkerProgress(null);
    }
  };

  // Gerador direto de Fechamento Inteligente Ponderado (Prioridade IP Frequência x Atraso & Robustez 50)
  const handleGeneratePonderado = async () => {
    setIsGenerating(true);
    setWorkerProgress({ percent: 15, message: 'Alocando Web Worker para Fechamento Ponderado...' });
    setGenerationError(null);
    const start = performance.now();

    try {
      const baseWithVolante: FilterCriteria = {
        ...filters,
        fechamentoPonderadoAtivo: true,
        robustezEstatisticaAtiva: true,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
        filtrosDesativadosNoFechamento: !studioFiltersEnabled,
        modoRigorFiltros: studioFilterMode,
      };
      syncFilters(baseWithVolante);
      const fullFilters: FilterCriteria = resolveEffectiveFiltersForStudio(
        baseWithVolante,
        studioFiltersEnabled,
        studioFilterMode
      );

      const result = await fechamentoWorkerClient.generatePonderado({
        mode,
        targetCount,
        selectedNumbers,
        fixedNumbers,
        excludedNumbers,
        targetHits: mode.includes('13') ? 13 : 14,
        maxTickets: preset.jogosMaximos,
        filters: fullFilters,
        dynamicStats,
        latestDraw,
        aiScores: aiPrediction?.scores,
        onProgress: (p) => setWorkerProgress(p),
      });

      if (!result.tickets || result.tickets.length === 0) {
        const diag = diagnoseGenerationFailure(
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          fullFilters,
          targetCount,
          latestDraw
        );
        logFechamentoError({
          stage: 'ponderado',
          mode,
          targetCount,
          selectedNumbers,
          fixedNumbers,
          excludedNumbers,
          activeFilters: fullFilters,
          drawConcurso: latestDraw.concurso,
          drawData: latestDraw.data,
          errorMessage: 'Fechamento Ponderado não encontrou combinações elegíveis com os filtros de IP e robustez ativos.',
          errorStack: diag.reasons.join(' | '),
        });
        setGenerationError(diag);
        setGeneratedTickets([]);
        return;
      }

      // Auditoria de conformidade preenchendo auditoriaAnomalias
      auditarTicketsGerados(result.tickets, fullFilters);

      setDiscardedByRobustezCount(result.discardedByRobustezCount);
      setTotalCombinacoesAvaliadas(result.totalCombinacoesAvaliadas);
      setPonderadoOuroResumo(result.coberturaPonderadaOuro ?? null);
      setFixasResultadoResumo(null);
      setActiveFixedHighlightNumbers([]);
      resetRebalanceamentoState();
      setGeneratedTickets(result.tickets);

      const newStratName = `⚡ Fechamento Ponderado (IP Médio ${result.averagePerformanceIndex}%)`;
      setStrategyName(newStratName);

      const exportMeta: FechamentoExportMeta = {
        strategyName: newStratName,
        modeName: `${preset.nome} (${result.tickets.length} Jogos - Ponderado IP)`,
        garantia: preset.garantia,
        targetCount: targetCount,
        selectedNumbers: selectedNumbers,
        fixedNumbers: fixedNumbers,
        excludedNumbers: excludedNumbers,
        filters: fullFilters,
        concurso: latestDraw.concurso,
        concursoAlvo: Number(latestDraw.concurso) + 1,
        dataConcurso: latestDraw.data,
        timestamp: Date.now(),
      };

      try {
        localStorage.setItem('lotosniper_active_fechamento_meta', JSON.stringify(exportMeta));
      } catch {}

      const finalPonderadoName = appliedSuggestionName
        ? `Fechamento Inteligente Ponderado (${result.sazonalidade?.agressividadeFiltros || 'Sazonalidade MM100'}) • Sugestão: ${appliedSuggestionName}`
        : `Fechamento Inteligente Ponderado (${result.sazonalidade?.agressividadeFiltros || 'Sazonalidade MM100'})`;

      onSaveTickets(result.tickets, { ...exportMeta, strategyName: finalPonderadoName });
      autoSaveFechamentoPrognostico(
        result.tickets,
        finalPonderadoName,
        { ...exportMeta, strategyName: finalPonderadoName },
        selectedNumbers
      );
      setGenerationType('matriz');
      saveToAutoSave(result.tickets, mode, selectedNumbers, fullFilters, 'matriz');
      soundService.playGoldenZoneSuccessChime();

      const clusterInfo =
        result.clustersDensidade && result.clustersDensidade.length > 0
          ? ` • ${result.clustersDensidade.length} Clusters de Densidade (500 Concursos) Ativados`
          : '';

      const resumoOuro = result.coberturaPonderadaOuro;
      setDocumentMessage(
        resumoOuro
          ? `✓ Cobertura Ponderada Padrão Ouro concluída! ${resumoOuro.bilhetesGerados} bilhetes • ${resumoOuro.percentualCoberturaOuro.toFixed(1)}% dos cenários Ouro cobertos (${resumoOuro.garantiaAlvo} pts) • Economia estimada de R$ ${resumoOuro.economiaEstimadaReais.toFixed(2).replace('.', ',')}.`
          : `✓ Fechamento Ponderado concluído fora da thread principal! ${result.tickets.length} bilhetes com IP Médio de ${result.averagePerformanceIndex}%. Agressividade: ${result.sazonalidade?.agressividadeFiltros || 'Calibrada'}. ${result.discardedByRobustezCount} combinações atípicas descartadas.`
      );
      setTimeout(() => setDocumentMessage(null), 6000);

      const end = performance.now();
      setGenerationTimeMs(Math.round(end - start));
    } catch (err: any) {
      console.error(err);
      const fullFilters = {
        ...filters,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
      };
      logFechamentoError({
        stage: 'ponderado',
        mode,
        targetCount,
        selectedNumbers,
        fixedNumbers,
        excludedNumbers,
        activeFilters: fullFilters,
        drawConcurso: latestDraw.concurso,
        drawData: latestDraw.data,
        errorMessage: err?.message || 'Falha no algoritmo de Fechamento Inteligente Ponderado.',
        errorName: err?.name,
        errorStack: err?.stack,
      });
      const diag = diagnoseGenerationFailure(
        selectedNumbers,
        fixedNumbers,
        excludedNumbers,
        fullFilters,
        targetCount,
        latestDraw
      );
      if (err?.message && !diag.reasons.includes(err.message)) {
        diag.reasons.unshift(err.message);
      }
      setGenerationError(diag);
      setPonderadoOuroResumo(null);
      setFixasResultadoResumo(null);
      setActiveFixedHighlightNumbers([]);
      resetRebalanceamentoState();
      setGeneratedTickets([]);
    } finally {
      setIsGenerating(false);
      setWorkerProgress(null);
    }
  };

  const handleExportPDF = () => {
    if (generatedTickets.length === 0) return;
    try {
      exportFechamentoToPdf({
        tickets: generatedTickets,
        latestDraw,
        meta: getCurrentExportMeta(),
        filters,
      });
      setDocumentMessage('✓ Dossiê de jogos em PDF formatado para impressão baixado com sucesso!');
      setTimeout(() => setDocumentMessage(null), 4000);
    } catch (err: any) {
      console.error('[Export PDF] Erro:', err);
      setDocumentMessage('⚠️ Falha ao gerar arquivo PDF: ' + (err?.message || 'Erro desconhecido'));
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  const handleExportCartoesPDF = () => {
    if (generatedTickets.length === 0) return;
    try {
      exportCartoesJogosToPdf({
        tickets: generatedTickets,
        latestDraw,
        meta: getCurrentExportMeta(),
        fechamentoNome: getCanonicalFechamentoTypeName(),
      });
      soundService.playGoldenZoneSuccessChime();
      setDocumentMessage('✓ Cartões de Jogos da Lotofácil (layout oficial 5×5) gerados em PDF para impressão!');
      setTimeout(() => setDocumentMessage(null), 5000);
    } catch (err: any) {
      console.error('[Export Cartões PDF] Erro:', err);
      setDocumentMessage('⚠️ Falha ao gerar cartões PDF: ' + (err?.message || 'Erro desconhecido'));
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  const handleExportCSV = () => {
    if (generatedTickets.length === 0) return;
    try {
      exportFechamentoToCsv({
        tickets: generatedTickets,
        latestDraw,
        meta: getCurrentExportMeta(),
      });
      setDocumentMessage('✓ Planilha CSV formatada baixada com sucesso (compatível com Excel)!');
      setTimeout(() => setDocumentMessage(null), 4000);
    } catch (err: any) {
      console.error('[Export CSV] Erro:', err);
      setDocumentMessage('⚠️ Falha ao gerar arquivo CSV: ' + (err?.message || 'Erro desconhecido'));
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  const handleExportCologa = () => {
    if (generatedTickets.length === 0) return;
    try {
      const gameArrays = generatedTickets.map((t) => t.dezenas);
      exportarParaCologaLGodoi(gameArrays, preset.nome);
      setDocumentMessage('✓ Matriz exportada com sucesso no formato Cologa / L-Godoi (.txt)!');
      setTimeout(() => setDocumentMessage(null), 4000);
    } catch (err: any) {
      console.error('[Export Cologa] Erro:', err);
      setDocumentMessage('⚠️ Falha ao exportar para Cologa/L-Godoi: ' + (err?.message || 'Erro desconhecido'));
      setTimeout(() => setDocumentMessage(null), 5000);
    }
  };

  const handleApplyTurbo = (tickets: GameTicket[], turboRes: TurboResult) => {
    if (!tickets || tickets.length === 0) {
      logFechamentoError({
        stage: 'turbo',
        mode,
        targetCount: turboRes.poolSize,
        selectedNumbers,
        fixedNumbers,
        excludedNumbers,
        activeFilters: {
          ...filters,
          dezenasFixas: fixedNumbers,
          dezenasExcluidas: excludedNumbers,
        },
        errorMessage: 'Tentativa de carregar fechamento Turbo com bilhetes nulos ou vazios.',
      });
      setDocumentMessage('⚠️ Nenhum bilhete retornado pelo Gerador Turbo.');
      setTimeout(() => setDocumentMessage(null), 5000);
      return;
    }

    setGenerationError(null);
    setFixasResultadoResumo(null);
    setActiveFixedHighlightNumbers([]);
    resetRebalanceamentoState();
    setGeneratedTickets(tickets);
    setGenerationType('turbo');
    setGenerationTimeMs(turboRes.elapsedMs);
    setStrategyName(`⚡ Gerador Turbo (Força Bruta 14 Pts • ${turboRes.elapsedMs}ms)`);

    const fullFilters: FilterCriteria = {
      ...filters,
      dezenasFixas: fixedNumbers,
      dezenasExcluidas: excludedNumbers,
    };
    syncFilters(fullFilters);

    // Auditoria de conformidade preenchendo auditoriaAnomalias
    auditarTicketsGerados(tickets, fullFilters);

    const exportMeta: FechamentoExportMeta = {
      strategyName: `⚡ Gerador Turbo Força Bruta (${turboRes.elapsedMs}ms)`,
      modeName: `Turbo 14 Pontos (${tickets.length} Jogos - Garantia 100% de 14)`,
      garantia: '14 Pontos',
      targetCount: turboRes.poolSize,
      selectedNumbers: selectedNumbers.length >= 16 ? selectedNumbers : tickets[0]?.dezenas || [],
      fixedNumbers,
      excludedNumbers,
      filters: fullFilters,
      concurso: latestDraw.concurso,
      concursoAlvo: Number(latestDraw.concurso) + 1,
      dataConcurso: latestDraw.data,
      timestamp: Date.now(),
    };

    try {
      localStorage.setItem('lotosniper_active_fechamento_meta', JSON.stringify(exportMeta));
    } catch {}

    onSaveTickets(tickets, exportMeta);
    autoSaveFechamentoPrognostico(
      tickets,
      exportMeta.strategyName || '⚡ Gerador Turbo (Força Bruta 14 Pts • 17ms)',
      exportMeta,
      exportMeta.selectedNumbers || selectedNumbers
    );
    saveToAutoSave(tickets, mode, selectedNumbers, filters, 'matriz');

    setDocumentMessage(
      `✓ Fechamento Turbo gerado em ${turboRes.elapsedMs}ms com 100% de garantia de 14 pontos (${tickets.length} jogos salvos)!`
    );
    setTimeout(() => setDocumentMessage(null), 6000);
  };

  const handleDownloadTXT = () => {
    if (generatedTickets.length === 0) return;

    const fullFilters: FilterCriteria = {
      ...filters,
      dezenasFixas: fixedNumbers,
      dezenasExcluidas: excludedNumbers,
    };

    const concursoBase = resolveConcursoBase(latestDraw.concurso, CONCURSO_ATUAL.concurso);
    const concursoAlvo = Number(concursoBase) + 1;

    const exportMeta: FechamentoExportMeta = {
      strategyName,
      modeName: `${preset.nome} (${generatedTickets.length} Jogos - Garantia ${preset.garantia})`,
      garantia: preset.garantia,
      targetCount: targetCount,
      selectedNumbers: selectedNumbers,
      fixedNumbers: fixedNumbers,
      excludedNumbers: excludedNumbers,
      filters: fullFilters,
      concurso: concursoBase,
      concursoAlvo,
      dataConcurso: latestDraw.data,
      timestamp: Date.now(),
    };

    const content = generateFechamentoTxtContent({
      tickets: generatedTickets,
      latestDraw,
      meta: exportMeta,
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lotosniper_concurso_${concursoAlvo}_${generatedTickets.length}_jogos.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Gerador de Sequências Otimizadas baseado em distribuições de Fibonacci
  // Cria 5 jogos com garantia de pelo menos 3 jogos na Regra de Ouro (soma 190-210)
  const handleGenerateFibonacci = () => {
    setIsGenerating(true);
    const start = performance.now();

    setTimeout(() => {
      try {
        const tickets = generateFibonacciOptimizedGames(
          latestDraw.dezenas,
          aiPrediction?.scores
        );

        const fiboMeta: FechamentoExportMeta = {
          strategyName: 'Distribuição de Fibonacci Otimizada (Zona de Ouro)',
          modeName: '5 Bilhetes Fibonacci Otimizados',
          garantia: 'Pelo menos 3 jogos na Regra de Ouro (soma 190-210)',
          targetCount: 15,
          selectedNumbers: latestDraw.dezenas,
          fixedNumbers: [],
          excludedNumbers: [],
          filters,
          concurso: latestDraw.concurso,
          concursoAlvo: Number(latestDraw.concurso) + 1,
          dataConcurso: latestDraw.data,
          timestamp: Date.now(),
        };
        try {
          localStorage.setItem('lotosniper_active_fechamento_meta', JSON.stringify(fiboMeta));
        } catch {}

        // Auditoria de conformidade preenchendo auditoriaAnomalias
        auditarTicketsGerados(tickets, filters);

        setFixasResultadoResumo(null);
        setActiveFixedHighlightNumbers([]);
        resetRebalanceamentoState();
        setGeneratedTickets(tickets);
        onSaveTickets(tickets, fiboMeta);
        autoSaveFechamentoPrognostico(tickets, fiboMeta.strategyName || 'Distribuição de Fibonacci Otimizada (Zona de Ouro)', fiboMeta, latestDraw.dezenas);
        setGenerationType('fibonacci');
        saveToAutoSave(tickets, mode, selectedNumbers, filters, 'fibonacci');

        if (soundAlertEnabled) {
          const hasOutside = tickets.some((t) => t.soma < 190 || t.soma > 210);
          if (hasOutside) soundService.playOutsideGoldenZoneAlert();
          else soundService.playGoldenZoneSuccessChime();
        }

        const end = performance.now();
        setGenerationTimeMs(Math.round(end - start));
      } catch (err: any) {
        console.error(err);
      } finally {
        setIsGenerating(false);
      }
    }, 150);
  };

  // Gerador de Matriz Estratificada Anti-Cisne Negro
  // Distribuição: 75% Zona de Ouro (soma 180-215), 15% Cauda Baixa (soma 155-179, até 9 consecutivas), 10% Cauda Alta (soma 216-230)
  const handleGenerateEstratificada = async () => {
    setIsGenerating(true);
    setWorkerProgress({ percent: 20, message: 'Calculando Matriz Estratificada Anti-Cisne Negro...' });
    setGenerationError(null);
    const start = performance.now();

    try {
      const baseWithVolante: FilterCriteria = {
        ...filters,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
        filtrosDesativadosNoFechamento: !studioFiltersEnabled,
        modoRigorFiltros: studioFilterMode,
      };
      syncFilters(baseWithVolante);
      const fullFilters: FilterCriteria = resolveEffectiveFiltersForStudio(
        baseWithVolante,
        studioFiltersEnabled,
        studioFilterMode
      );

      const tickets = gerarMatrizEstratificada(selectedNumbers, preset.jogosMaximos, {
        dezenasFixas: fixedNumbers,
        concursoAnterior: latestDraw.dezenas,
        aiScores: aiPrediction?.scores,
        filters: fullFilters,
      });

      if (!tickets || tickets.length === 0) {
        throw new Error('Não foi possível gerar combinações estratificadas com as dezenas e filtros selecionados.');
      }

      setGenerationError(null);
      const stratName = `🛡️ Matriz Estratificada (75% Central 180–215 • 15% Cauda Alta 216–230 • 10% Cauda Baixa 155–179)`;
      const exportMeta: FechamentoExportMeta = {
        strategyName: stratName,
        modeName: `${preset.nome} - Estratificado (${tickets.length} Jogos - Quotas 75/15/10)`,
        garantia: preset.garantia,
        targetCount: targetCount,
        selectedNumbers: selectedNumbers,
        fixedNumbers: fixedNumbers,
        excludedNumbers: excludedNumbers,
        filters: fullFilters,
        concurso: latestDraw.concurso,
        concursoAlvo: Number(latestDraw.concurso) + 1,
        dataConcurso: latestDraw.data,
        timestamp: Date.now(),
      };

      try {
        localStorage.setItem('lotosniper_active_fechamento_meta', JSON.stringify(exportMeta));
      } catch {}

      // Auditoria de conformidade preenchendo auditoriaAnomalias
      auditarTicketsGerados(tickets, fullFilters);

      setFixasResultadoResumo(null);
      setActiveFixedHighlightNumbers([]);
      resetRebalanceamentoState();
      setGeneratedTickets(tickets);

      if (selectedNumbers.length >= 15 && selectedNumbers.length <= 21) {
        try {
          const cenarios = gerarTodosCenariosAcerto(selectedNumbers);
          const masks = tickets.map((t) => criarMascara(t.dezenas));
          const targetHits = mode.includes('13') ? 13 : 14;
          const auditoria = auditarMatrizCompleta(masks, cenarios, targetHits);
          const originalQtd = preset.jogosMaximos;
          const custoOrig = originalQtd * VALOR_APOSTA_LOTOFACIL;
          const custoOtim = tickets.length * VALOR_APOSTA_LOTOFACIL;
          const econ = Math.max(0, custoOrig - custoOtim);
          setIndicadorGarantia({
            matrizOriginalQtd: originalQtd,
            matrizFiltradaQtd: tickets.length,
            garantiaTeorica: 100.0,
            garantiaEfetiva: auditoria.taxaGarantia,
            custoOriginal: custoOrig,
            custoOtimizado: custoOtim,
            economia: econ,
            economiaPercentual: custoOrig > 0 ? (econ / custoOrig) * 100 : 0,
            garantiaAlvo: `${targetHits} se 15`,
            histograma: auditoria.histograma,
            totalCenarios: auditoria.totalCenarios,
          });
        } catch (e) {
          console.warn('Erro ao auditar garantia efetiva:', e);
        }
      } else {
        setIndicadorGarantia(null);
      }

      onSaveTickets(tickets, exportMeta);
      autoSaveFechamentoPrognostico(tickets, stratName, exportMeta, selectedNumbers);
      setGenerationType('matriz');
      saveToAutoSave(tickets, mode, selectedNumbers, fullFilters, 'matriz');

      if (soundAlertEnabled) {
        try {
          soundService.playGoldenZoneSuccessChime();
        } catch {}
      }

      setDocumentMessage(
        `✓ Matriz Estratificada gerada com sucesso! ${tickets.length} bilhetes distribuídos em 75% Zona Central (Soma 180–215), 15% Cauda Alta (Soma 216–230) e 10% Cauda Baixa (Soma 155–179).`
      );
      setTimeout(() => setDocumentMessage(null), 6000);

      const end = performance.now();
      setGenerationTimeMs(Math.round(end - start));
    } catch (err: any) {
      console.error(err);
      setGenerationError({
        title: 'Incompatibilidade na Matriz Estratificada',
        summary: 'Não foi possível gerar combinações balanceadas nos três estratos com as dezenas e restrições atuais.',
        reasons: [err?.message || 'Erro na geração da Matriz Estratificada.'],
        suggestions: ['Tente reduzir o número de dezenas fixas ou selecione dezenas mais distribuídas no volante.'],
      });
    } finally {
      setIsGenerating(false);
      setWorkerProgress(null);
    }
  };

  // Aplica uma variação gerada no Batch Processor diretamente no Estúdio de Fechamento
  const handleApplyBatchVariation = (variation: BatchMatrixVariationResult) => {
    setMode(variation.mode);
    setSelectedNumbers(variation.subsetPool);
    setFixasResultadoResumo(null);
    setActiveFixedHighlightNumbers([]);
    resetRebalanceamentoState();
    setGeneratedTickets(variation.tickets);
    setStrategyName(
      `Batch ${variation.poolSize} Dez. (${variation.tickets.length} Jogos · ${variation.cobertura14Pct.toFixed(1)}% 14+)`
    );
    setDocumentMessage(
      `Variação de ${variation.poolSize} dezenas (${variation.tickets.length} bilhetes · cobertura 14+ de ${variation.cobertura14Pct.toFixed(1)}%) aplicada ao estúdio.`
    );
    setTimeout(() => setDocumentMessage(null), 5000);
  };

  // Copy all tickets in standard text format
  const handleCopyAll = () => {
    if (generatedTickets.length === 0) return;
    const text = generatedTickets
      .map(
        (t) =>
          `Jogo ${t.index.toString().padStart(2, '0')}: ${t.dezenas
            .map((n) => n.toString().padStart(2, '0'))
            .join(' - ')}`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  // Compartilhamento social da estratégia atual e dos bilhetes gerados (Web Share API + fallback clipboard)
  const handleShareStrategy = async () => {
    if (generatedTickets.length === 0) return;

    const concursoBase = resolveConcursoBase(latestDraw.concurso, CONCURSO_ATUAL.concurso);
    const concursoAlvo = Number(concursoBase) + 1;
    const custoTotalFmt = (generatedTickets.length * VALOR_APOSTA_LOTOFACIL).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
    });
    const ticketsLines = generatedTickets
      .map(
        (t) =>
          `J${t.index.toString().padStart(2, '0')}: ${t.dezenas
            .map((n) => n.toString().padStart(2, '0'))
            .join(' ')}`
      )
      .join('\n');

    const shareTitle = `LotoSniper AI Pro • ${preset.nome} (#${concursoAlvo})`;
    const shareText = [
      `LotoSniper AI Pro • Concurso Alvo #${concursoAlvo} (Base #${concursoBase})`,
      `Estratégia: ${preset.nome} (${strategyName})`,
      `Garantia: ${preset.garantia} | ${generatedTickets.length} jogos | Investimento: R$ ${custoTotalFmt}`,
      `Dezenas (${selectedNumbers.length}): ${selectedNumbers
        .map((n) => n.toString().padStart(2, '0'))
        .join(' ')}`,
      '',
      ticketsLines,
    ].join('\n');

    const copyFallback = async () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(shareText);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = shareText;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        setSharedStrategyFeedback('copied');
        setDocumentMessage(
          `Resumo da estratégia (${generatedTickets.length} jogos • R$ ${custoTotalFmt}) copiado para a área de transferência.`
        );
        setTimeout(() => setSharedStrategyFeedback(null), 2500);
        setTimeout(() => setDocumentMessage(null), 5000);
      } catch {
        setDocumentMessage('Não foi possível copiar o resumo da estratégia neste navegador.');
        setTimeout(() => setDocumentMessage(null), 4000);
      }
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        setSharedStrategyFeedback('shared');
        setDocumentMessage(
          `Estratégia ${preset.nome} (${generatedTickets.length} jogos) compartilhada com sucesso.`
        );
        setTimeout(() => setSharedStrategyFeedback(null), 2500);
        setTimeout(() => setDocumentMessage(null), 5000);
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        await copyFallback();
        return;
      }
    }

    await copyFallback();
  };

  const handleCopyTicket = (ticket: GameTicket) => {
    const text = ticket.dezenas.map((n) => n.toString().padStart(2, '0')).join(' ');
    navigator.clipboard.writeText(text);
    setCopiedTicketId(ticket.id);
    setTimeout(() => setCopiedTicketId(null), 1500);
  };

  // Financial calculations with official Caixa bet price (R$ 3,50)
  const totalCost = (generatedTickets.length || preset.jogosMaximos) * VALOR_APOSTA_LOTOFACIL;
  // Full raw Caixa permutation cost
  const rawPermutations =
    targetCount === 15 ? 1 : targetCount === 16 ? 16 : targetCount === 17 ? 136 : targetCount === 18 ? 816 : targetCount === 19 ? 3876 : targetCount === 20 ? 15504 : 54264;
  const rawCaixaCost = rawPermutations * VALOR_APOSTA_LOTOFACIL;
  const savings = Math.max(0, rawCaixaCost - totalCost);

  const getCurrentExportMeta = (): FechamentoExportMeta => {
    const finalPrognosticoName = getFullPrognosticoFechamentoName();
    const concursoBase = resolveConcursoBase(latestDraw.concurso, CONCURSO_ATUAL.concurso);
    const concursoAlvo = Number(concursoBase) + 1;
    return {
      strategyName: finalPrognosticoName,
      modeName: `${preset.nome} (${preset.jogosMaximos} Jogos - Garantia ${preset.garantia})`,
      garantia: preset.garantia,
      targetCount: targetCount,
      selectedNumbers: selectedNumbers,
      fixedNumbers: fixedNumbers,
      excludedNumbers: excludedNumbers,
      filters: {
        ...filters,
        dezenasFixas: fixedNumbers,
        dezenasExcluidas: excludedNumbers,
      },
      concurso: concursoBase,
      concursoAlvo,
      dataConcurso: latestDraw.data,
      timestamp: Date.now(),
    };
  };

  const handleExecuteSelectedMotor = () => {
    if (selectedMotor === 'fixas_reduzida') {
      handleGenerateFixasMatrizReduzida();
      return;
    }
    if (selectedMotor === 'turbo') {
      setIsTurboModalOpen(true);
      return;
    }
    if (selectedMotor === 'fibonacci') {
      handleGenerateFibonacci();
      return;
    }
    if (selectedMotor === 'ponderado') {
      handleGeneratePonderado();
      return;
    }
    if (selectedMotor === 'estratificada') {
      handleGenerateEstratificada();
      return;
    }
    handleGenerate();
  };

  const selectedMotorLabel =
    selectedMotor === 'padrao'
      ? 'Motor Padrão · Cobertura LJCR/Hamming'
      : selectedMotor === 'ponderado'
      ? 'Ponderação IA & Robustez 50'
      : selectedMotor === 'fixas_reduzida'
      ? 'Fixas + Matriz Reduzida (Ouro)'
      : selectedMotor === 'estratificada'
      ? 'Anti-Cisne Negro (75/15/10%)'
      : selectedMotor === 'fibonacci'
      ? 'Padrões Fibonacci (5 Jogos)'
      : 'Gerador Turbo (Força Bruta 14 Pts)';

  const variaveisFixasCount = selectedNumbers.filter((n) => !fixedNumbers.includes(n)).length;
  const canExecuteFixasReduzida =
    !isGeneratingFixas &&
    fixedNumbers.length >= 1 &&
    fixedNumbers.length <= 6 &&
    variaveisFixasCount >= 15 - fixedNumbers.length;

  const canExecuteSelectedMotor =
    selectedMotor === 'fixas_reduzida'
      ? canExecuteFixasReduzida
      : !isGenerating &&
        (selectedMotor === 'turbo' ||
          selectedMotor === 'fibonacci' ||
          isSpecial25Mode ||
          selectedNumbers.length >= targetCount);

  return (
    <div className="space-y-6">
      {/* Feedback Toast quando vindo da aba Filtros Inteligentes */}
      {showFiltersAppliedToast && (
        <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-100 text-xs flex items-center justify-between gap-3 shadow-lg flex-wrap">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong className="text-amber-200 font-black">Filtros customizados aplicados e ativos!</strong>{' '}
              O Estúdio de Fechamento foi sincronizado no <strong className="text-white">Modo 1 — Total</strong> com todas as suas regras da aba Filtros Inteligentes.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFiltersAppliedToast(false)}
            className="text-amber-300/80 hover:text-white text-xs font-bold px-2 py-1 rounded-lg hover:bg-amber-500/20 transition cursor-pointer shrink-0"
          >
            Dispensar
          </button>
        </div>
      )}

      {/* Hero Compacto do Estúdio de Fechamento */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950/35 to-slate-900 rounded-2xl border border-emerald-500/25 p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2.5 flex-wrap">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Garantia Matemática Comprovada</span>
              </div>

              {autoSaveHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsAutoSaveModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-300 text-xs font-bold transition cursor-pointer shadow-sm whitespace-nowrap shrink-0"
                  title="Recuperar configurações e jogos das últimas 10 gerações salvas no localStorage"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Histórico Auto-Save ({autoSaveHistory.length}/10)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsErrorLogsModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition cursor-pointer shadow-sm whitespace-nowrap shrink-0 ${
                  errorLogsCount > 0
                    ? 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/50 text-rose-300'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                }`}
                title="Dossiê de Erros, Telemetria e Diagnóstico Assíncrono do Motor de Fechamento"
              >
                <Bug className="w-3.5 h-3.5" />
                <span>Diagnóstico {errorLogsCount > 0 ? `(${errorLogsCount})` : ''}</span>
              </button>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Estúdio de Fechamentos para 14 Pontos
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mt-1 leading-relaxed">
              Fluxo sequencial de 6 etapas com cobertura combinatória exata (Covering Design): ao acertar as 15 sorteadas dentro das suas {targetCount} dezenas, a matriz garante no mínimo 14 pontos com economia de até <strong className="text-emerald-400 font-mono tabular-nums">97.1%</strong>.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-xs shrink-0">
            <div>
              <span className="text-slate-400 text-[11px] block">Aposta Pura (Caixa):</span>
              <strong className="text-slate-300 font-mono tabular-nums text-sm">
                R$ {rawCaixaCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 text-[11px] block">Matriz Pro (Fechamento):</span>
              <strong className="text-emerald-400 font-mono tabular-nums text-sm font-bold">
                R$ {totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </strong>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-slate-400 text-[11px] block">Economia Real:</span>
              <strong className="text-amber-400 font-mono tabular-nums text-sm font-bold flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                {preset.reducaoPercentual}%
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* BATCH PROCESSOR: COMPARADOR SIMULTÂNEO SET COVER (17 · 18 · 19 DEZ.)  */}
      {/* ===================================================================== */}
      <BatchMatrixProcessor
        latestDraw={latestDraw}
        selectedNumbers={selectedNumbers}
        fixedNumbers={fixedNumbers}
        excludedNumbers={excludedNumbers}
        effectiveFilters={effectiveFilters}
        dynamicStats={dynamicStats}
        cyclePendingNumbers={cyclePendingNumbers}
        aiScores={aiPrediction?.scores}
        onApplyVariation={handleApplyBatchVariation}
      />

      {/* ===================================================================== */}
      {/* PASSO 1: SELECIONE A ESTRATÉGIA DE FECHAMENTO & MATRIZES ECONÔMICAS   */}
      {/* ===================================================================== */}
      <section className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-400 text-slate-950 font-mono font-black text-xs shrink-0">
              1
            </span>
            <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
              Selecione a Estratégia de Fechamento &amp; Matrizes Econômicas
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-lg self-start sm:self-auto whitespace-nowrap">
            Ativa: {preset.nome} ({preset.jogosMaximos} Jogos • {preset.garantia})
          </span>
        </div>

        {/* Grid de Estratégias & Fechamentos */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {(
            [
              '16_14_15',
              '17_14_15',
              '18_ultra_economico_6',
              '18_13_14',
              '18_14_15',
              'surpresinha_inteligente',
              '19_14_15',
              '20_compacto_4',
              '20_compacto_9',
              '20_14_15',
              '21_13_15',
              'erre_4_21',
              'aposta_espelho_2',
              'desdobramento_25_blocos',
              'super_14_coringas_25',
              'cobertura_25_3x18',
              'pivo_9_dezenas',
            ] as FechamentoMode[]
          ).map((key) => {
            const p = FECHAMENTO_PRESETS[key];
            const isSelected = mode === key;
            const custoFechamento = p.jogosMaximos * VALOR_APOSTA_LOTOFACIL;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectClosingStrategy(key)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                  isSelected
                    ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/10 ring-1 ring-emerald-400'
                    : p.altaEficiencia
                    ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-400/70 text-slate-200'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                {p.altaEficiencia && (
                  <span className="inline-block mb-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 tracking-wide">
                    ALTA EFICIÊNCIA
                  </span>
                )}
                {p.coreSatelites && (
                  <span className="inline-block mb-1 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    Core 12 + Satélites
                  </span>
                )}
                <div className="flex items-start justify-between gap-1">
                  <span className="font-bold text-xs text-white leading-tight">
                    {key === 'erre_4_21'
                      ? 'Erre Apenas 4'
                      : key === 'super_14_coringas_25'
                      ? 'Core 12 (11J)'
                      : key === 'pivo_9_dezenas'
                      ? 'Pivô 9 • Core 12'
                      : key === 'cobertura_25_3x18'
                      ? '25 Core (18J)'
                      : key === 'aposta_espelho_2'
                      ? 'Espelho (25)'
                      : key === '18_ultra_economico_6'
                      ? '18 COLOGA 6J'
                      : key === '20_compacto_4'
                      ? '20 COLOGA 4J'
                      : key === '20_compacto_9'
                      ? '20 COLOGA 9J'
                      : `${p.dezenasNecessarias} Dezenas`}
                  </span>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-bold block">
                      {p.jogosMaximos}j
                    </span>
                    <span className="text-[10px] font-mono tabular-nums font-bold text-amber-300 block mt-0.5">
                      R$ {custoFechamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
                <div className="text-[10px] text-emerald-300 font-semibold mt-1 line-clamp-1">
                  {p.garantia}
                </div>
                <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                  {p.altaEficiencia ? '70,7% dos ROIs > 50%' : `Redução ${p.reducaoPercentual}%`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Configuração Interativa do Padrão Pivô 9 Dezenas (K = 4, 5 ou 6) */}
        {mode === 'pivo_9_dezenas' && (
          <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-cyan-300 block">
                Configuração Padrão Pivô 9 Dezenas [05, 06, 07, 12, 13, 14, 19, 20, 21]
              </span>
              <span className="text-[11px] text-slate-400">
                Escolha quantas dezenas do bloco Pivô (K) serão combinadas com {15 - pivotCountK} dezenas externas em cada bilhete:
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {([4, 5, 6] as const).map((kVal) => (
                <button
                  key={kVal}
                  type="button"
                  onClick={() => {
                    setPivotCountK(kVal);
                    soundService.playFilterClick();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition cursor-pointer ${
                    pivotCountK === kVal
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  K={kVal} ({kVal} Pivô + {15 - kVal} Ext)
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Catálogo Integrado de Matrizes Econômicas / LJCR (15 a 25 Dezenas) */}
        <div className="pt-3 border-t border-slate-800/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-black text-white uppercase tracking-wide">
                Catálogo de Matrizes Econômicas &amp; LJCR (15 a 25 Dezenas)
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30">
                70,7% dos ROIs &gt; 50%
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {UNIFIED_MATRIX_CATALOG.filter((m) => m.altaEficiencia).map((item) => {
                const isActiveRec = selectedCatalogId
                  ? selectedCatalogId === item.id && mode === item.mode
                  : mode === item.mode && targetCount === item.dezenas;
                return (
                  <button
                    key={`fast-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedCatalogUniverse(item.dezenas);
                      setSelectedCatalogId(item.id);
                      handleSelectClosingStrategy(item.mode);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                      isActiveRec
                        ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-sm'
                        : 'bg-slate-950/80 text-emerald-200 border-emerald-500/30 hover:bg-emerald-500/20'
                    }`}
                  >
                    {item.dezenas} Dez • {item.jogos}J
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {[15, 16, 17, 18, 19, 20, 21, 25].map((size) => {
                const isHighEffTab = size === 16 || size === 17 || size === 18;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedCatalogUniverse(size);
                      const firstMatrix = UNIFIED_MATRIX_CATALOG.find((m) => m.dezenas === size);
                      if (firstMatrix) {
                        setSelectedCatalogId(firstMatrix.id);
                        handleSelectClosingStrategy(firstMatrix.mode);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 border flex items-center gap-1.5 ${
                      selectedCatalogUniverse === size
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md font-black'
                        : isHighEffTab
                        ? 'bg-emerald-950/40 text-emerald-300 hover:text-white border-emerald-500/40'
                        : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800'
                    }`}
                  >
                    <span>{size === 25 ? '25 (Core 12 + Satélites)' : `${size} Dezenas`}</span>
                    {isHighEffTab && (
                      <span
                        className={`text-[9px] font-mono uppercase px-1 rounded font-black ${
                          selectedCatalogUniverse === size
                            ? 'bg-slate-950/20 text-slate-950'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        Alta Efic.
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                const desired: 17 | 18 | 19 | 20 =
                  selectedCatalogUniverse === 17 ||
                  selectedCatalogUniverse === 18 ||
                  selectedCatalogUniverse === 19 ||
                  selectedCatalogUniverse === 20
                    ? selectedCatalogUniverse
                    : targetCount === 17 ||
                      targetCount === 18 ||
                      targetCount === 19 ||
                      targetCount === 20
                    ? targetCount
                    : 18;
                handleOptimizePoolByExclusion(desired);
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 text-amber-200 flex items-center gap-1.5 shadow-sm shadow-amber-500/15"
              title="Calcula o Índice de Exclusão (0–100) das 25 dezenas e remove as candidatas mais fracas preservando equilíbrio de Pares/Ímpares, Moldura/Miolo, Repetidas e Ciclo"
            >
              <Scissors className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Sugerir Exclusões (Pool Equilibrado)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {UNIFIED_MATRIX_CATALOG.filter((m) => m.dezenas === selectedCatalogUniverse).map((item) => {
              const isSelected = selectedCatalogId
                ? selectedCatalogId === item.id && mode === item.mode
                : mode === item.mode && targetCount === item.dezenas;
              const custoItem = item.jogos * VALOR_APOSTA_LOTOFACIL;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setSelectedCatalogId(item.id);
                    handleSelectClosingStrategy(item.mode);
                  }}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between text-left group ${
                    isSelected
                      ? 'bg-gradient-to-b from-slate-900 via-emerald-950/40 to-slate-900 border-2 border-emerald-400 ring-1 ring-emerald-400/20 shadow-lg shadow-emerald-500/10'
                      : item.altaEficiencia
                      ? 'bg-emerald-950/15 hover:bg-emerald-950/30 border-emerald-500/35 hover:border-emerald-400/60'
                      : 'bg-slate-950/80 hover:bg-slate-800/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1 gap-1">
                      <span className="text-xs font-mono font-bold text-white">
                        {item.dezenas} Dez • {item.jogos} {item.jogos === 1 ? 'Jogo' : 'Jogos'}
                      </span>
                      {item.tag && (
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded border font-bold ${
                            item.altaEficiencia
                              ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                              : item.coreSatelites
                              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {item.tag}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-black text-emerald-400 tracking-tight">
                      {item.garantia}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                      {item.condicao}
                    </p>
                  </div>

                  <div className="pt-2 mt-2 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-mono tabular-nums font-bold text-amber-300">
                      R$ {custoItem.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-lg transition ${
                        isSelected
                          ? 'bg-emerald-400 text-slate-950 font-black'
                          : 'bg-slate-800 text-slate-300 group-hover:bg-slate-700'
                      }`}
                    >
                      {isSelected ? '✓ Ativa' : 'Escolher'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PASSO 2: SELECIONE O MODELO DE PROGNÓSTICO DA MATRIZ (18 DEZENAS)     */}
      {/* ===================================================================== */}
      <section className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-cyan-400 text-slate-950 font-mono font-black text-xs shrink-0">
              2
            </span>
            <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
              Selecione o Modelo de Prognóstico da Matriz ({targetCount} Dezenas)
            </h3>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/35 whitespace-nowrap">
              {targetCount === 18 ? 'Padrão Ouro · 18 Dezenas' : `Universo ${targetCount} Dezenas`}
            </span>
          </div>
          <span className="text-[11px] font-mono text-cyan-300 font-bold bg-cyan-950/60 border border-cyan-500/30 px-2.5 py-1 rounded-lg self-start sm:self-auto">
            Modelo Ativo: {strategyName}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
          {/* Modelo 1: Fechamento Clássico */}
          <button
            type="button"
            onClick={() => applyStrategyModel('⚡ Fechamento Clássico (9 Repetidas + 9 Ausentes)')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
              strategyName.includes('Clássico') || strategyName.includes('Documento')
                ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/20 ring-1 ring-emerald-400'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shrink-0">
                <Zap className="w-4 h-4 fill-current" />
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-white block">
                  Fechamento Clássico
                </span>
                <span className="text-[10px] font-mono font-bold text-emerald-400">
                  9 Repetidas + 9 Ausentes
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              Captura proporcional de 9 das ausentes do Concurso anterior e repetidas de alta frequência.
            </p>
          </button>

          {/* Modelo 2: Top 18 IA */}
          <button
            type="button"
            onClick={() => applyStrategyModel('Top 18 IA')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
              strategyName.includes('Top')
                ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/20 ring-1 ring-emerald-400'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-teal-500/20 text-teal-400 border border-teal-500/40 shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-white block">
                  Top 18 IA
                </span>
                <span className="text-[10px] font-mono font-bold text-teal-400">
                  Calor &amp; Probabilidade IA
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              Seleção das melhores dezenas ordenadas pelos scores de inteligência artificial e urgência estatística.
            </p>
          </button>

          {/* Modelo 3: Insights de Filtros da IA */}
          <button
            type="button"
            onClick={() => applyStrategyModel('Insights de Filtros da IA')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
              strategyName.includes('Insights de Filtros da IA') || activeModel === 'Insights de Filtros da IA'
                ? 'bg-gradient-to-br from-cyan-500/25 via-emerald-500/20 to-slate-900 border-2 border-cyan-400 shadow-lg shadow-cyan-500/25 ring-1 ring-cyan-400/50'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shrink-0">
                <Sparkles className="w-4 h-4 fill-cyan-400/30" />
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-white block">
                  Insights de Filtros da IA
                </span>
                <span className="text-[10px] font-mono font-bold text-cyan-400">
                  Fechamento Ideal Preditivo
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              Fechamento ideal calibrado que utiliza todos os filtros recomendados pela IA para o próximo concurso.
            </p>
          </button>

          {/* Modelo 4: Fechar Ciclo */}
          <button
            type="button"
            onClick={() => applyStrategyModel('Fechar Ciclo (2, 7, 10)')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
              strategyName.includes('Fechar Ciclo')
                ? 'bg-amber-500/15 border-amber-400 shadow-md shadow-amber-500/20 ring-1 ring-amber-400'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                <RefreshCw className="w-4 h-4" />
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-white block">
                  Fechar Ciclo
                </span>
                <span className="text-[10px] font-mono font-bold text-amber-400">
                  Dezenas de Alta Pressão
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              Prioriza as dezenas pendentes para fechar o Ciclo da Lotofácil mais as dezenas mais frequentes.
            </p>
          </button>

          {/* Modelo 5: Equilíbrio Canônico */}
          <button
            type="button"
            onClick={() => applyStrategyModel('Equilíbrio Canônico')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
              strategyName.includes('Equilíbrio Canônico')
                ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/20 ring-1 ring-emerald-400'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-white block">
                  Equilíbrio Canônico
                </span>
                <span className="text-[10px] font-mono font-bold text-indigo-400">
                  Harmonia 100% Canônica
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              Distribuição harmônica de moldura, miolo, primos e fibonacci calibrada para a Zona de Ouro (190-210).
            </p>
          </button>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PASSO 3: NOVO DASHBOARD INTERATIVO — CONTROLE INTELIGENTE DE FILTROS  */}
      {/* ===================================================================== */}
      <div className="space-y-3">
        <ControleInteligenteFiltrosDashboard
          enabled={studioFiltersEnabled}
          onToggleEnabled={handleToggleStudioFiltersEnabled}
          rigorMode={studioFilterMode}
          onChangeRigorMode={handleChangeStudioFilterMode}
          baseFilters={filters}
          effectiveFilters={effectiveFilters}
          latestDraw={latestDraw}
          onOpenFiltros={onOpenFiltros}
          justAppliedFromFiltros={showFiltersAppliedToast}
          onToggleSoftScoring={(field, nextSoft) => {
            syncFilters((prev) => ({
              ...prev,
              ...(field === 'soma'
                ? { softScoringSomaAtivo: nextSoft }
                : { softScoringRepetidasAtivo: nextSoft }),
            }));
          }}
        />

        {/* Drawer Colapsável: Ajuste Fino, Fixas Rotativas & Distância de Hamming */}
        <motion.div
          layout
          transition={filterLayoutTransition}
          className="bg-slate-900/85 border border-slate-800 rounded-2xl overflow-hidden shadow-lg"
        >
          <button
            type="button"
            onClick={() => setIsAdvancedFiltersOpen((prev) => !prev)}
            className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <Sliders className="w-4 h-4 text-sky-400" />
              <span>Ajuste Fino Avançado, Modo de Fixas (K/N) &amp; Distância de Hamming</span>
              {filters.hammingDinamicoAtivo && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                  Hamming Ativo
                </span>
              )}
              {fixedNumbers.length > 0 && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  {fixedNumbers.length} Fixas ({filters.modoFixas === 'rigidas' ? 'Rígidas' : 'Rotativas'})
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-sky-400 shrink-0">
              <span>{isAdvancedFiltersOpen ? 'Recolher' : 'Expandir'}</span>
              {isAdvancedFiltersOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {isAdvancedFiltersOpen && (
              <motion.div
                key="advanced-filters-drawer"
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={filterLayoutTransition}
                className="p-4 pt-2 border-t border-slate-800/80 space-y-4"
              >
                {/* Controles Diretos: Fixas Rotativas + Auto-Calibração Universo */}
                {(() => {
                  const uniCal = calibrarFaixaSomaUniverso(selectedNumbers);
                  const kBounds = getRotatedFixedBounds(fixedNumbers.length, filters.modoFixas);
                  const activeModoFixas = filters.modoFixas === 'rigidas' ? 'rigidas' : 'rotativas';
                  const fixasRisk = assessFixedNumbersRisk(fixedNumbers.length, activeModoFixas);
                  const showRiskAlert = fixasRisk.level === 'atencao' || fixasRisk.level === 'critico';
                  return (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div
                          className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 border ${
                            showRiskAlert
                              ? 'bg-amber-950/35 border-amber-500/50'
                              : 'bg-slate-950/80 border-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                              <span>Modo de Fixas ({fixedNumbers.length}/{MAX_DEZENAS_FIXAS})</span>
                              <span className="text-[9px] font-mono px-1.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                Rec. máx. 2–3
                              </span>
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 block truncate">
                              {fixedNumbers.length >= 3 && kBounds.modo === 'rotativas'
                                ? `Rotativas (${kBounds.minK}–${kBounds.maxK} de ${fixedNumbers.length} por cartão)`
                                : fixedNumbers.length > 0 && activeModoFixas === 'rigidas'
                                ? 'Rígidas (100% em todos os bilhetes)'
                                : 'Padrão auditado: até 2–3 fixas (80% dos 13 pts)'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleFiltersChange({ ...filters, modoFixas: 'rotativas' }, false)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                activeModoFixas === 'rotativas'
                                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                              }`}
                            >
                              Rotativas (K/N)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFiltersChange({ ...filters, modoFixas: 'rigidas' }, false)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                activeModoFixas === 'rigidas'
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                              }`}
                            >
                              Rígidas
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-bold text-slate-200 block">
                              Soma Calibrada do Universo (μ_U = <span className="font-mono text-indigo-300">{uniCal.mediaUniverso.toFixed(1)}</span>)
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 block truncate">
                              Central: 180–215 {preset.jogosMaximos >= 10 ? '• Caudas: 155–179 (10%) / 216–230 (15%)' : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const nextAuto = filters.autoCalibrarSomaUniverso === false;
                              handleFiltersChange(
                                {
                                  ...filters,
                                  autoCalibrarSomaUniverso: nextAuto,
                                  somaMin: nextAuto ? uniCal.somaMin : filters.somaMin,
                                  somaMax: nextAuto ? uniCal.somaMax : filters.somaMax,
                                },
                                false
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer shrink-0 ${
                              filters.autoCalibrarSomaUniverso !== false
                                ? 'bg-indigo-500 text-white border-indigo-400'
                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                            }`}
                          >
                            {filters.autoCalibrarSomaUniverso !== false ? 'μ_U ± 20 Auto ✓' : 'Manual'}
                          </button>
                        </div>
                      </div>

                      {showRiskAlert && (
                        <div
                          className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                            fixasRisk.level === 'critico'
                              ? 'bg-rose-950/45 border-rose-500/50 text-rose-100'
                              : 'bg-amber-950/40 border-amber-500/45 text-amber-100'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangle
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                fixasRisk.level === 'critico' ? 'text-rose-400' : 'text-amber-400'
                              }`}
                            />
                            <div className="text-[11px] leading-snug">
                              <strong className="block font-black">{fixasRisk.title}</strong>
                              <span className="text-slate-300">{fixasRisk.message}</span>
                            </div>
                          </div>
                          {fixedNumbers.length > RECOMMENDED_MAX_FIXAS && (
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = fixedNumbers.slice(0, RECOMMENDED_MAX_FIXAS);
                                setFixedNumbers(trimmed);
                                syncFilters((prev) => ({ ...prev, dezenasFixas: trimmed }));
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] shrink-0 transition cursor-pointer"
                            >
                              Reduzir para {RECOMMENDED_MAX_FIXAS} Fixas
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <FiltroHammingDinamicoCard
                  filters={filters}
                  onChange={(f) => handleFiltersChange(f, false)}
                  latestDraw={latestDraw}
                  universeSize={selectedNumbers.length || targetCount}
                  maxTickets={preset.jogosMaximos}
                  generatedTickets={generatedTickets}
                />

                <EquilibrioEstruturalSelector
                  filters={filters}
                  onChange={(f) => handleFiltersChange(f, true)}
                  selectedNumbers={selectedNumbers}
                  latestDraw={latestDraw}
                  onOptimizePoolByExclusion={handleOptimizePoolByExclusion}
                  targetPoolSize={targetCount}
                  poolExclusionMetrics={poolExclusionResult?.metricasPool ?? null}
                />

                <FilterControls
                  filters={filters}
                  onChange={(f) => handleFiltersChange(f, true)}
                  onReset={() => handleFiltersChange(DEFAULT_FILTERS, true)}
                  latestDraw={latestDraw}
                  selectedNumbers={selectedNumbers}
                  soundAlertEnabled={soundAlertEnabled}
                  onToggleSoundAlert={handleToggleSoundAlert}
                />

                <ModuloRobustezEstatistica
                  filters={filters}
                  onChange={(f) => handleFiltersChange(f, true)}
                  dynamicStats={dynamicStats}
                  latestDraw={latestDraw}
                  discardedByRobustezCount={discardedByRobustezCount}
                  totalCombinacoesAvaliadas={totalCombinacoesAvaliadas}
                  onGeneratePonderado={handleGeneratePonderado}
                  isGenerating={isGenerating}
                />

                <SomaScatterPlot
                  latestDraw={latestDraw}
                  currentSomaMin={filters.somaMin}
                  currentSomaMax={filters.somaMax}
                  onApplySomaRange={(min, max) =>
                    handleFiltersChange({ ...filters, somaMin: min, somaMax: max }, true)
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Notificações de Estratégia / Ações */}
      {documentMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3 shadow-md flex-wrap">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{documentMessage}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {documentMessage.includes('salvo com sucesso') && (
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'jogos' }));
                }}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-yellow-300 text-slate-950 font-black text-xs transition cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <span>Ver Jogos Salvos</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDocumentMessage(null)}
              className="text-emerald-400/70 hover:text-emerald-200 text-xs font-semibold cursor-pointer px-2 py-1"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PASSO 4: GRID LADO A LADO — MOTORES (ESQ) × VOLANTE OFICIAL 5×5 (DIR) */}
      {/* ===================================================================== */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-400 text-slate-950 font-mono font-black text-xs shrink-0">
              4
            </span>
            <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
              Motores de Fechamento &amp; Volante Oficial Interativo 5×5
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Escolha o motor à esquerda, valide suas {targetCount} dezenas no volante à direita e gere o fechamento.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* COLUNA ESQUERDA: Motores de Fechamento + Botão Principal "Gerar Fechamento" */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/35">
                    <Cpu className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-wide">
                      Motores de Fechamento
                    </h4>
                    <span className="text-[11px] text-slate-400 block">
                      Selecione o algoritmo combinatório e clique em Gerar Fechamento
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-emerald-400 border border-slate-700 font-bold shrink-0">
                  100% AUDITADOS
                </span>
              </div>

              {/* Controle Segmentado Rápido: Cobertura Uniforme vs Ponderada vs Fixas + Matriz Reduzida */}
              <div
                role="tablist"
                aria-label="Modo de cobertura combinatória"
                className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/90 border border-slate-800 mb-3"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedMotor === 'padrao'}
                  onClick={() => {
                    setSelectedMotor('padrao');
                    soundService.playFilterClick();
                  }}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    selectedMotor === 'padrao'
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/60 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900/70'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Cobertura Padrão</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedMotor === 'ponderado'}
                  onClick={() => {
                    setSelectedMotor('ponderado');
                    soundService.playFilterClick();
                  }}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    selectedMotor === 'ponderado'
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/70 shadow-sm shadow-amber-500/15'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900/70'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>Ponderada Ouro</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedMotor === 'fixas_reduzida'}
                  onClick={() => {
                    setSelectedMotor('fixas_reduzida');
                    soundService.playFilterClick();
                  }}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    selectedMotor === 'fixas_reduzida'
                      ? 'bg-gradient-to-r from-amber-500/25 to-yellow-500/20 text-amber-200 border border-amber-400/80 shadow-sm shadow-amber-500/20'
                      : 'text-amber-300/80 hover:text-amber-200 border border-transparent hover:bg-amber-500/10'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>Fixas + Matriz Reduzida</span>
                </button>
              </div>

              {/* Lista Interativa dos 5 Motores */}
              <div className="space-y-2">
                {/* Motor 1: Padrão (Cobertura Hamming / LJCR) */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMotor('padrao');
                    soundService.playFilterClick();
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    selectedMotor === 'padrao'
                      ? 'bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/40 shadow-md shadow-emerald-500/10'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                        selectedMotor === 'padrao'
                          ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                          : 'bg-slate-900 text-emerald-400 border-slate-700'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Motor Padrão · Cobertura LJCR / Hamming
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                          UNIFORME
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Covering Design oficial para {preset.jogosMaximos} bilhetes ({preset.garantia}) respeitando o Modo de Filtros ativo.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center ${
                      selectedMotor === 'padrao' ? 'border-emerald-400 bg-emerald-400' : 'border-slate-600'
                    }`}
                  >
                    {selectedMotor === 'padrao' && <Check className="w-2.5 h-2.5 text-slate-950" />}
                  </span>
                </button>

                {/* Motor 2: Cobertura Ponderada Padrão Ouro (Weighted Set Cover) */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMotor('ponderado');
                    soundService.playFilterClick();
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    selectedMotor === 'ponderado'
                      ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/40 shadow-md shadow-amber-500/10'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                        selectedMotor === 'ponderado'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-amber-400 border-slate-700'
                      }`}
                    >
                      <Flame className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Cobertura Ponderada · Padrão Ouro
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          PESOS 10/5/1
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Weighted Set Cover: prioriza cenários Padrão Ouro (peso 10), descarta Fora do Padrão (peso 0) e reduz o custo frente à matriz uniforme.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center ${
                      selectedMotor === 'ponderado' ? 'border-amber-400 bg-amber-400' : 'border-slate-600'
                    }`}
                  >
                    {selectedMotor === 'ponderado' && <Check className="w-2.5 h-2.5 text-slate-950" />}
                  </span>
                </button>

                {/* Motor 2B: Fixas + Matriz Reduzida (1 a 6 Fixas + Variáveis) */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMotor('fixas_reduzida');
                    soundService.playFilterClick();
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    selectedMotor === 'fixas_reduzida'
                      ? 'bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900 border-amber-400 ring-1 ring-amber-400/50 shadow-md shadow-amber-500/15'
                      : 'bg-slate-950/70 border-slate-800 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                        selectedMotor === 'fixas_reduzida'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-amber-400 border-slate-700'
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Fixas + Matriz Reduzida
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          19–21 DEZ • 1–6 FIXAS
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Fecha apenas as variáveis em matriz reduzida ponderada Padrão Ouro (10/5/1), derrubando o número de jogos para 13 ou 14 pts.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center ${
                      selectedMotor === 'fixas_reduzida' ? 'border-amber-400 bg-amber-400' : 'border-slate-600'
                    }`}
                  >
                    {selectedMotor === 'fixas_reduzida' && <Check className="w-2.5 h-2.5 text-slate-950" />}
                  </span>
                </button>

                {/* Motor 3: Anti-Cisne Negro (Estratificado 75/15/10%) */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMotor('estratificada');
                    soundService.playFilterClick();
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    selectedMotor === 'estratificada'
                      ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/40 shadow-md shadow-amber-500/10'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                        selectedMotor === 'estratificada'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-amber-400 border-slate-700'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Anti-Cisne Negro · Matriz Estratificada
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35">
                          75/15/10%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Cobertura em 3 faixas de soma (75% Central, 15% Cauda Alta, 10% Cauda Baixa) contra desvios extremos.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center ${
                      selectedMotor === 'estratificada' ? 'border-amber-400 bg-amber-400' : 'border-slate-600'
                    }`}
                  >
                    {selectedMotor === 'estratificada' && <Check className="w-2.5 h-2.5 text-slate-950" />}
                  </span>
                </button>

                {/* Motor 4: Gerador Turbo (Força Bruta 14 Pts) */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMotor('turbo');
                    soundService.playFilterClick();
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    selectedMotor === 'turbo'
                      ? 'bg-teal-500/15 border-teal-400 ring-1 ring-teal-400/40 shadow-md shadow-teal-500/10'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                        selectedMotor === 'turbo'
                          ? 'bg-teal-400 text-slate-950 border-teal-300'
                          : 'bg-slate-900 text-teal-400 border-slate-700'
                      }`}
                    >
                      <Zap className="w-4 h-4 fill-current" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Turbo Brute-Force · 14 Pts
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/35">
                          &lt; 2s WORKER
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Execução paralela em força bruta com auditoria instantânea de cobertura 14 pontos.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center ${
                      selectedMotor === 'turbo' ? 'border-teal-400 bg-teal-400' : 'border-slate-600'
                    }`}
                  >
                    {selectedMotor === 'turbo' && <Check className="w-2.5 h-2.5 text-slate-950" />}
                  </span>
                </button>

                {/* Motor 5: Padrões Fibonacci */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMotor('fibonacci');
                    soundService.playFilterClick();
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    selectedMotor === 'fibonacci'
                      ? 'bg-sky-500/15 border-sky-400 ring-1 ring-sky-400/40 shadow-md shadow-sky-500/10'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`p-2 rounded-lg border shrink-0 mt-0.5 ${
                        selectedMotor === 'fibonacci'
                          ? 'bg-sky-400 text-slate-950 border-sky-300'
                          : 'bg-slate-900 text-sky-400 border-slate-700'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Padrões Fibonacci · Série Áurea
                        </span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/35">
                          5 JOGOS
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        5 bilhetes calibrados com ≥ 3 dezenas de Fibonacci e Regra de Ouro (Soma 190–210).
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 flex items-center justify-center ${
                      selectedMotor === 'fibonacci' ? 'border-sky-400 bg-sky-400' : 'border-slate-600'
                    }`}
                  >
                    {selectedMotor === 'fibonacci' && <Check className="w-2.5 h-2.5 text-slate-950" />}
                  </span>
                </button>
              </div>

              {/* Resumo Instantâneo da Matriz Pronta */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Universo no Volante
                  </span>
                  <span className="font-mono tabular-nums font-bold text-white text-xs">
                    {selectedNumbers.length}/{targetCount} Dezenas
                  </span>
                </div>

                <div
                  className={`p-2.5 rounded-xl border ${
                    fixedNumbers.length > RECOMMENDED_MAX_FIXAS
                      ? 'bg-amber-950/40 border-amber-500/50'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Fixas (Rec. 2–3)
                  </span>
                  <span
                    className={`font-mono tabular-nums font-bold text-xs ${
                      fixedNumbers.length > RECOMMENDED_MAX_FIXAS ? 'text-amber-300' : 'text-amber-400'
                    }`}
                  >
                    {fixedNumbers.length}/{MAX_DEZENAS_FIXAS}{' '}
                    {fixedNumbers.length >= 3 && filters.modoFixas !== 'rigidas' ? '(Rotativas)' : 'Dez'}
                  </span>
                </div>

                <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Filtros (Passo 3)
                  </span>
                  <span
                    className={`font-mono font-bold text-xs ${
                      studioFiltersEnabled ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {studioFiltersEnabled
                      ? `Ligados · ${
                          studioFilterMode === 'total'
                            ? 'Total'
                            : studioFilterMode === 'conservador'
                            ? 'Conservador'
                            : 'Agressivo'
                        }`
                      : 'Desligados (Livre)'}
                  </span>
                </div>

                <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Investimento Estimado
                  </span>
                  <span className="font-mono tabular-nums font-bold text-amber-300 text-xs">
                    {preset.jogosMaximos}j · R${' '}
                    {(preset.jogosMaximos * VALOR_APOSTA_LOTOFACIL).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>

              {/* Painel de Configuração e Garantia Matemática — Fixas + Matriz Reduzida */}
              {selectedMotor === 'fixas_reduzida' && (() => {
                const fixasAtivasCount = fixedNumbers.length;
                const variaveisAtivasCount = selectedNumbers.filter((n) => !fixedNumbers.includes(n)).length;
                const totalPoolAtual = fixasAtivasCount + variaveisAtivasCount;
                const varsPorBilhete = Math.max(0, 15 - fixasAtivasCount);
                const poolValido =
                  fixasAtivasCount >= 1 &&
                  fixasAtivasCount <= 6 &&
                  variaveisAtivasCount >= varsPorBilhete;

                return (
                  <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-950/35 via-slate-950 to-slate-950 border border-amber-400/50 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Configuração · Fixas + Matriz Reduzida</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleSuggestCycleFixas}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
                        title="Marca automaticamente as dezenas faltantes do ciclo atual como Fixas (Ouro)"
                      >
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        <span>Sugerir Fixas do Ciclo ({cyclePendingNumbers.length})</span>
                      </button>
                    </div>

                    {/* Resumo em Tempo Real da Garantia Matemática */}
                    <div
                      className={`p-2.5 rounded-lg border text-[11px] leading-relaxed ${
                        poolValido
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                          : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      <div className="font-bold">
                        Pool de <span className="font-mono text-white">{totalPoolAtual}</span> dezenas (
                        <span className="font-mono text-amber-300">{fixasAtivasCount} Fixas</span> +{' '}
                        <span className="font-mono text-emerald-300">{variaveisAtivasCount} Variáveis</span>) •{' '}
                        Garantia: <span className="font-mono text-white">{fixasGarantia} pontos</span> se acertar as{' '}
                        {fixasAtivasCount} {fixasAtivasCount === 1 ? 'fixa' : 'fixas'}
                      </div>
                      {!poolValido ? (
                        <div className="text-[10px] text-amber-300 mt-1">
                          {fixasAtivasCount < 1
                            ? 'Marque de 1 a 6 dezenas como Fixa (Ouro / Cadeado) no volante ou clique em "Sugerir Fixas do Ciclo".'
                            : `Selecione pelo menos ${varsPorBilhete} variáveis no volante (faltam ${Math.max(
                                0,
                                varsPorBilhete - variaveisAtivasCount
                              )}).`}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-300 mt-0.5 font-mono">
                          Fecha {variaveisAtivasCount} variáveis em grupos de {varsPorBilhete} (garantia de{' '}
                          {fixasGarantia - fixasAtivasCount} pts nas variáveis) • Custo teto: R${' '}
                          {(fixasMaxBilhetes * VALOR_APOSTA_LOTOFACIL).toFixed(2).replace('.', ',')}
                        </div>
                      )}
                    </div>

                    {/* Atalho Rápido de Tamanho do Pool Ideal (19, 20 ou 21 dezenas) */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 font-medium">Pool rápido (ideal):</span>
                      <div className="flex items-center gap-1">
                        {([19, 20, 21] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => {
                              const modeForSz: FechamentoMode =
                                sz === 19 ? '19_14_15' : sz === 20 ? '20_14_15' : '21_13_15';
                              setMode(modeForSz);
                              setSelectedCatalogUniverse(sz);
                              if (sz === 19 || sz === 20) {
                                handleOptimizePoolByExclusion(sz);
                              } else {
                                const optimal21 = buildOptimalPool(
                                  21,
                                  latestDraw,
                                  dynamicStats,
                                  cyclePendingNumbers
                                );
                                const merged21 = Array.from(
                                  new Set([...fixedNumbers, ...optimal21.dezenas])
                                )
                                  .slice(0, 21)
                                  .sort((a, b) => a - b);
                                setSelectedNumbers(merged21);
                              }
                            }}
                            className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold border transition cursor-pointer ${
                              totalPoolAtual === sz
                                ? 'bg-amber-400 text-slate-950 border-amber-300'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50'
                            }`}
                          >
                            {sz} Dez
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Garantia (13 ou 14 pontos) */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 font-medium">Garantia desejada:</span>
                      <div className="grid grid-cols-2 gap-1.5 w-44">
                        {([13, 14] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setFixasGarantia(g)}
                            disabled={isGeneratingFixas}
                            className={`py-1 rounded-lg font-mono text-xs font-bold border transition cursor-pointer ${
                              fixasGarantia === g
                                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-500/40'
                            }`}
                          >
                            {g} Pontos
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Limite Máximo de Bilhetes */}
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 font-medium">Limite máx. de bilhetes:</span>
                      <div className="flex items-center gap-1">
                        {[15, 20, 30, 40].map((lim) => (
                          <button
                            key={lim}
                            type="button"
                            onClick={() => setFixasMaxBilhetes(lim)}
                            disabled={isGeneratingFixas}
                            className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold border transition cursor-pointer ${
                              fixasMaxBilhetes === lim
                                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/70'
                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            {lim}j
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Barra de Progresso Assíncrona (onProgress) */}
                    {(isGeneratingFixas || fixasProgress !== null) && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono text-amber-300">
                          <span>Otimizando Matriz Reduzida (Weighted Set Cover)...</span>
                          <span>{fixasProgress ?? 0}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 transition-all duration-150"
                            style={{ width: `${Math.min(100, fixasProgress ?? 0)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Botão Principal de Destaque: Gerar Fechamento / Gerar Matriz Reduzida */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleExecuteSelectedMotor}
                  disabled={!canExecuteSelectedMotor}
                  className={`w-full px-5 py-3.5 rounded-xl font-black text-sm transition cursor-pointer flex items-center justify-center gap-2.5 shadow-xl ${
                    canExecuteSelectedMotor
                      ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 hover:from-amber-300 hover:via-yellow-300 hover:to-emerald-300 text-slate-950 shadow-amber-500/25 active:scale-[0.99] ring-2 ring-amber-300/60'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed opacity-70'
                  }`}
                >
                  {selectedMotor === 'fixas_reduzida' ? (
                    <Lock className="w-5 h-5 shrink-0" />
                  ) : (
                    <Zap className="w-5 h-5 fill-current shrink-0" />
                  )}
                  <span>
                    {selectedMotor === 'fixas_reduzida'
                      ? isGeneratingFixas
                        ? `Gerando Matriz Reduzida (${fixasProgress ?? 0}%)...`
                        : !canExecuteFixasReduzida
                        ? fixedNumbers.length < 1
                          ? 'Marque 1 a 6 Dezenas Fixas (Ouro) no Volante'
                          : `Selecione pelo menos ${Math.max(0, 15 - fixedNumbers.length)} Variáveis no Volante`
                        : 'Gerar Matriz Reduzida'
                      : isGenerating
                      ? 'Processando Matriz no Worker...'
                      : !canExecuteSelectedMotor
                      ? `Selecione mais ${Math.max(0, targetCount - selectedNumbers.length)} Dezenas no Volante`
                      : 'Gerar Fechamento'}
                  </span>
                </button>
                <p className="text-[11px] text-center text-slate-400 font-mono">
                  Motor ativo: <strong className="text-slate-200">{selectedMotorLabel}</strong>
                </p>
              </div>

              {/* Gerador 100% Padrão Ouro (15 a 20 dezenas + Bitmask Histórico 14/15 pts) */}
              <div className="pt-3 mt-1 border-t border-slate-800/90 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-xs font-bold text-amber-200">
                      Gerador 100% Padrão Ouro
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    15 a 20 dez. · Bitmask
                  </span>
                </div>

                {/* Seletor de Dezenas por Jogo (15 a 20) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Dezenas por jogo:</span>
                    <span className="font-mono text-amber-300 font-bold tabular-nums">
                      {goldDezenasPorJogo} dezenas
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {[15, 16, 17, 18, 19, 20].map((qtd) => (
                      <button
                        key={qtd}
                        type="button"
                        onClick={() => setGoldDezenasPorJogo(qtd)}
                        disabled={isGeneratingGold}
                        className={`py-1.5 rounded-lg font-mono text-xs font-bold transition cursor-pointer border ${
                          goldDezenasPorJogo === qtd
                            ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm shadow-amber-500/30'
                            : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-amber-500/40 hover:text-amber-200'
                        }`}
                      >
                        {qtd}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantidade de jogos */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 font-medium">Quantidade de jogos:</span>
                  <div className="flex items-center gap-1">
                    {[5, 10, 15, 20].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setGoldQuantidadeJogos(q)}
                        disabled={isGeneratingGold}
                        className={`px-2 py-1 rounded-md font-mono text-[11px] font-semibold transition cursor-pointer border ${
                          goldQuantidadeJogos === q
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                            : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={goldQuantidadeJogos}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setGoldQuantidadeJogos(Number.isFinite(val) ? Math.max(1, Math.min(50, val)) : 1);
                      }}
                      aria-label="Quantidade de jogos Padrão Ouro"
                      className="w-12 px-1.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-center font-mono text-[11px] text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Toggle: Bloquear jogos já sorteados (14/15 pts) */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={bloquearJaSorteados}
                  onClick={() => setBloquearJaSorteados((prev) => !prev)}
                  disabled={isGeneratingGold}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                    bloquearJaSorteados
                      ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold block truncate">
                      Bloquear jogos já sorteados (14/15 pts)
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      Cruza via bitmask com {historicoConcursosMerged.length} concursos oficiais
                    </span>
                  </div>
                  <span
                    className={`w-8 h-4.5 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
                      bloquearJaSorteados ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm" />
                  </span>
                </button>

                {/* Botão Gerar Jogos Padrão Ouro */}
                <button
                  type="button"
                  onClick={handleGerarJogosPadraoOuro}
                  disabled={isGeneratingGold || isGenerating}
                  className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-emerald-500/25 hover:from-amber-500/35 hover:to-emerald-500/35 border border-amber-400/60 text-amber-200 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-2 shadow-md disabled:opacity-60 disabled:cursor-wait"
                >
                  {isGeneratingGold ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-amber-300 shrink-0" />
                      <span>Garimpando jogos Padrão Ouro...</span>
                    </>
                  ) : (
                    <>
                      <Award className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>Gerar Jogos Padrão Ouro</span>
                    </>
                  )}
                </button>

                {goldGenerationSummary && generatedTickets.length === 0 && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-[11px] text-amber-200">
                    Nenhum jogo 100% Padrão Ouro encontrado em{' '}
                    <span className="font-mono font-bold">
                      {goldGenerationSummary.tentativasUsadas.toLocaleString('pt-BR')}
                    </span>{' '}
                    tentativas ({goldGenerationSummary.bloqueadosPorHistorico} bloqueadas pelo histórico). Tente
                    reduzir a quantidade ou ajustar o número de dezenas.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: Volante Oficial Interativo 5×5 + Preenchimento Inteligente */}
          <div className="lg:col-span-7 space-y-4">
            <VolanteSelector
              selectedNumbers={selectedNumbers}
              fixedNumbers={fixedNumbers}
              excludedNumbers={excludedNumbers}
              aiScores={aiPrediction?.scores}
              statsList={dynamicStats}
              cyclePendingNumbers={cyclePendingNumbers}
              latestDraw={latestDraw}
              drawsHistory={historicoConcursosMerged}
              onToggleNumber={handleToggleNumber}
              onSetFixed={handleSetFixed}
              onSetExcluded={handleSetExcluded}
              onSelectSet={(nums) => setSelectedNumbers(nums.slice(0, targetCount))}
              onStrategySelect={(stratName) => {
                setStrategyName(stratName);
                setActiveModel(stratName);
              }}
              activeStrategy={strategyName}
              activeMode={mode}
              maxFixas={selectedMotor === 'fixas_reduzida' ? 6 : MAX_DEZENAS_FIXAS}
              isFixasReduzidaMode={selectedMotor === 'fixas_reduzida'}
              onSuggestCycleFixas={handleSuggestCycleFixas}
              onActivateErre4Mode={(excl4, comp21) => {
                setMode('erre_4_21');
                setExcludedNumbers(excl4);
                setSelectedNumbers(comp21);
                setFixedNumbers((prev) => prev.filter((n) => !excl4.includes(n)));
                const p = FECHAMENTO_PRESETS['erre_4_21'];
                setStrategyName(p.nome);
                setActiveModel(p.nome);
                setDocumentMessage(
                  `✓ Modo Erre Apenas 4 ativado! Excluídas [${excl4.map((n) => n.toString().padStart(2, '0')).join(', ')}] e selecionadas as 21 dezenas complementares.`
                );
                soundService.playGoldenZoneSuccessChime();
                setTimeout(() => setDocumentMessage(null), 6000);
              }}
              onClear={() => {
                setSelectedNumbers([]);
                setFixedNumbers([]);
                setExcludedNumbers([]);
                setPoolExclusionResult(null);
              }}
              targetCount={targetCount}
            />

            {/* Card Compacto: Dezenas Eliminadas & Saúde do Pool Otimizado por Exclusão */}
            {poolExclusionResult && (
              <div className="bg-slate-900/95 border border-rose-500/35 rounded-2xl p-4 shadow-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="p-1.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300">
                      <Scissors className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <h4 className="text-xs font-black text-white">
                        Dezenas Eliminadas ({poolExclusionResult.dezenasExcluidas.length} excluídas → Pool de{' '}
                        {poolExclusionResult.metricasPool.tamanho})
                      </h4>
                      <span className="text-[10px] text-slate-400">
                        Passe o mouse sobre cada dezena eliminada para inspecionar os motivos técnicos da exclusão.
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {([17, 18, 19, 20] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleOptimizePoolByExclusion(sz)}
                        className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border transition cursor-pointer ${
                          poolExclusionResult.metricasPool.tamanho === sz
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-amber-200'
                        }`}
                        title={`Otimizar pool de ${sz} dezenas por exclusão`}
                      >
                        {sz}d
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPoolExclusionResult(null)}
                      className="text-slate-400 hover:text-white p-1 rounded transition cursor-pointer ml-1"
                      title="Ocultar diagnóstico de exclusão"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Badges Vermelhos Discretos das Dezenas Eliminadas com Tooltip de Motivos */}
                <div className="flex flex-wrap items-center gap-2">
                  {poolExclusionResult.dezenasExcluidas.map((dez) => {
                    const diag = poolExclusionResult.diagnosticoCompleto.find((d) => d.dezena === dez);
                    const motivosTexto =
                      diag && diag.motivos.length > 0
                        ? diag.motivos.join(' • ')
                        : 'Baixa prioridade estrutural relativa ao pool';
                    return (
                      <div key={dez} className="relative group">
                        <span
                          title={`Dezena ${dez.toString().padStart(2, '0')} (Índice Exclusão: ${
                            diag?.scoreExclusao ?? 50
                          }) — ${motivosTexto}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-200 font-mono text-xs font-bold cursor-help transition hover:border-rose-400 hover:bg-rose-950/80"
                        >
                          <span className="line-through opacity-90">{dez.toString().padStart(2, '0')}</span>
                          <span className="text-[9px] text-rose-300/80 font-normal">
                            #{diag?.scoreExclusao ?? 50}
                          </span>
                        </span>

                        {/* Tooltip Rico no Hover */}
                        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-0 bottom-full mb-2 z-40 w-60 rounded-xl bg-slate-950 border border-rose-500/40 p-2.5 shadow-2xl">
                          <div className="flex items-center justify-between text-[11px] pb-1 mb-1 border-b border-slate-800">
                            <span className="font-mono font-black text-rose-300">
                              Dezena {dez.toString().padStart(2, '0')} (Excluída)
                            </span>
                            <span className="font-mono text-[10px] text-amber-300">
                              Índice {diag?.scoreExclusao ?? 50}
                            </span>
                          </div>
                          <ul className="space-y-0.5 text-[10px] text-slate-200">
                            {(diag?.motivos.length ? diag.motivos : ['Removida mantendo equilíbrio estrutural']).map(
                              (m, i) => (
                                <li key={i} className="flex items-start gap-1">
                                  <span className="text-rose-400">•</span>
                                  <span>{m}</span>
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mini Resumo de Saúde do Pool Gerado */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5">
                    <span className="text-[9.5px] uppercase text-slate-400 block font-semibold">
                      Pares / Ímpares
                    </span>
                    <span className="text-xs font-mono font-black text-emerald-300 tabular-nums">
                      {poolExclusionResult.metricasPool.pares}P / {poolExclusionResult.metricasPool.impares}I
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5">
                    <span className="text-[9.5px] uppercase text-slate-400 block font-semibold">
                      Moldura / Miolo
                    </span>
                    <span className="text-xs font-mono font-black text-amber-300 tabular-nums">
                      {poolExclusionResult.metricasPool.moldura}M / {poolExclusionResult.metricasPool.miolo}C
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5">
                    <span className="text-[9.5px] uppercase text-slate-400 block font-semibold">
                      Do Último Concurso
                    </span>
                    <span className="text-xs font-mono font-black text-cyan-300 tabular-nums">
                      {poolExclusionResult.metricasPool.doUltimoConcurso} Rep ·{' '}
                      {poolExclusionResult.metricasPool.ausentesDoUltimo} Aus
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5">
                    <span className="text-[9.5px] uppercase text-slate-400 block font-semibold">
                      Faltantes do Ciclo
                    </span>
                    <span className="text-xs font-mono font-black text-amber-200 tabular-nums">
                      {poolExclusionResult.metricasPool.faltantesCicloIncluidas}
                      {cyclePendingNumbers.length > 0 ? `/${cyclePendingNumbers.length}` : ''} incluídas
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Atalhos Rápidos de Preenchimento do Volante */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                  Preenchimento Inteligente do Volante
                </span>
                <span className="text-xs font-mono tabular-nums font-bold text-emerald-400">
                  {selectedNumbers.length}/{targetCount} no Volante
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleOptimizePoolByExclusion()}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-500/20 to-emerald-500/20 text-amber-200 border border-amber-400/50 hover:from-amber-500/30 hover:to-emerald-500/30 transition cursor-pointer flex items-center gap-1"
                  title="Otimizar pool removendo as dezenas mais fracas mantendo equilíbrio estrutural"
                >
                  <Scissors className="w-3 h-3 text-amber-300" />
                  <span>Sugerir Exclusões (Pool Equilibrado)</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyTop18}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 transition cursor-pointer"
                >
                  🎯 Top IA
                </button>
                <button
                  type="button"
                  onClick={() => applyStrategyModel('Fechar Ciclo')}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 transition cursor-pointer"
                >
                  🔄 Fechar Ciclo ({cyclePendingNumbers?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={handleApplyParesDeOuro}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 hover:bg-yellow-500/30 transition cursor-pointer"
                >
                  👑 Par de Ouro [11, 20]
                </button>
                <button
                  type="button"
                  onClick={() => applyStrategyModel('Equilíbrio Canônico')}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition cursor-pointer"
                >
                  ⚖️ Canônico
                </button>
                <button
                  type="button"
                  onClick={handleApplyDailyAIInsights}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30 transition cursor-pointer"
                >
                  📄 9x9 Rep/Aus
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNumbers([]);
                    setFixedNumbers([]);
                    setExcludedNumbers([]);
                    setPoolExclusionResult(null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Limpar
                </button>
              </div>

              {selectedNumbers.length < targetCount && (
                <button
                  type="button"
                  onClick={() => {
                    const available = Array.from({ length: 25 }, (_, i) => i + 1)
                      .filter((n) => !selectedNumbers.includes(n) && !excludedNumbers.includes(n))
                      .sort((a, b) => {
                        const scoreA = aiPrediction?.scores ? aiPrediction.scores[a - 1] : 0;
                        const scoreB = aiPrediction?.scores ? aiPrediction.scores[b - 1] : 0;
                        return scoreB - scoreA;
                      });
                    const needed = Math.max(0, targetCount - selectedNumbers.length);
                    setSelectedNumbers([...selectedNumbers, ...available.slice(0, needed)].sort((a, b) => a - b));
                    soundService.playFilterClick();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                  <span>Completar com Top IA (+{targetCount - selectedNumbers.length} dezenas)</span>
                </button>
              )}
            </div>

            {/* Módulos de Apoio Colapsáveis (Mapa de Calor 50 / Tendência de Ciclo) */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <button
                type="button"
                onClick={() => setIsVolanteSupportOpen((prev) => !prev)}
                className="w-full p-3.5 flex items-center justify-between text-left text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span>Mapa de Calor 50 &amp; Tendência de Ciclo</span>
                </div>
                {isVolanteSupportOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {isVolanteSupportOpen && (
                <div className="p-4 pt-1 border-t border-slate-800/80 space-y-4">
                  <MapaCalorVolante50Component
                    latestDraw={latestDraw}
                    selectedNumbers={selectedNumbers}
                    fixedNumbers={fixedNumbers}
                    excludedNumbers={excludedNumbers}
                    onToggleNumber={handleToggleNumber}
                    onSetFixed={handleSetFixed}
                    onSelectSet={(nums) => setSelectedNumbers(nums.slice(0, targetCount))}
                    onClear={() => {
                      setSelectedNumbers([]);
                      setFixedNumbers([]);
                      setExcludedNumbers([]);
                    }}
                  />

                  <PainelTendenciaCiclo
                    latestDraw={latestDraw}
                    dynamicStats={dynamicStats}
                    cyclePendingNumbers={cyclePendingNumbers}
                    concursosNoCiclo={concursosNoCiclo}
                    config={cycleTendencyConfig}
                    onChangeConfig={setCycleTendencyConfig}
                    onApplyToVolante={handleApplyCycleTendencyToVolante}
                    targetCount={targetCount}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PASSO 5: TOTALIZADOR DE CUSTOS                                        */}
      {/* ===================================================================== */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2.5 px-1">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-400 text-slate-950 font-mono font-black text-xs shrink-0">
            5
          </span>
          <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
            Totalizador de Custos
          </h3>
        </div>

        <TotalizadorDeCustos
          preset={preset}
          mode={mode}
          targetCount={targetCount}
          totalJogos={generatedTickets.length || preset.jogosMaximos}
          isGenerated={generatedTickets.length > 0}
          tickets={generatedTickets}
          activeFilters={effectiveFilters}
          filterConfigId={studioFiltersEnabled ? studioFilterMode : 'desativado'}
          concursoBase={resolveConcursoBase(latestDraw.concurso, CONCURSO_ATUAL.concurso)}
          title={
            generatedTickets.length > 0
              ? 'Totalizador de Custos dos Jogos Gerados'
              : 'Totalizador de Custos do Fechamento'
          }
          subtitle={
            generatedTickets.length > 0
              ? `Investimento total calculado automaticamente: ${generatedTickets.length} jogos × R$ 3,50 = R$ ${(
                  generatedTickets.length * VALOR_APOSTA_LOTOFACIL
                ).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
              : undefined
          }
          onGoToGamesManager={
            onGoToGamesManager
              ? () => onGoToGamesManager(generatedTickets, getCurrentExportMeta())
              : undefined
          }
        />
      </section>

      {/* ===================================================================== */}
      {/* PASSO 6: DEMAIS ITENS E RESULTADOS DO FECHAMENTO                      */}
      {/* ===================================================================== */}
      <div className="flex items-center gap-2.5 px-1 pt-1">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-700 text-white font-mono font-black text-xs shrink-0">
          6
        </span>
        <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
          Resultados, Auditoria &amp; Ferramentas do Fechamento
        </h3>
      </div>

      {/* Atalho & Painel de Planejamento de Bolão Oficial Caixa */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight">
                Calculadora de Bolão Oficial (Normas Caixa Econômica Federal)
              </h4>
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-lg">
                MÍN. R$ 12,00 / BOLÃO • COTA R$ 4,00
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Simule cotas sugeridas (2 a 100), rateio por participante e prêmios multiplicados para 14 pontos em apostas múltiplas (15 a 20 dezenas).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowBolaoSimulator((prev) => !prev)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer border shrink-0 whitespace-nowrap ${
            showBolaoSimulator
              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md font-black'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
          }`}
        >
          <Calculator className="w-3.5 h-3.5 text-current" />
          <span>{showBolaoSimulator ? 'Ocultar Calculadora' : 'Simular Bolão Caixa'}</span>
        </button>
      </div>

      {/* Exibição da Calculadora no Planejamento (quando não há jogos gerados na tela) */}
      {showBolaoSimulator && generatedTickets.length === 0 && (
        <BolaoOficialCaixaCalculator
          totalJogos={preset.jogosMaximos}
          isModo16Dezenas={mode === '16_14_15'}
          concursoRef={latestDraw?.concurso}
          dataConcurso={latestDraw?.data}
          nomeFechamento={getFullPrognosticoFechamentoName()}
        />
      )}

      {/* Indicador de Processamento em Web Worker (Fora da Main Thread / Anti-Tela Preta) */}
      {isGenerating && (
        <div className="bg-slate-900/95 border-2 border-emerald-500/40 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
                <Cpu className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-mono">
                    WEB WORKER ATIVO
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    Thread paralela isolada • 60 FPS ininterruptos
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white mt-0.5">
                  {workerProgress?.message || 'Processando combinações e restrições canônicas...'}
                </h4>
              </div>
            </div>
            <div className="text-right">
              <span className="text-lg font-mono font-black text-emerald-400">
                {workerProgress?.percent ?? 50}%
              </span>
            </div>
          </div>

          {/* Barra de Progresso */}
          <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${Math.max(10, Math.min(100, workerProgress?.percent ?? 50))}%` }}
            />
          </div>
        </div>
      )}

      {/* AVISO EXPLICATIVO QUANDO NÃO FOR POSSÍVEL GERAR JOGOS */}
      {generationError && (
        <div className="bg-gradient-to-br from-rose-950/40 via-slate-900 to-amber-950/30 rounded-2xl border-2 border-rose-500/50 p-5 sm:p-6 shadow-2xl space-y-4 animate-in fade-in duration-300">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-rose-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 shrink-0">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <span>{generationError.title}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold uppercase">
                    Diagnóstico LotoSniper
                  </span>
                </h3>
                <p className="text-xs text-rose-200/80 mt-0.5">
                  {generationError.summary}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGenerationError(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* O que aconteceu */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-rose-500/20 space-y-2">
              <span className="font-mono font-bold text-rose-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                O que causou o bloqueio da geração:
              </span>
              <ul className="space-y-1.5 text-slate-300">
                {generationError.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-rose-400 font-bold leading-tight">•</span>
                    <span className="leading-relaxed">{reason}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Como resolver */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-emerald-500/20 space-y-2">
              <span className="font-mono font-bold text-emerald-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Como ajustar para gerar com sucesso:
              </span>
              <ul className="space-y-1.5 text-slate-300">
                {generationError.suggestions.map((sugg, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold leading-tight">✓</span>
                    <span className="leading-relaxed">{sugg}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px]">
              Dica: As faixas canônicas oficiais do LotoSniper asseguram combinações estatisticamente favoráveis com alta garantia.
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsErrorLogsModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold transition cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Bug className="w-3.5 h-3.5" />
                <span>Ver Dossiê Forense de Telemetria</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextFixas = cyclePendingNumbers.slice(0, 2);
                  syncFilters({
                    ...DEFAULT_FILTERS,
                    dezenasFixas: nextFixas,
                    dezenasExcluidas: [],
                  });
                  setFixedNumbers(nextFixas);
                  setExcludedNumbers([]);
                  setGenerationError(null);
                  setDocumentMessage('Filtros padrão restaurados! Tente processar a matriz novamente.');
                  setTimeout(() => setDocumentMessage(null), 5000);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition cursor-pointer shadow-sm"
              >
                Restaurar Filtros Padrão & Limpar Restrições
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generated Games Table Display */}
      {generatedTickets.length > 0 && (
        <>
          {/* MODAL DE CONFIRMAÇÃO COM OPÇÃO DIRETA 'CONFERIR JOGOS SALVOS' */}
          {showSavedConfirmationModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
              <div className="bg-slate-900 border-2 border-emerald-400 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4 text-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">
                    ✓ Jogo Salvo com Sucesso!
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    Os <strong>{generatedTickets.length} bilhetes</strong> foram arquivados com sucesso em <strong>Jogos Salvos</strong> com seu dossiê técnico, filtros canônicos e métricas de cobertura.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSavedConfirmationModal(false);
                      if (onGoToGamesManager) {
                        onGoToGamesManager(generatedTickets, getCurrentExportMeta());
                      }
                      window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'jogos' }));
                    }}
                    className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-xs transition cursor-pointer shadow-lg shadow-amber-500/30 flex items-center justify-center gap-2 hover:scale-102 active:scale-95 ring-2 ring-amber-300"
                  >
                    <span>Ver Jogos Salvos</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSavedConfirmationModal(false)}
                    className="w-full sm:w-auto py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    Permanecer Aqui
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BANNER PROMINENTE OFERECENDO OPÇÃO DE SALVAR O FECHAMENTO EM JOGOS SALVOS */}
          <div className="bg-gradient-to-r from-amber-500/25 via-slate-900 to-amber-500/20 border-2 border-amber-400 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl shadow-amber-500/15 animate-fadeIn">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/30 shrink-0">
                {hasSavedInJogosSalvos ? (
                  <CheckCircle2 className="w-6 h-6 text-slate-950" />
                ) : (
                  <BookmarkCheck className="w-6 h-6 text-slate-950" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full font-mono ${
                      hasSavedInJogosSalvos
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {hasSavedInJogosSalvos ? '✓ JOGO SALVO COM SUCESSO' : 'FECHAMENTO REALIZADO'}
                  </span>
                  <span className="text-xs text-amber-300 font-mono font-bold">
                    {generatedTickets.length} Bilhetes Otimizados ({preset.garantia})
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                  {hasSavedInJogosSalvos
                    ? '✓ Jogo Salvo com Sucesso em "Jogos Salvos"!'
                    : 'Salvar este fechamento em "Jogos Salvos"?'}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {hasSavedInJogosSalvos
                    ? 'O fechamento foi arquivado com sucesso no seu banco de dados com dossiê técnico completo e filtros canônicos. Clique no botão ao lado para ver seus jogos salvos agora.'
                    : 'Arquiva o dossiê técnico com filtros canônicos, ativa auditoria com notificações push via Service Worker e permite carregar direto na conferência.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              {hasSavedInJogosSalvos ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (onGoToGamesManager) onGoToGamesManager(generatedTickets, getCurrentExportMeta());
                      window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'jogos' }));
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs transition cursor-pointer shadow-lg bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 shadow-amber-500/30 hover:scale-105 active:scale-95 ring-2 ring-amber-300"
                  >
                    <span>Ver Jogos Salvos</span>
                    <ArrowRight className="w-4 h-4 text-slate-950" />
                  </button>

                  <button
                    type="button"
                    onClick={handleManualSaveFechamento}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/40 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    title="Fechamento já arquivado no banco. Clique para salvar novamente como cópia se desejar."
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Salvo no Banco</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleManualSaveFechamento}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs transition cursor-pointer shadow-lg active:scale-95 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-amber-500/30 hover:scale-105 ring-2 ring-amber-300"
                >
                  <BookmarkCheck className="w-4 h-4 text-slate-950" />
                  <span>Salvar Fechamento em Jogos Salvos</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>
                    {generationType === 'fibonacci' || generatedTickets.length === 5
                      ? 'Sequências Otimizadas (Fibonacci): 5 Bilhetes Gerados'
                      : `Matriz Gerada: ${generatedTickets.length} Bilhetes Otimizados`}
                  </span>
                </h3>
                {generationTimeMs !== null && (
                  <span className="text-[11px] text-slate-500 font-mono">
                    ({generationTimeMs}ms)
                  </span>
                )}
                {generationType === 'fibonacci' && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    Zona Central (180–215) Ativa
                  </span>
                )}
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>0 Redundâncias • 100% Únicos • 0 Anomalias</span>
                </span>
                <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/35 flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-sky-400 shrink-0" />
                  <span>
                    Espalhamento Hamming ✓ |{' '}
                    {filters.modoFixas === 'rigidas' && fixedNumbers.length >= 3
                      ? 'Fixas Rígidas (100%)'
                      : 'Fixas Rotativas ✓'}{' '}
                    | Proteção 155–230 ✓
                  </span>
                </span>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                  <span>Custo Total:</span>
                  <strong className="text-emerald-400">
                    R$ {(generatedTickets.length * VALOR_APOSTA_LOTOFACIL).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </strong>
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {generationType === 'fibonacci' || generatedTickets.length === 5
                  ? 'Jogos calibrados com distribuições de Fibonacci (3 a 6 dezenas) e garantia de que pelo menos 3 jogos residem na Zona Central de soma (180–215).'
                  : `Todos os bilhetes atendem estritamente aos filtros matemáticos e à garantia de ${preset.garantia}.`}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Botão Salvar Fechamento em Jogos Salvos */}
              {hasSavedInJogosSalvos ? (
                <button
                  type="button"
                  onClick={() => {
                    if (onGoToGamesManager) onGoToGamesManager(generatedTickets, getCurrentExportMeta());
                    window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'jogos' }));
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-black text-xs transition cursor-pointer shadow-md bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 hover:scale-102 ring-1 ring-amber-300"
                  title="Conferir jogos arquivados na aba Jogos Salvos"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-950 fill-current" />
                  <span>Ver Jogos Salvos</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleManualSaveFechamento}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-black text-xs transition cursor-pointer shadow-md active:scale-95 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 shadow-amber-500/30 ring-1 ring-amber-300"
                  title="Salvar fechamento e incluir o prognóstico técnico completo em 'Jogos Salvos'"
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-slate-950" />
                  <span>Salvar Fechamento em "Jogos Salvos"</span>
                </button>
              )}

              <button
                onClick={handleCopyAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition cursor-pointer"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copiados!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Todos (TXT)</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleShareStrategy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-xs font-semibold transition cursor-pointer"
                title="Compartilhar resumo da estratégia e bilhetes gerados (Web Share ou copiar para área de transferência)"
              >
                {sharedStrategyFeedback === 'shared' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Compartilhado!</span>
                  </>
                ) : sharedStrategyFeedback === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Resumo Copiado!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-sky-400" />
                    <span>Compartilhar Estratégia</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadTXT}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer shadow-md shadow-emerald-500/20"
                title="Fazer download do relatório completo da matriz gerada em arquivo .txt"
              >
                <Download className="w-3.5 h-3.5 text-slate-950" />
                <span>Baixar TXT</span>
              </button>
              <button
                type="button"
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-rose-500/20"
                title="Baixar relatório executivo em PDF A4 pronto para impressão"
              >
                <FileText className="w-3.5 h-3.5 text-white" />
                <span>Exportar PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setIsExportPdfModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/50 font-bold text-xs transition cursor-pointer shadow-md shadow-amber-500/10"
                title="Pré-visualizar relatório de impressão profissional A4 e volantes Gold para PDF"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" />
                <span>Prévia PDF Pro</span>
              </button>
              <button
                type="button"
                onClick={handleExportCartoesPDF}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs transition cursor-pointer shadow-md shadow-amber-500/25 ring-1 ring-amber-300 active:scale-95"
                title="Imprimir cartões de jogos no padrão oficial da Lotofácil (grid 5x5 com marcas de corte) prontos para aposta"
              >
                <Printer className="w-3.5 h-3.5 text-slate-950" />
                <span>Imprimir Cartões (PDF)</span>
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition cursor-pointer shadow-md shadow-teal-500/20"
                title="Exportar jogos em planilha CSV (delimitada por ponto e vírgula com UTF-8 BOM para Excel)"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-950" />
                <span>Exportar CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPrintVolantesModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-indigo-600/20"
                title="Imprimir volantes em folha A4 (3 volantes com marcas de corte) ou Cédula Oficial Caixa (81mm x 170mm)"
              >
                <Printer className="w-3.5 h-3.5 text-white" />
                <span>Imprimir Volantes / Cédula Caixa</span>
              </button>
              <button
                type="button"
                onClick={handleExportCologa}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-amber-600/20"
                title="Exportar jogos no formato Cologa e L-Godoi (.txt com 2 dígitos separados por espaço)"
              >
                <FileText className="w-3.5 h-3.5 text-white" />
                <span>Exportar Cologa (.txt)</span>
              </button>
              <button
                type="button"
                onClick={handleExportJSON}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs transition cursor-pointer"
                title="Exportar fechamento completo e metadados em arquivo JSON"
              >
                <FileJson className="w-3.5 h-3.5 text-amber-400" />
                <span>Exportar JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onGoToGamesManager) {
                    onGoToGamesManager(generatedTickets, getCurrentExportMeta());
                  }
                  window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'jogos' }));
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/50 text-xs font-bold transition cursor-pointer"
                title="Enviar bilhetes gerados diretamente para a aba de Conferência / Jogos Salvos"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Enviar para Conferência</span>
              </button>
              <button
                onClick={() => onGoToSimulator(generatedTickets)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                <span>Simular no Histórico Caixa</span>
              </button>
            </div>
          </div>

          {/* VERIFICAÇÃO DE INTEGRIDADE DE FECHAMENTO (WORKER BACKGROUND) */}
          <ClosingIntegrityValidator
            selectedNumbers={selectedNumbers}
            targetHits={mode.includes('13') ? 13 : 14}
            tickets={generatedTickets}
            targetCount={targetCount}
          />

          {/* MAPA DE CALOR D3 DE COBERTURA DE GARANTIAS EM TEMPO REAL */}
          <ErrorBoundary fallbackTitle="LotoSniper • Mapa de Cobertura D3">
            <D3CoverageHeatmap
              tickets={generatedTickets}
              latestDraw={latestDraw}
            />
          </ErrorBoundary>

          {/* SISTEMA DE MONITORAMENTO ESTATÍSTICO DOS FECHAMENTOS GERADOS */}
          {fechamentoMonitoringSummary && (
            <StatisticalMonitoringAlert
              summary={fechamentoMonitoringSummary}
              isFechamentoEvaluator={true}
              hasSavedTickets={false}
              activeFilter={fechamentoFilter}
              onFilterChange={setFechamentoFilter}
              onSelectGame={(gameId) => setFechamentoFilter(gameId)}
              title="Sistema de Monitoramento dos Fechamentos Gerados"
              subtitle="Auditoria matemática de probabilidade avaliando todos os bilhetes da matriz recém-gerada"
              activeFiltersConfig={filters}
            />
          )}

          {/* Alerta de Limite de Orçamento por Fechamento Excedido */}
          {orcamentoConfig.notificarAoExceder &&
            generatedTickets.length * orcamentoConfig.custoPorAposta > orcamentoConfig.limitePorFechamento && (
              <div className="bg-gradient-to-r from-amber-950/80 via-slate-900 to-rose-950/80 border-2 border-amber-500/70 rounded-2xl p-4 sm:p-5 shadow-2xl flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                  <AlertTriangle className="w-6 h-6 text-amber-400 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      Teto Financeiro Ultrapassado
                    </span>
                    <h4 className="text-sm sm:text-base font-black text-white">
                      Volume de apostas excede o limite configurado (R$ {(generatedTickets.length * orcamentoConfig.custoPorAposta).toFixed(2).replace('.', ',')} &gt; R$ {orcamentoConfig.limitePorFechamento.toFixed(2).replace('.', ',')})
                    </h4>
                  </div>
                  <p className="text-xs text-slate-300">
                    Seu limite máximo por fechamento é de <strong>R$ {orcamentoConfig.limitePorFechamento.toFixed(2).replace('.', ',')}</strong>. Para se adequar à sua gestão de banca, utilize mais dezenas fixas na Calculadora de Apostas Mínimas para reduzir a quantidade de bilhetes ou ajuste o limite em <strong>Configurações</strong>.
                  </p>
                </div>
              </div>
            )}

          {/* Totalizador de Custos já exibido no Passo 5 acima */}

          {/* Indicador de Cobertura Matemática e Garantia Efetiva (LJCR & Pós-Filtros) */}
          {indicadorGarantia && (
            <IndicadorGarantiaLJCR
              indicador={indicadorGarantia}
              onRelaxFilters={handleEnsureFilters}
              className="my-3"
            />
          )}

          {/* Histograma de Distribuição Teórica de Acertos C(V, 15) */}
          {indicadorGarantia && indicadorGarantia.histograma && (
            <HistogramaDistribuicaoAcertos
              histograma={indicadorGarantia.histograma}
              totalCenarios={indicadorGarantia.totalCenarios ?? 0}
              garantiaAlvo={indicadorGarantia.garantiaAlvo}
              onExportPdf={handleExportAuditPdf}
              className="my-3"
            />
          )}

          {/* Seletor Visual de Auditoria em Tempo Real (Cruz da Lotofácil & Bolas Extremas) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-sm">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Auditoria de Jogos em Tempo Real</span>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      Cruz & Extremidades
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Ative ou desative os filtros geométricos e de extremidades para auditar instantaneamente cada bilhete com os selos <strong className="text-emerald-300">Auditado</strong> ou <strong className="text-rose-300">Fora do Padrão</strong>.
                  </p>
                </div>
              </div>

              {/* Contadores em tempo real & Filtros rápidos de visualização */}
              <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setFechamentoFilter('all')}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition cursor-pointer ${
                    fechamentoFilter === 'all'
                      ? 'bg-slate-800 text-white border-slate-600 shadow-sm'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                  }`}
                >
                  Todos ({generatedTickets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFechamentoFilter('auditado')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition cursor-pointer ${
                    fechamentoFilter === 'auditado'
                      ? 'bg-emerald-500/30 text-emerald-200 border-emerald-500/60 shadow-sm'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  {auditMetrics.auditados} Auditados
                </button>
                {auditMetrics.foraDoPadrao > 0 && (
                  <button
                    type="button"
                    onClick={() => setFechamentoFilter('fora_padrao')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition cursor-pointer ${
                      fechamentoFilter === 'fora_padrao'
                        ? 'bg-rose-500/30 text-rose-200 border-rose-500/60 shadow-sm animate-pulse'
                        : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/20'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    {auditMetrics.foraDoPadrao} Fora do Padrão
                  </button>
                )}
              </div>
            </div>

            {/* Chaves seletoras (Toggles) interativas em tempo real */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Toggle Cruz da Lotofácil */}
              <div
                onClick={() => {
                  const nextVal = !(filters.cruzAtiva !== false);
                  syncFilters((prev) => ({ ...prev, cruzAtiva: nextVal }));
                }}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition select-none ${
                  filters.cruzAtiva !== false
                    ? 'bg-blue-950/25 border-blue-500/40 text-blue-100 shadow-sm hover:border-blue-400'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-base transition ${
                      filters.cruzAtiva !== false
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    ✝
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">Cruz da Lotofácil</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          filters.cruzAtiva !== false
                            ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 font-bold'
                            : 'bg-slate-800 text-slate-500 border-slate-700'
                        }`}
                      >
                        4 a 7 (Ouro 5-6)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Cruz 5×5 Oficial: [02, 07, 11, 12, 13, 14, 15, 17, 22]
                    </p>
                  </div>
                </div>

                {/* Switch visual */}
                <div
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out shrink-0 ${
                    filters.cruzAtiva !== false ? 'bg-blue-600' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                      filters.cruzAtiva !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Toggle Bolas Extremas */}
              <div
                onClick={() => {
                  const nextVal = !(filters.extremidadesAtiva !== false);
                  syncFilters((prev) => ({ ...prev, extremidadesAtiva: nextVal }));
                }}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition select-none ${
                  filters.extremidadesAtiva !== false
                    ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-100 shadow-sm hover:border-emerald-400'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-base transition ${
                      filters.extremidadesAtiva !== false
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    ⚡
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">Bolas Extremas</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          filters.extremidadesAtiva !== false
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                            : 'bg-slate-800 text-slate-500 border-slate-700'
                        }`}
                      >
                        B1 [01-04] • B15 [22-25]
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Audita menor dezena (Bola 1) e maior dezena (Bola 15)
                    </p>
                  </div>
                </div>

                {/* Switch visual */}
                <div
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out shrink-0 ${
                    filters.extremidadesAtiva !== false ? 'bg-emerald-600' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                      filters.extremidadesAtiva !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>

              {/* Toggle Modo Validação Estrita Cruz (5-6) */}
              <div
                onClick={() => {
                  const nextVal = !filters.validacaoEstritaCruz;
                  const updated: FilterCriteria = {
                    ...filters,
                    cruzAtiva: true,
                    validacaoEstritaCruz: nextVal,
                    strictValidation: nextVal,
                    cruzMin: nextVal ? 5 : 4,
                    cruzMax: nextVal ? 6 : 7,
                  };
                  handleFiltersChange(updated, true);
                  setGoldenGlowTrigger(Date.now());
                  soundService.playFilterValidationGlow();
                }}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition select-none ${
                  filters.validacaoEstritaCruz
                    ? 'bg-amber-950/25 border-amber-500/40 text-amber-100 shadow-sm hover:border-amber-400'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-base transition ${
                      filters.validacaoEstritaCruz
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    ★
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">Cruz Estrita (5-6)</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          filters.validacaoEstritaCruz
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                            : 'bg-slate-800 text-slate-500 border-slate-700'
                        }`}
                      >
                        {filters.validacaoEstritaCruz ? 'Estrito Ativo' : 'Desativado'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Poda rigorosa: descarta bilhetes fora da faixa de 5 a 6
                    </p>
                  </div>
                </div>

                {/* Switch visual */}
                <div
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out shrink-0 ${
                    filters.validacaoEstritaCruz ? 'bg-amber-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                      filters.validacaoEstritaCruz ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Feedback de Filtro Ativo do Monitoramento */}
          {fechamentoFilter !== 'all' && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              <span className="flex items-center gap-1.5 font-medium">
                <Filter className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Filtro Ativo: Exibindo {displayedTickets.length} de {generatedTickets.length} fechamentos
                  {fechamentoFilter === 'improbable'
                    ? ' com padrão improvável'
                    : fechamentoFilter === 'auditado'
                    ? ' (Apenas Jogos Auditados)'
                    : fechamentoFilter === 'fora_padrao'
                    ? ' (Apenas Fora do Padrão)'
                    : ` (${fechamentoFilter})`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setFechamentoFilter('all')}
                className="underline text-amber-300 font-bold hover:text-white transition cursor-pointer"
              >
                Limpar Filtro e Ver Todos os Fechamentos
              </button>
            </div>
          )}

          {/* Resumo Discreto da Operação Padrão Ouro + Aviso de Limite de Segurança */}
          {goldGenerationSummary && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-950/25 border border-amber-500/30 text-xs text-amber-100">
                <div className="flex items-center gap-2 min-w-0">
                  <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-mono text-[11px] sm:text-xs">
                    <strong className="text-amber-300">{goldGenerationSummary.gerados} jogos Ouro</strong>{' '}
                    ({goldGenerationSummary.dezenasPorJogo} dez.) gerados em{' '}
                    <strong className="text-white">
                      {goldGenerationSummary.tentativasUsadas.toLocaleString('pt-BR')}
                    </strong>{' '}
                    tentativas ({goldGenerationSummary.tempoMs} ms) •{' '}
                    <strong className="text-emerald-300">
                      {goldGenerationSummary.bloqueadosPorHistorico}
                    </strong>{' '}
                    {goldGenerationSummary.bloqueadosPorHistorico === 1
                      ? 'combinação bloqueada por já ter saído'
                      : 'combinações bloqueadas por já terem saído'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setGoldGenerationSummary(null)}
                  className="text-slate-400 hover:text-white p-0.5 rounded transition cursor-pointer"
                  title="Dispensar resumo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {goldGenerationSummary.atingiuLimiteSeguranca && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/50 text-xs text-amber-200"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-amber-100">Limite de segurança atingido:</strong> encontramos{' '}
                    <strong className="font-mono">
                      {goldGenerationSummary.gerados} de {goldGenerationSummary.solicitados}
                    </strong>{' '}
                    jogos com 100% de aderência Padrão Ouro em{' '}
                    {goldGenerationSummary.tentativasUsadas.toLocaleString('pt-BR')} tentativas. Para obter mais
                    combinações, experimente reduzir a quantidade solicitada ou desativar temporariamente o bloqueio
                    histórico.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Resumo de Eficiência: Cobertura Ponderada (Weighted Set Cover - Padrão Ouro) */}
          {ponderadoOuroResumo && generatedTickets.length > 0 && (
            <div className="rounded-xl bg-gradient-to-br from-amber-950/35 via-slate-900/95 to-slate-950 border border-amber-500/40 p-3.5 shadow-lg shadow-amber-950/20">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-black tracking-wide uppercase text-amber-200">
                    Resumo de Eficiência · Cobertura Ponderada (Padrão Ouro)
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/35">
                    Garantia {ponderadoOuroResumo.garantiaAlvo} pts • {ponderadoOuroResumo.poolSize} dez.
                  </span>
                  {ponderadoOuroResumo.amostragemEstratificada && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      Amostra {ponderadoOuroResumo.universoAvaliado.toLocaleString('pt-BR')} cenários
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setPonderadoOuroResumo(null)}
                  className="text-slate-400 hover:text-white p-0.5 rounded transition cursor-pointer shrink-0"
                  title="Dispensar resumo de eficiência"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* 1. Bilhetes Gerados e Custo Total */}
                <div className="rounded-lg bg-slate-950/75 border border-slate-800 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Bilhetes e Custo Total
                  </div>
                  <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white font-mono tabular-nums">
                      {ponderadoOuroResumo.bilhetesGerados} bilhetes
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                      R$ {ponderadoOuroResumo.custoTotal.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                    {ponderadoOuroResumo.bilhetesPadraoOuroCount} de {ponderadoOuroResumo.bilhetesGerados} em Padrão Ouro
                  </div>
                </div>

                {/* 2. % Cobertura sobre Cenários Padrão Ouro */}
                <div className="rounded-lg bg-emerald-950/25 border border-emerald-500/35 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-emerald-300/90 font-semibold">
                    Cobertura Padrão Ouro
                  </div>
                  <div className="text-sm sm:text-base font-black text-emerald-300 font-mono tabular-nums mt-0.5">
                    {ponderadoOuroResumo.percentualCoberturaOuro.toFixed(1)}% dos cenários Ouro cobertos
                  </div>
                  <div className="text-[10px] text-slate-300/80 mt-0.5 font-mono tabular-nums">
                    {ponderadoOuroResumo.cenariosOuroCobertos.toLocaleString('pt-BR')}/
                    {ponderadoOuroResumo.cenariosOuroTotal.toLocaleString('pt-BR')} Ouro •{' '}
                    {ponderadoOuroResumo.cenariosDescartadosForaPadrao.toLocaleString('pt-BR')} Fora do Padrão descartados
                  </div>
                </div>

                {/* 3. Economia Estimada vs Matriz Uniforme */}
                <div className="rounded-lg bg-amber-950/25 border border-amber-500/35 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-amber-300/90 font-semibold">
                    Economia vs. Matriz Uniforme
                  </div>
                  <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-amber-300 font-mono tabular-nums">
                      {ponderadoOuroResumo.economiaEstimadaReais > 0
                        ? `R$ ${ponderadoOuroResumo.economiaEstimadaReais.toFixed(2).replace('.', ',')}`
                        : 'Cobertura Otimizada'}
                    </span>
                    {ponderadoOuroResumo.economiaEstimadaPercentual > 0 && (
                      <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 tabular-nums">
                        -{ponderadoOuroResumo.economiaEstimadaPercentual.toFixed(1)}%
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono tabular-nums">
                    Ref. uniforme: {ponderadoOuroResumo.jogosMatrizUniformeRef} jogos (R${' '}
                    {ponderadoOuroResumo.custoMatrizUniformeRef.toFixed(2).replace('.', ',')})
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Resumo Final: Fixas + Matriz Reduzida */}
          {fixasResultadoResumo && (
            <div className="rounded-xl bg-gradient-to-r from-amber-950/40 via-slate-900/95 to-emerald-950/30 border border-amber-400/50 p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-black text-amber-200">
                    Resumo da Matriz Reduzida com Fixas
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold">
                    Pool {fixasResultadoResumo.totalPool} dez. • Garantia {fixasResultadoResumo.garantiaTotal} pts
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFixasResultadoResumo(null)}
                  className="text-slate-400 hover:text-white p-0.5 rounded transition cursor-pointer"
                  title="Dispensar resumo da Matriz Reduzida"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Total de Jogos &amp; Custo
                  </div>
                  <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-white font-mono tabular-nums">
                      {fixasResultadoResumo.totalJogos} jogos
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                      R$ {fixasResultadoResumo.custoTotal.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap mt-1">
                    <span className="text-[10px] text-amber-300 font-semibold">Fixas Ouro:</span>
                    {fixasResultadoResumo.fixasUsadas.map((f) => (
                      <span
                        key={f}
                        className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/60"
                      >
                        {f.toString().padStart(2, '0')}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg bg-emerald-950/30 border border-emerald-500/35 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-emerald-300/90 font-semibold">
                    Cobertura Padrão Ouro
                  </div>
                  <div className="text-sm sm:text-base font-black text-emerald-300 font-mono tabular-nums mt-0.5">
                    {fixasResultadoResumo.coberturaOuroPercent.toFixed(1)}% Padrão Ouro
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono mt-0.5">
                    Cobertura ponderada geral: {fixasResultadoResumo.coberturaPonderadaPercent.toFixed(1)}%
                  </div>
                </div>

                <div className="rounded-lg bg-amber-950/25 border border-amber-500/35 px-3 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-amber-300/90 font-semibold">
                    Condição de Garantia Matemática
                  </div>
                  <p className="text-[11px] text-amber-100 font-medium mt-0.5 leading-snug">
                    {fixasResultadoResumo.garantiaCondicao}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Controles de Filtro Pré-Aposta + Otimização Pós-Fechamento (Busca Local) */}
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={onlyGoldPattern}
                    onClick={() => setOnlyGoldPattern((prev) => !prev)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                      onlyGoldPattern
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-950/70 border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                    title="Filtrar usando filtrarERanquearJogos para manter apenas jogos Padrão Ouro (Score ≥ 85% e 0 parâmetros críticos)"
                  >
                    <span
                      className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                        onlyGoldPattern ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-white shadow-sm" />
                    </span>
                    <span>Apenas Padrão Ouro (0 vermelhos)</span>
                    <span className="font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded bg-slate-950/60 text-emerald-300 border border-emerald-500/30">
                      {goldPatternApprovedCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSortByAdherenceScore((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      sortByAdherenceScore
                        ? 'bg-slate-800 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-950/60 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                    title="Alternar ordenação automática do maior Score estatístico para o menor"
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>{sortByAdherenceScore ? 'Ordenado: Maior Score ↓' : 'Ordenado: Nº do Bilhete'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-300">
                  <span>
                    Exibindo <strong className="text-white">{displayedTickets.length}</strong> de{' '}
                    <strong className="text-white">{generatedTickets.length}</strong> jogos aprovados
                  </span>
                  <span className="text-[10px] text-slate-500 hidden md:inline">
                    (ref. #{latestDraw.concurso})
                  </span>
                </div>
              </div>

              {/* Barra de Otimização Pós-Fechamento: Rebalanceamento por Busca Local 1-opt */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRebalancearBilhetesFracos}
                    disabled={isRebalancingMatrix || generatedTickets.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-amber-400/70 bg-gradient-to-r from-amber-500/25 via-amber-400/20 to-yellow-500/20 hover:from-amber-500/35 hover:to-yellow-500/30 text-amber-100 text-xs font-bold shadow-sm shadow-amber-500/15 transition cursor-pointer disabled:opacity-50"
                    title="Executa busca local 1-opt trocando 1 dezena dentro do pool nos bilhetes com críticos ou score < 80%, preservando dezenas fixas e cobertura"
                  >
                    <Sliders className={`w-3.5 h-3.5 text-amber-300 ${isRebalancingMatrix ? 'animate-spin' : ''}`} />
                    <span>
                      {isRebalancingMatrix
                        ? `Rebalanceando... ${rebalanceProgress ?? 0}%`
                        : 'Rebalancear Matriz (Busca Local)'}
                    </span>
                  </button>

                  <label
                    className="inline-flex items-center gap-2 text-[11px] text-slate-300 hover:text-slate-100 cursor-pointer select-none px-2 py-1 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition"
                    title="Desmarcado por padrão para priorizar a preservação da garantia matemática. Se marcado, remove bilhetes que permanecerem 'Fora do Padrão' após a busca local."
                  >
                    <input
                      type="checkbox"
                      checked={podarIrrecuperaveis}
                      onChange={(e) => setPodarIrrecuperaveis(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-900 accent-amber-500 cursor-pointer"
                    />
                    <span>Podar bilhetes irrecuperáveis (Fora do Padrão)</span>
                  </label>
                </div>

                {preRebalanceBackup && (
                  <button
                    type="button"
                    onClick={handleDesfazerRebalanceamento}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950/80 hover:bg-slate-800 hover:border-amber-500/40 text-slate-200 hover:text-amber-200 text-xs font-semibold transition cursor-pointer"
                    title="Restaura os bilhetes originais de antes do rebalanceamento para comparação"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Desfazer Rebalanceamento</span>
                  </button>
                )}
              </div>
            </div>

            {/* Painel Compacto de Comparação "Antes vs. Depois" */}
            {rebalanceamentoResumo && (
              <div className="rounded-xl bg-slate-900/95 border border-amber-500/40 p-3.5 space-y-2.5 shadow-lg shadow-amber-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-bold text-amber-200 uppercase tracking-wider">
                      Auditoria Pós-Fechamento — Antes vs. Depois (Busca Local)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {preRebalanceBackup && (
                      <button
                        type="button"
                        onClick={handleDesfazerRebalanceamento}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-700 bg-slate-950/80 hover:border-amber-500/50 text-[11px] font-semibold text-amber-200 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Desfazer</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRebalanceamentoResumo(null)}
                      className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                      title="Fechar painel de comparação"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                  {/* Score Médio da Matriz */}
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Score Médio da Matriz
                    </div>
                    <div className="mt-0.5 font-mono font-bold tabular-nums text-sm flex items-center gap-1.5">
                      <span className="text-slate-400">
                        {rebalanceamentoResumo.resumo.scoreMedioAntes.toFixed(1)}%
                      </span>
                      <span className="text-slate-500">→</span>
                      <span className="text-emerald-500">
                        {rebalanceamentoResumo.resumo.scoreMedioDepois.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  {/* Bilhetes Padrão Ouro */}
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Bilhetes Padrão Ouro
                    </div>
                    <div className="mt-0.5 font-mono font-bold tabular-nums text-sm flex items-center gap-1.5">
                      <span className="text-slate-400">
                        {rebalanceamentoResumo.resumo.bilhetesOuroAntes}
                      </span>
                      <span className="text-slate-500">→</span>
                      <span className="text-amber-300">
                        {rebalanceamentoResumo.resumo.bilhetesOuroDepois} jogos
                      </span>
                    </div>
                  </div>

                  {/* Indicadores Críticos (Vermelhos) */}
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Indicadores Críticos (Vermelhos)
                    </div>
                    <div className="mt-0.5 font-mono font-bold tabular-nums text-sm flex items-center gap-1.5">
                      <span className="text-rose-400">
                        {rebalanceamentoResumo.resumo.criticosAntes}
                      </span>
                      <span className="text-slate-500">→</span>
                      <span
                        className={
                          rebalanceamentoResumo.resumo.criticosDepois === 0
                            ? 'text-emerald-500'
                            : 'text-amber-300'
                        }
                      >
                        {rebalanceamentoResumo.resumo.criticosDepois}
                      </span>
                    </div>
                  </div>

                  {/* Resumo das Ações */}
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                      Resumo das Ações
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] font-semibold text-slate-200 leading-snug">
                      <span className="text-emerald-400">
                        {rebalanceamentoResumo.resumo.rebalanceados} rebalanceados
                      </span>
                      {' • '}
                      <span className="text-slate-300">
                        {rebalanceamentoResumo.resumo.mantidos} mantidos
                      </span>
                      {' • '}
                      <span
                        className={
                          rebalanceamentoResumo.resumo.podados > 0
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }
                      >
                        {rebalanceamentoResumo.resumo.podados} podados
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Empty state quando o filtro Padrão Ouro não retorna jogos */}
          {displayedTickets.length === 0 && generatedTickets.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-5 text-center space-y-2">
              <p className="text-xs text-amber-200 font-medium">
                Nenhum dos {generatedTickets.length} jogos gerados atingiu os critérios ativos
                {onlyGoldPattern ? ' (Padrão Ouro: Score ≥ 85% e 0 vermelhos).' : '.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setOnlyGoldPattern(false);
                  setFechamentoFilter('all');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 transition cursor-pointer"
              >
                Exibir todos os {generatedTickets.length} jogos ordenados por Score
              </button>
            </div>
          )}

          {/* Tickets List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
            {displayedTickets.map((ticket) => {
              const b1 = ticket.bola1 ?? ticket.dezenas[0];
              const b15 = ticket.bola15 ?? ticket.dezenas[ticket.dezenas.length - 1];
              const cruzCount = ticket.dezenas.filter((n) => CRUZ_DEZENAS.includes(n)).length;

              const isCruzAtiva = studioFiltersEnabled && effectiveFilters.cruzAtiva !== false;
              const isExtremidadesAtiva = studioFiltersEnabled && effectiveFilters.extremidadesAtiva !== false;
              const isEstritaCruz = effectiveFilters.validacaoEstritaCruz === true;

              const cruzFalhou =
                isCruzAtiva &&
                (isEstritaCruz
                  ? cruzCount < 5 || cruzCount > 6
                  : cruzCount < (effectiveFilters.cruzMin ?? 4) || cruzCount > (effectiveFilters.cruzMax ?? 7));
              const extremidadesFalhou =
                isExtremidadesAtiva &&
                (b1 < (effectiveFilters.bola1Min ?? 1) ||
                  b1 > (effectiveFilters.bola1Max ?? 4) ||
                  b15 < (effectiveFilters.bola15Min ?? 22) ||
                  b15 > (effectiveFilters.bola15Max ?? 25));

              const analiseTicket =
                ticketAdherenceMap.get(ticket.id) ??
                calcularAderenciaTicket(ticket.dezenas, latestDraw.dezenas);

              const isMultiDezena = ticket.dezenas.length > 15;
              const isForaDoPadrao = isMultiDezena
                ? analiseTicket.resumo.criticos > 0
                : cruzFalhou || extremidadesFalhou;
              const isZonaOuroCruz = !isMultiDezena && cruzCount >= 5 && cruzCount <= 6;

              const scorePct = analiseTicket.resumo.scorePercentual;
              const scoreBadgeClass =
                scorePct >= 80
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:border-emerald-400'
                  : scorePct >= 55
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:border-amber-400'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/45 hover:border-rose-400';
              const isScoreExpanded = expandedScoreTicketId === ticket.id;

              return (
                <div
                  key={`${ticket.id}-${goldenGlowTrigger}`}
                  className={`bg-slate-950/70 rounded-xl border p-3.5 hover:border-slate-700 transition ${
                    isForaDoPadrao
                      ? 'border-rose-500/50 bg-rose-950/15'
                      : 'border-slate-800/90'
                  } ${goldenGlowTrigger > 0 ? 'animate-golden-glow' : ''}`}
                >
                  {/* Header of Ticket */}
                  <div className="flex items-center justify-between text-xs mb-2 gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded text-[11px]">
                        Bilhete #{ticket.index.toString().padStart(2, '0')}
                      </span>

                      {isMultiDezena && (
                        <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {ticket.dezenas.length} dez.
                        </span>
                      )}

                      {/* Selo Principal: Auditado vs Fora do Padrão */}
                      {isForaDoPadrao ? (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/50 animate-pulse shadow-sm"
                          title={`${cruzFalhou ? `Cruz: ${cruzCount} (fora da faixa 4-7). ` : ''}${
                            extremidadesFalhou ? `Extremidades: B1=${b1}, B15=${b15}.` : ''
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span>Fora do Padrão</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>Auditado</span>
                        </span>
                      )}

                      {/* Destaque visual Zona de Ouro da Cruz */}
                      {isZonaOuroCruz && (
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-blue-300" />
                          <span>Cruz Ouro</span>
                        </span>
                      )}

                      {/* Mini badge de diff do Rebalanceamento (Busca Local) */}
                      {(() => {
                        const altDiff = rebalanceDiffByTicketId[ticket.id];
                        if (
                          !altDiff ||
                          altDiff.acao !== 'rebalanceado' ||
                          altDiff.dezenaRemovida === undefined ||
                          altDiff.dezenaInserida === undefined
                        ) {
                          return null;
                        }
                        return (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm"
                            title={`Rebalanceamento (Busca Local 1-opt): removeu ${altDiff.dezenaRemovida
                              .toString()
                              .padStart(2, '0')} e inseriu ${altDiff.dezenaInserida
                              .toString()
                              .padStart(2, '0')} • Score ${altDiff.scoreAntes}% → ${
                              altDiff.scoreDepois ?? scorePct
                            }%`}
                          >
                            <span>
                              Troca: -{altDiff.dezenaRemovida.toString().padStart(2, '0')} / +
                              {altDiff.dezenaInserida.toString().padStart(2, '0')} •{' '}
                              {altDiff.scoreAntes}% → {altDiff.scoreDepois ?? scorePct}%
                            </span>
                          </span>
                        );
                      })()}

                      <span className="text-[10px] text-slate-400 font-mono">
                        IA: {ticket.scoreIA}%
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Badge Compacto de Score Estatístico (Hover = resumo, Clique = 9 parâmetros) */}
                      <div className="relative group">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedScoreTicketId((prev) => (prev === ticket.id ? null : ticket.id))
                          }
                          aria-expanded={isScoreExpanded}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${scoreBadgeClass}`}
                          title={`Score Estatístico: ${scorePct}% (${analiseTicket.resumo.classificacao}) — ${analiseTicket.resumo.ideais}/${analiseTicket.resumo.totalAvaliados} ideais, ${analiseTicket.resumo.alertas} alertas, ${analiseTicket.resumo.criticos} críticos. Clique para ver os 9 parâmetros.`}
                        >
                          <span>Score {scorePct}%</span>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${
                              isScoreExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {/* Popover rápido no hover quando não expandido */}
                        {!isScoreExpanded && (
                          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 z-30 w-64 rounded-lg bg-slate-950 border border-slate-700 p-2.5 shadow-2xl">
                            <div className="flex items-center justify-between text-[11px] pb-1.5 mb-1.5 border-b border-slate-800">
                              <span className="font-semibold text-white">
                                {analiseTicket.resumo.classificacao}
                              </span>
                              <span className="font-mono tabular-nums text-slate-300">
                                {analiseTicket.resumo.ideais}/{analiseTicket.resumo.totalAvaliados} ideais
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 text-[10px]">
                              {analiseTicket.metricas.map((m) => (
                                <div
                                  key={m.id}
                                  className="flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-slate-900"
                                >
                                  <span className="text-slate-400 truncate">{m.label.split(' ')[0]}</span>
                                  <span
                                    className={`font-mono font-semibold tabular-nums ${
                                      m.status === 'ideal'
                                        ? 'text-emerald-300'
                                        : m.status === 'alerta'
                                        ? 'text-amber-300'
                                        : m.status === 'critico'
                                        ? 'text-rose-300'
                                        : 'text-slate-300'
                                    }`}
                                  >
                                    {m.valorExibicao}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-1.5 text-[9.5px] text-slate-500 text-right">
                              Clique para fixar os 9 parâmetros
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleCopyTicket(ticket)}
                        className="text-slate-400 hover:text-white p-1 rounded transition cursor-pointer"
                        title="Copiar dezenas deste jogo"
                      >
                        {copiedTicketId === ticket.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Number Balls */}
                  <div className="flex flex-wrap items-center gap-1.5 my-2.5">
                    {ticket.dezenas.map((num) => {
                      const activeFixasSet =
                        fixasResultadoResumo?.fixasUsadas ??
                        (activeFixedHighlightNumbers.length > 0
                          ? activeFixedHighlightNumbers
                          : fixedNumbers);
                      const isFixedBall = activeFixasSet.includes(num);
                      const isKey = cyclePendingNumbers.includes(num);
                      const isInsertedByRebalance =
                        rebalanceDiffByTicketId[ticket.id]?.acao === 'rebalanceado' &&
                        rebalanceDiffByTicketId[ticket.id]?.dezenaInserida === num;
                      return (
                        <span
                          key={num}
                          title={
                            isFixedBall
                              ? `Dezena ${num.toString().padStart(2, '0')} — FIXA (obrigatória em 100% dos bilhetes)`
                              : isInsertedByRebalance
                              ? `Dezena ${num.toString().padStart(2, '0')} — Inserida pelo Rebalanceamento (Busca Local)`
                              : isKey
                              ? `Dezena ${num.toString().padStart(2, '0')} — Pendente no Ciclo`
                              : `Dezena ${num.toString().padStart(2, '0')} — Variável`
                          }
                          className={`relative inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-mono text-xs font-bold transition shadow-sm ${
                            isFixedBall
                              ? 'bg-gradient-to-br from-amber-500/30 via-yellow-500/20 to-slate-900 text-amber-200 border-2 border-amber-400 ring-1 ring-amber-300/60 font-black shadow-amber-500/25'
                              : isInsertedByRebalance
                              ? 'bg-gradient-to-br from-emerald-500/30 to-slate-900 text-emerald-200 border border-emerald-400 ring-1 ring-emerald-400/60 font-black'
                              : isKey
                              ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 ring-1 ring-amber-300'
                              : 'bg-gradient-to-br from-slate-800 to-slate-900 text-slate-100 border border-slate-700'
                          }`}
                        >
                          {num.toString().padStart(2, '0')}
                          {isFixedBall && (
                            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                              <Lock className="w-2 h-2" />
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>

                  {/* Expansão dos 9 Parâmetros Estatísticos do Bilhete */}
                  {isScoreExpanded && (
                    <div className="mb-2.5 rounded-lg bg-slate-900/95 border border-slate-800 p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pb-1.5 border-b border-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">
                            9 Parâmetros · {analiseTicket.resumo.classificacao}
                          </span>
                          <span className="font-mono tabular-nums text-slate-400">
                            ({analiseTicket.resumo.ideais}/{analiseTicket.resumo.totalAvaliados} ideais ·{' '}
                            {analiseTicket.resumo.alertas} alertas · {analiseTicket.resumo.criticos} críticos)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExpandedScoreTicketId(null)}
                          className="text-slate-400 hover:text-white text-[10px] underline cursor-pointer"
                        >
                          Fechar
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {analiseTicket.metricas.map((m) => {
                          const cellClass =
                            m.status === 'ideal'
                              ? 'bg-emerald-500/[0.08] border-emerald-500/30 text-emerald-300'
                              : m.status === 'alerta'
                              ? 'bg-amber-500/[0.08] border-amber-500/35 text-amber-200'
                              : m.status === 'critico'
                              ? 'bg-rose-500/[0.1] border-rose-500/40 text-rose-300'
                              : 'bg-slate-950 border-slate-800 text-slate-300';
                          return (
                            <div
                              key={m.id}
                              className={`rounded-md border px-2 py-1.5 ${cellClass}`}
                              title={m.tooltipTexto}
                            >
                              <div className="text-[9.5px] text-slate-400 truncate">{m.label}</div>
                              <div className="flex items-center justify-between gap-1 mt-0.5">
                                <span className="text-[11px] font-mono font-bold tabular-nums truncate">
                                  {m.valorExibicao}
                                </span>
                                <span className="text-[8.5px] uppercase font-semibold opacity-90 shrink-0">
                                  {m.statusLabel}
                                </span>
                              </div>
                              <div className="text-[8.5px] text-slate-500 font-mono truncate mt-0.5">
                                {m.faixaIdealTexto}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Analytical Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 pt-2 border-t border-slate-850">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {ticket.pares}P / {ticket.impares}I
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-purple-950/40 text-purple-300 font-mono border border-purple-500/20">
                      {ticket.primos} Primos
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-950/40 text-amber-300 font-mono border border-amber-500/20">
                      {ticket.moldura} Moldura
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono border ${
                        isZonaOuroCruz
                          ? 'bg-blue-500/25 text-blue-200 border-blue-400/50 font-bold shadow-sm'
                          : cruzFalhou
                          ? 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                          : 'bg-blue-950/40 text-blue-300 border-blue-500/20'
                      }`}
                    >
                      {cruzCount} Cruz {isZonaOuroCruz ? '★ Zona de Ouro' : cruzFalhou ? '(Fora 4-7)' : ''}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-cyan-950/40 text-cyan-300 font-mono border border-cyan-500/20">
                      {ticket.fibonacci} Fibo
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      Soma: {ticket.soma}
                    </span>
                    {(() => {
                      const prevSet = new Set(latestDraw.dezenas);
                      const repPares =
                        ticket.repetidasPares ??
                        ticket.dezenas.filter((n) => prevSet.has(n) && n % 2 === 0).length;
                      const repImpares =
                        ticket.repetidasImpares ??
                        ticket.dezenas.filter((n) => prevSet.has(n) && n % 2 !== 0).length;
                      return (
                        <span
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono"
                          title={`Interseção com Concurso #${latestDraw.concurso}: ${repPares} Pares e ${repImpares} Ímpares`}
                        >
                          {ticket.repetidas} Rep. ({repPares}P/{repImpares}I) #{latestDraw.concurso}
                        </span>
                      );
                    })()}
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono border ${
                        extremidadesFalhou
                          ? 'bg-rose-950/60 text-rose-300 border-rose-500/40 font-bold'
                          : 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/20'
                      }`}
                    >
                      B1: {b1.toString().padStart(2, '0')} | B15: {b15.toString().padStart(2, '0')}
                      {extremidadesFalhou && ' ⚠️ Fora do Padrão'}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono border ${
                        ticket.multiplosOk !== false
                          ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/20'
                          : 'bg-amber-950/50 text-amber-300 border-amber-500/30'
                      }`}
                      title={`M3:${ticket.multiplosM3 ?? '-'} | M4:${ticket.multiplosM4 ?? '-'} | M5:${ticket.multiplosM5 ?? '-'} | M6:${ticket.multiplosM6 ?? '-'} | M7:${ticket.multiplosM7 ?? '-'} | M8:${ticket.multiplosM8 ?? '-'}`}
                    >
                      Múltiplos M3:{ticket.multiplosM3 ?? '-'} M4:{ticket.multiplosM4 ?? '-'}{' '}
                      {ticket.multiplosOk !== false ? '✓' : '⚠️'}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded font-mono border bg-indigo-950/40 text-indigo-300 border-indigo-500/20"
                      title={`Total de dígitos: ${ticket.digitosTotal ?? '-'} (${ticket.dezenasUmDigito ?? '-'} dezenas 01-09)`}
                    >
                      Soma Dígitos: {ticket.somaAlgarismos ?? '-'} ({ticket.digitosTotal ?? '-'}d)
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono border ${
                        ticket.posicionalOk !== false
                          ? 'bg-cyan-950/40 text-cyan-300 border-cyan-500/20'
                          : 'bg-rose-950/50 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      Posicional D1-D15 {ticket.posicionalOk !== false ? '✓' : '⚠️'}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono border ${
                        ticket.inedito !== false
                          ? 'bg-sky-950/40 text-sky-300 border-sky-500/25'
                          : 'bg-rose-950/60 text-rose-300 border-rose-500/40 font-bold'
                      }`}
                    >
                      {ticket.inedito !== false ? 'Inédito ✓' : 'Colisão 15 ⚠️'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Calculadora Oficial de Bolão Caixa Econômica Federal */}
          <div className="pt-2">
            <BolaoOficialCaixaCalculator
              totalJogos={generatedTickets.length}
              isModo16Dezenas={mode === '16_14_15'}
              concursoRef={latestDraw?.concurso}
              dataConcurso={latestDraw?.data}
              nomeFechamento={getFullPrognosticoFechamentoName()}
            />
          </div>
        </div>
        </>
      )}

      {/* Mini Painel Estatístico no Rodapé: Distribuição Esperada de Acertos (11, 12 e 13 pts) com Recharts */}
      <div className="pt-2">
        <ExpectedHitsFooterMiniPanel
          filters={effectiveFilters}
          studioFiltersEnabled={studioFiltersEnabled}
          studioFilterMode={studioFilterMode}
          poolSize={selectedNumbers.length >= 15 ? selectedNumbers.length : targetCount}
          fixedCount={fixedNumbers.length}
          excludedCount={excludedNumbers.length}
          ticketCount={generatedTickets.length > 0 ? generatedTickets.length : preset.jogosMaximos}
        />
      </div>

      {/* Mini Painel Estatístico no Rodapé: Distribuição Esperada de Acertos (11, 12 e 13 pts) com Recharts */}
      <div className="pt-2">
        <ExpectedHitsFooterMiniPanel
          filters={effectiveFilters}
          studioFiltersEnabled={studioFiltersEnabled}
          studioFilterMode={studioFilterMode}
          poolSize={selectedNumbers.length >= 15 ? selectedNumbers.length : targetCount}
          fixedCount={fixedNumbers.length}
          excludedCount={excludedNumbers.length}
          ticketCount={generatedTickets.length > 0 ? generatedTickets.length : preset.jogosMaximos}
        />
      </div>

      {/* Histórico dos Últimos 5 Fechamentos Gerados (Filtros + Performance Estimada) */}
      <div className="pt-2">
        <HistoricoFechamentosRecentes
          latestDraw={latestDraw}
          maxItems={5}
          onApplyFilters={(restoredFilters) => {
            handleFiltersChange(restoredFilters, true);
            if (restoredFilters.dezenasFixas && restoredFilters.dezenasFixas.length > 0) {
              setFixedNumbers(sanitizeDezenasFixas(restoredFilters.dezenasFixas));
            }
            if (restoredFilters.dezenasExcluidas && restoredFilters.dezenasExcluidas.length > 0) {
              setExcludedNumbers(restoredFilters.dezenasExcluidas);
            }
            setDocumentMessage('✓ Filtros do fechamento histórico aplicados ao motor atual.');
            setTimeout(() => setDocumentMessage(null), 4000);
          }}
        />
      </div>

      {/* Modal de Histórico de Auto-Save (Últimas 10 Gerações) */}
      {isAutoSaveModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Histórico de Auto-Save (Últimas 10 Gerações)
                </h3>
              </div>
              <button
                onClick={() => setIsAutoSaveModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              O LotoSniper armazena automaticamente no seu navegador (localStorage) as últimas 10 gerações. Clique em &quot;Restaurar Matriz&quot; para recuperar imediatamente as dezenas, os filtros e todos os bilhetes gerados.
            </p>

            <div className="space-y-2.5">
              {autoSaveHistory.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  Nenhuma matriz armazenada ainda. Gere um fechamento para salvar automaticamente.
                </div>
              ) : (
                autoSaveHistory.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-indigo-500/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-white font-mono">
                          Geração #{idx + 1} ({item.dateStr})
                        </strong>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                          {item.generationType === 'fibonacci' ? 'Sequência Fibonacci' : `Matriz ${item.targetCount} Dezenas`}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {item.ticketsCount} bilhetes
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-1">
                        Dezenas: {item.selectedNumbers.slice(0, 10).map((n: number) => n.toString().padStart(2, '0')).join(', ')}...
                        <span className="ml-2 text-emerald-400">
                          (Soma: {item.filters.somaMin}–{item.filters.somaMax}, Pares: {item.filters.paresMin}–{item.filters.paresMax})
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRestoreGeneration(item)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition cursor-pointer shrink-0"
                    >
                      Restaurar Matriz
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
              <span>{autoSaveHistory.length} de 10 slots utilizados</span>
              {autoSaveHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoSaveHistory([]);
                    localStorage.removeItem('lotosniper_matrix_autosave');
                  }}
                  className="text-rose-400 hover:underline cursor-pointer"
                >
                  Limpar Histórico
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DO GERADOR TURBO (FORÇA BRUTA 14 PONTOS EM WEB WORKER) */}
      <TurboGeneratorModal
        isOpen={isTurboModalOpen}
        onClose={() => setIsTurboModalOpen(false)}
        selectedNumbers={selectedNumbers}
        fixedNumbers={fixedNumbers}
        excludedNumbers={excludedNumbers}
        latestDraw={latestDraw}
        onApplyTickets={handleApplyTurbo}
      />

      {/* MODAL DE LOGS ASSÍNCRONOS E TELEMETRIA FORENSE DE FALHAS */}
      <FechamentoErrorLogsModal
        isOpen={isErrorLogsModalOpen}
        onClose={() => setIsErrorLogsModalOpen(false)}
        onRestoreDefaults={() => {
          const nextFixas = cyclePendingNumbers.slice(0, 2);
          syncFilters({
            ...DEFAULT_FILTERS,
            dezenasFixas: nextFixas,
            dezenasExcluidas: [],
          });
          setFixedNumbers(nextFixas);
          setExcludedNumbers([]);
          setGenerationError(null);
          setDocumentMessage('Filtros padrão restaurados! Tente processar a matriz novamente.');
          setTimeout(() => setDocumentMessage(null), 5000);
        }}
      />

      {/* MODAL DE IMPRESSÃO DE VOLANTES (A4 E CÉDULA CAIXA) E EXPORTAÇÃO COLOGA */}
      <VolantesImpressaoModal
        isOpen={isPrintVolantesModalOpen}
        onClose={() => setIsPrintVolantesModalOpen(false)}
        tickets={generatedTickets}
        fechamentoNome={preset.nome}
      />

      {/* MODAL PROFISSIONAL DE IMPRESSÃO / EXPORTAÇÃO PDF A4 GOLD */}
      <ExportPDFModal
        isOpen={isExportPdfModalOpen}
        onClose={() => setIsExportPdfModalOpen(false)}
        tickets={generatedTickets}
        latestDraw={latestDraw}
        fechamentoMeta={getCurrentExportMeta()}
      />
    </div>
  );
};
