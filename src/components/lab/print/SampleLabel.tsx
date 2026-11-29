import React, { useMemo } from 'react';
import Barcode from 'react-barcode';
import { buildSampleCode, generateSampleHash } from '@/utils/orderHash';
import {
  LabelConfig,
  LabelFieldKey,
  MM_TO_PX,
  PT_TO_PX,
  defaultLabelConfig,
} from '@/types/label-config.types';

interface LabelProps {
  orderNumber: string;
  patientName: string;
  birthDate: string;
  material: string;
  tube: string;
  workbench: string;
  /** @deprecated hash do pedido — mantido por compatibilidade, não é mais impresso */
  hash?: string;
  printDate: string;
  isUrgent?: boolean;
  labelIndex: number;
  originSigla?: string;
  /** Código completo da amostra (ex.: 16-00-1-1). Se ausente, é montado a partir do pedido. */
  sampleCode?: string;
  /** Alíquota: código canônico do filho, sem gerar um segundo hash. */
  barcodeCode?: string;
  aliquotaMaeCode?: string;
  /** ID sequencial da empresa (último bloco do código) */
  companySequenceId?: number | null;
  /** Referências (códigos/siglas) dos exames contidos nesta amostra */
  examRefs?: string[];
  /** Configuração de tipografia/dimensões da etiqueta */
  config?: LabelConfig;
  /** Etiqueta extra sem o nome do paciente */
  hidePatient?: boolean;
}

export const SampleLabel = ({
  orderNumber,
  patientName,
  birthDate,
  material,
  tube,
  workbench,
  printDate,
  isUrgent,
  labelIndex,
  sampleCode,
  barcodeCode,
  aliquotaMaeCode,
  companySequenceId,
  examRefs = [],
  labName,
  config = defaultLabelConfig,
  hidePatient,
}: LabelProps & { labName?: string }) => {
  const sampleId = useMemo(() => {
    if (sampleCode) return sampleCode;
    if (!orderNumber || typeof labelIndex !== 'number') return 'INVALID-ID';
    return buildSampleCode(orderNumber, labelIndex, companySequenceId);
  }, [sampleCode, orderNumber, labelIndex, companySequenceId]);

  const sampleHash = useMemo(() => barcodeCode || generateSampleHash(sampleId), [sampleId, barcodeCode]);

  const refsText = useMemo(() => {
    const list = (examRefs || []).map(r => String(r || '').trim().toUpperCase()).filter(Boolean);
    if (!list.length) return '';
    const text = Array.from(new Set(list)).join(' ');
    return text.length > 90 ? `${text.slice(0, 87)}...` : text;
  }, [examRefs]);

  const f = (key: LabelFieldKey): React.CSSProperties => {
    const style = config.fields[key] ?? defaultLabelConfig.fields[key];
    const px = style.size * PT_TO_PX;
    return {
      fontSize: `${px.toFixed(2)}px`,
      // Cabeçalho usa entrelinha justa para não deixar espaço em branco acima do código.
      lineHeight: `${(px * 1.05).toFixed(2)}px`,
      fontWeight: style.bold ? 700 : 400,
    };
  };

  const barcodeHeightPx = Math.round(config.barcodeHeightMm * MM_TO_PX);

  return (
    <div
      className="box-border bg-white border border-slate-200 flex flex-col text-black font-mono overflow-hidden"
      style={{
        width: `${config.widthMm}mm`,
        height: `${config.heightMm}mm`,
        padding: `${config.marginMm}mm`,
      }}
    >
      {/* Cabeçalho: urgência / bancada / data — altura natural, sem folga */}
      <div
        className="flex shrink-0 items-center gap-1 uppercase whitespace-nowrap overflow-hidden leading-none"
        data-label-header
      >
        {isUrgent && <span className="bg-black text-white px-1" style={f('sector')}>URG</span>}
        <span className="flex-1 whitespace-nowrap" style={f('sector')}>{workbench || 'GERAL'}</span>
        <span className="whitespace-nowrap" style={f('dateTime')}>{printDate || '---'}</span>
      </div>

      {/* Código de barras — colado no cabeçalho, sem margem extra */}
      <div
        className="label-barcode flex w-full shrink-0 items-stretch justify-center overflow-hidden [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:max-w-full"
        style={{
          height: `${barcodeHeightPx}px`,
          // Garante que o preto saia cheio em qualquer driver/navegador
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact',
        }}
        data-label-barcode
      >
        {/* SVG vetorial: barras nítidas na impressão e sem serrilhado ao rasterizar */}
        <Barcode
          value={sampleHash || sampleId || 'ERROR'}
          renderer="svg"
          format="CODE128"
          width={2}
          height={barcodeHeightPx}
          displayValue={false}
          margin={0}
          background="#ffffff"
          lineColor="#000000"
        />
      </div>

      {/* Código da amostra + hash exclusivo do tubo (interfaceamento) */}
      <div className="flex shrink-0 items-center justify-between gap-1 whitespace-nowrap">
        <span style={f('sampleCode')}>{sampleId}</span>
        {sampleHash && <span className="tracking-tight" style={f('sampleHash')}>{sampleHash}</span>}
      </div>

      {/* Dados do paciente */}
      {!hidePatient && <div className={aliquotaMaeCode ? 'shrink-0 whitespace-normal break-words uppercase' : 'shrink-0 whitespace-nowrap uppercase'} style={f('patientName')}>
        {patientName || 'PACIENTE NÃO INFORMADO'}
        {!aliquotaMaeCode && <span className="ml-1 normal-case" style={f('birthDate')}>— DN: {birthDate || '--/--/----'}</span>}
      </div>}
      <div className="shrink-0 whitespace-nowrap uppercase" style={f('material')}>
        {material || '---'}{tube ? ` (${String(tube).toUpperCase()})` : ''}
      </div>

      {/* Referências dos exames */}
      <div className="shrink-0 uppercase whitespace-nowrap" style={f('examRefs')}>
        {refsText || '—'}
      </div>
      {aliquotaMaeCode && <div className="shrink-0 uppercase" style={f('examRefs')}>ALÍQUOTA de {aliquotaMaeCode}</div>}

      {/* Rodapé: Nome do Laboratório (Esquerda) e Software (Direita) */}
      <div className="flex flex-1 shrink-0 items-end justify-between gap-1">
        <span className="text-slate-600 uppercase whitespace-nowrap max-w-[70%]" style={f('labName')}>
          {labName}
        </span>
        <span className="text-slate-500 tracking-tighter opacity-80 whitespace-nowrap" style={f('brand')}>
          AXIS INOVA
        </span>
      </div>
    </div>
  );
};
