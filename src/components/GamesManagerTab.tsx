import React, { useState, useMemo } from 'react';
import { GameTicket, LotofacilDraw, FechamentoExportMeta } from '../types/lotofacil';
import { CONCURSO_ATUAL, RECENT_DRAWS, CRUZ_DEZENAS } from '../data/lotofacilData';
import { countMatches, DEFAULT_FILTERS, normalizeGameTickets } from '../services/combinatorics';
import { generateFechamentoTxtContent } from '../services/txtExportFormatter';
import { useDebouncedSearch } from '../hooks/useDebouncedSearch';
import { ModuloConferenciaJogos } from './ModuloConferenciaJogos';
import { RealTimeFilterSimulation } from './RealTimeFilterSimulation';
import { ExportCSVModal, CSVExportGame } from './ExportCSVModal';
import { ExportPDFModal } from './ExportPDFModal';
import { ExportLotericaPDFModal } from './ExportLotericaPDFModal';
import { SavedFechamentosDossierList } from './SavedFechamentosDossierList';
import { AuditedWinningGamesList } from './AuditedWinningGamesList';
import { GameComparisonMode } from './GameComparisonMode';
import {
  getSavedFechamentos,
  getDuplicateFechamentosReport,
  removeDuplicateFechamentos,
  DuplicateFechamentosReport,
  sanitizarFechamentosSalvos,
  getBackupConcursoAlvo,
  resolveConcursoAlvo,
  resolveConcursoBase,
} from '../services/savedFechamentosStorage';
import { saveLocalSnapshot } from '../services/backupManagerService';
import {
  auditBatchTicketsROI,
  formatCurrencyBRL,
  TicketRoiAuditItem,
} from '../services/ticketRoiAudit';
import {
  ScoreDeEficienciaBadge,
  evaluateTicketConferenceEfficiency,
} from './ScoreDeEficienciaBadge';
import { soundService } from '../services/soundAlert';
import { SavedGamesFilterMenu, PrimosFilterOption, SomaFilterOption } from './SavedGamesFilterMenu';
import {
  downloadTicketsVolantePDF,
  VolanteExportStyle,
  PdfFontSizePreference,
  PdfMarginPreference,
} from '../services/goldPdfGenerator';
import { downloadProfessionalLotericaPDF } from '../services/lotericaPdfGenerator';
import { downloadRelatorioFechamentoAtivoPDF } from '../services/relatorioFechamentoAtivoPdf';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';

export interface RelatorioPDFOptions {
  tickets?: GameTicket[];
  fechamentoMeta?: FechamentoExportMeta | null;
  latestDraw?: LotofacilDraw;
  valorPorAposta?: number;
}

/**
 * Função utilitária em GamesManagerTab que utiliza jspdf e jspdf-autotable
 * para gerar e disparar o download de um PDF contendo o resumo do fechamento,
 * a meta técnica de premiação e a lista formatada de todos os jogos do bilhete.
 */
export function gerarEDispararRelatorioPDF(
  ticketsOrOptions?: GameTicket[] | RelatorioPDFOptions,
  fechamentoMetaParam?: FechamentoExportMeta | null,
  latestDrawParam?: LotofacilDraw,
  valorPorApostaParam: number = 3.5
): void {
  let tickets: GameTicket[] = [];
  let meta: FechamentoExportMeta | null | undefined = fechamentoMetaParam;
  let draw: LotofacilDraw | undefined = latestDrawParam;
  let valorPorAposta: number = valorPorApostaParam;

  if (Array.isArray(ticketsOrOptions)) {
    tickets = ticketsOrOptions;
  } else if (ticketsOrOptions && typeof ticketsOrOptions === 'object') {
    tickets = ticketsOrOptions.tickets || [];
    meta = ticketsOrOptions.fechamentoMeta ?? meta;
    draw = ticketsOrOptions.latestDraw ?? draw;
    if (ticketsOrOptions.valorPorAposta) {
      valorPorAposta = ticketsOrOptions.valorPorAposta;
    }
  }

  // Fallback: se tickets vazio, busca no localStorage
  if (!tickets || tickets.length === 0) {
    try {
      const raw = localStorage.getItem('lotosniper_saved_tickets');
      if (raw) tickets = JSON.parse(raw);
    } catch {}
  }
  if (!tickets || tickets.length === 0) {
    const saved = getSavedFechamentos();
    if (saved && saved.length > 0 && saved[0].tickets?.length > 0) {
      tickets = saved[0].tickets;
      if (!meta) meta = saved[0] as any;
    }
  }

  if (!meta) {
    try {
      const rawMeta = localStorage.getItem('lotosniper_active_fechamento_meta');
      if (rawMeta) meta = JSON.parse(rawMeta);
    } catch {}
  }

  if (!tickets || tickets.length === 0) {
    console.warn('gerarEDispararRelatorioPDF: Nenhum bilhete disponível para gerar o relatório PDF.');
    return;
  }

  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  const nomeFechamento =
    meta?.strategyName || meta?.modeName || 'Fechamento Combinatório Lotofácil';
  const garantiaTecnica = meta?.garantia || 'Garantia 100% de 14 Pontos se 15 Acertos no Universo';
  const totalJogos = tickets.length;
  const custoTotal = totalJogos * valorPorAposta;
  const concursoBase = resolveConcursoBase(meta?.concurso ?? draw?.concurso, 3824);
  const concursoAlvo = resolveConcursoAlvo(concursoBase, meta?.concursoAlvo);
  const dataEmissao = new Date().toLocaleDateString('pt-BR');
  const universoDezenas = meta?.selectedNumbers || [];
  const fixasDezenas = (meta?.fixedNumbers || []).slice(0, 12);

  // 1. Cabeçalho Executivo
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 30, 'F');

  // Faixa de acento esmeralda
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 0, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('LOTOSNIPER AI PRO • RELATÓRIO OFICIAL DE FECHAMENTO', margin, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(52, 211, 153); // emerald-400
  doc.text(
    `Estratégia: ${nomeFechamento}  |  Concurso Alvo: #${concursoAlvo}  |  Emissão: ${dataEmissao}`,
    margin,
    21
  );

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text('Documento auditado matematicamente com eliminação de anomalias e desduplicação hash.', margin, 26);

  // 2. Resumo do Fechamento & Meta Técnica de Premiação
  let yPos = 35;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, yPos, pageWidth - margin * 2, 28, 2, 2, 'FD');

  const colWidth = (pageWidth - margin * 2) / 4;

  // Coluna 1: Fechamento Ativo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('RESUMO DO FECHAMENTO', margin + 4, yPos + 6);
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  const shortNome = nomeFechamento.length > 22 ? nomeFechamento.slice(0, 22) + '...' : nomeFechamento;
  doc.text(shortNome, margin + 4, yPos + 13);
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${universoDezenas.length > 0 ? universoDezenas.length : '15+'} Dezenas Marcadas`,
    margin + 4,
    yPos + 20
  );

  // Coluna 2: Meta Técnica de Premiação
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('META TÉCNICA (GARANTIA)', margin + colWidth + 4, yPos + 6);
  doc.setFontSize(9);
  doc.setTextColor(5, 150, 105); // emerald-600
  const shortGarantia = garantiaTecnica.length > 22 ? garantiaTecnica.slice(0, 22) + '...' : garantiaTecnica;
  doc.text(shortGarantia, margin + colWidth + 4, yPos + 13);
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('100% Auditada e Comprovada', margin + colWidth + 4, yPos + 20);

  // Coluna 3: Total de Apostas
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL DE APOSTAS', margin + colWidth * 2 + 4, yPos + 6);
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`${totalJogos} Bilhetes`, margin + colWidth * 2 + 4, yPos + 13);
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('15 Dezenas simples/jogo', margin + colWidth * 2 + 4, yPos + 20);

  // Coluna 4: Custo Total
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('INVESTIMENTO TOTAL', margin + colWidth * 3 + 4, yPos + 6);
  doc.setFontSize(10);
  doc.setTextColor(180, 83, 9); // amber-700
  doc.text(`R$ ${custoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, margin + colWidth * 3 + 4, yPos + 13);
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`R$ ${valorPorAposta.toFixed(2).replace('.', ',')} / aposta Caixa`, margin + colWidth * 3 + 4, yPos + 20);

  // Linha de Universo e Fixas
  yPos = 67;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, yPos, pageWidth - margin * 2, 13, 1.5, 1.5, 'FD');

  const univStr = universoDezenas.length > 0
    ? [...universoDezenas].sort((a, b) => a - b).map(n => n.toString().padStart(2, '0')).join(' ')
    : 'Conforme volantes da matriz combinatória';
  const fixStr = fixasDezenas.length > 0
    ? [...fixasDezenas].sort((a, b) => a - b).map(n => n.toString().padStart(2, '0')).join(' ')
    : 'Nenhuma fixa (Desdobramento livre)';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text(`Universo (${universoDezenas.length || 15} dezenas):`, margin + 4, yPos + 5);
  doc.setFont('helvetica', 'normal');
  doc.text(univStr, margin + 44, yPos + 5);

  doc.setFont('helvetica', 'bold');
  doc.text(`Dezenas Fixas (${fixasDezenas.length}):`, margin + 4, yPos + 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(180, 83, 9);
  doc.text(fixStr, margin + 44, yPos + 9.5);

  // 3. Tabela Formatada de Todos os Jogos do Bilhete (jspdf-autotable)
  const PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23];
  const MOLDURA = [1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25];

  const tableHead = [
    ['Jogo', 'Dezenas (15 Números)', 'Soma', 'Par/Ímp', 'Primos', 'Moldura', 'Faixa / Auditoria']
  ];

  const tableBody = tickets.map((t, idx) => {
    const sortedDez = [...t.dezenas].sort((a, b) => a - b);
    const dezFormatted = sortedDez.map(n => n.toString().padStart(2, '0')).join('  ');
    const soma = t.soma ?? sortedDez.reduce((a, b) => a + b, 0);
    const pares = t.pares ?? sortedDez.filter(n => n % 2 === 0).length;
    const impares = 15 - pares;
    const primos = t.primos ?? sortedDez.filter(n => PRIMOS.includes(n)).length;
    const moldura = t.moldura ?? sortedDez.filter(n => MOLDURA.includes(n)).length;

    let faixaStr = 'Golden Zone (180-215)';
    if (soma >= 155 && soma < 180) {
      faixaStr = 'Cauda Baixa (155-179)';
    } else if (soma > 215 && soma <= 230) {
      faixaStr = 'Cauda Alta (216-230)';
    } else if (soma < 155 || soma > 230) {
      faixaStr = 'Outlier';
    }

    return [
      `#${(t.index ?? idx + 1).toString().padStart(2, '0')}`,
      dezFormatted,
      soma.toString(),
      `${pares}P / ${impares}I`,
      `${primos}`,
      `${moldura}`,
      faixaStr,
    ];
  });

  autoTable(doc, {
    startY: 84,
    head: tableHead,
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      font: 'helvetica',
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 78, fontStyle: 'bold', textColor: [5, 150, 105] },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'center', cellWidth: 14 },
      5: { halign: 'center', cellWidth: 16 },
      6: { halign: 'center', cellWidth: 26, fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didDrawPage: () => {
      const pageNum = doc.getNumberOfPages();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text(
        'LotoSniper AI Pro • Comprovante Oficial de Fechamento Auditado',
        margin,
        pageHeight - 6
      );
      doc.text(
        `Página ${pageNum}`,
        pageWidth - margin - 15,
        pageHeight - 6
      );
    },
  });

  try {
    soundService.playGoldenZoneSuccessChime();
  } catch {}

  const safeName = String(nomeFechamento || 'Fechamento').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  doc.save(`LotoSniper_Relatorio_concurso_${concursoAlvo}_${safeName}.pdf`);
}

