import { displayReference } from '@/lib/examReferenceMode';
import { emPedacos } from '@/lib/buscarEmBlocos';
import { mudadosPeloAparelho, AparelhoMudouError, type ValorGravado } from '@/lib/aparelhoMudouNaTela';
import { flagReference, resultFlag } from '@/lib/resultFlag';
import { calculatedResultSource, calculatedResultValue, isManualCalculatedSource, shouldCalculateAutomatically } from '@/lib/calculatedResultOverride';
import { defaultResultUpdates, onlyUntouchedDefaults } from '@/lib/parameterDefaultValue';
import { mergeSavedResults } from '@/lib/savedResultsMerge';
import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { buildExamParams, catalogKey, findCatalogExam, evaluateFormula, normalizeText, resolveReference } from '@/utils/examParameters';
import { differentialCell, differentialPercent, resolveDifferential, hematologyReady } from '@/utils/hematologyDifferential';
import { matchesExamWorkbench } from '@/lib/labExamWorkbench';
import { filtrarExamesDigitacao } from '@/lib/pendenciasAnalise';

import { resolveCompanyId } from '@/utils/companyId';
import { useAuth } from '@/context/AuthContext';
import { useResultEntryPermissions } from '@/hooks/useResultEntryPermissions';
import { 
  X, 
  Search, 
  Beaker, 
  Clock, 
  History, 
  AlertTriangle, 
  CheckCircle2, 
  Calendar as CalendarIcon,
  Save,
  ChevronDown,
  RefreshCw,
  MinusCircle,
  PlusCircle,
  MoreVertical,
  XCircle,
  Syringe,
  Check,
  ShieldCheck,
  Ban,
  AlertCircle,
  FileText,
  Loader2,
  List,
  LayoutGrid,
  Pencil,
  Settings,
  ChevronLeft,
  ChevronRight,
  Info,
  FlaskConical
} from 'lucide-react';
import { useApoioCancelamento } from '@/components/apoio/useApoioCancelamento';
import { ShieldOff } from 'lucide-react';
import { DesliberarExameDialog, AvisoRetesteLiberadoDialog } from '@/components/lab/analise/DesliberarExameDialog';
import { acaoRetesteAparelho, acaoRetesteLocal, bloqueioLiberar, MOTIVO_DESLIBERAR_RETESTE } from '@/lib/retesteLiberacao';
import PDFPreviewModal from '@/components/lab/PDFPreviewModal';
import { InstrumentGraphicsSection } from '@/components/lab/analise/InstrumentGraphicsSection';
import { PatientInfoFloating } from '@/components/lab/analise/PatientInfoFloating';
import { SelectionResultField } from '@/components/lab/analise/SelectionResultField';
import { useApoioAnalise, apoioEditavel, bloqueiosApoio, formatarCasas, notaDoApoio, temIntegracao } from '@/components/lab/analise/apoio/apoioAnalise';
import { ApoioExamBlock, ApoioSelo } from '@/components/lab/analise/apoio/ApoioExamBlock';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { format, differenceInYears } from 'date-fns';

interface ResultEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  filteredExams: any[];
  filters: {
    period: string;
    dateFrom?: Date;
    dateTo?: Date;
    ignorarPeriodo?: boolean;
    workbenches: string[];
    establishments: string[];
    protocol: string;
    statuses?: string[];
  };
  workbenchNames: Record<string, string>;
  establishmentNames: Record<string, string>;
}

