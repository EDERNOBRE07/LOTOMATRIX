import { otimizarPoolPorExclusao, type ConcursoHistoricoSimples } from './poolExclusionOptimizer';
import { calcularParametrosConcurso } from '../utils/lotofacilStats';
import { dezenasParaBitmask } from '../utils/lotofacilEngine';
import { executarPodaERebalanceamentoAsync } from './podaRebalanceamentoService';

export interface TabelaValoresLotofacil {
  custoBilhete: number;
  premio11: number;
  premio12: number;
  premio13: number;
  premio14: number;
  premio15: number;
}

export const VALORES_PADRAO_LOTOFACIL: TabelaValoresLotofacil = {
  custoBilhete: 3.0,
  premio11: 6.0,
  premio12: 12.0,
  premio13: 30.0,
  premio14: 1500.0,
  premio15: 1500000.0,
};

export interface ConfigWalkForward {
  historicoCompleto: ConcursoHistoricoSimples[]; // Qualquer ordem (deduplicado e ordenado internamente)
  quantidadeConcursos?: number;                  // Padrão: 100 últimos concursos
  tamanhoPool: 17 | 18 | 19 | 20;
  maxBilhetesPorConcurso: number;                // Ex: 10, 15, 20 ou 30 jogos
  aplicarRebalanceamento?: boolean;              // Aplica Busca Local 1-opt após gerar os bilhetes
  valores?: Partial<TabelaValoresLotofacil>;
  /**
   * Opcional: injeta seu gerador de fechamento customizado (ex: fechamentoPonderadoService).
   * Se omitido, usa o gerador interno rápido focado em cobertura Padrão Ouro com bitmask.
   */
  geradorCustomizado?: (
    pool: number[],
    ultimoConcurso: number[],
    maxBilhetes: number
  ) => Promise<number[][]> | number[][];
  onProgress?: (atual: number, total: number, percentual: number) => void;
  signal?: AbortSignal;
}

export interface ResultadoConcursoWalkForward {
  passo: number;                 // Passo sequencial (1..N) da validação Walk-Forward
  concurso: number;              // Concurso alvo Out-of-Sample (#N)
  inSampleInicio: number;        // Primeiro concurso usado no treino In-Sample
  inSampleFim: number;           // Último concurso usado no treino In-Sample (N-1)
  inSampleTamanho: number;       // Quantidade de concursos no conjunto de treino In-Sample
  dezenasSorteadas: number[];    // Resultado oficial Out-of-Sample revelado após a predição
  poolGerado: number[];          // Pool previsto usando estritamente dados In-Sample
  acertosNoPool: number;         // Quantas das 15 dezenas sorteadas estavam no pool previsto
  precisaoPoolPercent: number;   // (acertosNoPool / 15) * 100
  totalBilhetes: number;
  melhorAcertoBilhete: number;
  contagemAcertos: { p11: number; p12: number; p13: number; p14: number; p15: number };
  custoTotal: number;
  retornoTotal: number;
  saldo: number;
  saldoAcumulado: number;
  picoSaldoAcumulado: number;
  drawdownAtual: number;         // saldoAcumulado - picoSaldoAcumulado (sempre <= 0)
  premiado: boolean;             // >= 11 pontos em pelo menos 1 bilhete
  lucrou: boolean;               // retornoTotal >= custoTotal
}

