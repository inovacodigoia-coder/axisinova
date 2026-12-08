import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResultEntryModal } from './ResultEntryModal';

const fixture = vi.hoisted(() => ({
  apoio: { porExame: {}, recarregar: vi.fn() },
  writes: [] as { table: string; payload: any }[],
  catalog: [{ id: 'eas', name: 'EAS', parameters: [
    { id: 'b', name: 'Bactérias / Outros', isMandatory: true },
    { id: 'obs', name: 'Observações', isMandatory: false },
  ] }],
}));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'fixture-user', companyId: '00000000-0000-0000-0000-000000000001' } }) }));
vi.mock('@/hooks/useResultEntryPermissions', () => ({ useResultEntryPermissions: () => ({ canType: true, canRelease: true, canCorrect: false }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: (table: string) => {
    let written = false;
    const reply = () => ({ data: written ? { id: 'fixture-result' } : table === 'exams' ? fixture.catalog : [], error: null });
    const query: any = { then: (resolve: (value: unknown) => void) => resolve(reply()) };
    for (const key of ['select', 'eq', 'in', 'order', 'range', 'single', 'maybeSingle']) query[key] = () => query;
    query.upsert = (payload: any) => { written = true; fixture.writes.push({ table, payload }); return query; };
    query.update = () => query;
    return query;
  },
} }));
vi.mock('@/components/apoio/useApoioCancelamento', () => ({ useApoioCancelamento: () => ({ cancelarNoApoio: vi.fn(), dialog: null }) }));
vi.mock('./apoio/apoioAnalise', async importOriginal => ({
  ...await importOriginal<typeof import('./apoio/apoioAnalise')>(),
  useApoioAnalise: () => fixture.apoio,
}));
vi.mock('@/components/lab/PDFPreviewModal', () => ({ default: () => null }));
vi.mock('./DesliberarExameDialog', () => ({ DesliberarExameDialog: () => null, AvisoRetesteLiberadoDialog: () => null }));
vi.mock('./InstrumentGraphicsSection', () => ({ InstrumentGraphicsSection: () => null }));

afterEach(() => { cleanup(); fixture.writes.length = 0; });

describe('conclusão do EAS com campo opcional', () => {
  it('habilita e salva a conclusão com Observações vazio, sem transformar o vazio em resultado', async () => {
    render(<ResultEntryModal isOpen onClose={vi.fn()} workbenchNames={{}} establishmentNames={{}}
      filters={{ period: 'hoje', ignorarPeriodo: true, workbenches: [], establishments: [], protocol: '' }}
      filteredExams={[{ id: 'fixture-order:eas', examId: 'eas', orderId: 'fixture-order', protocol: 'TESTE-01',
        patientName: 'Paciente fictício', name: 'EAS', status: 'pending', registeredAt: new Date().toISOString() }]} />);
    fireEvent.click(await screen.findByText('Paciente fictício'));
    await waitFor(() => expect(screen.getAllByPlaceholderText('Resultado')).toHaveLength(2));
    expect(screen.getByRole('button', { name: 'Concluir Exame' })).toBeDisabled();
    fireEvent.change(screen.getAllByPlaceholderText('Resultado')[0], { target: { value: 'Ausente' } });
    expect(screen.getAllByPlaceholderText('Resultado')[1]).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Concluir Exame' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Concluir Digitação' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Exame' }));
    await waitFor(() => expect(fixture.writes.find(w => w.table === 'lab_exam_results')?.payload.status).toBe('digitized'));
    expect(fixture.writes.find(w => w.table === 'lab_result_values')?.payload).toEqual(expect.arrayContaining([
      expect.objectContaining({ parameter_key: 'b', value: 'Ausente' }),
      expect.objectContaining({ parameter_key: 'obs', value: '' }),
    ]));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Concluir Exame' })).not.toBeInTheDocument());
    expect(screen.getAllByPlaceholderText('Resultado')[1]).toHaveValue('');
  });
});