export function ResultEntryModal({ 
  isOpen, 
  onClose, 
  filteredExams: receivedExams,
  filters,
  workbenchNames,
  establishmentNames,
  refreshData,
  onOpenFilters
}: ResultEntryModalProps & { refreshData?: () => void; onOpenFilters?: () => void }) {
  const filteredExams = useMemo(
    () => filtrarExamesDigitacao(receivedExams, filters),
    [receivedExams, filters.period, filters.dateFrom, filters.dateTo, filters.ignorarPeriodo],
  );
  const { user } = useAuth();
  const { canType, canRelease, canCorrect } = useResultEntryPermissions();
  const [correctionUnlocked, setCorrectionUnlocked] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, string>>({});
  // Edição explícita pela caneta: o valor manual (inclusive vazio) prevalece sobre CALC.
  const [manualCalc, setManualCalc] = useState<Record<string, boolean>>({});
  // Campo "Valor" do cadastro: valores pré-preenchidos ainda intocados (chave -> valor)
  const [defaultFilled, setDefaultFilled] = useState<Record<string, string>>({});
  const [savedResultRefs, setSavedResultRefs] = useState<Set<string> | null>(null);
  const prefilledKeys = useRef<Set<string>>(new Set());
  // Campos alterados à mão nesta sessão: o recarregamento do banco não os substitui.
  const userEditedKeys = useRef<Set<string>>(new Set());
  const [externalResultValues, setExternalResultValues] = useState<Record<string, string>>({});
  const [instrumentCodes, setInstrumentCodes] = useState<Record<string, string>>({});
  const [rawInstrumentValues, setRawInstrumentValues] = useState<Record<string, string>>({});
  const [instrumentKeys, setInstrumentKeys] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [ressalvasTriagem, setRessalvasTriagem] = useState<Record<string, { texto: string; nome?: string; em?: string }>>({});
  const [saving, setSaving] = useState(false);
  const [examStatuses, setExamStatuses] = useState<Record<string, string>>({});
  const [portalBlocks, setPortalBlocks] = useState<Record<string, string[]>>({});
  const [examActions, setExamActions] = useState<Record<string, { type: string; reason?: string; details?: string; applied?: boolean }>>({});
  // Reteste junto ao aparelho (persistido no banco) e indicador de atualização pelo aparelho
  const [retestRequested, setRetestRequested] = useState<Record<string, boolean>>({});
  const [resultIdByExam, setResultIdByExam] = useState<Record<string, string>>({});
  const [instrumentAt, setInstrumentAt] = useState<Record<string, string>>({});
  const [instrumentPrevious, setInstrumentPrevious] = useState<Record<string, { value: string; at: string }>>({});
  const [retestSaving, setRetestSaving] = useState<string | null>(null);
  // Desliberar (no lugar de "Liberar exame") e aviso de reteste em exame liberado
  const [desliberar, setDesliberar] = useState<{ examId: string; reteste: 'aparelho' | 'local' | null } | null>(null);
  const [avisoReteste, setAvisoReteste] = useState<{ examId: string; tipo: 'aparelho' | 'local' } | null>(null);
  const [cancelModal, setCancelModal] = useState<{ isOpen: boolean; exam: any } | null>(null);
  const { cancelarNoApoio, dialog: apoioCancelDialog } = useApoioCancelamento();
  const [cancelReason, setCancelReason] = useState("");
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  const [retestReasons, setRetestReasons] = useState<Record<string, { reason: string; details: string }>>({});
  const [recoletaReasons, setRecoletaReasons] = useState<Record<string, { reason: string; details: string }>>({});
  const [prevResults, setPrevResults] = useState<Record<string, { date: string; value: string; unit: string }[]>>({});
  const [laudoOrder, setLaudoOrder] = useState<any>(null);
  const [laudoOpen, setLaudoOpen] = useState(false);
  const [laudoLoading, setLaudoLoading] = useState(false);
  // ===== Exames de bancada de apoio =====
  const { porExame: apoioPorExame, recarregar: recarregarApoio } = useApoioAnalise(filteredExams.map((e: any) => e.orderId));
  const [apoioExecutor, setApoioExecutor] = useState<Record<string, string>>({});
  const [apoioMetodo, setApoioMetodo] = useState<Record<string, string>>({});
  const [apoioRefs, setApoioRefs] = useState<Record<string, string>>({});
  const apoioDe = (exam: any) => apoioPorExame[exam?.id];

  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    if (typeof window === 'undefined') return 'list';
    return (sessionStorage.getItem('lab_result_view_mode') as 'grid' | 'list') || 'list';
  });

  const changeViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    try { sessionStorage.setItem('lab_result_view_mode', mode); } catch { /* ignore */ }
  };

  // Modo de digitação: todos os pacientes ou um paciente por vez
  const [entryMode, setEntryMode] = useState<'todos' | 'unico'>('todos');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [actionMode, setActionMode] = useState<'ambos' | 'digitar' | 'liberar'>('ambos');
  const [refreshing, setRefreshing] = useState(false);

  const [expandedPatients, setExpandedPatients] = useState<Record<string, boolean>>({});
  const [infoPanel, setInfoPanel] = useState<{ orderId?: string; patientId?: string; patientName: string; protocol: string } | null>(null);


  /** Campos editáveis: digitação normal ou correção liberada pela permissão */
  const isExamEditable = (examId: string) => {
    const ap = apoioPorExame[examId];
    if (ap && !apoioEditavel(ap)) return false;
    if (canCorrect && correctionUnlocked[examId]) return true;
    if (!canType) return false;
    return examStatuses[examId] !== 'released';
  };
  const showCorrectionPencil = (examId: string) =>
    canCorrect && !correctionUnlocked[examId] &&
    (examStatuses[examId] === 'digitized' || examStatuses[examId] === 'released');


  // Hidrata ações de recoleta já registradas no pedido (lab_guides.recollection)
  useEffect(() => {
    if (!isOpen) return;
    setExamActions(prev => {
      const next = { ...prev };
      filteredExams.forEach((exam: any) => {
        const rec = exam.recollection;
        if (rec && next[exam.id]?.type !== 'recoleta' && next[exam.id]?.type !== 'cancelado') {
          next[exam.id] = { type: 'recoleta', reason: rec.reason || '', details: rec.details || '', applied: true };
        }
      });
      return next;
    });
    setRecoletaReasons(prev => {
      const next = { ...prev };
      filteredExams.forEach((exam: any) => {
        const rec = exam.recollection;
        if (rec && !next[exam.id]) {
          next[exam.id] = { reason: rec.reason || '', details: rec.details || '' };
        }
      });
      return next;
    });
  }, [isOpen, filteredExams]);

  // Agrupamento por paciente/pedido
  const groupedPatients = useMemo(() => {
    const groups: Record<string, any> = {};
    filteredExams.forEach(exam => {
      // Aplicar filtro de bancada também no modal para garantir consistência
      const matchesWorkbench = matchesExamWorkbench(exam, filters.workbenches);
      
      if (!matchesWorkbench) return;

      // Um cartão por pedido (dois pedidos antigos com o mesmo número nunca se misturam).
      const key = exam.orderId || exam.protocol;
      if (!groups[key]) {
        groups[key] = {
          grupo: key,
          orderId: exam.orderId,
          protocol: exam.protocol,
          patientId: exam.patientId,
          patientName: exam.patientName,
          patientBirthDate: exam.patientBirthDate,
          patientGender: exam.patientGender,
          isFasting: exam.isFasting,
          registeredAt: exam.registeredAt,
          originName: exam.originName,
          doctorName: exam.doctorName,
          doctorCRM: exam.doctorCRM,
          exams: [],
        };
      }
      groups[key].exams.push(exam);
    });
    return Object.values(groups);
  }, [filteredExams, filters.workbenches]);

  // Catálogo de Exames (parâmetros e faixas de referência reais)
  const [catalogList, setCatalogList] = useState<any[]>([]);
  /** Laudos cadastrados por exame do catálogo (exam_id -> laudos ativos, em ordem). */
  const [laudosByCatalogExam, setLaudosByCatalogExam] = useState<Record<string, any[]>>({});
  /** Laudo escolhido para cada linha de exame da digitação (exam.id -> laudo.id). */
  const [laudoByExam, setLaudoByExam] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from('exams')
        .select('id, name, internal_code, measurement_unit, parameters, reference_values, methodology, workbench_id, default_material');
      if (error || !active || !data) return;
      setCatalogList(data as any[]);
    })();
    (async () => {
      const { data } = await supabase
        .from('exam_laudos')
        .select('id, exam_id, code, name, sort_order, is_active, parameters, reference_values, methodology')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (!active || !data) return;
      const map: Record<string, any[]> = {};
      (data as any[]).forEach((l) => {
        (map[String(l.exam_id)] ||= []).push(l);
      });
      setLaudosByCatalogExam(map);
    })();
    return () => { active = false; };
  }, [isOpen]);

  /** Laudos ativos do exame do catálogo correspondente à linha de digitação. */
  const laudosForExam = useCallback((exam: any) => {
    const catalogExam = findCatalogExam(catalogList, {
      examId: exam?.examId,
      code: exam?.code,
      name: exam?.name,
    });
    if (!catalogExam?.id) return [];
    return laudosByCatalogExam[String(catalogExam.id)] || [];
  }, [catalogList, laudosByCatalogExam]);

  /** Laudo ativo da linha: o indicado pelo equipamento/operador ou o de Ordem 1. */
  const activeLaudoFor = useCallback((exam: any) => {
    const list = laudosForExam(exam);
    if (list.length === 0) return null;
    // Ordem: escolhido na digitação/equipamento > laudo congelado da bancada do item > Ordem 1
    const chosen = laudoByExam[exam.id] || exam?.laudoId;
    return list.find((l: any) => String(l.id) === String(chosen)) || list[0];
  }, [laudosForExam, laudoByExam]);

  // Bancadas Técnicas (ordem definida em Configurações do Laboratório)
  const [workbenchList, setWorkbenchList] = useState<any[]>([]);
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from('lab_workbenches')
        .select('id, name, report_order')
        .order('report_order', { ascending: true });
      if (!active || !data) return;
      setWorkbenchList(data as any[]);
    })();
    return () => { active = false; };
  }, [isOpen]);

  // Mapa examId -> parâmetros resolvidos com referência conforme sexo/idade do paciente
  const paramsByExam = useMemo(() => {
    const map: Record<string, any[]> = {};
    groupedPatients.forEach((patient: any) => {
      const age = patient.patientBirthDate
        ? differenceInYears(new Date(), new Date(patient.patientBirthDate))
        : undefined;
      patient.exams.forEach((exam: any) => {
        const baseCatalogExam = findCatalogExam(catalogList, {
          examId: exam.examId,
          code: exam.code,
          name: exam.name,
        });

        // Quando o exame tem mais de um laudo, vale a configuração do laudo ativo
        const laudo = activeLaudoFor(exam);
        const laudoParams = Array.isArray(laudo?.parameters) ? laudo.parameters : [];
        const catalogExam = laudo && laudoParams.length > 0
          ? {
              ...baseCatalogExam,
              parameters: laudoParams,
              reference_values: Array.isArray(laudo.reference_values) ? laudo.reference_values : baseCatalogExam?.reference_values,
              methodology: laudo.methodology || baseCatalogExam?.methodology,
            }
          : baseCatalogExam;

        // Log para depuração interna se necessário
        const resolved = buildExamParams(catalogExam, exam.name || exam.code, {
          gender: patient.patientGender,
          age,
          birthDate: patient.patientBirthDate,
          isFasting: patient.isFasting,
        });
        
        map[exam.id] = resolved;
      });
    });
    return map;
  }, [groupedPatients, catalogList, activeLaudoFor]);

  const metodoCadastro = (exam: any): string => {
    const c = findCatalogExam(catalogList, { examId: exam.examId, code: exam.code, name: exam.name });
    return activeLaudoFor(exam)?.methodology || c?.methodology || '';
  };

  const getParams = (exam: any) => {
    const base = paramsByExam[exam.id] || [{ id: '1', name: exam?.name || '', unit: '', reference: '' }];
    const ap = apoioPorExame[exam?.id];
    if (!ap) return base;
    if (ap.exige_pdf) return [];
    const mapeados = ap.analitos.filter(a => !a.ignorar && a.parametro_id).map(a => String(a.parametro_id));
    return mapeados.length ? base.filter((p: any) => mapeados.includes(String(p.dbId ?? p.id)) || mapeados.includes(String(p.id))) : base;
  };

  // Preenche o resultado vindo do apoio (via De/Para de analito), como o resultado de equipamento
  useEffect(() => {
    const novosRes: Record<string, string> = {};
    const novasNotas: Record<string, string> = {};
    const refs: Record<string, string> = {};
    const exec: Record<string, string> = {};
    Object.entries(apoioPorExame).forEach(([examKey, ap]) => {
      const v = ap.versao;
      if (!v) return;
      if (v.executor_informado) exec[examKey] = v.executor_informado;
      const c = v.conteudo || {};
      if (v.origem === 'integracao' && Array.isArray(c.analitos)) {
        c.analitos.forEach((a: any) => {
          const m = ap.analitos.find(x => x.chave === a.chave);
          if (!m || m.ignorar || !m.parametro_id) return;
          const pid = String(m.parametro_id);
          const alvo = (paramsByExam[examKey] || []).find((p: any) => p.dbId === pid);
          const k = `${examKey}_${alvo ? alvo.id : pid}`;
          novosRes[k] = formatarCasas(String(a.valor ?? ''), m.casas_decimais);
          if (a.referencia) refs[k] = String(a.referencia);
        });
        const nota = notaDoApoio(c);
        if (nota) novasNotas[examKey] = nota;
      } else if (v.origem === 'manual') {
        Object.entries(c.valores || {}).forEach(([pid, val]) => { const alvo = (paramsByExam[examKey] || []).find((p: any) => p.dbId === pid); novosRes[`${examKey}_${alvo ? alvo.id : pid}`] = String(val ?? ''); });
        if (c.nota) novasNotas[examKey] = c.nota;
      }
    });
    if (Object.keys(novosRes).length) setResults(prev => {
      const n = { ...prev };
      Object.entries(novosRes).forEach(([k, val]) => { if (!manualCalc[k] && (!(prev[k] || '').trim() || (defaultFilled[k] !== undefined && defaultFilled[k] === prev[k]) || apoioPorExame[k.split('_')[0]]?.versao?.origem === 'integracao')) n[k] = val; });
      return n;
    });
    if (Object.keys(novasNotas).length) setNotes(prev => { const n = { ...prev }; Object.entries(novasNotas).forEach(([k, v]) => { if (!(prev[k] || '').trim()) n[k] = v; }); return n; });
    setApoioRefs(refs);
    setApoioExecutor(prev => ({ ...exec, ...prev }));
  }, [apoioPorExame, paramsByExam, manualCalc, defaultFilled]);

  /** Valida/aplica a regra do apoio antes de concluir ou liberar. Lança erro se o banco recusar. */
  const apoioGate = async (exam: any, status: 'draft' | 'digitized' | 'released') => {
    const ap = apoioPorExame[exam.id];
    if (!ap || status === 'draft') return;
    if (status === 'digitized') {
      const valores: Record<string, string> = {};
      const casasDe = (pid: string) => ap.analitos.find(a => String(a.parametro_id) === String(pid))?.casas_decimais;
      getParams(exam).forEach((p: any) => { const pid = String(p.dbId ?? p.id); valores[pid] = formatarCasas(results[`${exam.id}_${p.id}`] || '', casasDe(pid)); });
      const { error } = await supabase.rpc('apoio_analise_concluir' as any, {
        _pe: ap.id, _valores: temIntegracao(ap) ? null : valores, _nota: notes[exam.id] || null, _executor: apoioExecutor[exam.id] ?? null,
        _metodo: temIntegracao(ap) ? null : ((apoioMetodo[exam.id] ?? metodoCadastro(exam)) || null),
      });
      if (error) { toast.error(`${exam.name}: ${error.message}`); throw error; }
    } else {
      const { error } = await supabase.rpc('apoio_analise_liberar' as any, { _pe: ap.id });
      if (error) { toast.error(`${exam.name}: ${error.message}`); throw error; }
    }
  };

  const differentialFor = (examId: string, params: any[]) => resolveDifferential(
    params,
    Object.fromEntries(params.map(p => [p.id, results[`${examId}_${p.id}`] || ''])),
    Object.fromEntries(params.filter(p => rawInstrumentValues[`${examId}_${p.id}`] != null).map(p => [p.id, rawInstrumentValues[`${examId}_${p.id}`]])),
  );
  const diffInfoFor = (params: any[], _valueOf: (id: string) => string, examId?: string) => {
    if (!params.some(p => differentialCell(p))) return null;
    return differentialFor(examId || '', params);
  };

  // Resolve tokens de fórmula que apontam para OUTROS exames do mesmo pedido (ex.: {BILT} - {BILD})
  const resolveExternalToken = useCallback((sourceExam: any, token: string): string | null => {
    const wanted = normalizeText(token);
    if (!wanted) return null;
    for (const ex of filteredExams) {
      if (sourceExam?.orderId && ex.orderId !== sourceExam.orderId) continue;
      const params = (paramsByExam[ex.id] || []) as any[];
      const byCode = params.find((pp) => pp.code && normalizeText(pp.code) === wanted);
      if (byCode) return results[`${ex.id}_${byCode.id}`] ?? null;
      if (ex.code && normalizeText(ex.code) === wanted) {
        const target = params.find((pp) => !pp.isCalculated) || params[0];
        if (target) return results[`${ex.id}_${target.id}`] ?? null;
      }
      const byName = params.find((pp) => normalizeText(pp.name) === wanted);
      if (byName) return results[`${ex.id}_${byName.id}`] ?? null;
    }
    const orderKey = String(sourceExam?.orderId || '');
    return externalResultValues[`${orderKey}|${wanted}`] ?? null;
  }, [filteredExams, paramsByExam, results, externalResultValues]);

  // Valor exibido: CALC usa a fórmula por padrão; aparelho ou edição manual
  // explícita pela caneta prevalecem. O valor manual pode ser vazio.
  const getParamValue = useCallback((exam: any, param: any) => {
    const key = `${exam.id}_${param.id}`;
    if (differentialPercent(param)) return examStatuses[exam.id] === 'released' ? (results[key] || '') : differentialFor(exam.id, getParams(exam)).values[param.id] || '';
    return calculatedResultValue({
      param,
      storedValue: results[key],
      instrumentReceived: instrumentKeys.has(key),
      manualOverride: !!manualCalc[key],
      calculate: () => evaluateFormula(
        param.formula,
        getParams(exam),
        (pid) => results[`${exam.id}_${pid}`] || '',
        (token) => resolveExternalToken(exam, token),
      ),
    });
  }, [results, manualCalc, paramsByExam, instrumentKeys, rawInstrumentValues, examStatuses, resolveExternalToken]);

  // Campo CALC esvaziado pela caneta é uma ausência intencional, não pendência.
  const examReady = (exam: any) => {
    const params = getParams(exam);
    const ready = hematologyReady(
      params,
      (pid) => getParamValue(exam, params.find((p: any) => p.id === pid)),
      (param) => !!manualCalc[`${exam.id}_${param.id}`],
    );
    return ready && params.some((param: any) => getParamValue(exam, param).trim() !== '');
  };

  // Persiste automaticamente os calculados no estado para salvar/laudo
  useEffect(() => {
    const updates: Record<string, string> = {};
    Object.entries(paramsByExam).forEach(([examId, params]: any) => {
      const exam = filteredExams.find((item: any) => item.id === examId);
      if (!exam || examStatuses[examId] === 'released') return;
      const differential = differentialFor(examId, params).values;
      (params as any[]).forEach((p: any) => {
        if (differentialPercent(p)) {
          const key = `${examId}_${p.id}`;
          if ((results[key] || '') !== (differential[p.id] || '')) updates[key] = differential[p.id] || '';
          return;
        }
        const key = `${examId}_${p.id}`;
        if (!shouldCalculateAutomatically(p, {
          instrumentReceived: instrumentKeys.has(key),
          manualOverride: !!manualCalc[key],
        })) return;
        const computed = evaluateFormula(
          p.formula,
          params,
          (pid) => results[`${examId}_${pid}`] || '',
          (token) => resolveExternalToken(exam, token),
        );
        if (computed && results[key] !== computed) updates[key] = computed;
      });
    });
    if (Object.keys(updates).length > 0) {
      setResults(prev => ({ ...prev, ...updates }));
    }
  }, [results, manualCalc, paramsByExam, instrumentKeys, rawInstrumentValues, examStatuses, resolveExternalToken]);


  const totalExams = filteredExams.length;
  
  // Calculate filled exams only for expanded patients
  const filledExamsCount = useMemo(() => {
    let count = 0;
    filteredExams.forEach(exam => {
      // Only count if patient is expanded AND exam is not released
      if (expandedPatients[exam.protocol] && examStatuses[exam.id] !== 'released') {
        // Must have results for ALL parameters to be considered "filled"
        const params = paramsByExam[exam.id] || [{ id: '1' }];
        const allFilled = examReady(exam)
          && !diffInfoFor(params, (pid) => results[`${exam.id}_${pid}`] || '', exam.id)?.blockRelease;
        if (allFilled) count++;
      }
    });
    return count;
  }, [results, manualCalc, filteredExams, expandedPatients, examStatuses, paramsByExam]);


  // Calculate total required exams only for expanded patients (excluding already released ones)
  const totalRequiredExams = useMemo(() => {
    let count = 0;
    filteredExams.forEach(exam => {
      if (expandedPatients[exam.protocol] && examStatuses[exam.id] !== 'released') {
        count++;
      }
    });
    return count;
  }, [filteredExams, expandedPatients, examStatuses]);

  const isConcluirDisabled = saving || totalRequiredExams === 0 || filledExamsCount < totalRequiredExams;

  const togglePatient = (protocol: string) => {
    setExpandedPatients(prev => ({
      ...prev,
      [protocol]: !prev[protocol]
    }));
  };

  // ===== Persistência dos resultados =====
  const examRefOf = (exam: any) => `${exam.orderId || 'no-order'}:${exam.examId || exam.id}`;

  const persistExams = async (
    exams: any[],
    status: 'draft' | 'digitized' | 'released',
    opts?: { sync?: boolean }
  ) => {
    const cid = resolveCompanyId(user?.companyId);
    if (!cid || exams.length === 0) return;

    const nowIso = new Date().toISOString();

    // Mais recente vence: se o aparelho mandou valor novo com a tela aberta, não grava por cima
    {
      const examByRef = new Map(exams.map((e: any) => [examRefOf(e), e]));
      const gravados: ValorGravado[] = [];
      for (const refs of emPedacos(Array.from(examByRef.keys()))) {
        const { data: atuais, error: atuaisErr } = await supabase
          .from('lab_exam_results')
          .select('exam_ref, lab_result_values(parameter_key, parameter_name, source, value, instrument_value)')
          .eq('company_id', cid)
          .in('exam_ref', refs);
        if (atuaisErr) throw atuaisErr;
        (atuais || []).forEach((r: any) => {
          const exam: any = examByRef.get(String(r.exam_ref));
          if (!exam) return;
          (r.lab_result_values || []).forEach((v: any) => gravados.push({
            // mesma chave da carga da tela (exam_ref = instância pedido:exame)
            key: `${String(r.exam_ref)}_${String(v.parameter_key)}`,
            nome: v.parameter_name || exam.name || String(v.parameter_key),
            source: v.source ?? null,
            value: v.value ?? null,
            instrument_value: v.instrument_value ?? null,
          }));
        });
      }
      const mudados = mudadosPeloAparelho(rawInstrumentValues, gravados);
      if (mudados.length) {
        const erro = new AparelhoMudouError(mudados);
        toast.error(erro.message, { duration: 10000 });
        throw erro;
      }
    }

    for (const exam of exams) {
      await apoioGate(exam, status);
      const params = getParams(exam);
      const payload: any = {
        company_id: cid,
        order_id: exam.orderId || null,
        protocol: exam.protocol || null,
        exam_ref: examRefOf(exam),
        exam_code: exam.code || null,
        exam_name: exam.name || null,
        patient_id: exam.patientId || null,
        patient_name: exam.patientName || null,
        status,
        notes: notes[exam.id] || null,
        laudo_id: activeLaudoFor(exam)?.id || null,
      };
      if (status === 'digitized') {
        payload.typed_by = user?.id || null;
        payload.typed_at = nowIso;
      }
      if (opts?.sync) {
        payload.retificado_em = nowIso;
      } else if (status === 'released') {
        payload.released_by = user?.id || null;
        payload.released_at = nowIso;
      }

      const { data: saved, error } = await supabase
        .from('lab_exam_results')
        .upsert(payload, { onConflict: 'company_id,exam_ref' })
        .select('id')
        .single();

      if (error || !saved) {
        console.error('Erro ao salvar resultado', error);
        throw error || new Error('Falha ao salvar resultado');
      }

      const values = params.map((p: any, idx: number) => {
        const value = getParamValue(exam, p);
        return {
          company_id: cid,
          result_id: saved.id,
          parameter_key: String(p.id),
          parameter_name: p.name || null,
          value,
          unit: p.unit || null,
          reference: apoioRefs[`${exam.id}_${p.id}`] || displayReference(p, resolveReference(p, value)) || null,
          status: getResultStatus(value, apoioRefs[`${exam.id}_${p.id}`] || flagReference(p, resolveReference(p, value))).label || null,
          sort_order: idx,
          // Preserva aparelho ou a escolha manual feita pela caneta (inclusive vazio).
          source: calculatedResultSource({
            instrumentReceived: instrumentKeys.has(`${exam.id}_${p.id}`),
            manualOverride: !!manualCalc[`${exam.id}_${p.id}`],
          }),
          instrument_value: rawInstrumentValues[`${exam.id}_${p.id}`] ?? null,
        };
      });

      if (values.length > 0) {
        const { error: vErr } = await supabase
          .from('lab_result_values')
          .upsert(values, { onConflict: 'result_id,parameter_key' });
        if (vErr) {
          console.error('Erro ao salvar valores', vErr);
          throw vErr;
        }
      }
    }
  };

  // Helper para resolver o status do pedido baseado nos exames
  const resolveOrderStatus = (exams: any[], currentStatuses: Record<string, string>) => {
    const allExams = exams.filter(e => e.status !== 'cancelled');
    if (allExams.length === 0) return 'cancelled';

    const statuses = allExams.map(e => currentStatuses[e.id] || e.status || 'pending');
    
    // Se todos estiverem liberados -> Concluído
    if (statuses.every(s => s === 'released')) return 'completed';
    
    // Se pelo menos um estiver liberado -> Liberado
    if (statuses.some(s => s === 'released')) return 'released';
    
    // Se algum estiver faltando digitação ou ainda for pendente -> Validação
    const isMissingResults = allExams.some(exam => {
      const params = paramsByExam[exam.id] || [{ id: '1' }];
      return params.some(p => !manualCalc[`${exam.id}_${p.id}`] && !(results[`${exam.id}_${p.id}`] || '').trim());
    });
    
    if (isMissingResults || statuses.some(s => s === 'pending' || s === 'collection_done')) {
      return 'validation';
    }

    // Regra: Se todos os exames não foram coletados (isColeta = NÃO/false), status é 'open'
    const anyCollected = allExams.some(e => e.isColeta || e.status === 'collected' || e.status === 'collection_done');
    if (!anyCollected) return 'open';

    return 'in_analysis';
  };

  const updateParentOrderStatus = async (orderId: string, patientExams: any[], currentStatuses: Record<string, string>) => {
    const newStatus = resolveOrderStatus(patientExams, currentStatuses);
    const { error } = await supabase
      .from('attendance_orders')
      .update({ status: newStatus })
      .eq('id', orderId);
    
    if (error) console.error('Erro ao atualizar status do pedido:', error);
  };

  // Nova abertura: o que está gravado volta a valer para todos os campos.
  useEffect(() => { if (isOpen) userEditedKeys.current = new Set(); }, [isOpen]);

  // Carrega resultados já salvos ao abrir o modal
  useEffect(() => {
    if (!isOpen) return;
    const cid = resolveCompanyId(user?.companyId);
    if (!cid) return;
    let active = true;
    (async () => {
      const refs = Array.from(new Set(filteredExams.map(examRefOf)));
      if (refs.length === 0) return;

      // Consulta em lotes: `in` com muitos refs estoura o tamanho da URL (414) e
      // fazia a tela ficar vazia mesmo com resultados gravados pelo equipamento.
      const CHUNK = 40;
      const rows: any[] = [];
      for (let i = 0; i < refs.length; i += CHUNK) {
        const { data, error } = await supabase
          .from('lab_exam_results')
          .select('id, order_id, exam_ref, exam_code, exam_name, status, notes, triagem_ressalva, portal_blocked_types, laudo_id, retest_requested, lab_result_values(parameter_key, value, source, instrument_value, instrument_code, result_datetime)')
          .eq('company_id', cid)
          .in('exam_ref', refs.slice(i, i + CHUNK));
        if (error) {
          console.error('Erro ao carregar resultados salvos:', error);
          continue;
        }
        if (data) rows.push(...data);
      }

      // Também carrega resultados de TODOS os exames dos mesmos pedidos:
      // fórmulas calculadas podem referenciar outros exames (ex.: BILI = {BILT} - {BILD})
      const orderIds = Array.from(new Set(filteredExams.map((e: any) => e.orderId).filter(Boolean)));
      const knownRefs = new Set(rows.map((r: any) => r.exam_ref));
      for (let i = 0; i < orderIds.length; i += CHUNK) {
        const { data, error } = await supabase
          .from('lab_exam_results')
          .select('id, order_id, exam_ref, exam_code, exam_name, status, notes, triagem_ressalva, portal_blocked_types, laudo_id, retest_requested, lab_result_values(parameter_key, value, source, instrument_value, instrument_code, result_datetime)')
          .eq('company_id', cid)
          .in('order_id', orderIds.slice(i, i + CHUNK));
        if (error) continue;
        (data || []).forEach((r: any) => {
          if (!knownRefs.has(r.exam_ref)) {
            knownRefs.add(r.exam_ref);
            rows.push(r);
          }
        });
      }
      if (!active) return;
      setSavedResultRefs(new Set(rows.map((r: any) => String(r.exam_ref))));
      setRessalvasTriagem(Object.fromEntries(rows.filter((r: any) => r.triagem_ressalva).map((r: any) => [String(r.exam_ref), r.triagem_ressalva])));
      if (rows.length === 0) return;

      const nextResults: Record<string, string> = {};
      const nextManualCalc: Record<string, boolean> = {};
      const nextNotes: Record<string, string> = {};
      const nextStatuses: Record<string, any> = {};
      const nextBlocks: Record<string, string[]> = {};
      const nextExternalValues: Record<string, string> = {};
      const nextRawInstrument: Record<string, string> = {};
      const nextInstrumentCodes: Record<string, string> = {};
      const nextInstrumentKeys = new Set<string>();
      const nextLaudos: Record<string, string> = {};
      const nextRetest: Record<string, boolean> = {};
      const nextResultIds: Record<string, string> = {};
      const nextInstrumentAt: Record<string, string> = {};
      rows.forEach((row: any) => {
        // exam_ref já é a chave única da instância (pedido:exame)
        const examId = String(row.exam_ref);
        nextResultIds[examId] = String(row.id);
        if (row.retest_requested === true) nextRetest[examId] = true;
        // Laudo indicado pelo equipamento (laudo_code) abre automaticamente na digitação
        if (row.laudo_id) nextLaudos[examId] = String(row.laudo_id);
        if (Array.isArray(row.portal_blocked_types) && row.portal_blocked_types.length > 0) {
          nextBlocks[examId] = row.portal_blocked_types as string[];
        }
        if (row.notes) nextNotes[examId] = row.notes;
        if (row.status === 'digitized' || row.status === 'released' || row.status === 'cancelled') {
          nextStatuses[examId] = row.status;
        }
        (row.lab_result_values || []).forEach((v: any) => {
          const key = `${examId}_${String(v.parameter_key)}`;
          if (isManualCalculatedSource(v.source)) {
            nextManualCalc[key] = true;
            nextResults[key] = String(v.value ?? '');
          } else if (v.value !== null && v.value !== undefined && String(v.value) !== '') {
            nextResults[key] = String(v.value);
          }
          if (v.source === 'instrument') {
            nextManualCalc[key] = false;
            nextRawInstrument[key] = String(v.instrument_value ?? v.value ?? '');
            if (v.instrument_code) nextInstrumentCodes[key] = v.instrument_code;
            nextInstrumentKeys.add(key);
            if (v.result_datetime) nextInstrumentAt[key] = String(v.result_datetime);
          }
        });
        const externalValue = (row.lab_result_values || []).find(
          (v: any) => v.value !== null && v.value !== undefined && String(v.value).trim() !== '',
        );
        if (row.order_id && externalValue) {
          [row.exam_code, row.exam_name].filter(Boolean).forEach((identifier: string) => {
            nextExternalValues[`${row.order_id}|${normalizeText(identifier)}`] = String(externalValue.value);
          });
        }
      });
      // Histórico de valores substituídos pelo aparelho (para o indicador "atualizado pelo aparelho")
      const nextPrevious: Record<string, { value: string; at: string }> = {};
      const resultIdList = Object.values(nextResultIds).filter(Boolean);
      if (resultIdList.length) {
        const { data: hist } = await supabase
          .from('lab_result_value_history')
          .select('result_id, parameter_key, value, created_at')
          .in('result_id', resultIdList)
          .order('created_at', { ascending: false });
        if (active && hist) {
          const refById = new Map(Object.entries(nextResultIds).map(([ref, id]) => [id, ref]));
          hist.forEach((h: any) => {
            const ref = refById.get(String(h.result_id));
            if (!ref) return;
            const key = `${ref}_${String(h.parameter_key)}`;
            if (!nextPrevious[key]) nextPrevious[key] = { value: String(h.value ?? ''), at: String(h.created_at) };
          });
        }
      }
      if (!active) return;
      setInstrumentPrevious(nextPrevious);
      setInstrumentAt(nextInstrumentAt);
      setRetestRequested(nextRetest);
      setResultIdByExam(nextResultIds);
      setExternalResultValues(nextExternalValues);
      setRawInstrumentValues(nextRawInstrument);
      setInstrumentCodes(nextInstrumentCodes);
      setInstrumentKeys(nextInstrumentKeys);
      setManualCalc(prev => ({ ...prev, ...nextManualCalc }));
      // Valor gravado sempre volta à tela; só a digitação desta sessão fica.
      // Aparelho e edição CALC persistida prevalecem sobre tudo.
      const priority = new Set<string>([...nextInstrumentKeys, ...Object.keys(nextManualCalc).filter(k => nextManualCalc[k])]);
      setResults(prev => mergeSavedResults({ current: prev, saved: nextResults, userEdited: userEditedKeys.current, priority }));
      setLaudoByExam(prev => ({ ...nextLaudos, ...prev }));
      setNotes(prev => ({ ...nextNotes, ...prev }));
      setExamStatuses(prev => ({ ...nextStatuses, ...prev }));
      setPortalBlocks(prev => ({ ...nextBlocks, ...prev }));
    })();
    return () => { active = false; };
  }, [isOpen, filteredExams, user?.companyId]);

  // Bloqueio de visualização do laudo nos Portais Externos (por tipo de portal)
  const PORTAL_BLOCK_OPTIONS = [
    { value: 'parceiro', label: 'Parceiros' },
    { value: 'local', label: 'Locais' },
    { value: 'medico', label: 'Médicos' },
    { value: 'paciente', label: 'Pacientes' },
  ];

  const togglePortalBlock = async (exam: any, type: string) => {
    const examId = exam.id;
    const current = portalBlocks[examId] || [];
    const next = current.includes(type) ? current.filter(t => t !== type) : [...current, type];
    setPortalBlocks(prev => ({ ...prev, [examId]: next }));

    const cid = resolveCompanyId(user?.companyId);
    if (!cid) return;
    try {
      const ref = examRefOf(exam);
      const { data: existing } = await supabase
        .from('lab_exam_results')
        .select('id')
        .eq('company_id', cid)
        .eq('exam_ref', ref)
        .maybeSingle();

      if (existing?.id) {
        const { error } = await supabase
          .from('lab_exam_results')
          .update({ portal_blocked_types: next })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('lab_exam_results')
          .insert({
            company_id: cid,
            order_id: exam.orderId || null,
            protocol: exam.protocol || null,
            exam_ref: ref,
            exam_code: exam.code || null,
            exam_name: exam.name || null,
            patient_id: exam.patientId || null,
            patient_name: exam.patientName || null,
            status: examStatuses[examId] || 'pending',
            portal_blocked_types: next,
          });
        if (error) throw error;
      }
      toast.success(next.length === 0 ? 'Exame liberado para todos os portais.' : 'Bloqueio de visualização atualizado.');
    } catch (e) {
      console.error('Erro ao salvar bloqueio de portal', e);
      setPortalBlocks(prev => ({ ...prev, [examId]: current }));
      toast.error('Não foi possível salvar o bloqueio.');
    }
  };


  // Campo "Valor" do cadastro: exame ainda sem resultado salvo já abre com o valor.
  // Espera os resultados salvos carregarem para nunca cobrir um valor gravado.
  useEffect(() => {
    if (!isOpen || !savedResultRefs) return;
    const updates: Record<string, string> = {};
    filteredExams.forEach((exam: any) => {
      const params = (paramsByExam[exam.id] || []).filter((p: any) => !prefilledKeys.current.has(`${exam.id}_${p.id}`));
      Object.assign(updates, defaultResultUpdates({
        examId: exam.id,
        params,
        results,
        hasSavedResult: savedResultRefs.has(String(exam.id)) || savedResultRefs.has(examRefOf(exam)),
        released: examStatuses[exam.id] === 'released',
      }));
    });
    if (Object.keys(updates).length === 0) return;
    Object.keys(updates).forEach(k => prefilledKeys.current.add(k));
    setDefaultFilled(prev => ({ ...prev, ...updates }));
    setResults(prev => {
      const next = { ...prev };
      Object.entries(updates).forEach(([k, v]) => { if (!(next[k] || '').trim()) next[k] = v; });
      return next;
    });
  }, [isOpen, savedResultRefs, filteredExams, paramsByExam, examStatuses]);

  // Carrega resultados anteriores REAIS do paciente (outros protocolos)
  useEffect(() => {
    if (!isOpen) return;
    setPrevResults({});
    const cid = resolveCompanyId(user?.companyId);
    if (!cid) return;
    const ids = Array.from(new Set(groupedPatients.map((p: any) => p.patientId).filter(Boolean)));
    if (ids.length === 0) return;
    // Exclui os pedidos atuais (protocolo pode se repetir entre pedidos)
    const currentOrderIds = new Set(
      groupedPatients.flatMap((p: any) => (p.exams || []).map((e: any) => e.orderId)).filter(Boolean)
    );
    let active = true;
    (async () => {
      const { data } = await supabase
        .from('lab_exam_results')
        .select('patient_id, patient_name, exam_code, exam_name, order_id, protocol, status, released_at, typed_at, created_at, lab_result_values(parameter_name, value, unit, sort_order)')
        .eq('company_id', cid)
        .in('status', ['digitized', 'released'])
        .in('patient_id', ids as string[])
        .order('created_at', { ascending: false });

      if (!active || !data) return;
      const map: Record<string, { date: string; value: string; unit: string }[]> = {};
      data.forEach((row: any) => {
        if (row.order_id && currentOrderIds.has(row.order_id)) return;
        // Identidade do paciente: exclusivamente pelo ID
        const rowPatientId = row.patient_id;
        if (!rowPatientId || !ids.includes(rowPatientId)) return;
        const values = (row.lab_result_values || [])
          .slice()
          .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        const first = values.find((v: any) => (v.value || '').trim() !== '');
        if (!first) return;
        const key = `${rowPatientId}|${String(row.exam_code || row.exam_name || '').toUpperCase()}`;
        if (!map[key]) map[key] = [];
        if (map[key].length >= 5) return;
        map[key].push({
          date: row.released_at || row.typed_at || row.created_at,
          value: first.value,
          unit: first.unit || '',
        });
      });
      setPrevResults(map);
    })();
    return () => { active = false; };
  }, [isOpen, groupedPatients, user?.companyId]);

  const patientHasLaudo = (patient: any) =>
    patient.exams.some((e: any) => examStatuses[e.id] === 'digitized' || examStatuses[e.id] === 'released');

  const openLaudo = async (patient: any) => {
    if (laudoLoading) return;
    setLaudoLoading(true);

    try {
      // Permite que a barra de carregamento seja pintada antes de montar o documento.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const orderOfWorkbench = (wbId?: string, wbName?: string) => {
        const wb = workbenchList.find(
          (w: any) => w.id === wbId || (wbName && String(w.name).toLowerCase() === String(wbName).toLowerCase()),
        );
        return wb?.report_order ?? 9999;
      };

      const exams = patient.exams
        .filter((e: any) => examStatuses[e.id] === 'digitized' || examStatuses[e.id] === 'released')
        .map((e: any) => {
          const catalogExam = findCatalogExam(catalogList, { examId: e.examId, code: e.code, name: e.name });
          // Bancada congelada no item do pedido (troca de bancada acompanha o laudo)
          const workbenchId = e.bancadaId || catalogExam?.workbench_id || e.workbenchId;
          const laudoAtivo = activeLaudoFor(e);
          const workbenchName = workbenchNames[workbenchId] || e.workbench || '';
          return {
            _ref: examRefOf(e),
            examId: e.id,
            catalogId: catalogExam?.id,
            laudoId: laudoAtivo?.id,
            collectedAt: e.collectedAt,
            code: e.code,
            name: catalogExam?.name || e.name,
            material: e.material || catalogExam?.default_material || 'Soro',
            // Exame de apoio: método realmente usado no resultado; senão, o do cadastro
            methodology: (apoioPorExame[e.id]?.versao?.conteudo?.metodo || '').trim() || laudoAtivo?.methodology || catalogExam?.methodology || '',
            workbench: workbenchName,
            realizadoPor: e.bancadaTipo === 'apoio' ? (e.apoioNome || workbenchName) : undefined,
            workbenchOrder: orderOfWorkbench(workbenchId, workbenchName || e.workbench),
            status: examStatuses[e.id] === 'released' ? 'liberado' : 'waiting_approval',
            results: getParams(e).map((p: any) => {
              const value = getParamValue(e, p);
              const reference = displayReference(p, resolveReference(p, value));
              const st = getResultStatus(value, flagReference(p, resolveReference(p, value)));
              return {
                parameterId: String(p.id),
                parameterCode: p.name,
                parameterName: p.name,
                instrumentCode: instrumentCodes[`${e.id}_${p.id}`],
                section: p.section || '',
                reportLabel: p.reportLabel || '',
                value,
                unit: p.unit || '',
                referenceRange: reference || '—',
                // Obrig desmarcado: vazio não sai no laudo (linhasDoLaudo)
                optional: !!p.optional,
                flag: st.label === 'Alto' ? 'H' : st.label === 'Baixo' ? 'L' : '',
                status: st.label === 'Alto' || st.label === 'Baixo' ? 'altered' : 'normal',
              };
            }),
            internalObservations: notes[e.id] || '',
          };
        })
        .sort((a: any, b: any) => (a.workbenchOrder - b.workbenchOrder) || a.name.localeCompare(b.name));

      if (exams.length === 0) {
        toast.info('Nenhum exame digitado ou liberado para este paciente.');
        return;
      }

      // A aprovação pertence à liberação persistida de CADA exame, nunca à sessão que visualiza.
      let approvedBy = '';
      let approvedRegister = '';
      let releasedAt: string | null = null;
      const cid = resolveCompanyId(user?.companyId);
      const orderId = patient.exams?.[0]?.orderId || patient.id;
      if (cid && orderId) {
        const refs = exams.map((x: any) => x._ref);
        const { data: releases, error } = await supabase
          .from('lab_exam_results')
          .select('exam_ref, released_by, released_at')
          .eq('company_id', cid)
          .eq('order_id', orderId)
          .eq('status', 'released')
          .in('exam_ref', refs);
        if (error) throw error;
        const ids = Array.from(new Set((releases || []).map((r: any) => r.released_by).filter(Boolean)));
        const pm: Record<string, { name: string; register: string }> = {};
        if (ids.length) {
          const { data: profs } = await supabase.rpc('lab_aprovador_info' as any, { _ids: ids });
          ((profs as any[]) || []).forEach((pr: any) => {
            pm[pr.id] = {
              name: pr.full_name || '',
              register: [[pr.council_type, pr.council_uf].filter(Boolean).join('-'), pr.council_number].filter(Boolean).join(' ').trim(),
            };
          });
        }
        const byRef = new Map((releases || []).map((r: any) => [r.exam_ref, r]));
        exams.forEach((x: any) => {
          const r: any = byRef.get(x._ref);
          if (!r) return;
          x.approvedBy = pm[r.released_by]?.name || undefined;
          x.approvedRegister = pm[r.released_by]?.register || undefined;
          x.approvedAt = r.released_at || undefined;
          if (r.released_at && (!releasedAt || new Date(r.released_at) > new Date(releasedAt))) {
            releasedAt = r.released_at;
            approvedBy = x.approvedBy || '';
            approvedRegister = x.approvedRegister || '';
          }
        });
      }

      setLaudoOrder({
        patientName: patient.patientName,
        patientBirthDate: patient.patientBirthDate,
        patientGender: patient.patientGender,
        protocol: patient.protocol,
        registeredAt: patient.registeredAt,
        originName: patient.originName,
        doctorName: patient.doctorName,
        doctorCRM: patient.doctorCRM,
        collectionTime: patient.collectionTime || patient.registeredAt,
        approvedBy,
        approvedRegister,
        approvedAt: releasedAt,
        exams,
      });
      setLaudoOpen(true);
    } catch (error) {
      console.error('Falha ao preparar laudo:', error);
      toast.error('Não foi possível carregar o laudo. Tente novamente.');
    } finally {
      setLaudoLoading(false);
    }
  };




  const handleSave = async (isDraft: boolean) => {
    setSaving(true);
    try {
      if (!isDraft) {
        // Mark only exams that were actually digitized as digitized
        const newStatuses = { ...examStatuses };
        const toPersist: any[] = [];

        filteredExams.forEach(exam => {
          // Only process exams for expanded patients
          if (expandedPatients[exam.protocol] && newStatuses[exam.id] !== 'released') {
            const allFilled = examReady(exam);
            
            if (allFilled) {
              newStatuses[exam.id] = 'digitized';
              toPersist.push(exam);
            }
          }
        });

        if (toPersist.length > 0) {
          await persistExams(toPersist, 'digitized');
          setExamStatuses(newStatuses);
          
          // Atualizar status do pedido para os pacientes afetados
          const affectedOrderIds = Array.from(new Set(toPersist.map(e => e.orderId)));
          for (const orderId of affectedOrderIds) {
            const patient = groupedPatients.find(p => p.id === orderId);
            if (patient) {
              await updateParentOrderStatus(orderId, patient.exams, newStatuses);
            }
          }

          toast.success("Digitação concluída e salva com sucesso!");
        } else {
          toast.info("Nenhum resultado preenchido para concluir.");
        }
      } else {
        const drafts = filteredExams.filter(exam => {
          if (examStatuses[exam.id] === 'released') return false;
          const params = paramsByExam[exam.id] || [{ id: '1' }];
          // Só o valor padrão do cadastro, sem nada digitado, não vira rascunho
          if (!params.some((p: any) => manualCalc[`${exam.id}_${p.id}`])
            && onlyUntouchedDefaults({ examId: exam.id, params, results, defaults: defaultFilled })) return false;
          return params.some((p: any) =>
            (results[`${exam.id}_${p.id}`] || '').trim() !== '' || manualCalc[`${exam.id}_${p.id}`]
          );
        });
        await persistExams(drafts, 'draft');
        toast.success("Rascunho salvo com sucesso!");
      }
    } catch (e) {
      toast.error("Erro ao salvar os resultados no banco de dados.");
    } finally {
      setSaving(false);
    }
  };

  const handleConcluirExame = async (examId: string) => {
    const exam = filteredExams.find(e => e.id === examId);
    if (!exam) return;
    setSaving(true);
    try {
      await persistExams([exam], 'digitized');
      const newStatuses = { ...examStatuses, [examId]: 'digitized' };
      setExamStatuses(newStatuses);
      
      const patient = groupedPatients.find(p => p.exams.some((e: any) => e.id === examId));
      if (patient) {
        await updateParentOrderStatus(patient.id || exam.orderId, patient.exams, newStatuses);
      }

      toast.success("Exame concluído e resultado salvo!");
    } catch {
      toast.error("Erro ao salvar o resultado do exame.");
    } finally {
      setSaving(false);
    }
  };

  /** Sincroniza correção de exame já liberado: regrava valores no laudo (mantém a liberação original). */
  const handleSyncLaudo = async (examId: string) => {
    const exam = filteredExams.find(e => e.id === examId);
    if (!exam) return;
    setSaving(true);
    try {
      await persistExams([exam], 'released', { sync: true });
      setCorrectionUnlocked(prev => ({ ...prev, [examId]: false }));
      toast.success('Laudo sincronizado! A impressão já sai com a correção.');
    } catch {
      toast.error('Não foi possível sincronizar o laudo.');
    } finally {
      setSaving(false);
    }
  };

  const temReteste = (examId: string) => !!retestRequested[examId] || examActions[examId]?.type === 'reteste';

  const handleReleaseExam = async (examId: string) => {
    const exam = filteredExams.find(e => e.id === examId);
    if (!exam) return;
    const bloqueio = bloqueioLiberar({ liberado: false, retesteAparelho: !!retestRequested[examId], retesteLocal: examActions[examId]?.type === 'reteste' });
    if (bloqueio) { toast.error(bloqueio); return; }
    setSaving(true);
    try {
      await persistExams([exam], 'released');
      const newStatuses = { ...examStatuses, [examId]: 'released' };
      setExamStatuses(newStatuses);

      const patient = groupedPatients.find(p => p.exams.some((e: any) => e.id === examId));
      if (patient) {
        await updateParentOrderStatus(patient.id || exam.orderId, patient.exams, newStatuses);
      }

      toast.success("Exame liberado com sucesso!");
    } catch {
      toast.error("Erro ao liberar o exame.");
    } finally {
      setSaving(false);
    }
  };

  const handleReleaseAllDigitized = async () => {
    const digitados = filteredExams.filter(e => examStatuses[e.id] === 'digitized');
    const toRelease = digitados.filter(e => !temReteste(e.id));
    if (digitados.length > toRelease.length) toast.info(`${digitados.length - toRelease.length} exame(s) com reteste pendente não foram liberados.`);
    if (toRelease.length === 0) return;
    setSaving(true);
    try {
      await persistExams(toRelease, 'released');
      const newStatuses = { ...examStatuses };
      toRelease.forEach(e => { newStatuses[e.id] = 'released'; });
      setExamStatuses(newStatuses);

      // Atualizar status de todos os pedidos afetados
      const affectedOrderIds = Array.from(new Set(toRelease.map(e => e.orderId)));
      for (const orderId of affectedOrderIds) {
        const patient = groupedPatients.find(p => p.id === orderId);
        if (patient) {
          await updateParentOrderStatus(orderId, patient.exams, newStatuses);
        }
      }

      toast.success(`${toRelease.length} exames liberados com sucesso!`);
    } catch {
      toast.error("Erro ao liberar os exames.");
    } finally {
      setSaving(false);
    }
  };



  // Reteste junto ao aparelho: exame liberado volta a aceitar UM resultado novo do equipamento
  const handleRetesteAparelho = async (examId: string, solicitar: boolean) => {
    const resultId = resultIdByExam[examId];
    if (!resultId) {
      toast.error("Resultado do exame não encontrado para pedir reteste.");
      return;
    }
    setRetestSaving(examId);
    try {
      const { error } = await supabase.rpc(solicitar ? 'lab_solicitar_reteste' : 'lab_cancelar_reteste', { _result_id: resultId });
      if (error) throw error;
      setRetestRequested(prev => ({ ...prev, [examId]: solicitar }));
      if (solicitar) {
        toast.success("Reteste solicitado — o próximo resultado do aparelho reabre este exame.");
      } else {
        toast.info("Pedido de reteste cancelado.");
      }
    } catch (err: any) {
      console.error('Erro no reteste do aparelho', err);
      toast.error(err?.message || "Não foi possível registrar o reteste.");
    } finally {
      setRetestSaving(null);
    }
  };

  const handleRetesteAparelhoClick = (examId: string) => {
    const acao = acaoRetesteAparelho({ liberado: examStatuses[examId] === 'released', retesteAparelho: !!retestRequested[examId] });
    if (acao === 'aviso_desliberar') { setAvisoReteste({ examId, tipo: 'aparelho' }); return; }
    void handleRetesteAparelho(examId, acao === 'solicitar');
  };

  const marcarRetesteLocal = (examId: string) => {
    setExamActions(prev => ({ ...prev, [examId]: { type: 'reteste', reason: '', details: '' } }));
    toast.info("Informe o motivo do reteste abaixo das observações técnicas.");
  };

  /** Depois de desliberar: exame volta a digitado (campos editáveis); opcionalmente já pede o reteste. */
  const handleDesliberado = async (examId: string, reteste: 'aparelho' | 'local' | null) => {
    const newStatuses = { ...examStatuses, [examId]: 'digitized' };
    setExamStatuses(newStatuses);
    setCorrectionUnlocked(prev => ({ ...prev, [examId]: false }));
    const exam = filteredExams.find(e => e.id === examId);
    const patient = groupedPatients.find(p => p.exams.some((e: any) => e.id === examId));
    if (patient) await updateParentOrderStatus(patient.id || exam?.orderId, patient.exams, newStatuses);
    if (reteste === 'aparelho') await handleRetesteAparelho(examId, true);
    if (reteste === 'local') marcarRetesteLocal(examId);
  };

  const handleExamAction = (examId: string, actionType: string) => {
    if (actionType === 'cancelar') {
      // Se já estiver cancelado, permite reverter (limpar o status de cancelamento)
      if (examStatuses[examId] === 'cancelled') {
        setExamStatuses(prev => {
          const next = { ...prev };
          delete next[examId];
          return next;
        });
        setExamActions(prev => {
          const next = { ...prev };
          delete next[examId];
          return next;
        });
        const exam = filteredExams.find(e => e.id === examId);
        void (async () => {
          try {
            await persistExamCancellation(exam, false);
            toast.success("Cancelamento revertido — amostra voltou para Coletado.");
            void handleRefreshData();
          } catch (err) {
            console.error('Erro ao reverter cancelamento', err);
            toast.error("Não foi possível atualizar a amostra no pedido.");
          }
        })();
      } else {
        const exam = filteredExams.find(e => e.id === examId);
        setCancelModal({ isOpen: true, exam });
      }
    } else if (actionType === 'reteste') {
      // Toggle reteste: se já for reteste, remove
      if (examActions[examId]?.type === 'reteste') {
        setExamActions(prev => {
          const next = { ...prev };
          delete next[examId];
          return next;
        });
        toast.info("Ação de reteste removida.");
      } else if (acaoRetesteLocal({ liberado: examStatuses[examId] === 'released', retesteAparelho: !!retestRequested[examId] }) === 'aviso_desliberar') {
        setAvisoReteste({ examId, tipo: 'local' });
      } else {
        marcarRetesteLocal(examId);
      }
    } else if (actionType === 'recoleta') {
      const exam = filteredExams.find(e => e.id === examId);
      // Toggle recoleta: se já for recoleta, remove
      if (examActions[examId]?.type === 'recoleta') {
        const wasApplied = !!examActions[examId]?.applied;
        setExamActions(prev => {
          const next = { ...prev };
          delete next[examId];
          return next;
        });
        if (wasApplied) {
          toast.info("Ação de recoleta removida — amostra voltou para Coletado.");
          void (async () => {
            try {
              await persistExamRecollection(exam, false);
              void handleRefreshData();
            } catch (err) {
              console.error('Erro ao remover recoleta', err);
              toast.error("Não foi possível atualizar a amostra no pedido.");
            }
          })();
        } else {
          toast.info("Ação de recoleta cancelada.");
        }
      } else {
        // Apenas abre o formulário de motivo/detalhes — aplica somente ao clicar em "Aplicar Recoleta"
        setExamActions(prev => ({ ...prev, [examId]: { type: 'recoleta', reason: '', details: '', applied: false } }));
        toast.info("Selecione o motivo e clique em Aplicar Recoleta.");
      }
    }
  };

  // Persiste a solicitação/remoção de recoleta e sincroniza a amostra no pedido:
  // recoleta solicitada -> amostra volta para "Pendente" e registra motivo/usuário/data;
  // recoleta removida -> amostra volta para "Coletado" e limpa o registro.
  const persistExamRecollection = async (exam: any, active: boolean, info?: { reason: string; details: string }) => {
    const cid = resolveCompanyId(user?.companyId);
    if (!cid || !exam?.orderId) return;
    const nowIso = new Date().toISOString();
    const requestedBy = (user as any)?.fullName || (user as any)?.name || 'Usuário';

    const { data: orderRow, error: oErr } = await supabase
      .from('attendance_orders')
      .select('lab_guides')
      .eq('id', exam.orderId)
      .single();
    if (oErr) throw oErr;

    const guides = Array.isArray((orderRow as any)?.lab_guides) ? (orderRow as any).lab_guides : [];
    const targetId = String(exam.examId || exam.id?.split(':').pop() || '');
    let changed = false;
    const nextGuides = guides.map((g: any) => ({
      ...g,
      exams: (g.exams || []).map((e: any) => {
        if (String(e.examId || e.id) !== targetId) return e;
        changed = true;
        if (active) {
          const prev = e.recollection || {};
          return {
            ...e,
            collected: false,
            collectedAt: null,
            isColeta: false,
            status: 'pending',
            recollection: {
              reason: info?.reason ?? prev.reason ?? '',
              details: info?.details ?? prev.details ?? '',
              requestedBy: prev.requestedBy || requestedBy,
              requestedAt: prev.requestedAt || nowIso,
            },
          };
        }
        const { recollection, ...rest } = e;
        return { ...rest, collected: true, collectedAt: nowIso, isColeta: true };
      }),
    }));
    if (!changed) return;

    const { error: uErr } = await supabase
      .from('attendance_orders')
      .update({ lab_guides: nextGuides })
      .eq('id', exam.orderId);
    if (uErr) throw uErr;
  };

  // Persiste o cancelamento/reversão do exame e sincroniza a amostra no pedido:
  // cancelado -> amostra volta para "Pendente" (sai da fila de digitação);
  // revertido -> amostra volta para "Coletado".
  const persistExamCancellation = async (exam: any, cancelled: boolean) => {
    const cid = resolveCompanyId(user?.companyId);
    if (!cid || !exam?.orderId) return;
    const nowIso = new Date().toISOString();

    // 1) Status do exame em lab_exam_results
    const { error: rErr } = await supabase
      .from('lab_exam_results')
      .upsert({
        company_id: cid,
        order_id: exam.orderId || null,
        protocol: exam.protocol || null,
        exam_ref: examRefOf(exam),
        exam_code: exam.code || null,
        exam_name: exam.name || null,
        patient_id: exam.patientId || null,
        patient_name: exam.patientName || null,
        status: cancelled ? 'cancelled' : 'pending',
      }, { onConflict: 'company_id,exam_ref' });
    if (rErr) throw rErr;

    // 2) Amostra (lab_guides) volta para Pendente / retorna a Coletado
    const { data: orderRow, error: oErr } = await supabase
      .from('attendance_orders')
      .select('lab_guides')
      .eq('id', exam.orderId)
      .single();
    if (oErr) throw oErr;

    const guides = Array.isArray((orderRow as any)?.lab_guides) ? (orderRow as any).lab_guides : [];
    const targetId = String(exam.examId || exam.id?.split(':').pop() || '');
    const nextGuides = guides.map((g: any) => ({
      ...g,
      exams: (g.exams || []).map((e: any) =>
        String(e.examId || e.id) === targetId
          ? cancelled
            ? { ...e, collected: false, collectedAt: null, isColeta: false, status: 'pending' }
            : { ...e, collected: true, collectedAt: nowIso, isColeta: true }
          : e
      ),
    }));

    const { error: uErr } = await supabase
      .from('attendance_orders')
      .update({ lab_guides: nextGuides })
      .eq('id', exam.orderId);
    if (uErr) throw uErr;
  };

  const handleCancelConfirm = async (examId: string, reason: string) => {
    const exam = filteredExams.find(e => e.id === examId);
    setCancelModal(null);
    const segue = await cancelarNoApoio(exam?.orderId, String(exam?.examId || exam?.id?.split(':').pop() || ''), reason);
    if (!segue) return;
    setExamStatuses(prev => ({ ...prev, [examId]: 'cancelled' }));
    setExamActions(prev => ({ ...prev, [examId]: { type: 'cancelado', reason } }));
    setCancelModal(null);
    try {
      await persistExamCancellation(exam, true);
      const patient = groupedPatients.find(p => p.exams.some((e: any) => e.id === examId));
      if (patient) {
        await updateParentOrderStatus(exam?.orderId || patient.id, patient.exams, { ...examStatuses, [examId]: 'cancelled' });
      }
      toast.error("Exame cancelado — amostra voltou para Pendente.");
      void handleRefreshData();
    } catch (e) {
      console.error('Erro ao persistir cancelamento', e);
      toast.error("Exame cancelado na tela, mas não foi possível atualizar a amostra.");
    }
  };

  const handleRetestUpdate = (examId: string, reason: string, details: string) => {
    setRetestReasons(prev => ({ ...prev, [examId]: { reason, details } }));
    setExamActions(prev => ({ ...prev, [examId]: { type: 'reteste', reason, details } }));
    toast.info("Solicitação de reteste salva como rascunho.");
  };

  const handleRecoletaUpdate = (examId: string, reason: string, details: string) => {
    // Atualiza apenas o estado local — persistência ocorre ao clicar em "Aplicar Recoleta"
    setRecoletaReasons(prev => ({ ...prev, [examId]: { reason, details } }));
    setExamActions(prev => ({ ...prev, [examId]: { ...prev[examId], type: 'recoleta', reason, details } }));
  };

  const handleApplyRecoleta = (examId: string) => {
    const action = examActions[examId];
    if (!action || action.type !== 'recoleta') return;
    if (!action.reason || !action.reason.trim()) {
      toast.error("Selecione o motivo da recoleta antes de aplicar.");
      return;
    }
    const exam = filteredExams.find(e => e.id === examId);
    void (async () => {
      try {
        await persistExamRecollection(exam, true, { reason: action.reason || '', details: action.details || '' });
        setExamActions(prev => ({ ...prev, [examId]: { ...prev[examId], applied: true } }));
        toast.success("Recoleta aplicada — amostra voltou para Pendente.");
        void handleRefreshData();
      } catch (err) {
        console.error('Erro ao aplicar recoleta', err);
        toast.error("Não foi possível aplicar a recoleta no pedido.");
      }
    })();
  };

  const getAge = (birthDate: string) => {
    if (!birthDate) return 'N/I';
    const age = differenceInYears(new Date(), new Date(birthDate));
    return `${age} anos`;
  };

  const getGenderLabel = (gender: string) => {
    if (gender === 'M' || gender === 'male') return 'M';
    if (gender === 'F' || gender === 'female') return 'F';
    return 'N/I';
  };

  const filterSummary = useMemo(() => {
    const parts = [];
    parts.push(`Período: ${filters.period === 'hoje' ? 'Hoje' : filters.period}`);
    parts.push(`Bancada: ${filters.workbenches.length === 0 ? 'Todas' : filters.workbenches.map(id => workbenchNames[id] || id).join(', ')}`);
    parts.push(`Origem: ${filters.establishments.length === 0 ? 'Todas' : filters.establishments.map(id => establishmentNames[id] || id).join(', ')}`);
    if (filters.protocol) parts.push(`Protocolo: ${filters.protocol}`);
    return parts.join(' · ');
  }, [filters, workbenchNames, establishmentNames]);

  const getResultStatus = (value: string, reference: string) => {
    const flag = resultFlag(value, reference);
    if (flag === 'Baixo') return { label: 'Baixo', color: 'text-amber-600', bgColor: 'bg-amber-400/20' };
    if (flag === 'Alto') return { label: 'Alto', color: 'text-rose-600', bgColor: 'bg-rose-500/10' };
    if (flag === 'Normal') return { label: 'Normal', color: 'text-emerald-600', bgColor: 'bg-emerald-500/10' };
    return { label: '', color: '', bgColor: 'bg-white' };
  };

  /* ---------- Navegação paciente a paciente ---------- */
  const safeIndex = Math.min(currentIndex, Math.max(groupedPatients.length - 1, 0));
  const visiblePatients = entryMode === 'unico'
    ? groupedPatients.slice(safeIndex, safeIndex + 1)
    : groupedPatients;

  useEffect(() => {
    if (currentIndex > groupedPatients.length - 1) setCurrentIndex(0);
  }, [groupedPatients.length, currentIndex]);

  useEffect(() => {
    if (entryMode !== 'unico') return;
    const patient = groupedPatients[safeIndex];
    if (patient) setExpandedPatients(prev => ({ ...prev, [patient.protocol]: true }));
  }, [entryMode, safeIndex, groupedPatients]);

  const goToPatient = (index: number) => {
    if (index < 0 || index > groupedPatients.length - 1) return;
    setCurrentIndex(index);
    try { document.getElementById('result-entry-scroll')?.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* ignore */ }
    // No modo "1 por vez", sincroniza com o banco ao trocar de paciente
    // para refletir digitações/liberações feitas por outro bioquímico.
    if (entryMode === 'unico') { void handleRefreshData(); }
  };


  const handleRefreshData = async () => {
    if (!refreshData) return;
    setRefreshing(true);
    try {
      await Promise.resolve(refreshData());
    } finally {
      setTimeout(() => setRefreshing(false), 600);
    }
  };

  /** Conclui a digitação de todos os exames preenchidos do paciente atual */
  const handleConcluirPaciente = async (patient: any, advance = true) => {
    if (!patient) return;
    setSaving(true);
    try {
      const newStatuses = { ...examStatuses };
      const toPersist: any[] = [];
      (patient.exams || []).forEach((exam: any) => {
        if (newStatuses[exam.id] === 'released' || newStatuses[exam.id] === 'cancelled') return;
        const allFilled = examReady(exam);
        if (allFilled) {
          newStatuses[exam.id] = 'digitized';
          toPersist.push(exam);
        }
      });

      if (toPersist.length === 0) {
        toast.info('Nenhum resultado preenchido para concluir neste paciente.');
      } else {
        await persistExams(toPersist, 'digitized');
        setExamStatuses(newStatuses);
        await updateParentOrderStatus(patient.exams?.[0]?.orderId, patient.exams, newStatuses);
        toast.success(`${toPersist.length} exame(s) digitado(s) para ${patient.patientName}.`);
      }
    } catch {
      toast.error('Erro ao concluir a digitação do paciente.');
    } finally {
      setSaving(false);
      if (advance) goToPatient(safeIndex + 1);
    }
  };

  /** Libera todos os exames já digitados do paciente atual */
  const handleLiberarPaciente = async (patient: any, advance = true) => {
    if (!patient) return;
    setSaving(true);
    try {
      const digitados = (patient.exams || []).filter((e: any) => examStatuses[e.id] === 'digitized');
      const toRelease = digitados.filter((e: any) => !temReteste(e.id));
      if (digitados.length > toRelease.length) toast.info(`${digitados.length - toRelease.length} exame(s) com reteste pendente não foram liberados.`);
      if (toRelease.length === 0) {
        toast.info('Nenhum exame digitado para liberar neste paciente.');
      } else {
        await persistExams(toRelease, 'released');
        const newStatuses = { ...examStatuses };
        toRelease.forEach((e: any) => { newStatuses[e.id] = 'released'; });
        setExamStatuses(newStatuses);
        await updateParentOrderStatus(patient.exams?.[0]?.orderId, patient.exams, newStatuses);
        toast.success(`${toRelease.length} exame(s) liberado(s) para ${patient.patientName}.`);
      }
    } catch {
      toast.error('Erro ao liberar os exames do paciente.');
    } finally {
      setSaving(false);
      if (advance) goToPatient(safeIndex + 1);
    }
  };

  const enableManualCalc = (exam: any, param: any, currentValue: string, unlockCorrection = false) => {
    const key = `${exam.id}_${param.id}`;
    if (unlockCorrection) setCorrectionUnlocked(prev => ({ ...prev, [exam.id]: true }));
    setManualCalc(prev => ({ ...prev, [key]: true }));
    setResults(prev => ({ ...prev, [key]: prev[key] ?? currentValue }));
    requestAnimationFrame(() => {
      const input = document.getElementById(`result-${key}`) as HTMLInputElement | null;
      input?.focus();
      input?.select();
    });
  };

  const restoreAutomaticCalc = (exam: any, param: any) => {
    const key = `${exam.id}_${param.id}`;
    setManualCalc(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setResults(prev => ({
      ...prev,
      [key]: evaluateFormula(
        param.formula,
        getParams(exam),
        (pid) => prev[`${exam.id}_${pid}`] || '',
        (token) => resolveExternalToken(exam, token),
      ),
    }));
  };

  if (!isOpen) return null;


  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
      {/* Cabeçalho */}
      <header className="h-16 border-b flex items-center justify-between px-6 bg-card shrink-0">
        <div className="flex flex-col">
          <h1 className="text-xl font-black uppercase tracking-tight text-primary flex items-center gap-2">
            <Beaker className="h-5 w-5" />
            Digitação de Resultados
          </h1>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest truncate max-w-[600px]">
            {filterSummary}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {/* Modo de digitação */}
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEntryMode('todos')}
              className={cn(
                "h-8 px-3 rounded-md text-[10px] font-black uppercase tracking-wider",
                entryMode === 'todos' ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Todos
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setEntryMode('unico'); setCurrentIndex(0); }}
              className={cn(
                "h-8 px-3 rounded-md text-[10px] font-black uppercase tracking-wider",
                entryMode === 'unico' ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              1 por vez
            </Button>
          </div>

          {/* Alternar visualização */}
          <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => changeViewMode('list')}
              title="Visualização em lista"
              aria-label="Visualização em lista"
              aria-pressed={viewMode === 'list'}
              className={cn(
                "h-8 w-9 rounded-md",
                viewMode === 'list' ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => changeViewMode('grid')}
              title="Visualização em grade"
              aria-label="Visualização em grade"
              aria-pressed={viewMode === 'grid'}
              className={cn(
                "h-8 w-9 rounded-md",
                viewMode === 'grid' ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>

          {/* Atualizar / Filtros */}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRefreshData}
              disabled={!refreshData || refreshing}
              title="Atualizar informações dos pedidos"
              aria-label="Atualizar informações dos pedidos"
              className="h-9 w-9 rounded-lg hover:bg-primary/10 hover:text-primary"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenFilters?.()}
              disabled={!onOpenFilters}
              title="Alterar filtros"
              aria-label="Alterar filtros"
              className="h-9 w-9 rounded-lg hover:bg-primary/10 hover:text-primary"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Contador</p>
            <p className="text-sm font-black uppercase">
              {groupedPatients.length} pacientes · {totalExams} exames pendentes
            </p>
          </div>

          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-destructive/10 hover:text-destructive">
            <X className="h-6 w-6" />
          </Button>
        </div>

      </header>

      {infoPanel && (
        <PatientInfoFloating
          orderId={infoPanel.orderId}
          patientId={infoPanel.patientId}
          patientName={infoPanel.patientName}
          protocol={infoPanel.protocol}
          onClose={() => setInfoPanel(null)}
        />
      )}

      {/* Conteúdo */}
      <ScrollArea className="flex-1 bg-slate-50 result-entry-scroll">
        <div className="container max-w-5xl py-8 px-6 space-y-8">
          {groupedPatients.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-card rounded-2xl border border-dashed border-border shadow-sm">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Search className="h-8 w-8 text-muted-foreground/40" />
              </div>
              <h3 className="text-lg font-black uppercase">Nenhum exame encontrado</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                Não há exames que correspondam aos filtros selecionados no momento.
              </p>
              <Button variant="outline" onClick={onClose} className="mt-6 font-bold uppercase text-[10px]">
                Ajustar Filtros
              </Button>
            </div>
          ) : (
            visiblePatients.map((patient, vIdx) => {
              const pIdx = entryMode === 'unico' ? safeIndex : vIdx;
              const isExpanded = !!expandedPatients[patient.protocol];
              const totalPatientExams = patient.exams.length;
              const releasedCount = patient.exams.filter((e: any) => examStatuses[e.id] === 'released').length;
              const typedCount = patient.exams.filter((e: any) => {
                if (examStatuses[e.id] === 'released') return true;
                return examReady(e);
              }).length;
              const showRelease = releasedCount > 0;
              const showTyping = typedCount > 0 && typedCount > releasedCount;
              const renderProgress = (label: string, done: number, tone: 'typing' | 'release') => (
                <div className="flex items-center gap-1.5">
                  <span className={cn(
                    'text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded',
                    tone === 'release' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-cyan-500/20 text-cyan-300'
                  )}>
                    {label} ({done === totalPatientExams ? 'COMPLETA' : 'PARCIAL'})
                  </span>
                  <div className="h-1.5 w-16 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all', tone === 'release' ? 'bg-emerald-400' : 'bg-cyan-400')}
                      style={{ width: `${totalPatientExams ? (done / totalPatientExams) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-white/60">{done}/{totalPatientExams}</span>
                </div>
              );
              return (
                <div key={patient.grupo || patient.protocol} className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden animate-in slide-in-from-bottom-4 duration-300" style={{ animationDelay: `${vIdx * 50}ms` }}>
                  {/* Cabeçalho do Paciente */}
                  <div 
                    className="bg-slate-800 text-white px-6 py-3 flex items-center justify-between cursor-pointer hover:bg-slate-700 transition-colors"
                    onClick={() => togglePatient(patient.protocol)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <MinusCircle className="h-4 w-4 text-white/60" />
                        ) : (
                          <PlusCircle className="h-4 w-4 text-white/60" />
                        )}
                        <span className="h-6 w-6 rounded bg-white/20 flex items-center justify-center text-[10px] font-black">
                          {pIdx + 1}
                        </span>
                        <button
                          type="button"
                          title="Informações do paciente"
                          className="h-6 w-6 rounded-full flex items-center justify-center text-white/70 hover:text-cyan-300 hover:bg-white/10 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInfoPanel({
                              orderId: patient.exams?.[0]?.orderId,
                              patientId: patient.patientId,
                              patientName: patient.patientName,
                              protocol: patient.protocol,
                            });
                          }}
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </div>

                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-base font-black uppercase tracking-tight">{patient.patientName}</span>
                      <span className="text-[10px] font-bold text-white/60 uppercase">
                        {getGenderLabel(patient.patientGender)}, {getAge(patient.patientBirthDate)}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      {showTyping && renderProgress('Digitação', typedCount, 'typing')}
                      {showRelease && renderProgress('Liberação', releasedCount, 'release')}
                    </div>
                  </div>


                  <div className="flex items-center gap-4">
                    {patientHasLaudo(patient) && (
                      <Button
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); openLaudo(patient); }}
                        disabled={laudoLoading}
                        className="h-7 px-3 text-[9px] font-black uppercase gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20"
                      >
                        {laudoLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileText className="h-3 w-3" />}
                        {laudoLoading ? 'Carregando' : 'Visualizar Laudo'}
                      </Button>
                    )}
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Protocolo</span>
                      <span className="text-sm font-mono font-black">{patient.protocol}</span>
                    </div>
                  </div>

                </div>

                {/* Exames do Paciente */}
                {isExpanded && (
                  <div className="p-6 space-y-6 border-t border-slate-100 animate-in slide-in-from-top-2 duration-200">
                    <InstrumentGraphicsSection protocol={patient.protocol} orderId={patient.orderId} />
                    {patient.exams.map((exam: any) => {
                      const hasResult = (apoioDe(exam)?.exige_pdf && apoioDe(exam)!.docs.some(d => d.tipo !== 'grafico')) || getParams(exam).some((p: any) => 
                        (results[`${exam.id}_${p.id}`] || '').trim() !== ''
                      );
                      const isDigitized = examStatuses[exam.id] === 'digitized' && hasResult;
                      const isReleased = examStatuses[exam.id] === 'released';

                      return (
                        <div key={exam.id} className={cn(
                          "relative bg-slate-50 rounded-xl border border-slate-200 p-5 space-y-4 transition-all duration-300",
                          isReleased && "opacity-80 grayscale-[0.2]"
                        )}>
                          {/* Título do Exame */}
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "h-3 w-3 rounded-full shadow-sm transition-colors",
                                isReleased || isDigitized ? "bg-emerald-500" :
                                exam.workbench === 'Bioquímica' ? "bg-blue-500" :
                                exam.workbench === 'Hematologia' ? "bg-purple-500" :
                                "bg-slate-400"
                              )} />
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="bg-white text-primary border-primary/20 text-[10px] font-black h-5 uppercase">
                                    {exam.code}
                                  </Badge>
                                   <h4 className="text-sm font-black uppercase tracking-tight">{exam.name}</h4>
                                   {apoioDe(exam) && <ApoioSelo e={apoioDe(exam)!} />}

                                   {/* Laudo do exame (quando há mais de um cadastrado) */}
                                   {laudosForExam(exam).length > 1 && (
                                     <div onClick={(e) => e.stopPropagation()}>
                                       <Select
                                         value={String(activeLaudoFor(exam)?.id || '')}
                                         onValueChange={(val) => setLaudoByExam(prev => ({ ...prev, [exam.id]: val }))}
                                       >
                                         <SelectTrigger className="h-6 w-[190px] text-[10px] font-bold uppercase bg-white">
                                           <SelectValue placeholder="Laudo" />
                                         </SelectTrigger>
                                         <SelectContent className="z-[120]">
                                           {laudosForExam(exam).map((l: any) => (
                                             <SelectItem key={l.id} value={String(l.id)} className="text-xs">
                                               {l.code} — {l.name}
                                             </SelectItem>
                                           ))}
                                         </SelectContent>
                                       </Select>
                                     </div>
                                   )}
                                   
                                  
                                  {isReleased && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={saving}
                                      onClick={(e) => { e.stopPropagation(); handleSyncLaudo(exam.id); }}
                                      title="Atualiza o laudo liberado com as correções feitas"
                                      className="h-6 gap-1 px-2 text-[10px] font-black uppercase text-primary border-primary/30"
                                    >
                                      <RefreshCw className="h-3 w-3" /> Sincronizar laudo
                                    </Button>
                                  )}
                                  {/* Ações do Exame */}
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-primary z-10">
                                        <MoreVertical className="h-3.5 w-3.5" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start" className="w-52 z-[110]">
                                      {canRelease && (isReleased ? (!apoioDe(exam) &&
                                        <DropdownMenuItem
                                          onClick={(e) => { e.stopPropagation(); setDesliberar({ examId: exam.id, reteste: null }); }}
                                          className="text-xs font-bold uppercase text-amber-700 gap-2"
                                        >
                                          <ShieldOff className="h-3.5 w-3.5" />
                                          Desliberar exame
                                        </DropdownMenuItem>
                                      ) : (
                                        <DropdownMenuItem
                                          onClick={(e) => { e.stopPropagation(); handleReleaseExam(exam.id); }}
                                          disabled={!hasResult}
                                          className="text-xs font-bold uppercase text-emerald-600 gap-2"
                                        >
                                          <ShieldCheck className="h-3.5 w-3.5" />
                                          Liberar exame
                                        </DropdownMenuItem>
                                      ))}
                                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleExamAction(exam.id, 'cancelar'); }} className="text-xs font-bold uppercase text-rose-600 gap-2">
                                        <XCircle className="h-3.5 w-3.5" /> 
                                        {examStatuses[exam.id] === 'cancelled' ? "Reverter Cancelamento" : "Cancelar exame"}
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleExamAction(exam.id, 'reteste'); }} className="text-xs font-bold uppercase text-amber-600 gap-2">
                                        <RefreshCw className="h-3.5 w-3.5" />
                                        {examActions[exam.id]?.type === 'reteste' ? "Remover Reteste" : "Solicitar Reteste"}
                                      </DropdownMenuItem>
                                      {!apoioDe(exam) && (isReleased || (!!resultIdByExam[exam.id] && examStatuses[exam.id] !== 'cancelled')) && (
                                        <DropdownMenuItem
                                          onClick={(e) => { e.stopPropagation(); handleRetesteAparelhoClick(exam.id); }}
                                          disabled={retestSaving === exam.id}
                                          className="text-xs font-bold uppercase text-sky-700 gap-2"
                                        >
                                          <FlaskConical className="h-3.5 w-3.5" />
                                          {retestRequested[exam.id] ? "Cancelar reteste (aparelho)" : "Solicitar reteste (aparelho)"}
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleExamAction(exam.id, 'recoleta'); }} className="text-xs font-bold uppercase text-orange-600 gap-2">
                                        <Syringe className="h-3.5 w-3.5" />
                                        {examActions[exam.id]?.type === 'recoleta' ? "Remover Recoleta" : "Solicitar Recoleta"}
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>

                                  {examActions[exam.id] && (
                                     <Badge className={cn(
                                      "h-4 text-[7px] font-black uppercase",
                                      examActions[exam.id].type === 'cancelado' ? "bg-rose-100 text-rose-700" :
                                      examActions[exam.id].type === 'reteste' ? "bg-amber-100 text-amber-700" :
                                      "bg-orange-100 text-orange-700"
                                    )}>
                                      {examActions[exam.id].type}
                                    </Badge>
                                  )}
                                  {retestRequested[exam.id] && (
                                    <Badge className="h-4 text-[7px] font-black uppercase bg-sky-100 text-sky-700">
                                      Reteste solicitado ao aparelho
                                    </Badge>
                                  )}
                              </div>
                              <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground font-bold uppercase">
                                <CalendarIcon className="h-3 w-3" />
                                Coleta: {format(new Date(exam.registeredAt), 'dd/MM/yyyy HH:mm')}
                              </div>
                              {(() => {
                                const info = diffInfoFor(getParams(exam), (pid) => results[`${exam.id}_${pid}`] || '', exam.id);
                                if (!info) return null;
                                return (
                                  <div className="mt-1">
                                    <span className="text-[10px] font-black uppercase tracking-wide text-rose-600">
                                      Glóbulos Brancos (Total: {info.total.toFixed(2).replace('.', ',')} %)
                                    </span>
                                    {info.blockRelease && (
                                      <p className="mt-0.5 flex items-center gap-1 text-[9px] font-bold uppercase text-rose-600">
                                        <AlertTriangle className="h-3 w-3 shrink-0" /> A diferencial digitada soma {info.total.toFixed(2).replace('.', ',')}% — a liberação fica bloqueada até fechar 100%
                                      </p>
                                    )}
                                    {!info.blockRelease && info.warning && (
                                      <p className="mt-0.5 flex items-center gap-1 text-[9px] font-bold uppercase text-amber-600">
                                        <AlertTriangle className="h-3 w-3 shrink-0" /> A soma da diferencial recebida é diferente de 100% (arredondamento do aparelho) — verifique os valores
                                      </p>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                            <div className="flex items-center gap-2">
                              {!isDigitized && !isReleased && canType && (
                                <Button 
                                  onClick={() => handleConcluirExame(exam.id)}
                                  size="sm" 
                                  disabled={bloqueiosApoio(apoioDe(exam)).length > 0 || !examReady(exam) || !!diffInfoFor(getParams(exam), (pid) => results[`${exam.id}_${pid}`] || '', exam.id)?.blockRelease}
                                  title={bloqueiosApoio(apoioDe(exam)).join(' · ') || undefined}
                                  className="h-7 px-3 text-[9px] font-black uppercase gap-1.5 bg-sky-500 hover:bg-sky-600 text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Concluir Exame
                                </Button>
                              )}

                              {isDigitized && canRelease && (
                                <Button 
                                  onClick={() => handleReleaseExam(exam.id)}
                                  size="sm" 
                                  className="h-7 px-3 text-[9px] font-black uppercase gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Liberar exame
                                </Button>
                              )}
                              
                              {isReleased && (
                                <Badge className="h-7 px-3 text-[9px] font-black uppercase gap-1.5 bg-emerald-100 text-emerald-700 border-emerald-200">
                                  <Check className="h-3 w-3" />
                                  Liberado
                                </Badge>
                              )}

                            <DropdownMenu modal={false}>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  type="button"
                                  className={cn(
                                    "h-7 px-2 text-[9px] font-black uppercase gap-1 bg-white border-slate-200",
                                    (portalBlocks[exam.id]?.length || 0) > 0 && "border-rose-300 bg-rose-50 text-rose-700"
                                  )}
                                >
                                  Bloqueio de visualização de laudo
                                  {(portalBlocks[exam.id]?.length || 0) > 0 && (
                                    <span className="ml-1 rounded-full bg-rose-600 px-1.5 text-[8px] text-white">
                                      {portalBlocks[exam.id].length}
                                    </span>
                                  )}
                                  <ChevronDown className="h-3 w-3 opacity-50" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" sideOffset={4} className="w-64 z-[9999] bg-popover">

                                <DropdownMenuLabel className="text-[10px] font-black uppercase">
                                  Bloquear nos Portais Externos
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {PORTAL_BLOCK_OPTIONS.map(opt => (
                                  <DropdownMenuCheckboxItem
                                    key={opt.value}
                                    checked={(portalBlocks[exam.id] || []).includes(opt.value)}
                                    onSelect={(e) => e.preventDefault()}
                                    onCheckedChange={() => togglePortalBlock(exam, opt.value)}
                                    className="text-xs font-bold uppercase"
                                  >
                                    {opt.label}
                                  </DropdownMenuCheckboxItem>
                                ))}
                                <DropdownMenuSeparator />
                                <p className="px-2 py-1.5 text-[10px] leading-snug text-muted-foreground">
                                  Os portais marcados verão apenas o aviso de exame indisponível.
                                </p>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {apoioDe(exam) && (
                          <ApoioExamBlock
                            e={apoioDe(exam)!}
                            companyId={resolveCompanyId(user?.companyId) || ''}
                            executor={apoioExecutor[exam.id] || ''}
                            metodo={apoioMetodo[exam.id] ?? metodoCadastro(exam)}
                            onMetodo={(v: string) => setApoioMetodo(m => ({ ...m, [exam.id]: v }))}
                            onExecutor={(v) => setApoioExecutor(prev => ({ ...prev, [exam.id]: v }))}
                            nomeParam={(pid) => (paramsByExam[exam.id] || []).find((p: any) => String(p.id) === String(pid))?.name || pid}
                            onChanged={recarregarApoio}
                          />
                        )}

                        {/* Parâmetros do Exame */}
                        <div className={cn(
                          "grid gap-x-8 gap-y-4 pt-2",
                          viewMode === 'grid'
                            ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                            : "grid-cols-1 gap-y-2"
                        )}>
                          {getParams(exam).map((param: any) => {
                            const value = getParamValue(exam, param);
                            const simpleRef = apoioRefs[`${exam.id}_${param.id}`] || resolveReference(param, value);
                            const reference = apoioRefs[`${exam.id}_${param.id}`] ? simpleRef : displayReference(param, simpleRef);
                            const fullRef = reference !== simpleRef;
                            const status = getResultStatus(value, apoioRefs[`${exam.id}_${param.id}`] ? simpleRef : flagReference(param, simpleRef));
                            const paramKey = `${exam.id}_${param.id}`;
                            const calculatedField = !!param.isCalculated && !differentialPercent(param);
                            const calculatedLocked = calculatedField && !manualCalc[paramKey];
                            
                            return (
                              <div key={param.id} className={cn(
                                "rounded-lg transition-colors duration-300",
                                viewMode === 'grid'
                                  ? "space-y-1.5 p-3"
                                  : "flex items-center gap-4 px-3 py-1.5",
                                status.bgColor
                              )}>
                                <div className={cn(
                                  "flex justify-between items-center",
                                  viewMode === 'list' && "w-[240px] shrink-0"
                                )}>
                                  <label className="text-[10px] font-black uppercase text-slate-600 ml-1 flex items-center gap-1">
                                    {param.name}
                                    {param.isCalculated && (
                                      <span className="px-1 py-[1px] rounded bg-primary/10 text-primary text-[8px] font-black">CALC</span>
                                    )}
                                  </label>
                                  <span className="text-[9px] font-bold text-slate-400 uppercase italic flex items-center gap-1">
                                    {instrumentAt[`${exam.id}_${param.id}`] && (
                                      <span
                                        className="not-italic normal-case text-sky-600"
                                        title={instrumentPrevious[`${exam.id}_${param.id}`]
                                          ? `Valor anterior: ${instrumentPrevious[`${exam.id}_${param.id}`].value} (substituído em ${format(new Date(instrumentPrevious[`${exam.id}_${param.id}`].at), 'dd/MM/yyyy HH:mm')})`
                                          : 'Valor recebido do aparelho'}
                                      >
                                        · aparelho {format(new Date(instrumentAt[`${exam.id}_${param.id}`]), 'HH:mm')}
                                      </span>
                                    )}
                                    {param.unit}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 flex-1">

                                  <div className="relative flex-1 group">
                                    {param.type === 'selection' && (param.options?.length ?? 0) > 0 ? (
                                    <SelectionResultField
                                      id={`result-${paramKey}`}
                                      value={value || ''}
                                      options={param.options}
                                      editable={!!param.editable}
                                      multiple={!!param.multiple}
                                      disabled={!isExamEditable(exam.id)}
                                      onChange={(val) => { userEditedKeys.current.add(paramKey); setResults(prev => ({ ...prev, [paramKey]: val })); }}
                                    />
                                    ) : (
                                    <Input 
                                      id={`result-${paramKey}`}
                                      className={cn(
                                        "h-10 text-sm font-bold bg-white border-slate-200 focus:border-primary transition-all pr-12",
                                        status.label === 'Baixo' && "border-amber-400 focus:border-amber-500",
                                        status.label === 'Alto' && "border-rose-400 focus:border-rose-500",
                                        status.label === 'Normal' && "border-emerald-400 focus:border-emerald-500",
                                        (!isExamEditable(exam.id) || calculatedLocked) && "bg-slate-100 border-slate-200 cursor-not-allowed text-slate-500"
                                      )}
                                      placeholder={calculatedLocked ? 'Calculado' : 'Resultado'}
                                      value={value}
                                      readOnly={calculatedLocked}
                                      disabled={!isExamEditable(exam.id)}
                                      onChange={(e) => {
                                        if (calculatedLocked) return;
                                        if (calculatedField) setManualCalc(prev => ({ ...prev, [paramKey]: true }));
                                        userEditedKeys.current.add(paramKey);
                                        setResults(prev => ({ ...prev, [paramKey]: e.target.value }));
                                      }}
                                    />
                                    )}

                                    {param.type !== 'selection' && status.label && (
                                      <div className={cn(
                                        "absolute right-2 top-2.5 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter",
                                        status.label === 'Baixo' ? "bg-amber-100 text-amber-700" :
                                        status.label === 'Alto' ? "bg-rose-100 text-rose-700" :
                                        "bg-emerald-100 text-emerald-700"
                                      )}>
                                        {status.label}
                                      </div>
                                    )}
                                  </div>
                                  {isExamEditable(exam.id) && calculatedLocked && (
                                    <button
                                      type="button"
                                      title="Editar ou apagar o resultado calculado"
                                      aria-label={`Editar cálculo ${param.name}`}
                                      onClick={() => enableManualCalc(exam, param, value)}
                                      className="h-8 w-8 shrink-0 rounded-md border border-amber-300 bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-100 transition-colors"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  {isExamEditable(exam.id) && calculatedField && manualCalc[paramKey] && (
                                    <button
                                      type="button"
                                      title="Voltar ao cálculo automático"
                                      aria-label={`Recalcular ${param.name}`}
                                      onClick={() => restoreAutomaticCalc(exam, param)}
                                      className="h-8 w-8 shrink-0 rounded-md border border-primary/30 bg-primary/5 text-primary flex items-center justify-center hover:bg-primary/10 transition-colors"
                                    >
                                      <RefreshCw className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  {showCorrectionPencil(exam.id) && (
                                    <button
                                      type="button"
                                      title="Corrigir resultado"
                                      aria-label="Corrigir resultado"
                                      onClick={() => {
                                        if (calculatedField) enableManualCalc(exam, param, value, true);
                                        else setCorrectionUnlocked(prev => ({ ...prev, [exam.id]: true }));
                                      }}
                                      className="h-8 w-8 shrink-0 rounded-md border border-amber-300 bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-100 transition-colors"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  <div className={cn("bg-slate-200/50 rounded px-2 py-1 flex flex-col justify-center", fullRef ? "max-w-[460px] min-w-[220px]" : "w-32")}>
                                    <span className="text-[8px] font-black text-slate-400 uppercase leading-tight">Referência</span>
                                    <span className={cn("text-[10px] font-bold text-slate-600 break-words", fullRef ? "font-mono whitespace-pre-wrap max-h-48 overflow-y-auto" : "whitespace-pre-line")}>{reference || '—'}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Campo Nota */}
                        {ressalvasTriagem[exam.id] && <div className="space-y-1 border-l-2 border-border pl-3 text-sm">
                          <Badge variant="outline">Aceito com ressalva</Badge>
                          <p>{ressalvasTriagem[exam.id].texto}</p>
                          <p className="text-xs text-muted-foreground">{ressalvasTriagem[exam.id].nome}</p>
                        </div>}
                        <div className="pt-2">
                          <div className="relative">
                            <Input 
                              className={cn(
                                "h-9 text-xs bg-white border-slate-200 focus:border-primary text-slate-700 placeholder:italic",
                                !isExamEditable(exam.id) && "bg-slate-100 cursor-not-allowed"
                              )}
                              placeholder="Nota / Observações técnicas..."
                              value={notes[exam.id] || ''}
                              disabled={!isExamEditable(exam.id)}
                              onChange={(e) => setNotes(prev => ({ ...prev, [exam.id]: e.target.value }))}
                            />
                          </div>
                        </div>

                        {/* Campos de Reteste/Recoleta contextuais */}
                        {(examActions[exam.id]?.type === 'reteste' || examActions[exam.id]?.type === 'recoleta') && (
                          <div className={cn(
                            "p-3 rounded-lg border animate-in slide-in-from-top-2 duration-200",
                            examActions[exam.id].type === 'reteste' ? "bg-amber-50 border-amber-200" : "bg-orange-50 border-orange-200"
                          )}>
                            <div className="flex items-center gap-2 mb-2">
                              <AlertCircle className={cn(
                                "h-4 w-4",
                                examActions[exam.id].type === 'reteste' ? "text-amber-600" : "text-orange-600"
                              )} />
                              <span className="text-[10px] font-black uppercase text-slate-700">
                                Motivo do {examActions[exam.id].type === 'reteste' ? 'Reteste' : 'Recoleta'} (Obrigatório para Valores Críticos)
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <Select 
                                value={examActions[exam.id].reason || ""}
                                onValueChange={(val) => {
                                  if (examActions[exam.id].type === 'reteste') {
                                    handleRetestUpdate(exam.id, val, examActions[exam.id].details || "");
                                  } else {
                                    handleRecoletaUpdate(exam.id, val, examActions[exam.id].details || "");
                                  }
                                }}
                              >
                                <SelectTrigger className="h-9 text-xs bg-white border-slate-200">
                                  <SelectValue placeholder="Selecione um motivo..." />
                                </SelectTrigger>
                                <SelectContent className="z-[120]">
                                  {examActions[exam.id].type === 'reteste' ? (
                                    <>
                                      <SelectItem value="Valor crítico / pânico">Valor crítico / pânico</SelectItem>
                                      <SelectItem value="Discrepância clínica">Discrepância clínica</SelectItem>
                                      <SelectItem value="Resultado inconsistente com histórico">Resultado inconsistente com histórico</SelectItem>
                                      <SelectItem value="Falha técnica do equipamento">Falha técnica do equipamento</SelectItem>
                                      <SelectItem value="Suspeita de interferência">Suspeita de interferência</SelectItem>
                                      <SelectItem value="Outro">Outro</SelectItem>
                                    </>
                                  ) : (
                                    <>
                                      <SelectItem value="Amostra hemolisada">Amostra hemolisada</SelectItem>
                                      <SelectItem value="Amostra lipêmica">Amostra lipêmica</SelectItem>
                                      <SelectItem value="Amostra ictérica">Amostra ictérica</SelectItem>
                                      <SelectItem value="Coágulo na amostra">Coágulo na amostra</SelectItem>
                                      <SelectItem value="Volume insuficiente">Volume insuficiente</SelectItem>
                                      <SelectItem value="Tubo inadequado">Tubo inadequado</SelectItem>
                                      <SelectItem value="Identificação incorreta">Identificação incorreta</SelectItem>
                                      <SelectItem value="Outro">Outro</SelectItem>
                                    </>
                                  )}
                                </SelectContent>
                              </Select>

                              <Input 
                                className="h-9 text-xs bg-white border-slate-200"
                                placeholder="Detalhes adicionais (opcional)..."
                                value={examActions[exam.id].details || ""}
                                onChange={(e) => {
                                  if (examActions[exam.id].type === 'reteste') {
                                    handleRetestUpdate(exam.id, examActions[exam.id].reason || "", e.target.value);
                                  } else {
                                    handleRecoletaUpdate(exam.id, examActions[exam.id].reason || "", e.target.value);
                                  }
                                }}
                              />
                            </div>

                            {/* Botão aplicar recoleta — só persistido após confirmação */}
                            {examActions[exam.id].type === 'recoleta' && (
                              <div className="flex justify-end mt-3">
                                {examActions[exam.id].applied ? (
                                  <Badge className="bg-orange-100 text-orange-700 border border-orange-300 text-[10px] font-black uppercase px-3 py-1.5 gap-1.5">
                                    <Check className="h-3 w-3" /> Recoleta aplicada — amostra Pendente
                                  </Badge>
                                ) : (
                                  <Button
                                    size="sm"
                                    className="h-8 px-4 text-[10px] font-black uppercase tracking-wider bg-orange-600 hover:bg-orange-700 text-white gap-1.5"
                                    disabled={!examActions[exam.id].reason}
                                    onClick={() => handleApplyRecoleta(exam.id)}
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" /> Aplicar Recoleta
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Resultados Anteriores (reais) */}
                        {(() => {
                          const prevList = prevResults[`${patient.patientId}|${String(exam.code || exam.name || '').toUpperCase()}`] || [];
                          if (prevList.length === 0) return null;
                          return (
                            <div className="mt-4 pt-4 border-t border-slate-200/60">
                              <div className="flex items-center gap-2 mb-3">
                                <History className="h-3.5 w-3.5 text-primary" />
                                <h5 className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                                  {exam.code} - Resultados Anteriores:
                                </h5>
                              </div>
                              {(
                                <ScrollArea className="w-full">

                                  <div className="flex gap-3 pb-2">
                                    {prevList.map((prev, i) => (
                                      <div key={i} className="shrink-0 bg-white border border-slate-200 rounded-lg p-2 min-w-[140px] shadow-sm">
                                        <div className="flex justify-between items-start mb-1">
                                          <span className="text-[9px] font-bold text-slate-400">
                                            {format(new Date(prev.date), 'dd/MM/yy HH:mm')}
                                          </span>
                                          <Badge className="h-3 text-[7px] font-black bg-slate-100 text-slate-600 border-none uppercase">
                                            {exam.code}
                                          </Badge>
                                        </div>
                                        <div className="flex items-baseline gap-1">
                                          <span className="text-sm font-black text-slate-700">{prev.value}</span>
                                          {prev.unit && <span className="text-[9px] font-bold text-slate-400">{prev.unit}</span>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </ScrollArea>
                              )}
                            </div>
                          );
                        })()}

                        {/* Divisor sutil de fim de exame */}
                        <div className="mt-4 h-[3px] w-full rounded-full bg-gradient-to-r from-primary/30 via-secondary/30 to-primary/5" aria-hidden="true" />

                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  </ScrollArea>

      {/* Barra de navegação — modo 1 paciente por vez */}
      {entryMode === 'unico' && groupedPatients.length > 0 && (
        <div className="border-t bg-muted/30 px-8 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPatient(safeIndex - 1)}
              disabled={safeIndex === 0}
              className="h-9 gap-1 font-black uppercase text-[10px]"
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </Button>
            <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground">
              Paciente {safeIndex + 1} de {groupedPatients.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPatient(safeIndex + 1)}
              disabled={safeIndex >= groupedPatients.length - 1}
              className="h-9 gap-1 font-black uppercase text-[10px]"
            >
              Próximo <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Select value={actionMode} onValueChange={(v) => setActionMode(v as any)}>
              <SelectTrigger className="h-9 w-[170px] text-[11px] font-bold uppercase">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[160]">
                <SelectItem value="ambos">Digitar e Liberar</SelectItem>
                <SelectItem value="digitar">Apenas Digitar</SelectItem>
                <SelectItem value="liberar">Apenas Liberar</SelectItem>
              </SelectContent>
            </Select>

            {(actionMode === 'ambos' || actionMode === 'digitar') && canType && (
              <Button
                onClick={() => handleConcluirPaciente(groupedPatients[safeIndex])}
                disabled={saving}
                className="h-9 px-4 font-black uppercase text-[10px] tracking-widest gap-2 bg-primary text-white hover:bg-primary/90"
              >
                <CheckCircle2 className="h-4 w-4" /> Digitar e Próximo
              </Button>
            )}

            {(actionMode === 'ambos' || actionMode === 'liberar') && canRelease && (
              <Button
                variant="outline"
                onClick={() => handleLiberarPaciente(groupedPatients[safeIndex])}
                disabled={saving}
                className="h-9 px-4 font-black uppercase text-[10px] tracking-widest gap-2 border-emerald-500/30 text-emerald-600 hover:bg-emerald-50"
              >
                <ShieldCheck className="h-4 w-4" /> Liberar e Próximo
              </Button>
            )}
          </div>
        </div>
      )}



      {/* Rodapé Fixo */}
      <footer className="h-20 border-t bg-card px-8 flex items-center justify-between shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="h-2 w-48 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-500 ease-out" 
                  style={{ width: `${(filledExamsCount / (totalExams || 1)) * 100}%` }}
                />
              </div>
              <span className="text-[10px] font-black text-primary uppercase">
                {Math.round((filledExamsCount / (totalExams || 1)) * 100)}%
              </span>
            </div>
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
              {filledExamsCount} de {totalExams} exames preenchidos
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {canType && (
          <Button 
            variant="outline" 
            onClick={() => handleSave(true)}
            disabled={saving}
            className="h-11 px-8 font-black uppercase text-[10px] tracking-widest gap-2 border-primary/20 text-primary hover:bg-primary/5"
          >
            <Save className="h-4 w-4" />
            SALVAR PARCIAL
          </Button>
          )}

          {canRelease && (
          <Button 
            variant="outline" 
            onClick={handleReleaseAllDigitized}
            disabled={saving || !Object.values(examStatuses).includes('digitized')}
            className="h-11 px-6 font-black uppercase text-[10px] tracking-widest gap-2 border-emerald-500/30 text-emerald-600 hover:bg-emerald-50 shadow-sm"
          >
            <ShieldCheck className="h-4 w-4" />
            Liberar Digitados
          </Button>
          )}

          {(canType || canCorrect) && (
          <Button 
            onClick={() => handleSave(false)}
            disabled={isConcluirDisabled}
            className="h-11 px-8 font-black uppercase text-[10px] tracking-widest gap-2 bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20"
          >
            <CheckCircle2 className="h-4 w-4" />
            Concluir Digitação
          </Button>
          )}
        </div>
      </footer>

      {/* Modal de Cancelamento */}
      {apoioCancelDialog}
      <DesliberarExameDialog
        open={!!desliberar}
        onOpenChange={(o) => { if (!o) setDesliberar(null); }}
        resultId={desliberar ? resultIdByExam[desliberar.examId] : null}
        examName={desliberar ? filteredExams.find(e => e.id === desliberar.examId)?.name : null}
        motivoInicial={MOTIVO_DESLIBERAR_RETESTE}
        onDesliberado={async () => {
          const d = desliberar;
          if (d) await handleDesliberado(d.examId, d.reteste);
        }}
      />
      <AvisoRetesteLiberadoDialog
        open={!!avisoReteste}
        onOpenChange={(o) => { if (!o) setAvisoReteste(null); }}
        // Exame de apoio tem fluxo próprio de liberação/retificação: não desliberar por aqui
        podeDesliberar={canRelease && !(avisoReteste && apoioPorExame[avisoReteste.examId])}
        onDesliberarAgora={() => {
          const a = avisoReteste;
          setAvisoReteste(null);
          if (a) setDesliberar({ examId: a.examId, reteste: a.tipo });
        }}
      />

      {cancelModal && (
        <Dialog open={cancelModal.isOpen} onOpenChange={(open) => { if (!open) { setCancelModal(null); setCancelReason(""); setCancelConfirmed(false); } }}>
          <DialogContent className="sm:max-w-[450px] p-0 overflow-hidden border-none shadow-2xl z-[150]">
            <DialogHeader className="p-6 bg-white flex flex-row items-center gap-3 border-b">
              <div className="h-10 w-10 rounded-full bg-rose-50 flex items-center justify-center">
                <Ban className="h-5 w-5 text-rose-600" />
              </div>
              <DialogTitle className="text-xl font-black uppercase tracking-tight text-slate-800">
                Cancelar exame
              </DialogTitle>
            </DialogHeader>

            <div className="p-6 space-y-4">
              <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-4 space-y-1">
                <p className="text-sm font-black text-slate-800">{cancelModal.exam?.name}</p>
                <p className="text-[10px] font-bold text-emerald-600 uppercase">
                  Status atual: {examStatuses[cancelModal.exam?.id] === 'digitized' ? 'Digitado' : 'Em análise'}
                </p>
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-lg p-4 flex gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-black text-amber-900 uppercase">O exame ficará cancelado no histórico do atendimento.</p>
                  <p className="text-[10px] leading-relaxed text-amber-800/80 font-medium">
                    A coleta e os resultados já registrados serão preservados por rastreabilidade — o exame apenas some das filas de coleta, análise, validação e do laudo ativo.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-1">
                  Motivo do cancelamento <span className="text-rose-500">*</span>
                </Label>
                <Textarea 
                  placeholder="Ex.: solicitação equivocada, paciente desistiu, material insuficiente..."
                  className="min-h-[100px] text-xs resize-none bg-slate-50 border-slate-200 focus:border-rose-500 transition-colors"
                  id="cancel-reason"
                  maxLength={500}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
                <p className="text-[9px] text-slate-400 font-bold uppercase text-right">Mínimo 10 caracteres · {cancelReason.length}/500</p>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Checkbox id="confirm-cancel" checked={cancelConfirmed} onCheckedChange={(v) => setCancelConfirmed(v === true)} className="border-slate-300 data-[state=checked]:bg-rose-500 data-[state=checked]:border-rose-500" />
                <label
                  htmlFor="confirm-cancel"
                  className="text-[10px] font-bold text-slate-600 uppercase cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Confirmo que revi as consequências e desejo cancelar este exame.
                </label>
              </div>
            </div>

            <DialogFooter className="p-6 bg-slate-50 flex items-center justify-end gap-3 sm:justify-end">
              <Button 
                variant="outline" 
                onClick={() => { setCancelModal(null); setCancelReason(""); setCancelConfirmed(false); }}
                className="font-black uppercase text-[10px] tracking-widest px-6"
              >
                Voltar
              </Button>
              <Button 
                variant="destructive"
                onClick={() => {
                  const reason = cancelReason.trim();
                  if (reason.length < 10) {
                    toast.error("Por favor, informe um motivo válido (mín. 10 caracteres).");
                    return;
                  }
                  if (!cancelConfirmed) {
                    toast.error("Por favor, confirme a operação.");
                    return;
                  }
                  handleCancelConfirm(cancelModal.exam?.id, reason);
                  setCancelReason("");
                  setCancelConfirmed(false);
                }}
                className="font-black uppercase text-[10px] tracking-widest px-6 bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-200"
              >
                Cancelar exame
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Visualização do Laudo */}
      {laudoLoading && (
        <div className="fixed inset-0 z-[190] flex items-center justify-center bg-background/75 backdrop-blur-sm" role="status" aria-live="polite">
          <div className="w-[min(420px,calc(100vw-2rem))] rounded-lg border bg-card p-5 shadow-xl">
            <div className="mb-3 flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-sm font-bold">Carregando laudo...</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-2/3 animate-pulse rounded-full gradient-bg" />
            </div>
          </div>
        </div>
      )}
      {laudoOrder && (
        <PDFPreviewModal
          isOpen={laudoOpen}
          onClose={() => setLaudoOpen(false)}
          order={laudoOrder}
          onDownload={() => window.print()}
          onPrint={() => window.print()}
          viewOnly
        />
      )}

    </div>

  );
}
