import { describe, expect, it } from 'vitest'
import DOMPurify from 'dompurify'
import { lerLayoutLaudo, gravarLayoutLaudo, limparLayoutLaudo } from './laudoDesigner'

describe('configuração visual do laudo', () => {
  it('preserva textos e fonte na sanitização e releitura sem duplicar metadados', () => {
    const layout = { title: 'Sumário de Urina', methodology: 'Fita + microscopia', fontFamily: 'Georgia', fontSize: 12, fields: { '7': { label: 'pH urinário', section: 'Exame químico' } } }
    const html = DOMPurify.sanitize(gravarLayoutLaudo('<p>Cabeçalho original</p>', layout))
    expect(lerLayoutLaudo(html)).toEqual(layout)
    expect(limparLayoutLaudo(gravarLayoutLaudo(html, layout))).toBe('<p>Cabeçalho original</p>')
  })
  it('ignora fontes e tamanhos inválidos e metadados quebrados', () => {
    const html = gravarLayoutLaudo('', { fontFamily: 'Arial; color:red', fontSize: 999, title: 'EAS' })
    expect(lerLayoutLaudo(html)).toEqual({ title: 'EAS' })
    expect(lerLayoutLaudo('<span data-laudo-layout="%invalid"></span>')).toEqual({})
  })
  it('laudos sem personalização permanecem sem ajustes', () => {
    expect(lerLayoutLaudo('<p>Texto anterior</p>')).toEqual({})
    expect(limparLayoutLaudo('<p>Texto anterior</p>')).toBe('<p>Texto anterior</p>')
  })
})