export interface RelatorioWalkForward {
  totalConcursosAvaliados: number;
  // As métricas principais de performance
  taxaPremiacaoPercent: number;       // % dos concursos com pelo menos 11 pontos
  taxaLucroConcursosPercent: number;  // % dos concursos em que o prêmio cobriu o custo
  winRatePercent: number;             // Win Rate financeiro (% de concursos lucrativos, saldo >= 0)
  profitFactor: number;               // Lucro Bruto / Perda Bruta (Infinity se perda bruta == 0 e lucro > 0)
  grossProfit: number;                // Soma dos saldos positivos
  grossLoss: number;                  // Soma absoluta dos saldos negativos
  maxDrawdown: number;                // Maior queda pico-a-vale do saldo acumulado (R$, magnitude positiva)
  maxDrawdownPercent: number;         // Max Drawdown em relação ao capital total investido (%)
  assertividadeMediaPool: number;     // Média de acertos dentro do pool (17 a 20 dezenas)
  // Métricas complementares de auditoria
  roiFinanceiroTotalPercent: number;
  custoAcumulado: number;
  retornoAcumulado: number;
  saldoFinal: number;
  concursosPremiados: number;
  concursosLucrativos: number;
  percentualPool13Mais: number;
  percentualPool14Mais: number;
  percentualPool15: number;
  totaisPremios: { p11: number; p12: number; p13: number; p14: number; p15: number };
  detalhes: ResultadoConcursoWalkForward[];
}

function contarBits(n: number): number {
  let value = n;
  let count = 0;
  while (value > 0) {
    value &= value - 1;
    count++;
  }
  return count;
}

/**
 * Calcula quais dezenas ainda faltam para fechar o ciclo atual olhando ESTRITAMENTE
 * para o histórico passado (até N-1), garantindo zero vazamento de dados futuros.
 */
function calcularFaltantesCicloPassado(
  historicoCrescenteAteNMinus1: readonly ConcursoHistoricoSimples[]
): number[] {
  let vistas = new Set<number>();

  for (const concurso of historicoCrescenteAteNMinus1) {
    for (const dezena of concurso.dezenas) {
      vistas.add(dezena);
    }
    if (vistas.size === 25) {
      vistas = new Set<number>(); // Ciclo fechou; inicia novo ciclo no próximo concurso
    }
  }

  const faltantes: number[] = [];
  for (let d = 1; d <= 25; d++) {
    if (!vistas.has(d)) {
      faltantes.push(d);
    }
  }
  return faltantes;
}

/**
 * Gerador rápido de fechamento focado em Padrão Ouro + máxima diversidade (bitmask)
 * otimizado para rodar 100 concursos em poucos segundos no navegador.
 */
function gerarFechamentoRapidoOuro(
  pool: number[],
  ultimoConcurso: number[],
  maxBilhetes: number
): number[][] {
  const selecionados: number[][] = [];
  const masksSelecionadas: number[] = [];
  const masksSelecionadasSet = new Set<number>();
  const tentativasMax = Math.max(400, maxBilhetes * 35);

  const candidatosOuro: { dezenas: number[]; mask: number; score: number }[] = [];
  const candidatosSecundarios: { dezenas: number[]; mask: number; score: number; criticos: number }[] = [];
  const vistos = new Set<number>();

  for (let t = 0; t < tentativasMax; t++) {
    const copia = [...pool];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    const jogo = copia.slice(0, 15).sort((a, b) => a - b);
    const mask = dezenasParaBitmask(jogo);
    if (vistos.has(mask)) continue;
    vistos.add(mask);

    const analise = calcularParametrosConcurso(jogo, ultimoConcurso);
    if (analise.resumo.criticos === 0 && analise.resumo.scorePercentual >= 75) {
      candidatosOuro.push({ dezenas: jogo, mask, score: analise.resumo.scorePercentual });
    } else {
      candidatosSecundarios.push({
        dezenas: jogo,
        mask,
        score: analise.resumo.scorePercentual,
        criticos: analise.resumo.criticos,
      });
    }
  }

  candidatosOuro.sort((a, b) => b.score - a.score);

  // Seleciona bilhetes maximizando distância (menor sobreposição entre jogos da matriz)
  for (const cand of candidatosOuro) {
    if (selecionados.length >= maxBilhetes) break;

    let maxOverlap = 0;
    for (const m of masksSelecionadas) {
      const ov = contarBits(cand.mask & m);
      if (ov > maxOverlap) maxOverlap = ov;
    }

    // Evita bilhetes quase idênticos (máximo 13 dezenas em comum)
    if (masksSelecionadas.length === 0 || maxOverlap <= 13) {
      selecionados.push(cand.dezenas);
      masksSelecionadas.push(cand.mask);
      masksSelecionadasSet.add(cand.mask);
    }
  }

  // Fallback 1: completa com candidatos Ouro restantes se ainda faltarem bilhetes
  if (selecionados.length < maxBilhetes) {
    for (const cand of candidatosOuro) {
      if (selecionados.length >= maxBilhetes) break;
      if (!masksSelecionadasSet.has(cand.mask)) {
        selecionados.push(cand.dezenas);
        masksSelecionadas.push(cand.mask);
        masksSelecionadasSet.add(cand.mask);
      }
    }
  }

  // Fallback 2: completa com melhores candidatos secundários (útil em pools compactos de 17 dezenas)
  if (selecionados.length < maxBilhetes && candidatosSecundarios.length > 0) {
    candidatosSecundarios.sort((a, b) => {
      if (a.criticos !== b.criticos) return a.criticos - b.criticos;
      return b.score - a.score;
    });
    for (const cand of candidatosSecundarios) {
      if (selecionados.length >= maxBilhetes) break;
      if (!masksSelecionadasSet.has(cand.mask)) {
        selecionados.push(cand.dezenas);
        masksSelecionadas.push(cand.mask);
        masksSelecionadasSet.add(cand.mask);
      }
    }
  }

  return selecionados;
}

