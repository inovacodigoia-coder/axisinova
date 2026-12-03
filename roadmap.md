# Tarefas

## Portais Externos — busca de pacientes

- [x] Diagnosticar pacientes ausentes e corrigir busca por nome sem acentos, independentemente da data
- [x] Filtrar o período no servidor, com datas inicial/final e máximo de 30 dias
- [x] Testar filtros, histórico e preservação dos acessos autorizados (35 testes; calendários e limite conferidos no portal real)
- Vínculo do portal HOSPITAL da Ielmo preservado: usuário não autorizou alteração da origem.
- [ ] Nova verificação do paciente Joelson (27-07): origem do atendimento correta; acesso HOSPITAL ainda aponta para origem inexistente. Correção do vínculo do acesso aguarda autorização específica; teste final no portal depende de senha válida (acesso anterior recusado).

## Hemograma de 3 partes

- [x] Bastonetes (%) = 0 nos novos resultados e nos hemogramas ainda não liberados, só na Ielmo; valor manual 1 preservado
- [x] Tipo do aparelho decide as regras: 3 partes estima sem limites e com bastonetes 0; 5 partes não estima; somente Ielmo liberada

## Triagem Lab — T05/T06

- [x] T05 Painel ao vivo, só labsaude
- [x] T06 Relatórios (aba na Triagem + Dashboard Laboratorial), só labsaude
- [ ] Painel bloco Retidos e relatórios 11–12: aguardam T07A
- [ ] Conferência visual com login real na labsaude