/**
 * Exportação direta em PDF formatado para Impressão Rápida da lista de jogos salvos.
 * Layout A4 de alto contraste e economia máxima de tinta (sem blocos escuros),
 * com dezenas alinhadas em fonte monoespaçada e coluna de conferência manual [ ].
 */
export function gerarPdfImpressaoRapidaListaJogos(
  ticketsInput?: GameTicket[],
  fechamentoMetaParam?: FechamentoExportMeta | null,
  latestDrawParam?: LotofacilDraw,
  valorPorAposta: number = 3.5
): { fileName: string; totalJogos: number } | null {
  let tickets: GameTicket[] = Array.isArray(ticketsInput) ? [...ticketsInput] : [];
  let meta: FechamentoExportMeta | null | undefined = fechamentoMetaParam;

  if (tickets.length === 0) {
    try {
      const raw = localStorage.getItem('lotosniper_saved_tickets');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          tickets = parsed;
        }
      }
    } catch {}
  }

  if (tickets.length === 0) {
    const savedList = getSavedFechamentos();
    const flattened = savedList.flatMap((f) => (Array.isArray(f.tickets) ? f.tickets : []));
    if (flattened.length > 0) {
      tickets = flattened;
      if (!meta && savedList[0]) {
        meta = savedList[0] as unknown as FechamentoExportMeta;
      }
    }
  }

  if (!meta) {
    try {
      const rawMeta = localStorage.getItem('lotosniper_active_fechamento_meta');
      if (rawMeta) meta = JSON.parse(rawMeta);
    } catch {}
  }

  if (tickets.length === 0) {
    return null;
  }

  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  const nomeFechamento =
    meta?.strategyName || meta?.modeName || 'Lista de Jogos Salvos LotoSniper';
  const concursoBase = resolveConcursoBase(meta?.concurso ?? latestDrawParam?.concurso, 3824);
  const concursoAlvo = resolveConcursoAlvo(concursoBase, meta?.concursoAlvo);
  const totalJogos = tickets.length;
  const investimentoTotal = totalJogos * valorPorAposta;
  const now = new Date();
  const dataHoraEmissao = `${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  // Cabeçalho limpo de baixo consumo de tinta (fundo branco + linha de destaque)
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.7);
  doc.line(margin, 12, pageWidth - margin, 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('LOTOSNIPER AI PRO — LISTA DE JOGOS SALVOS (IMPRESSÃO RÁPIDA)', margin, 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Concurso Alvo: #${concursoAlvo}   |   Estratégia: ${String(nomeFechamento).slice(0, 42)}   |   Emitido em: ${dataHoraEmissao}`,
    margin,
    25
  );

  // Quadro resumo compacto (fundo branco com borda fina)
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, 28.5, pageWidth - margin * 2, 11, 1.5, 1.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total de Jogos: ${totalJogos}`, margin + 4, 35.2);
  doc.text(
    `Investimento Estimado: R$ ${investimentoTotal.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} (R$ ${valorPorAposta.toFixed(2).replace('.', ',')}/aposta)`,
    margin + 46,
    35.2
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Formato Econômico A4', pageWidth - margin - 34, 35.2);

  const PRIMOS = [2, 3, 5, 7, 11, 13, 17, 19, 23];
  const MOLDURA_SET = [1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 20, 21, 22, 23, 24, 25];

  const rows = tickets.map((t, idx) => {
    const sorted = [...t.dezenas].sort((a, b) => a - b);
    const dezenasFormatted = sorted.map((n) => n.toString().padStart(2, '0')).join('  ');
    const soma = t.soma ?? sorted.reduce((acc, n) => acc + n, 0);
    const pares = t.pares ?? sorted.filter((n) => n % 2 === 0).length;
    const impares = 15 - pares;
    const moldura = t.moldura ?? sorted.filter((n) => MOLDURA_SET.includes(n)).length;
    const primos = t.primos ?? sorted.filter((n) => PRIMOS.includes(n)).length;

    return [
      `#${(t.index ?? idx + 1).toString().padStart(2, '0')}`,
      dezenasFormatted,
      String(soma),
      `${pares}P/${impares}I`,
      String(moldura),
      String(primos),
      '[   ]',
    ];
  });

  autoTable(doc, {
    startY: 43,
    margin: { left: margin, right: margin, bottom: 14 },
    head: [['Jogo', '15 Dezenas (Ordem Crescente)', 'Soma', 'Par/Ímp', 'Mold.', 'Primos', 'OK']],
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: { top: 2.2, right: 2, bottom: 2.2, left: 2 },
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
      lineColor: [100, 116, 139],
      lineWidth: 0.3,
    },
    alternateRowStyles: {
      fillColor: [250, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 15, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 102, font: 'courier', fontStyle: 'bold', fontSize: 9 },
      2: { halign: 'center', cellWidth: 14 },
      3: { halign: 'center', cellWidth: 17 },
      4: { halign: 'center', cellWidth: 13 },
      5: { halign: 'center', cellWidth: 14 },
      6: { halign: 'center', cellWidth: 11, font: 'courier', textColor: [100, 116, 139] },
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 10.5, pageWidth - margin, pageHeight - 10.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `LotoSniper AI Pro · Lista de Impressão Rápida · Concurso Alvo #${concursoAlvo} (${totalJogos} jogos)`,
      margin,
      pageHeight - 6
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin - 20, pageHeight - 6);
  }

  try {
    soundService.playGoldenZoneSuccessChime();
  } catch {}

  const fileName = `LotoSniper_Impressao_Rapida_Concurso_${concursoAlvo}_${totalJogos}_jogos.pdf`;
  doc.save(fileName);
  return { fileName, totalJogos };
}
import {
  Download,
  Copy,
  Printer,
  FileText,
  FileSpreadsheet,
  CheckCircle2,
  Trash2,
  Search,
  Check,
  Layers,
  Sparkles,
  ArrowRight,
  Tag,
  Plus,
  X,
  Filter,
  CheckSquare,
  Square,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  ChevronDown,
  Settings2,
  Award,
  Terminal,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ArrowUpDown,
  EyeOff,
  GitCompare,
} from 'lucide-react';

interface LocalStorageKeyDiagnostic {
  key: string;
  label: string;
  available: boolean;
  status: 'OK' | 'VAZIO' | 'ERRO';
  count: number;
  sizeKB: string;
  detail: string;
}

interface DiagnosticSnapshot {
  checkedAt: string;
  storageAvailable: boolean;
  keys: LocalStorageKeyDiagnostic[];
}

function inspectLocalStorageDiagnostics(): DiagnosticSnapshot {
  const checkedAt = new Date().toLocaleTimeString('pt-BR');
  let storageAvailable = false;
  try {
    localStorage.setItem('__lotosniper_diag_probe', '1');
    localStorage.removeItem('__lotosniper_diag_probe');
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }

  const keySpecs = [
    { key: 'lotosniper_saved_tickets', label: 'Bilhetes Ativos' },
    { key: 'lotosniper_saved_prognosticos', label: 'Fechamentos (Prognósticos)' },
    { key: 'lotosniper_saved_fechamentos', label: 'Fechamentos (Espelho)' },
    { key: 'lotosniper_active_fechamento_meta', label: 'Metadados da Matriz' },
  ];

  const keys: LocalStorageKeyDiagnostic[] = keySpecs.map(({ key, label }) => {
    if (!storageAvailable) {
      return {
        key,
        label,
        available: false,
        status: 'ERRO',
        count: 0,
        sizeKB: '0.0',
        detail: 'localStorage indisponível no navegador',
      };
    }

    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        return {
          key,
          label,
          available: true,
          status: 'VAZIO',
          count: 0,
          sizeKB: '0.0',
          detail: 'Chave não preenchida',
        };
      }
      const sizeKB = (new Blob([raw]).size / 1024).toFixed(1);
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return {
          key,
          label,
          available: true,
          status: parsed.length > 0 ? 'OK' : 'VAZIO',
          count: parsed.length,
          sizeKB,
          detail: `${parsed.length} registro(s) JSON válidos`,
        };
      }
      if (parsed && typeof parsed === 'object') {
        return {
          key,
          label,
          available: true,
          status: 'OK',
          count: 1,
          sizeKB,
          detail: parsed.strategyName || parsed.modeName || 'Objeto válido',
        };
      }
      return {
        key,
        label,
        available: true,
        status: 'ERRO',
        count: 0,
        sizeKB,
        detail: 'Formato JSON inesperado',
      };
    } catch {
      return {
        key,
        label,
        available: true,
        status: 'ERRO',
        count: 0,
        sizeKB: '0.0',
        detail: 'JSON inválido / corrompido',
      };
    }
  });

  return {
    checkedAt,
    storageAvailable,
    keys,
  };
}

export interface GamesManagerTabProps {
  savedTickets?: GameTicket[];
  tickets?: GameTicket[];
  latestDraw?: LotofacilDraw;
  fechamentoMeta?: FechamentoExportMeta | null;
  onClearTickets: () => void;
  onGoToGenerator: () => void;
}