export async function executarBacktestWalkForwardAsync(
  config: ConfigWalkForward
): Promise<RelatorioWalkForward> {
  const {
    historicoCompleto,
    quantidadeConcursos = 100,
    tamanhoPool,
    maxBilhetesPorConcurso,
    aplicarRebalanceamento = false,
    geradorCustomizado,
    onProgress,
    signal,
  } = config;

  const valores: TabelaValoresLotofacil = {
    ...VALORES_PADRAO_LOTOFACIL,
    ...config.valores,
  };

  // Deduplica por número do concurso e ordena em ordem CRESCENTE (mais antigo -> mais recente)
  const mapaUnico = new Map<number, number[]>();
  for (const item of historicoCompleto) {
    if (
      Number.isInteger(item.concurso) &&
      Array.isArray(item.dezenas) &&
      item.dezenas.length === 15 &&
      !mapaUnico.has(item.concurso)
    ) {
      mapaUnico.set(item.concurso, [...item.dezenas].sort((a, b) => a - b));
    }
  }

  const ordenadoCrescente: ConcursoHistoricoSimples[] = Array.from(mapaUnico.entries())
    .map(([concurso, dezenas]) => ({ concurso, dezenas }))
    .sort((a, b) => a.concurso - b.concurso);

  // Precisamos de pelo menos 15 concursos de aquecimento antes do primeiro concurso testado
  const aquecimentoMinimo = 15;
  if (ordenadoCrescente.length <= aquecimentoMinimo) {
    throw new Error(
      `Histórico insuficiente. São necessários ao menos ${aquecimentoMinimo + 1} concursos.`
    );
  }

  const indiceInicio = Math.max(aquecimentoMinimo, ordenadoCrescente.length - quantidadeConcursos);
  const totalTestes = ordenadoCrescente.length - indiceInicio;

  const detalhes: ResultadoConcursoWalkForward[] = [];
  const totaisPremios = { p11: 0, p12: 0, p13: 0, p14: 0, p15: 0 };

  let concursosPremiados = 0;
  let concursosLucrativos = 0;
  let somaAcertosPool = 0;
  let pool13Mais = 0;
  let pool14Mais = 0;
  let pool15 = 0;
  let custoAcumulado = 0;
  let retornoAcumulado = 0;
  let saldoAcumulado = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let picoSaldoAcumulado = 0;
  let maxDrawdown = 0;

  for (let i = indiceInicio; i < ordenadoCrescente.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Validação Walk-Forward cancelada pelo usuário.', 'AbortError');
    }

    const passoAtual = i - indiceInicio + 1;
    const concursoAlvo = ordenadoCrescente[i];

    // --- BARREIRA WALK-FORWARD: APENAS DADOS IN-SAMPLE ATÉ N - 1 ---
    const passadoCrescente = ordenadoCrescente.slice(0, i);
    const inSampleInicio = passadoCrescente[0].concurso;
    const inSampleFim = passadoCrescente[passadoCrescente.length - 1].concurso;
    const inSampleTamanho = passadoCrescente.length;

    const passadoRecentePrimeiro = [...passadoCrescente].reverse();
    const ultimoConcursoPassado = passadoRecentePrimeiro[0].dezenas;

    // 1. Ciclo calculado estritamente com o passado
    const faltantesCiclo = calcularFaltantesCicloPassado(passadoCrescente);

    // 2. Otimização do Pool por Exclusão (usando apenas N-1 para trás)
    const { poolOtimizado } = otimizarPoolPorExclusao({
      tamanhoPoolDesejado: tamanhoPool,
      historicoRecente: passadoRecentePrimeiro,
      dezenasFaltantesCiclo: faltantesCiclo,
    });

    // 3. Geração do Fechamento
    let bilhetes = geradorCustomizado
      ? await geradorCustomizado(poolOtimizado, ultimoConcursoPassado, maxBilhetesPorConcurso)
      : gerarFechamentoRapidoOuro(poolOtimizado, ultimoConcursoPassado, maxBilhetesPorConcurso);

    // 4. Opcional: Poda + Rebalanceamento (Busca Local 1-opt)
    if (aplicarRebalanceamento && bilhetes.length > 0) {
      const reb = await executarPodaERebalanceamentoAsync({
        bilhetes,
        pool: poolOtimizado,
        ultimoConcurso: ultimoConcursoPassado,
        podarIrrecuperaveis: false,
      });
      bilhetes = reb.bilhetesOtimizados.map((b) => b.dezenas);
    }

    // --- REVELAÇÃO DO CONCURSO N (CONFERÊNCIA OUT-OF-SAMPLE REAL) ---
    const maskResultadoN = dezenasParaBitmask(concursoAlvo.dezenas);
    const maskPool = dezenasParaBitmask(poolOtimizado);
    const acertosNoPool = contarBits(maskPool & maskResultadoN);
    const precisaoPoolPercent = Number(((acertosNoPool / 15) * 100).toFixed(1));

    somaAcertosPool += acertosNoPool;
    if (acertosNoPool >= 13) pool13Mais++;
    if (acertosNoPool >= 14) pool14Mais++;
    if (acertosNoPool === 15) pool15++;

    const contagem = { p11: 0, p12: 0, p13: 0, p14: 0, p15: 0 };
    let melhorAcerto = 0;

    for (const jogo of bilhetes) {
      const acertos = contarBits(dezenasParaBitmask(jogo) & maskResultadoN);
      if (acertos > melhorAcerto) melhorAcerto = acertos;
      if (acertos === 11) contagem.p11++;
      else if (acertos === 12) contagem.p12++;
      else if (acertos === 13) contagem.p13++;
      else if (acertos === 14) contagem.p14++;
      else if (acertos === 15) contagem.p15++;
    }

    totaisPremios.p11 += contagem.p11;
    totaisPremios.p12 += contagem.p12;
    totaisPremios.p13 += contagem.p13;
    totaisPremios.p14 += contagem.p14;
    totaisPremios.p15 += contagem.p15;

    const custoTotal = bilhetes.length * valores.custoBilhete;
    const retornoTotal =
      contagem.p11 * valores.premio11 +
      contagem.p12 * valores.premio12 +
      contagem.p13 * valores.premio13 +
      contagem.p14 * valores.premio14 +
      contagem.p15 * valores.premio15;

    const saldo = retornoTotal - custoTotal;
    const premiado = melhorAcerto >= 11;
    const lucrou = retornoTotal >= custoTotal && custoTotal > 0;

    if (premiado) concursosPremiados++;
    if (lucrou) concursosLucrativos++;

    if (saldo > 0) {
      grossProfit += saldo;
    } else if (saldo < 0) {
      grossLoss += Math.abs(saldo);
    }

    custoAcumulado += custoTotal;
    retornoAcumulado += retornoTotal;
    saldoAcumulado += saldo;

    if (saldoAcumulado > picoSaldoAcumulado) {
      picoSaldoAcumulado = saldoAcumulado;
    }
    const drawdownAtual = Number((saldoAcumulado - picoSaldoAcumulado).toFixed(2));
    if (Math.abs(drawdownAtual) > maxDrawdown) {
      maxDrawdown = Math.abs(drawdownAtual);
    }

    detalhes.push({
      passo: passoAtual,
      concurso: concursoAlvo.concurso,
      inSampleInicio,
      inSampleFim,
      inSampleTamanho,
      dezenasSorteadas: concursoAlvo.dezenas,
      poolGerado: poolOtimizado,
      acertosNoPool,
      precisaoPoolPercent,
      totalBilhetes: bilhetes.length,
      melhorAcertoBilhete: melhorAcerto,
      contagemAcertos: contagem,
      custoTotal,
      retornoTotal,
      saldo,
      saldoAcumulado: Number(saldoAcumulado.toFixed(2)),
      picoSaldoAcumulado: Number(picoSaldoAcumulado.toFixed(2)),
      drawdownAtual,
      premiado,
      lucrou,
    });

    // Libera a thread a cada concurso para atualizar a barra de progresso suavemente
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    onProgress?.(passoAtual, totalTestes, Math.round((passoAtual / totalTestes) * 100));
  }

  const roiFinanceiroTotalPercent =
    custoAcumulado > 0
      ? Number((((retornoAcumulado - custoAcumulado) / custoAcumulado) * 100).toFixed(1))
      : 0;

  const taxaPremiacaoPercent = Number(((concursosPremiados / totalTestes) * 100).toFixed(1));
  const taxaLucroConcursosPercent = Number(((concursosLucrativos / totalTestes) * 100).toFixed(1));

  const profitFactor =
    grossLoss > 0
      ? Number((grossProfit / grossLoss).toFixed(2))
      : grossProfit > 0
        ? Number.POSITIVE_INFINITY
        : 0;

  const maxDrawdownPercent =
    custoAcumulado > 0 ? Number(((maxDrawdown / custoAcumulado) * 100).toFixed(1)) : 0;

  return {
    totalConcursosAvaliados: totalTestes,
    taxaPremiacaoPercent,
    taxaLucroConcursosPercent,
    winRatePercent: taxaLucroConcursosPercent,
    profitFactor,
    grossProfit: Number(grossProfit.toFixed(2)),
    grossLoss: Number(grossLoss.toFixed(2)),
    maxDrawdown: Number(maxDrawdown.toFixed(2)),
    maxDrawdownPercent,
    assertividadeMediaPool: Number((somaAcertosPool / totalTestes).toFixed(2)),
    roiFinanceiroTotalPercent,
    custoAcumulado: Number(custoAcumulado.toFixed(2)),
    retornoAcumulado: Number(retornoAcumulado.toFixed(2)),
    saldoFinal: Number(saldoAcumulado.toFixed(2)),
    concursosPremiados,
    concursosLucrativos,
    percentualPool13Mais: Number(((pool13Mais / totalTestes) * 100).toFixed(1)),
    percentualPool14Mais: Number(((pool14Mais / totalTestes) * 100).toFixed(1)),
    percentualPool15: Number(((pool15 / totalTestes) * 100).toFixed(1)),
    totaisPremios,
    detalhes,
  };
}