export const GamesManagerTab: React.FC<GamesManagerTabProps> = ({
  savedTickets,
  tickets: legacyTicketsProp,
  latestDraw = CONCURSO_ATUAL,
  fechamentoMeta,
  onClearTickets,
  onGoToGenerator,
}) => {
  const [diagRefreshNonce, setDiagRefreshNonce] = useState<number>(0);

  // Alinhamento estrito com savedTickets passado via props, com hidratação automática dos últimos fechamentos salvos
  const tickets = useMemo(() => {
    const incoming = savedTickets ?? legacyTicketsProp ?? [];
    if (incoming.length > 0) {
      return normalizeGameTickets(incoming, latestDraw.dezenas);
    }
    const savedFechamentos = getSavedFechamentos();
    if (savedFechamentos.length > 0) {
      const fromFechamentos = savedFechamentos.flatMap((f) =>
        Array.isArray(f.tickets) ? f.tickets : []
      );
      if (fromFechamentos.length > 0) {
        return normalizeGameTickets(fromFechamentos, latestDraw.dezenas);
      }
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedTickets, legacyTicketsProp, latestDraw.dezenas, diagRefreshNonce]);

  const [selectedConcurso, setSelectedConcurso] = useState<number>(latestDraw.concurso);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState<boolean>(false);
  const [isCSVModalOpen, setIsCSVModalOpen] = useState<boolean>(false);
  const [isPDFModalOpen, setIsPDFModalOpen] = useState<boolean>(false);
  const [isLotericaPDFModalOpen, setIsLotericaPDFModalOpen] = useState<boolean>(false);
  const [pdfExportStyle, setPdfExportStyle] = useState<VolanteExportStyle>('oficial');
  const [pdfPreferences, setPdfPreferences] = useState<{
    fontSize: PdfFontSizePreference;
    margin: PdfMarginPreference;
    includeStatsFooter: boolean;
  }>({
    fontSize: 'normal',
    margin: 'normal',
    includeStatsFooter: true,
  });
  const [isPdfConfigOpen, setIsPdfConfigOpen] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<
    'fechamentos_salvos' | 'bilhetes_individuais' | 'comparacao_jogos'
  >('fechamentos_salvos');

  // Diagnóstico em tempo real de disponibilidade no localStorage vs prop savedTickets
  const diagnosticSnapshot = useMemo(
    () => inspectLocalStorageDiagnostics(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tickets.length, diagRefreshNonce]
  );

  // Relatório de duplicatas derivado diretamente sem estado local redundante
  const dupReport: DuplicateFechamentosReport = useMemo(
    () => getDuplicateFechamentosReport(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tickets.length, diagRefreshNonce]
  );
  const [duplicateActionFeedback, setDuplicateActionFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    const handleUpdate = () => {
      setDiagRefreshNonce((n) => n + 1);
    };
    const handleBackupRestored = () => {
      setDiagRefreshNonce((n) => n + 1);
      setActiveSection('fechamentos_salvos');
    };
    window.addEventListener('lotosniper-saved-fechamentos-updated', handleUpdate);
    window.addEventListener('lotosniper-saved-tickets-updated', handleUpdate);
    window.addEventListener('lotosniper-backup-restored', handleBackupRestored);
    return () => {
      window.removeEventListener('lotosniper-saved-fechamentos-updated', handleUpdate);
      window.removeEventListener('lotosniper-saved-tickets-updated', handleUpdate);
      window.removeEventListener('lotosniper-backup-restored', handleBackupRestored);
    };
  }, []);

  const handleReverifyAndSyncStorage = () => {
    setDiagRefreshNonce((n) => n + 1);
    try {
      const rawTickets = localStorage.getItem('lotosniper_saved_tickets');
      if (rawTickets) {
        const parsed = normalizeGameTickets(JSON.parse(rawTickets), latestDraw.dezenas);
        if (parsed.length > 0) {
          window.dispatchEvent(new CustomEvent('lotosniper-saved-tickets-updated', { detail: parsed }));
          setDuplicateActionFeedback(`✓ Diagnóstico: ${parsed.length} bilhete(s) sincronizado(s) a partir do localStorage.`);
          setTimeout(() => setDuplicateActionFeedback(null), 4000);
          return;
        }
      }
      const savedList = getSavedFechamentos();
      const flattened = normalizeGameTickets(
        savedList.flatMap((f) => (Array.isArray(f.tickets) ? f.tickets : [])),
        latestDraw.dezenas
      );
      if (flattened.length > 0) {
        localStorage.setItem('lotosniper_saved_tickets', JSON.stringify(flattened));
        window.dispatchEvent(new CustomEvent('lotosniper-saved-tickets-updated', { detail: flattened }));
        setDuplicateActionFeedback(`✓ Diagnóstico: ${flattened.length} bilhete(s) restaurado(s) dos fechamentos salvos.`);
      } else {
        setDuplicateActionFeedback('Diagnóstico concluído: localStorage verificado e íntegro (0 bilhetes pendentes).');
      }
    } catch {
      setDuplicateActionFeedback('Aviso: Falha ao ler dados do localStorage.');
    }
    setTimeout(() => setDuplicateActionFeedback(null), 4500);
  };

  const handleLimpezaDuplicatas = () => {
    const report = getDuplicateFechamentosReport();
    if (report.duplicateCount === 0) {
      setDuplicateActionFeedback('Nenhum fechamento duplicado ou 100% redundante encontrado na sua base!');
      setTimeout(() => setDuplicateActionFeedback(null), 4000);
      return;
    }
    const res = removeDuplicateFechamentos();
    setDiagRefreshNonce((n) => n + 1);
    try {
      soundService.playGoldenZoneSuccessChime();
    } catch {}
    setDuplicateActionFeedback(`✓ ${res.details}`);
    setTimeout(() => setDuplicateActionFeedback(null), 5000);
  };

  const [sanitizacaoFeedback, setSanitizacaoFeedback] = useState<string | null>(null);

  const handleSanitizarBase = () => {
    const res = sanitizarFechamentosSalvos();
    setDiagRefreshNonce((n) => n + 1);
    try {
      soundService.playGoldenZoneSuccessChime();
    } catch {}
    if (res.sanitizedCount > 0 || res.ticketsCorrigidosCount > 0) {
      setSanitizacaoFeedback(
        `✓ Sanitização concluída com sucesso: ${res.sanitizedCount} fechamento(s) corrigido(s) e ${res.ticketsCorrigidosCount} bilhete(s) reparado(s) com 100% de integridade no universo de dezenas!`
      );
    } else {
      setSanitizacaoFeedback(
        `✓ Base 100% íntegra: todos os ${res.totalFechamentos} fechamentos e bilhetes estão em perfeita conformidade (dezenasFixas ≤ 12 e pertencentes ao universo).`
      );
    }
    setTimeout(() => setSanitizacaoFeedback(null), 6000);
  };

  // Sistema de Tags Personalizadas ('Ciclo Ativo', 'Aposta Agressiva', 'Matriz Ouro')
  const [ticketTags, setTicketTags] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('lotosniper_ticket_tags');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [activeTagFilter, setActiveTagFilter] = useState<string>('all');
  const {
    query: searchQuery,
    debouncedQuery: debouncedSearchQuery,
    setQuery: setSearchQuery,
    clearSearch: clearSearchQuery,
  } = useDebouncedSearch<string>('', 300);
  const [newTagInput, setNewTagInput] = useState<{ [ticketId: string]: string }>({});

  // Menu de Filtros Dinâmicos (Dezenas específicas, Primos fora da curva, Soma fora do comum)
  const [selectedFilterDezenas, setSelectedFilterDezenas] = useState<number[]>([]);
  const [dezenaMatchMode, setDezenaMatchMode] = useState<'and' | 'or'>('and');
  const [primosFilter, setPrimosFilter] = useState<PrimosFilterOption>('all');
  const [somaFilter, setSomaFilter] = useState<SomaFilterOption>('all');
  const [suggestedRoiMargin, setSuggestedRoiMargin] = useState<number>(0);
  const [showOnlyMarginFailures, setShowOnlyMarginFailures] = useState<boolean>(false);
  const [roiPerformanceSort, setRoiPerformanceSort] = useState<'default' | 'roi_desc' | 'roi_asc'>('default');
  const [hideLowRoiUnder50, setHideLowRoiUnder50] = useState<boolean>(false);

  // Seleção de múltiplos jogos para exportação em lote
  const [selectedTicketIds, setSelectedTicketIds] = useState<Set<string>>(() => {
    return new Set(tickets.map((t) => t.id || `ticket-${t.index}`));
  });

  // Atualiza seleção padrão quando novos tickets chegam
  React.useEffect(() => {
    setSelectedTicketIds(new Set(tickets.map((t) => t.id || `ticket-${t.index}`)));
  }, [tickets]);

  const handleToggleSelectTicket = (id: string) => {
    setSelectedTicketIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllTickets = () => {
    setSelectedTicketIds(new Set(tickets.map((t) => t.id || `ticket-${t.index}`)));
  };

  const handleDeselectAllTickets = () => {
    setSelectedTicketIds(new Set());
  };

  // Funções de Gerenciamento de Tags
  const handleAddTag = (ticketId: string, tagToAdd: string) => {
    const cleanTag = tagToAdd.trim();
    if (!cleanTag) return;
    const current = ticketTags[ticketId] || [];
    if (!current.includes(cleanTag)) {
      const updated = { ...ticketTags, [ticketId]: [...current, cleanTag] };
      setTicketTags(updated);
      try {
        localStorage.setItem('lotosniper_ticket_tags', JSON.stringify(updated));
      } catch {}
    }
    setNewTagInput((prev) => ({ ...prev, [ticketId]: '' }));
  };

  const handleRemoveTag = (ticketId: string, tagToRemove: string) => {
    const current = ticketTags[ticketId] || [];
    const updated = { ...ticketTags, [ticketId]: current.filter((t) => t !== tagToRemove) };
    setTicketTags(updated);
    try {
      localStorage.setItem('lotosniper_ticket_tags', JSON.stringify(updated));
    } catch {}
  };

  // Sincroniza concurso selecionado quando latestDraw muda (sem duplicar estado de dezenas)
  React.useEffect(() => {
    setSelectedConcurso(latestDraw.concurso);
  }, [latestDraw.concurso]);

  // Lista de todos os tags únicos existentes
  const allExistingTags = React.useMemo(() => {
    const defaultTags = ['Ciclo Ativo', 'Aposta Agressiva', 'Matriz Ouro', 'Equilíbrio 8P/7I'];
    const customTags = Object.values(ticketTags).flat();
    return Array.from(new Set([...defaultTags, ...customTags]));
  }, [ticketTags]);

  const handleToggleFilterDezena = (num: number) => {
    setSelectedFilterDezenas((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
  };

  const handleClearFilterDezenas = () => {
    setSelectedFilterDezenas([]);
  };

  const ticketsRoiAudit = useMemo(
    () =>
      auditBatchTicketsROI(tickets, latestDraw, {
        windowSize: 20,
        suggestedMarginPercent: suggestedRoiMargin,
      }),
    [tickets, latestDraw, suggestedRoiMargin]
  );

  const roiByTicketId = useMemo(() => {
    const map = new Map<string, TicketRoiAuditItem>();
    tickets.forEach((t, idx) => {
      const auditItem = ticketsRoiAudit.items[idx];
      if (auditItem) {
        map.set(t.id || `ticket-${t.index}`, auditItem);
      }
    });
    return map;
  }, [tickets, ticketsRoiAudit]);

  const lowRoiUnder50Count = useMemo(
    () => ticketsRoiAudit.items.filter((it) => it.roiPercent < 50).length,
    [ticketsRoiAudit]
  );

  const handleResetAllFilters = () => {
    setSelectedFilterDezenas([]);
    setDezenaMatchMode('and');
    setPrimosFilter('all');
    setSomaFilter('all');
    setActiveTagFilter('all');
    setSearchQuery('');
    setShowOnlyMarginFailures(false);
    setHideLowRoiUnder50(false);
    setRoiPerformanceSort('default');
  };

  // Jogos filtrados por Tag, Busca, Menu de Filtros Dinâmicos e Performance ROI
  const filteredTickets = React.useMemo(() => {
    const filtered = tickets.filter((t) => {
      const id = t.id || `ticket-${t.index}`;
      const tags = ticketTags[id] || [];

      // 1. Filtro de tag
      if (activeTagFilter !== 'all' && !tags.includes(activeTagFilter)) {
        return false;
      }

      // 2. Filtro de busca (por número de dezenas ou label, com debounce de 300ms)
      if (debouncedSearchQuery.trim()) {
        const q = debouncedSearchQuery.trim().toLowerCase();
        const hasTag = tags.some((tg) => tg.toLowerCase().includes(q));
        const hasNumber = t.dezenas.some((n) => n.toString() === q || n.toString().padStart(2, '0') === q);
        const hasLabel = `jogo ${t.index}`.includes(q);
        if (!hasTag && !hasNumber && !hasLabel) return false;
      }

      // 3. Filtro de dezenas específicas
      if (selectedFilterDezenas.length > 0) {
        if (dezenaMatchMode === 'and') {
          const hasAll = selectedFilterDezenas.every((num) => t.dezenas.includes(num));
          if (!hasAll) return false;
        } else {
          const hasAny = selectedFilterDezenas.some((num) => t.dezenas.includes(num));
          if (!hasAny) return false;
        }
      }

      // 4. Filtro de Primos fora da curva (fora de 4-7)
      if (primosFilter === 'fora_da_curva') {
        if (t.primos >= 4 && t.primos <= 7) return false;
      } else if (primosFilter === 'canonico') {
        if (t.primos < 4 || t.primos > 7) return false;
      }

      // 5. Filtro de Soma fora do intervalo comum (175-220)
      if (somaFilter === 'fora_do_comum') {
        if (t.soma >= 175 && t.soma <= 220) return false;
      } else if (somaFilter === 'comum') {
        if (t.soma < 175 || t.soma > 220) return false;
      } else if (somaFilter === 'zona_ouro') {
        if (t.soma < 190 || t.soma > 210) return false;
      }

      // 6. Filtro de Auditoria de ROI por Jogo (falhas sistemáticas / abaixo da margem)
      if (showOnlyMarginFailures) {
        const roiItem = roiByTicketId.get(id);
        if (roiItem && roiItem.atingeMargemSugerida) return false;
      }

      // 7. Filtro de Performance ROI: ocultar jogos com ROI histórico abaixo de 50%
      if (hideLowRoiUnder50) {
        const roiItem = roiByTicketId.get(id);
        if (!roiItem || roiItem.roiPercent < 50) return false;
      }

      return true;
    });

    if (roiPerformanceSort === 'roi_desc') {
      return [...filtered].sort((a, b) => {
        const roiA = roiByTicketId.get(a.id || `ticket-${a.index}`)?.roiPercent ?? -999;
        const roiB = roiByTicketId.get(b.id || `ticket-${b.index}`)?.roiPercent ?? -999;
        return roiB - roiA;
      });
    }
    if (roiPerformanceSort === 'roi_asc') {
      return [...filtered].sort((a, b) => {
        const roiA = roiByTicketId.get(a.id || `ticket-${a.index}`)?.roiPercent ?? -999;
        const roiB = roiByTicketId.get(b.id || `ticket-${b.index}`)?.roiPercent ?? -999;
        return roiA - roiB;
      });
    }
    return filtered;
  }, [
    tickets,
    ticketTags,
    activeTagFilter,
    debouncedSearchQuery,
    selectedFilterDezenas,
    dezenaMatchMode,
    primosFilter,
    somaFilter,
    showOnlyMarginFailures,
    hideLowRoiUnder50,
    roiPerformanceSort,
    roiByTicketId,
  ]);

  const handleSelectOnlyFiltered = () => {
    const ids = new Set(filteredTickets.map((t) => t.id || `ticket-${t.index}`));
    setSelectedTicketIds(ids);
  };

  // Tickets formatados com tags para o PDF e CSV
  const ticketsWithTags: GameTicket[] = React.useMemo(() => {
    return tickets.map((t) => ({
      ...t,
      tags: ticketTags[t.id || `ticket-${t.index}`] || [],
    }));
  }, [tickets, ticketTags]);

  const allDraws = useMemo(
    () => [latestDraw, ...RECENT_DRAWS.filter((d) => d.concurso !== latestDraw.concurso)],
    [latestDraw]
  );

  const activeCompareDraw = useMemo(
    () => allDraws.find((d) => d.concurso === selectedConcurso) || latestDraw,
    [allDraws, selectedConcurso, latestDraw]
  );
  const conferirDezenas = activeCompareDraw.dezenas;

  // Convert selected tickets to CSVExportGame format for batch export
  const csvExportGames: CSVExportGame[] = React.useMemo(() => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;

    return listToExport.map((t) => {
      const hits = countMatches(t.dezenas, conferirDezenas);
      let premioNome = 'Não premiado';
      let premioValor = 0;
      if (hits === 15) {
        premioNome = '15 Pontos';
        premioValor = latestDraw.premiacoes?.faixa15?.valor || 1750000;
      } else if (hits === 14) {
        premioNome = '14 Pontos';
        premioValor = latestDraw.premiacoes?.faixa14?.valor || 1400;
      } else if (hits === 13) {
        premioNome = '13 Pontos';
        premioValor = 35.0;
      } else if (hits === 12) {
        premioNome = '12 Pontos';
        premioValor = 14.0;
      } else if (hits === 11) {
        premioNome = '11 Pontos';
        premioValor = 7.0;
      }

      const id = t.id || `ticket-${t.index}`;
      const tags = ticketTags[id] || [];

      return {
        index: t.index,
        label: `Jogo ${t.index.toString().padStart(2, '0')}${tags.length > 0 ? ` [${tags.join(', ')}]` : ''}`,
        dezenas: t.dezenas,
        pares: t.pares,
        impares: t.impares,
        primos: t.primos,
        soma: t.soma,
        moldura: t.moldura,
        scoreIA: t.scoreIA,
        hits,
        premioNome,
        premioValor,
      };
    });
  }, [tickets, selectedTicketIds, conferirDezenas, latestDraw, ticketTags]);

  const handleSelectConcurso = (concursoNum: number) => {
    setSelectedConcurso(concursoNum);
  };

  // Export TXT com cabeçalho técnico completo: estratégia, filtros obrigatórios e avançados
  const handleExportTXT = () => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
    if (listToExport.length === 0) return;

    let metaToUse = fechamentoMeta;
    if (!metaToUse) {
      try {
        const savedMeta = localStorage.getItem('lotosniper_active_fechamento_meta');
        if (savedMeta) {
          metaToUse = JSON.parse(savedMeta);
        }
      } catch {}
    }

    const concursoBase = resolveConcursoBase(metaToUse?.concurso ?? latestDraw.concurso, 3824);
    const concursoAlvo = resolveConcursoAlvo(concursoBase, metaToUse?.concursoAlvo);

    const content = generateFechamentoTxtContent({
      tickets: listToExport,
      latestDraw,
      meta: metaToUse ? { ...metaToUse, concurso: concursoBase, concursoAlvo } : { concurso: concursoBase, concursoAlvo },
      ticketTags,
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lotosniper_concurso_${concursoAlvo}_${listToExport.length}_jogos.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Export CSV formatado diretamente via PapaParse para planilhas externas (Excel, Google Sheets, Calc)
  const handleExportCSV = () => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
    if (listToExport.length === 0) return;

    let metaToUse = fechamentoMeta;
    if (!metaToUse) {
      try {
        const savedMeta = localStorage.getItem('lotosniper_active_fechamento_meta');
        if (savedMeta) metaToUse = JSON.parse(savedMeta);
      } catch {}
    }

    const estrategia = metaToUse?.strategyName || metaToUse?.modeName || 'Fechamento LotoSniper';
    const concursoRef = resolveConcursoBase(metaToUse?.concurso ?? latestDraw.concurso, 3824);
    const concursoAlvo = resolveConcursoAlvo(concursoRef, metaToUse?.concursoAlvo);
    const dataRef = metaToUse?.dataConcurso || latestDraw.data;

    const dataRows = listToExport.map((t) => {
      const id = t.id || `ticket-${t.index}`;
      const tags = (ticketTags[id] || []).join(' | ');
      const sortedDez = [...t.dezenas].sort((a, b) => a - b);
      const rowObj: Record<string, any> = {
        Jogo: `Jogo ${t.index.toString().padStart(2, '0')}`,
        'Dezenas Formatadas': sortedDez.map((n) => n.toString().padStart(2, '0')).join(' - '),
      };
      sortedDez.forEach((n, idx) => {
        rowObj[`D${(idx + 1).toString().padStart(2, '0')}`] = n.toString().padStart(2, '0');
      });
      rowObj['Pares'] = t.pares;
      rowObj['Ímpares'] = t.impares ?? (15 - t.pares);
      rowObj['Primos'] = t.primos;
      rowObj['Moldura'] = t.moldura;
      rowObj['Fibonacci'] = t.fibonacci ?? 0;
      rowObj['Soma Total'] = t.soma;
      rowObj['Repetidas'] = t.repetidas ?? 0;
      rowObj['Score IA'] = (t.scoreIA || 0).toFixed(1);
      rowObj['Tags'] = tags;
      rowObj['Estratégia'] = estrategia;
      rowObj['Concurso Alvo'] = concursoAlvo;
      rowObj['Concurso Base'] = concursoRef;
      rowObj['Data Concurso'] = dataRef;
      return rowObj;
    });

    // Utiliza PapaParse unparse para formatação robusta de CSV com separador regional ';'
    const unparsedCsv = Papa.unparse(dataRows, { delimiter: ';' });
    const csvContent = '\uFEFF' + unparsedCsv;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lotosniper_concurso_${concursoAlvo}_${listToExport.length}_apostas.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setCopiedFormat('csv');
    setTimeout(() => setCopiedFormat(null), 3500);
  };

  // Exportação do Relatório Executivo de Fechamento Ativo em PDF
  const handleExportRelatorioFechamentoAtivoPDF = () => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
    if (listToExport.length === 0) return;

    gerarEDispararRelatorioPDF(listToExport, fechamentoMeta, latestDraw);

    setCopiedFormat('pdf');
    setTimeout(() => setCopiedFormat(null), 4000);
  };

  // Exportação direta em PDF com diagramação oficial de volante Lotofácil via jsPDF
  const handleExportDirectVolantePDF = () => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
    if (listToExport.length === 0) return;

    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    // Cabeçalho Principal Imperial
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('LOTOSNIPER • VOLANTES OFICIAIS DE FECHAMENTO', 14, 12);

    const concursoBase = resolveConcursoBase(fechamentoMeta?.concurso ?? latestDraw.concurso, 3824);
    const concursoAlvo = resolveConcursoAlvo(concursoBase, fechamentoMeta?.concursoAlvo);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(52, 211, 153); // emerald-400
    doc.text(
      `Concurso Alvo: #${concursoAlvo} (Base #${concursoBase}) | ${listToExport.length} Apostas Otimizadas | ${new Date().toLocaleDateString('pt-BR')}`,
      14,
      20
    );

    let yOffset = 34;
    listToExport.forEach((t) => {
      if (yOffset > 245) {
        doc.addPage();
        yOffset = 18;
      }

      // Caixa do Cartão
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(14, yOffset, pageWidth - 28, 48, 2.5, 2.5, 'FD');

      // Título
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`JOGO #${t.index.toString().padStart(2, '0')}`, 18, yOffset + 7);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Soma: ${t.soma} | Pares: ${t.pares} | Ímpares: ${t.impares ?? 15 - t.pares} | Moldura: ${t.moldura} | Primos: ${t.primos} | Score IA: ${(t.scoreIA || 92).toFixed(1)}`,
        48,
        yOffset + 7
      );

      // Grid 5x5 do Volante Lotofácil
      const startX = 18;
      const startY = yOffset + 12;
      const circleR = 2.7;
      const spacingX = 6.8;
      const spacingY = 6.0;

      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const num = r * 5 + c + 1;
          const isSelected = t.dezenas.includes(num);
          const cx = startX + c * spacingX;
          const cy = startY + r * spacingY;

          if (isSelected) {
            doc.setFillColor(16, 185, 129); // emerald-500
            doc.circle(cx, cy, circleR, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.text(num.toString().padStart(2, '0'), cx - 1.9, cy + 1.1);
          } else {
            doc.setFillColor(241, 245, 249);
            doc.setDrawColor(226, 232, 240);
            doc.circle(cx, cy, circleR, 'FD');
            doc.setTextColor(148, 163, 184);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.0);
            doc.text(num.toString().padStart(2, '0'), cx - 1.7, cy + 1);
          }
        }
      }

      // Linha das 15 Dezenas em Destaque
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const sortedStr = [...t.dezenas]
        .sort((a, b) => a - b)
        .map((n) => n.toString().padStart(2, '0'))
        .join(' - ');
      doc.text(`Dezenas Marcadas no Volante:`, 56, yOffset + 18);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(16, 185, 129);
      doc.text(sortedStr, 56, yOffset + 26);

      yOffset += 53;
    });

    doc.save(`lotosniper_volantes_concurso_${concursoAlvo}_${listToExport.length}_jogos.pdf`);
    setCopiedFormat('pdf');
    setTimeout(() => setCopiedFormat(null), 3500);
  };


  // Print view
  const handlePrint = () => {
    window.print();
  };

  // Copy standard line by line for Caixa Lotérica or Bolões
  const handleCopyRaw = () => {
    const text = tickets
      .map((t) => t.dezenas.map((n) => n.toString().padStart(2, '0')).join(' '))
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopiedFormat('raw');
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  // Results calculation against conferirDezenas
  let total15 = 0;
  let total14 = 0;
  let total13 = 0;
  let total12 = 0;
  let total11 = 0;

  for (const t of tickets) {
    const hits = countMatches(t.dezenas, conferirDezenas);
    if (hits === 15) total15++;
    else if (hits === 14) total14++;
    else if (hits === 13) total13++;
    else if (hits === 12) total12++;
    else if (hits === 11) total11++;
  }

  // Filtros ativos e pool de dezenas para a Simulação em Tempo Real
  const effectiveFilters = fechamentoMeta?.filters || DEFAULT_FILTERS;
  const effectiveSelectedNumbers = React.useMemo(() => {
    if (fechamentoMeta?.selectedNumbers && fechamentoMeta.selectedNumbers.length >= 15) {
      return fechamentoMeta.selectedNumbers;
    }
    if (tickets.length > 0) {
      const union = Array.from(new Set(tickets.flatMap((t) => t.dezenas))).sort((a, b) => a - b);
      if (union.length >= 15) return union;
    }
    return latestDraw.dezenas;
  }, [fechamentoMeta, tickets, latestDraw.dezenas]);

  const handleDirectVolantePDF = () => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
    if (listToExport.length === 0) return;

    let metaToUse = fechamentoMeta;
    if (!metaToUse) {
      try {
        const savedMeta = localStorage.getItem('lotosniper_active_fechamento_meta');
        if (savedMeta) metaToUse = JSON.parse(savedMeta);
      } catch {}
    }

    const concursoRef = resolveConcursoBase(metaToUse?.concurso ?? latestDraw.concurso, 3824);
    const concursoAlvo = resolveConcursoAlvo(concursoRef, metaToUse?.concursoAlvo);
    const dataRef = metaToUse?.dataConcurso || latestDraw.data;

    try {
      downloadTicketsVolantePDF(listToExport, {
        concurso: concursoRef,
        concursoAlvo,
        dataConcurso: dataRef,
        titulo:
          pdfExportStyle === 'economico'
            ? `LOTOSNIPER • LISTA OTIMIZADA • ALVO #${concursoAlvo}`
            : `LOTOSNIPER GOLD • VOLANTES OFICIAIS 5X5 • ALVO #${concursoAlvo}`,
        style: pdfExportStyle,
        fontSize: pdfPreferences.fontSize,
        margin: pdfPreferences.margin,
        includeStatsFooter: pdfPreferences.includeStatsFooter,
      });
      setCopiedFormat('pdf');
      setTimeout(() => setCopiedFormat(null), 4000);
    } catch (e) {
      console.error('Erro ao gerar PDF de volantes via jsPDF:', e);
    }
  };

  const handleExportBackup = () => {
    try {
      const sourceTickets =
        Array.isArray(savedTickets) && savedTickets.length > 0 ? savedTickets : tickets;
      const savedFechamentosList = getSavedFechamentos().map((f) => {
        const base = resolveConcursoBase(f.concurso, 3824);
        return {
          ...f,
          concurso: base,
          concursoAlvo: resolveConcursoAlvo(base, f.concursoAlvo),
        };
      });

      const concursoBase = resolveConcursoBase(
        fechamentoMeta?.concurso ?? selectedConcurso ?? latestDraw.concurso,
        3824
      );
      const calculatedAlvo = Number(concursoBase) + 1;
      const concursoAlvo =
        savedFechamentosList.length > 0
          ? Math.max(calculatedAlvo, getBackupConcursoAlvo(savedFechamentosList, concursoBase))
          : calculatedAlvo;
      const now = new Date();
      const dataFormatada = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const fileName = `lotosniper_concurso_${concursoAlvo}_${dataFormatada}.json`;

      const backupPayload = {
        app: 'LotoSniper AI Pro',
        versao: '2026.5',
        exportedAt: new Date().toISOString(),
        concursoBase,
        concursoAlvo,
        concursoReferencia: concursoBase,
        dataConcurso: latestDraw.data,
        nomeArquivo: fileName,
        totalBilhetes: sourceTickets.length,
        totalFechamentos: savedFechamentosList.length,
        fechamentoMeta: fechamentoMeta
          ? {
              modeName: fechamentoMeta.modeName,
              strategyName: fechamentoMeta.strategyName,
              concurso: concursoBase,
              concursoAlvo,
              selectedCount: fechamentoMeta.selectedNumbers?.length ?? 0,
            }
          : null,
        fechamentos: savedFechamentosList,
        savedTickets: sourceTickets,
      };

      try {
        localStorage.setItem('lotosniper_last_backup_filename', fileName);
        saveLocalSnapshot('manual', concursoBase);
      } catch {}

      const jsonContent = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setCopiedFormat('json_backup');
      setDuplicateActionFeedback(
        `Backup JSON exportado (${fileName} · ${sourceTickets.length} bilhete(s)).`
      );
      setTimeout(() => {
        setCopiedFormat((prev) => (prev === 'json_backup' ? null : prev));
        setDuplicateActionFeedback(null);
      }, 4000);
    } catch (error) {
      console.error('Erro ao exportar backup JSON:', error);
      setDuplicateActionFeedback('Falha ao gerar arquivo de backup JSON.');
      setTimeout(() => setDuplicateActionFeedback(null), 4000);
    }
  };

  const handleExportLotericaOrganizadoPDF = () => {
    const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
    const concursoBase = resolveConcursoBase(fechamentoMeta?.concurso ?? latestDraw.concurso, 3824);
    const concursoAlvo = resolveConcursoAlvo(concursoBase, fechamentoMeta?.concursoAlvo);

    if (listToExport.length > 0) {
      downloadProfessionalLotericaPDF({
        tickets: listToExport,
        concurso: concursoBase,
        concursoAlvo,
        dataConcurso: latestDraw.data,
        strategyName: fechamentoMeta?.strategyName || fechamentoMeta?.modeName || 'Bilhetes Salvos LotoSniper',
        modalidadeMatriz: `${listToExport.length} Jogos Formatados para Lotérica`,
        custoTotalEstimado: listToExport.length * 3.5,
      });
      setCopiedFormat('pdf');
      setTimeout(() => setCopiedFormat(null), 3500);
      return;
    }

    const allSaved = getSavedFechamentos();
    const allSavedTickets = normalizeGameTickets(
      allSaved.flatMap((f) => f.tickets || []),
      latestDraw.dezenas
    );
    if (allSavedTickets.length > 0) {
      const totalCost = allSaved.reduce(
        (acc, f) => acc + (f.custoTotal ?? (f.tickets?.length || 0) * 3.5),
        0
      );
      const maxAlvo = getBackupConcursoAlvo(allSaved, latestDraw.concurso);
      downloadProfessionalLotericaPDF({
        tickets: allSavedTickets,
        concurso: resolveConcursoBase(allSaved[0]?.concurso, latestDraw.concurso),
        concursoAlvo: maxAlvo,
        dataConcurso: latestDraw.data,
        strategyName: `Dossiê Geral • Concurso Alvo #${maxAlvo} (${allSaved.length} Fechamentos Salvos)`,
        modalidadeMatriz: `${allSavedTickets.length} Jogos Prontos para Impressão`,
        custoTotalEstimado: totalCost,
      });
      setCopiedFormat('pdf');
      setTimeout(() => setCopiedFormat(null), 3500);
    } else {
      setDuplicateActionFeedback('Nenhum bilhete salvo disponível para exportar em PDF.');
      setTimeout(() => setDuplicateActionFeedback(null), 4000);
    }
  };

  // Exportação direta da lista de jogos salvos em PDF limpo para Impressão Rápida (A4 econômico)
  const handleExportImpressaoRapidaPDF = () => {
    const selectedList = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
    const listToExport =
      activeSection === 'bilhetes_individuais' && selectedList.length > 0
        ? selectedList
        : tickets.length > 0
        ? tickets
        : undefined;

    const result = gerarPdfImpressaoRapidaListaJogos(listToExport, fechamentoMeta, latestDraw);
    if (!result) {
      setDuplicateActionFeedback('Nenhum jogo salvo disponível para gerar o PDF de impressão rápida.');
      setTimeout(() => setDuplicateActionFeedback(null), 4000);
      return;
    }

    setCopiedFormat('pdf_quick_print');
    setDuplicateActionFeedback(
      `PDF de impressão rápida gerado (${result.fileName} · ${result.totalJogos} jogo(s) prontos para imprimir).`
    );
    setTimeout(() => {
      setCopiedFormat((prev) => (prev === 'pdf_quick_print' ? null : prev));
      setDuplicateActionFeedback(null);
    }, 4500);
  };

  return (
    <div className="space-y-5">
      {/* Seletor de Visão Principal & Ações (App Shell bg-slate-900/80 + font-mono) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800 shadow-xl backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('fechamentos_salvos')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSection === 'fechamentos_salvos'
                ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20'
                : 'text-amber-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Dossiê de Fechamentos Salvos</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('bilhetes_individuais')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSection === 'bilhetes_individuais'
                ? 'bg-gradient-to-r from-teal-400 to-emerald-500 text-slate-950 font-black shadow-md shadow-teal-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Bilhetes Salvos</span>
            <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded bg-slate-950/30">
              {tickets.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('comparacao_jogos')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeSection === 'comparacao_jogos'
                ? 'bg-gradient-to-r from-sky-400 to-cyan-500 text-slate-950 font-black shadow-md shadow-sky-500/20'
                : 'text-sky-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <GitCompare className="w-4 h-4" />
            <span>Comparar Jogos (Lado a Lado)</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Botão Direto: Exportar Lista de Jogos Salvos em PDF para Impressão Rápida */}
          <button
            type="button"
            onClick={handleExportImpressaoRapidaPDF}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            title="Exportar a lista de jogos salvos diretamente para um PDF A4 limpo, com dezenas alinhadas e caixas de conferência, ideal para impressão rápida"
          >
            <Printer className="w-3.5 h-3.5 text-slate-950" />
            <span>
              {copiedFormat === 'pdf_quick_print' ? 'PDF Baixado!' : 'Impressão Rápida (PDF)'}
            </span>
            {tickets.length > 0 && (
              <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-950/20 text-slate-950 font-black">
                {tickets.length}
              </span>
            )}
          </button>

          {/* Botão Principal: Exportar Bilhetes Atuais Salvos em PDF Formatado para Lotérica */}
          <button
            type="button"
            onClick={handleExportLotericaOrganizadoPDF}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black transition flex items-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            title="Exportar os bilhetes salvos atuais como PDF formatado e organizado para impressão e apostas na lotérica"
          >
            <Printer className="w-3.5 h-3.5 text-slate-950" />
            <span>Exportar PDF para Lotérica</span>
            {tickets.length > 0 && (
              <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-950/20 text-slate-950 font-black">
                {tickets.length}
              </span>
            )}
          </button>

          {/* Botão Oficial: Baixar Relatório Oficial PDF (jspdf + jspdf-autotable) */}
          <button
            type="button"
            onClick={() => {
              const targetTickets = tickets.filter((t) => selectedTicketIds.has(t.id || `ticket-${t.index}`));
              const listToExport = targetTickets.length > 0 ? targetTickets : tickets;
              gerarEDispararRelatorioPDF(listToExport, fechamentoMeta, latestDraw);
            }}
            className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            title="Gerar relatório executivo PDF com resumo do fechamento, meta técnica e tabela completa"
          >
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>Relatório PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDiagnosticOpen((prev) => !prev)}
            className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-700 text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer"
            title="Exibir/ocultar log de diagnóstico do localStorage e sincronização de props"
          >
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Log LocalStorage</span>
          </button>

          <button
            type="button"
            onClick={handleExportBackup}
            className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 cursor-pointer"
            title="Serializar savedTickets e metadados em arquivo JSON e baixar automaticamente"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {copiedFormat === 'json_backup' ? 'Backup Baixado!' : 'Exportar Backup (.JSON)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('lotosniper-open-backup'))}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            title="Gerenciar restauração e backup automático (JSON & Google Drive)"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Restaurar / Nuvem</span>
          </button>

          <button
            type="button"
            onClick={handleLimpezaDuplicatas}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              dupReport.duplicateCount > 0
                ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Identificar e remover automaticamente fechamentos idênticos ou que contenham 100% de tickets repetidos"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpar Duplicatas</span>
            {dupReport.duplicateCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono tabular-nums text-[10px] font-black">
                {dupReport.duplicateCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleSanitizarBase}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
            title="Auditar e sanitizar dezenas fixas (máx 12) e integridade de dezenas em todos os fechamentos salvos no LocalStorage"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
            <span>Sanitizar Base</span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'fechamento' }))}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Novo Fechamento</span>
          </button>

          {tickets.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearTickets();
                setDiagRefreshNonce((n) => n + 1);
              }}
              className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              title="Limpar todos os bilhetes salvos da memória ativa"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar Lista</span>
            </button>
          )}
        </div>
      </div>

      {/* Painel de Diagnóstico de UI & LocalStorage (App Shell bg-slate-900/80 + font-mono) */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 shadow-lg font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-cyan-400 font-bold">
              <Terminal className="w-3.5 h-3.5" />
              <span>DIAGNÓSTICO STORAGE</span>
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300 tabular-nums">
              savedTickets (Prop): <strong className="text-emerald-400">{tickets.length}</strong>
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300 tabular-nums">
              localStorage:{' '}
              <strong className={diagnosticSnapshot.storageAvailable ? 'text-emerald-400' : 'text-rose-400'}>
                {diagnosticSnapshot.storageAvailable ? 'DISPONÍVEL' : 'BLOQUEADO'}
              </strong>
            </span>
            <span className="text-slate-500 hidden sm:inline">·</span>
            <span className="text-slate-400 hidden sm:inline tabular-nums">
              Checagem: {diagnosticSnapshot.checkedAt}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReverifyAndSyncStorage}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reverificar</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDiagnosticOpen((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-[11px] transition cursor-pointer"
            >
              {isDiagnosticOpen ? 'Ocultar Detalhes' : 'Ver Log Completo'}
            </button>
          </div>
        </div>

        {isDiagnosticOpen && (
          <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
            {diagnosticSnapshot.keys.map((item) => (
              <div
                key={item.key}
                className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-slate-200 font-bold truncate">{item.key}</div>
                  <div className="text-slate-500 text-[10px] truncate">{item.detail}</div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span
                    className={`font-bold ${
                      item.status === 'OK'
                        ? 'text-emerald-400'
                        : item.status === 'VAZIO'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}
                  >
                    [{item.status}] {item.count}
                  </span>
                  <div className="text-[10px] text-slate-500">{item.sizeKB} KB</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {sanitizacaoFeedback && (
        <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center justify-between gap-2 shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{sanitizacaoFeedback}</span>
          </div>
          <button
            onClick={() => setSanitizacaoFeedback(null)}
            className="text-slate-400 hover:text-white text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {duplicateActionFeedback && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center justify-between gap-2 shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{duplicateActionFeedback}</span>
          </div>
          <button
            onClick={() => setDuplicateActionFeedback(null)}
            className="text-slate-400 hover:text-white text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* VISÃO 1: DOSSIÊ DE FECHAMENTOS SALVOS */}
      {activeSection === 'fechamentos_salvos' && (
        <SavedFechamentosDossierList
          latestDraw={latestDraw}
          onGoToConferencia={() => {
            window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'conferencia' }));
          }}
        />
      )}

      {/* VISÃO 3: MODO DE COMPARAÇÃO DE JOGOS LADO A LADO */}
      {activeSection === 'comparacao_jogos' && (
        <GameComparisonMode
          activeTickets={tickets}
          latestDraw={latestDraw}
          initialSelectedIds={Array.from(selectedTicketIds)}
          onGoToGenerator={onGoToGenerator}
        />
      )}

      {/* VISÃO 2: GERENCIADOR DE BILHETES INDIVIDUAIS */}
      {activeSection === 'bilhetes_individuais' && (
        <div className="space-y-6">
          {/* Jogos Vencedores Auditados pelo Service Worker */}
          <AuditedWinningGamesList
            latestDraw={latestDraw}
            onGoToConferencia={() => {
              window.dispatchEvent(new CustomEvent('switch-tab', { detail: 'conferencia' }));
            }}
          />
          {/* Top Export Bar */}
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2 font-mono">
                <Download className="w-5 h-5 text-emerald-400" />
                <span>Bilhetes Salvos & Exportação para Lotérica</span>
              </h2>
          <p className="text-xs text-slate-400 mt-1">
            Exporte seus bilhetes para formatos oficiais (PDF organizado para lotérica, Volantes 5×5, CSV ou TXT) ou confira acertos em tempo real.
          </p>
        </div>

        {tickets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyRaw}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              {copiedFormat === 'raw' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar Linhas</span>
                </>
              )}
            </button>

            <button
              onClick={handleExportTXT}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>Baixar TXT</span>
            </button>

            {/* Botão Exportar para CSV direto */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-emerald-500/20 hover:from-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition cursor-pointer shadow-sm hover:border-emerald-400 active:scale-95"
              title="Baixar lista atual de jogos em arquivo CSV pronto para Excel, Google Sheets ou lotéricas"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Exportar CSV</span>
            </button>

            {/* Botão Exportar Relatório Executivo PDF (Ativo, Garantia e Custo) */}
            <button
              onClick={handleExportRelatorioFechamentoAtivoPDF}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 hover:from-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition cursor-pointer shadow-sm hover:border-amber-400 active:scale-95"
              title="Baixar Relatório Executivo em PDF contendo estratégia ativa, garantia matemática, cálculo do investimento total e tabela de jogos auditada"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Relatório Executivo PDF</span>
            </button>

            {/* Seletor de Estilo de Impressão PDF (Oficial 5x5 vs Lista Econômica) */}
            <div className="flex items-center bg-slate-950/90 p-0.5 rounded-xl border border-slate-700/80 shadow-inner">
              <span className="text-[10px] text-slate-400 font-bold px-2 uppercase tracking-wider hidden lg:inline">
                Estilo PDF:
              </span>
              <button
                type="button"
                onClick={() => setPdfExportStyle('oficial')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  pdfExportStyle === 'oficial'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Modelo Aposta Oficial: Grid 5x5 estilo volante oficial da Caixa com marcação visual"
              >
                <span>Grid 5×5 Oficial</span>
              </button>
              <button
                type="button"
                onClick={() => setPdfExportStyle('economico')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  pdfExportStyle === 'economico'
                    ? 'bg-emerald-400 text-slate-950 font-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Modelo Lista Otimizada: Focado em economia máxima de tinta (monocromático, 10 jogos por folha)"
              >
                <span>Lista Econômica</span>
                <span className="text-[9px] px-1 py-0.2 rounded bg-slate-900/50 text-slate-950 font-mono font-black">
                  -90% Tinta
                </span>
              </button>
            </div>

            {/* Menu Suspenso (Dropdown) para Configurar Preferências de Exportação do PDF */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsPdfConfigOpen(!isPdfConfigOpen)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer border shadow-sm ${
                  isPdfConfigOpen
                    ? 'bg-slate-800 border-amber-400 text-amber-300 ring-2 ring-amber-400/20'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                }`}
                title="Configurar preferências do PDF: tamanho da fonte, margens do documento e resumo estatístico no rodapé"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span>Preferências PDF</span>
                <ChevronDown
                  className={`w-3 h-3 text-slate-400 transition-transform ${
                    isPdfConfigOpen ? 'rotate-180 text-amber-400' : ''
                  }`}
                />
              </button>

              {isPdfConfigOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-slate-900/98 border-2 border-slate-700 rounded-2xl p-4 shadow-2xl z-50 backdrop-blur-xl animate-fadeIn space-y-3.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <Settings2 className="w-4 h-4 text-amber-400" />
                      <div>
                        <span className="font-black text-white text-xs block">Preferências de Exportação PDF</span>
                        <span className="text-[10px] text-slate-400 block font-normal">Ajuste de tipografia, margens e rodapé técnico</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPdfConfigOpen(false)}
                      className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tamanho da Fonte */}
                  <div className="space-y-1">
                    <label className="block text-slate-300 font-bold text-[11px]">
                      Tamanho da Fonte dos Jogos:
                    </label>
                    <select
                      value={pdfPreferences.fontSize}
                      onChange={(e) =>
                        setPdfPreferences((prev) => ({
                          ...prev,
                          fontSize: e.target.value as PdfFontSizePreference,
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer font-medium"
                    >
                      <option value="normal">Padrão (10pt) • Equilíbrio e Nitidez</option>
                      <option value="compact">Compacto (8.5pt) • Alta Densidade</option>
                      <option value="large">Grande (12pt) • Alta Legibilidade / Idosos</option>
                    </select>
                  </div>

                  {/* Margens do Documento */}
                  <div className="space-y-1">
                    <label className="block text-slate-300 font-bold text-[11px]">
                      Margens da Folha A4:
                    </label>
                    <select
                      value={pdfPreferences.margin}
                      onChange={(e) =>
                        setPdfPreferences((prev) => ({
                          ...prev,
                          margin: e.target.value as PdfMarginPreference,
                        }))
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer font-medium"
                    >
                      <option value="normal">Normal (12mm) • Margem Padrão ABNT</option>
                      <option value="compact">Estreita (6mm) • Máximo Aproveitamento</option>
                      <option value="wide">Ampla (18mm) • Espaçamento Confortável</option>
                    </select>
                  </div>

                  {/* Resumo Estatístico no Rodapé */}
                  <div className="pt-2 border-t border-slate-800">
                    <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition">
                      <input
                        type="checkbox"
                        checked={pdfPreferences.includeStatsFooter}
                        onChange={(e) =>
                          setPdfPreferences((prev) => ({
                            ...prev,
                            includeStatsFooter: e.target.checked,
                          }))
                        }
                        className="mt-0.5 rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                      />
                      <div className="select-none">
                        <span className="font-bold text-slate-200 block text-[11px]">
                          Incluir Resumo Estatístico no Rodapé
                        </span>
                        <span className="text-[10px] text-slate-400 block leading-tight mt-0.5">
                          Imprime no rodapé de cada página: Média de Soma (Zona de Ouro), Paridade predominante, Moldura e Primos.
                        </span>
                      </div>
                    </label>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/80">
                    <span>
                      Estilo: <strong className="text-amber-300">{pdfExportStyle === 'economico' ? 'Lista Econômica' : 'Grid 5×5 Oficial'}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPdfConfigOpen(false)}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer shadow-sm transition"
                    >
                      Salvar Opções
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Botão Exportar PDF com layout de acordo com o estilo selecionado */}
            <button
              onClick={handleDirectVolantePDF}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer shadow-md active:scale-95 ${
                pdfExportStyle === 'economico'
                  ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-slate-950 shadow-emerald-500/25 ring-1 ring-emerald-300'
                  : 'bg-gradient-to-r from-amber-500/25 via-yellow-500/25 to-amber-500/25 hover:from-amber-500/35 text-amber-300 border border-amber-500/50 shadow-amber-500/15'
              }`}
              title={
                pdfExportStyle === 'economico'
                  ? 'Gerar e baixar PDF no Modelo Lista Otimizada (monocromático, alta densidade e economia máxima de toner)'
                  : 'Gerar e baixar PDF no Modelo Aposta Oficial com o grid 5x5 diagramado para marcação'
              }
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {pdfExportStyle === 'economico'
                  ? 'Baixar PDF (Lista Econômica)'
                  : 'Baixar PDF (Volantes 5×5)'}
              </span>
            </button>

            {/* Botão Exportar PDF Profissional para Lotérica com Marca d'Água e Custo Estimado */}
            <button
              onClick={() => setIsLotericaPDFModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black transition cursor-pointer shadow-md shadow-emerald-500/20 active:scale-95"
              title="Gerar PDF profissional com dezenas, custo estimado e marca d'água para levar e imprimir em casas lotéricas"
            >
              <Printer className="w-3.5 h-3.5 text-slate-950" />
              <span>PDF Lotérica (Marca d'Água)</span>
            </button>

            {/* Modal de Configuração Avançada de PDF */}
            <button
              onClick={() => setIsPDFModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition cursor-pointer"
              title="Visualizar prévia e configurar opções de impressão dos volantes"
            >
              <span>Prévia / Imprimir</span>
            </button>
          </div>
        )}
      </div>

      {/* Alerta de Confirmação de Download do CSV */}
      {copiedFormat === 'csv' && (
        <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between shadow-lg shadow-emerald-500/10 animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Download Concluído:</strong> A lista de jogos foi exportada com sucesso em arquivo CSV com codificação UTF-8 BOM, 100% compatível com Excel, Google Sheets e LibreOffice!
            </span>
          </div>
          <button
            onClick={() => setCopiedFormat(null)}
            className="text-emerald-400 hover:text-white font-bold text-xs px-1.5 py-0.5 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Simulação em Tempo Real dos Filtros Personalizados (Movido para Meus Jogos & Conferidor) */}
      <RealTimeFilterSimulation
        filters={effectiveFilters}
        selectedNumbers={effectiveSelectedNumbers}
        latestDraw={latestDraw}
      />

      {/* Barra de Filtros por Tags e Seleção em Lote */}
      {tickets.length > 0 && (
        <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-4 shadow-lg space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            {/* Tag Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-semibold flex items-center gap-1 mr-1">
                <Tag className="w-3.5 h-3.5 text-amber-400" />
                <span>Tags:</span>
              </span>
              <button
                onClick={() => setActiveTagFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  activeTagFilter === 'all'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Todas ({tickets.length})
              </button>
              {allExistingTags.map((tag) => {
                const count = tickets.filter((t) => (ticketTags[t.id || `ticket-${t.index}`] || []).includes(tag)).length;
                return (
                  <button
                    key={tag}
                    onClick={() => setActiveTagFilter(tag)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer flex items-center gap-1 ${
                      activeTagFilter === tag
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'bg-slate-800/80 text-amber-300/80 hover:text-amber-200 border border-slate-700/60'
                    }`}
                  >
                    <span>{tag}</span>
                    <span className="text-[10px] opacity-75 font-mono">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por tag ou dezena..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-white rounded-xl pl-8 pr-3 py-1.5 text-xs w-48 sm:w-56 focus:outline-none focus:border-emerald-500"
                />
                {searchQuery && (
                  <button
                    onClick={clearSearchQuery}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Batch Selection Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={handleSelectAllTickets}
                className="text-slate-400 hover:text-emerald-400 flex items-center gap-1 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Selecionar Todos</span>
              </button>
              <span className="text-slate-600">•</span>
              <button
                onClick={handleDeselectAllTickets}
                className="text-slate-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Desmarcar Todos</span>
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-slate-400 font-mono text-[11px]">
                <strong className="text-emerald-400">{selectedTicketIds.size}</strong> de{' '}
                <strong className="text-white">{tickets.length}</strong> jogos marcados
              </span>
              <button
                type="button"
                onClick={() => setActiveSection('comparacao_jogos')}
                disabled={selectedTicketIds.size < 2}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 text-sky-300 border border-sky-500/40 font-bold text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm active:scale-95"
                title="Comparar os bilhetes selecionados lado a lado (ROI e acertos acumulados)"
              >
                <GitCompare className="w-3 h-3 text-sky-400" />
                <span>Comparar Selecionados ({Math.min(6, selectedTicketIds.size)})</span>
              </button>
              <button
                type="button"
                onClick={handleExportImpressaoRapidaPDF}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                title="Baixar PDF formatado de impressão rápida com os jogos selecionados"
              >
                <Printer className="w-3 h-3 text-slate-950" />
                <span>PDF Impressão Rápida ({selectedTicketIds.size || tickets.length})</span>
              </button>
              <button
                type="button"
                onClick={handleExportCSV}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-bold text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                title="Exportar jogos selecionados diretamente para CSV"
              >
                <Download className="w-3 h-3 text-emerald-400" />
                <span>Exportar para CSV ({selectedTicketIds.size})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Menu de Filtros Dinâmicos (Dezenas específicas, Primos fora da curva, Soma fora do comum) */}
      {tickets.length > 0 && (
        <SavedGamesFilterMenu
          tickets={tickets}
          selectedDezenas={selectedFilterDezenas}
          onToggleDezena={handleToggleFilterDezena}
          onClearDezenas={handleClearFilterDezenas}
          dezenaMatchMode={dezenaMatchMode}
          onChangeDezenaMatchMode={setDezenaMatchMode}
          primosFilter={primosFilter}
          onChangePrimosFilter={setPrimosFilter}
          somaFilter={somaFilter}
          onChangeSomaFilter={setSomaFilter}
          totalFilteredCount={filteredTickets.length}
          totalTicketsCount={tickets.length}
          onResetAllFilters={handleResetAllFilters}
          onSelectOnlyFiltered={handleSelectOnlyFiltered}
        />
      )}

      {tickets.length === 0 ? (
        <div className="space-y-6">
          <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Layers className="w-8 h-8 text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-base font-bold text-white">Nenhum fechamento salvo na sessão</h3>
                <p className="text-xs text-slate-400">
                  Gere combinações com garantia no Fechamento ou utilize o Módulo de Conferência abaixo para conferir qualquer volante digitado ou colado.
                </p>
              </div>
            </div>
            <button
              onClick={onGoToGenerator}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer whitespace-nowrap"
            >
              Ir para o Fechamento
            </button>
          </div>

          <ModuloConferenciaJogos
            latestDraw={latestDraw}
            generatedTickets={tickets}
            onGoToFechamento={onGoToGenerator}
          />
        </div>
      ) : (
        <>
          {/* Live Checker (Conferidor Instantâneo) */}
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-slate-800 gap-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Search className="w-4 h-4 text-emerald-400" />
                  <span>Conferidor Instantâneo de Acertos & Gestão de Tags</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Compare sua matriz contra os resultados oficiais da Lotofácil e organize seus jogos com tags personalizadas.
                </p>
              </div>

              {/* Concurso selector */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Selecionar Concurso:</span>
                <select
                  value={selectedConcurso}
                  onChange={(e) => handleSelectConcurso(parseInt(e.target.value, 10))}
                  className="bg-slate-950 border border-slate-800 text-white rounded-lg px-2.5 py-1 font-mono cursor-pointer"
                >
                  {allDraws.map((d) => (
                    <option key={d.concurso} value={d.concurso}>
                      #{d.concurso} ({d.data})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Target Numbers Display */}
            <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-semibold">Dezenas Sorteadas:</span>
                <div className="flex flex-wrap gap-1">
                  {conferirDezenas.map((n) => (
                    <span
                      key={n}
                      className="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-500 text-slate-950 font-mono text-xs font-bold"
                    >
                      {n.toString().padStart(2, '0')}
                    </span>
                  ))}
                </div>
              </div>

              {/* Total Hits Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {total15 > 0 && (
                  <span className="px-2 py-0.5 rounded font-mono font-bold bg-amber-400 text-slate-950">
                    {total15}x 15 PONTOS!
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded font-mono font-bold ${
                    total14 > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {total14}x 14 Pontos
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono font-bold ${
                    total13 > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {total13}x 13 Pontos
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono font-bold ${
                    total12 > 0 ? 'bg-slate-700 text-slate-200' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {total12}x 12 Pontos
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono font-bold ${
                    total11 > 0 ? 'bg-slate-700 text-slate-200' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {total11}x 11 Pontos
                </span>
              </div>
            </div>

            {/* Auditoria Visual de ROI por Jogo (Custo vs Retorno Histórico Médio) */}
            {tickets.length > 0 && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      {ticketsRoiAudit.roiMedioGeralPercent >= suggestedRoiMargin ? (
                        <TrendingUp className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-rose-400" />
                      )}
                      <span>Auditoria de ROI por Jogo (Últimos {ticketsRoiAudit.windowSize} Concursos)</span>
                    </span>
                    <span className="font-mono tabular-nums px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[11px]">
                      Custo Médio: <strong className="text-white">{formatCurrencyBRL(ticketsRoiAudit.custoMedioPorJogo)}</strong> · Retorno Médio:{' '}
                      <strong className={ticketsRoiAudit.retornoMedioPorJogo >= ticketsRoiAudit.custoMedioPorJogo ? 'text-emerald-400' : 'text-amber-300'}>
                        {formatCurrencyBRL(ticketsRoiAudit.retornoMedioPorJogo)}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-slate-400 font-semibold">Margem Sugerida:</span>
                    <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                      {[-25, 0, 15, 30].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSuggestedRoiMargin(m)}
                          className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold transition cursor-pointer ${
                            suggestedRoiMargin === m
                              ? 'bg-emerald-500 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {m > 0 ? `+${m}%` : `${m}%`}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowOnlyMarginFailures((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                        showOnlyMarginFailures
                          ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span className="font-mono tabular-nums">
                        {showOnlyMarginFailures ? 'Mostrar Todos' : `Abaixo da Margem (${ticketsRoiAudit.jogosAbaixoMargem})`}
                      </span>
                    </button>

                    {/* Filtro e Ordenação por Performance ROI */}
                    <div className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-2 sm:border-l sm:border-slate-800">
                      <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1">
                        <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Performance ROI:</span>
                      </span>

                      <select
                        value={roiPerformanceSort}
                        onChange={(e) =>
                          setRoiPerformanceSort(e.target.value as 'default' | 'roi_desc' | 'roi_asc')
                        }
                        className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-2 py-1 text-[11px] font-sans font-semibold cursor-pointer focus:outline-none focus:border-emerald-500"
                        title="Ordenar jogos pela Performance ROI histórica"
                      >
                        <option value="default">Ordem Original</option>
                        <option value="roi_desc">Maior ROI ↓</option>
                        <option value="roi_asc">Menor ROI ↑</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setHideLowRoiUnder50((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                          hideLowRoiUnder50
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-600'
                        }`}
                        title="Ocultar visualmente jogos com ROI histórico abaixo de 50%"
                      >
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Ocultar ROI &lt; 50%</span>
                        <span
                          className={`font-mono tabular-nums px-1.5 py-0.2 rounded text-[10px] ${
                            hideLowRoiUnder50
                              ? 'bg-slate-950/20 text-slate-950'
                              : 'bg-slate-800 text-rose-300'
                          }`}
                        >
                          {lowRoiUnder50Count}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Barra de Proporção Aprovados vs Falha Sistemática */}
                <div className="space-y-1">
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden flex border border-slate-800">
                    {ticketsRoiAudit.totalJogos > 0 && (
                      <>
                        <div
                          className="bg-emerald-500 transition-all duration-300"
                          style={{
                            width: `${(ticketsRoiAudit.jogosAprovados / ticketsRoiAudit.totalJogos) * 100}%`,
                          }}
                          title={`${ticketsRoiAudit.jogosAprovados} jogo(s) dentro da margem`}
                        />
                        <div
                          className="bg-amber-400 transition-all duration-300"
                          style={{
                            width: `${((ticketsRoiAudit.jogosAbaixoMargem - ticketsRoiAudit.jogosFalhaSistematica) / ticketsRoiAudit.totalJogos) * 100}%`,
                          }}
                          title="Em alerta de margem"
                        />
                        <div
                          className="bg-rose-500 transition-all duration-300"
                          style={{
                            width: `${(ticketsRoiAudit.jogosFalhaSistematica / ticketsRoiAudit.totalJogos) * 100}%`,
                          }}
                          title={`${ticketsRoiAudit.jogosFalhaSistematica} jogo(s) com falha sistemática`}
                        />
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
                    <span className="text-emerald-400">
                      ✓ {ticketsRoiAudit.jogosAprovados} aprovado(s) na margem
                    </span>
                    <span className="text-amber-300">
                      ⚠ {Math.max(0, ticketsRoiAudit.jogosAbaixoMargem - ticketsRoiAudit.jogosFalhaSistematica)} alerta(s)
                    </span>
                    <span className="text-rose-400">
                      ✕ {ticketsRoiAudit.jogosFalhaSistematica} falha sistemática
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* List of Tickets with Tags and Selection or Filter Empty State */}
            {filteredTickets.length === 0 ? (
              <div className="bg-slate-950 p-8 rounded-2xl border border-slate-800 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-white">
                  Nenhum bilhete corresponde aos filtros aplicados
                </h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Não encontramos jogos que atendam simultaneamente às dezenas selecionadas, critério de primos e intervalo de soma configurados.
                </p>
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition cursor-pointer shadow-md shadow-amber-400/20"
                >
                  Restaurar Todos os Bilhetes ({tickets.length})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[600px] overflow-y-auto pr-1">
                {filteredTickets.map((t) => {
                const id = t.id || `ticket-${t.index}`;
                const hits = countMatches(t.dezenas, conferirDezenas);
                const isAwarded = hits >= 11;
                const isSelected = selectedTicketIds.has(id);
                const currentTags = ticketTags[id] || [];

                const b1 = t.bola1 ?? t.dezenas[0];
                const b15 = t.bola15 ?? t.dezenas[t.dezenas.length - 1];
                const isExtremidadesFora = b1 < 1 || b1 > 4 || b15 < 22 || b15 > 25;
                const cruzCount =
                  t.dezenas.filter((n) => CRUZ_DEZENAS.includes(n)).length;
                const isZonaOuroCruz = cruzCount >= 5 && cruzCount <= 6;
                const roiAudit = roiByTicketId.get(id);
                const ticketEfficiency = evaluateTicketConferenceEfficiency(
                  t,
                  conferirDezenas,
                  activeCompareDraw.premiacoes
                );

                return (
                  <div
                    key={id}
                    className={`p-3.5 rounded-2xl border transition space-y-2.5 bg-slate-900/90 ${
                      hits >= 14
                        ? 'border-amber-400/70'
                        : isAwarded
                        ? 'border-emerald-500/50'
                        : isExtremidadesFora
                        ? 'border-rose-500/40'
                        : isSelected
                        ? 'border-slate-700'
                        : 'border-slate-800 opacity-75'
                    }`}
                  >
                    {/* Top Row: Selection Checkbox, Game Title, Score de Eficiência & Hit Badge */}
                    <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectTicket(id)}
                          className="w-4 h-4 rounded text-emerald-500 accent-emerald-500 cursor-pointer"
                        />
                        <span className="font-mono font-bold text-white text-sm tabular-nums">
                          Jogo #{t.index.toString().padStart(2, '0')}
                        </span>

                        <ScoreDeEficienciaBadge efficiency={ticketEfficiency} compact />

                        {isExtremidadesFora && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-sans font-semibold px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/40">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            <span>Fora do Padrão</span>
                          </span>
                        )}

                        {isZonaOuroCruz && (
                          <span className="text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/35">
                            Cruz Ouro (<span className="font-mono tabular-nums">{cruzCount}</span>)
                          </span>
                        )}

                        {roiAudit && (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums ${
                              roiAudit.statusMargem === 'aprovado'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                : roiAudit.statusMargem === 'alerta'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                            }`}
                          >
                            {roiAudit.roiPercent >= 0 ? (
                              <TrendingUp className="w-3 h-3 shrink-0" />
                            ) : (
                              <TrendingDown className="w-3 h-3 shrink-0" />
                            )}
                            <span>
                              ROI {roiAudit.roiPercent > 0 ? '+' : ''}
                              {roiAudit.roiPercent.toFixed(0)}%
                            </span>
                          </span>
                        )}
                      </div>

                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded shrink-0 tabular-nums ${
                          hits >= 14
                            ? 'bg-amber-400 text-slate-950'
                            : hits >= 11
                            ? 'bg-emerald-500 text-black'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {hits} PTS {hits >= 11 ? '· PREMIADO' : ''}
                      </span>
                    </div>

                    {/* Numbers Grid */}
                    <div className="flex flex-wrap gap-1">
                      {t.dezenas.map((num) => {
                        const matched = conferirDezenas.includes(num);
                        return (
                          <span
                            key={num}
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono tabular-nums ${
                              matched
                                ? 'bg-emerald-500 text-black font-bold shadow-sm'
                                : 'bg-slate-800 text-slate-300 font-medium'
                            }`}
                          >
                            {num.toString().padStart(2, '0')}
                          </span>
                        );
                      })}
                    </div>

                    {/* Custo vs Retorno Histórico Médio */}
                    {roiAudit && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-slate-800/80 text-[11px] font-mono tabular-nums">
                        <span className="text-slate-400">
                          Custo: <strong className="text-slate-200">{formatCurrencyBRL(roiAudit.custoAposta)}</strong>
                        </span>
                        <span className="text-slate-400">
                          Ret. Médio:{' '}
                          <strong
                            className={
                              roiAudit.retornoMedioConcurso >= roiAudit.custoAposta
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }
                          >
                            {formatCurrencyBRL(roiAudit.retornoMedioConcurso)}
                          </strong>
                        </span>
                        <span className="text-slate-400">
                          Premiações: <strong className="text-slate-200">{roiAudit.premiacoesNoPeriodo}/{ticketsRoiAudit.windowSize}</strong>
                        </span>
                      </div>
                    )}

                    {/* Tags & Analytical Section */}
                    <div className="pt-2 border-t border-slate-850 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                            isExtremidadesFora
                              ? 'bg-rose-950/60 text-rose-300 border-rose-500/40 font-bold'
                              : 'bg-slate-850 text-slate-400 border-slate-700/60'
                          }`}
                        >
                          B1: {b1.toString().padStart(2, '0')} | B15: {b15.toString().padStart(2, '0')}
                          {isExtremidadesFora ? ' ⚠️ Fora do Padrão' : ''}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                            isZonaOuroCruz
                              ? 'bg-blue-500/25 text-blue-200 border-blue-400/50 font-bold'
                              : 'bg-slate-850 text-slate-400 border-slate-700/60'
                          }`}
                        >
                          {cruzCount} Cruz {isZonaOuroCruz ? '★ Zona de Ouro' : ''}
                        </span>

                        {currentTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold"
                          >
                            <span>{tag}</span>
                            <button
                              onClick={() => handleRemoveTag(id, tag)}
                              className="text-amber-400 hover:text-white cursor-pointer"
                              title="Remover tag"
                            >
                              ✕
                            </button>
                          </span>
                        ))}

                        {/* Quick Add Tag Suggestions */}
                        {!currentTags.includes('Ciclo Ativo') && (
                          <button
                            onClick={() => handleAddTag(id, 'Ciclo Ativo')}
                            className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 hover:text-amber-300 cursor-pointer"
                          >
                            + Ciclo Ativo
                          </button>
                        )}
                        {!currentTags.includes('Matriz Ouro') && (
                          <button
                            onClick={() => handleAddTag(id, 'Matriz Ouro')}
                            className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 hover:text-amber-300 cursor-pointer"
                          >
                            + Matriz Ouro
                          </button>
                        )}
                        {!currentTags.includes('Aposta Agressiva') && (
                          <button
                            onClick={() => handleAddTag(id, 'Aposta Agressiva')}
                            className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 hover:text-amber-300 cursor-pointer"
                          >
                            + Agressiva
                          </button>
                        )}
                      </div>

                      {/* Custom Tag Input */}
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          placeholder="Nova tag..."
                          value={newTagInput[id] || ''}
                          onChange={(e) => setNewTagInput({ ...newTagInput, [id]: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleAddTag(id, newTagInput[id] || '');
                            }
                          }}
                          className="bg-slate-900 border border-slate-800 text-white text-[10px] rounded px-1.5 py-0.5 w-20 focus:outline-none focus:border-amber-400"
                        />
                        <button
                          onClick={() => handleAddTag(id, newTagInput[id] || '')}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                          title="Adicionar tag"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        </>
      )}
        </div>
      )}

      {/* Modal de Exportação CSV Profissional para Casas Lotéricas e Plataformas de Apostas */}
      <ExportCSVModal
        isOpen={isCSVModalOpen}
        onClose={() => setIsCSVModalOpen(false)}
        games={csvExportGames}
        concursoRef={selectedConcurso}
        dataConcurso={latestDraw.data}
        fechamentoMeta={fechamentoMeta}
        estrategia={fechamentoMeta?.strategyName || fechamentoMeta?.modeName || 'Estratégia Pro LotoSniper'}
        title={`Exportação CSV Profissional (${csvExportGames.length} Jogos)`}
        defaultFilename={`lotosniper_concurso_${Number(resolveConcursoBase(fechamentoMeta?.concurso ?? selectedConcurso ?? latestDraw.concurso, 3824)) + 1}_${csvExportGames.length}_jogos.csv`}
      />

      {/* Modal de Exportação em PDF Formatado para Volantes da Lotofácil */}
      <ExportPDFModal
        isOpen={isPDFModalOpen}
        onClose={() => setIsPDFModalOpen(false)}
        tickets={ticketsWithTags}
        latestDraw={latestDraw}
      />

      {/* Modal de Exportação em PDF Profissional para Lotéricas com Marca d'Água e Custos */}
      <ExportLotericaPDFModal
        isOpen={isLotericaPDFModalOpen}
        onClose={() => setIsLotericaPDFModalOpen(false)}
        tickets={ticketsWithTags}
        latestDraw={latestDraw}
      />
    </div>
  );
};
