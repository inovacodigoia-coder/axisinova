# Tarefas

## API de Parceiros — Etapa 5

- [ ] Levantar contagens de protocolo, nascimento e exames repetidos, sem alterar pedidos
- [ ] Exigir protocolo e nascimento conforme as chaves; detalhar reenvios e recusar exames repetidos
- [ ] Centralizar URL base, códigos, limites e exemplos do guia PDF e da documentação
- [ ] Criar configuração de URL base editável somente pelo Super Admin
- [ ] Cobrir regras e consistência documental com testes automatizados
- [ ] Validar com parceiro fictício arquivado ao final e registrar plano de reversão

## Portais Externos — busca de pacientes

- [x] Diagnosticar pacientes ausentes e corrigir busca por nome sem acentos, independentemente da data
- [x] Filtrar o período no servidor, com datas inicial/final e máximo de 30 dias
- [x] Testar filtros, histórico e preservação dos acessos autorizados (35 testes; calendários e limite conferidos no portal real)
- [x] Com autorização posterior, corrigir somente o vínculo do acesso HOSPITAL da Ielmo para a origem atual, sem alterar atendimentos, pacientes, senha ou laudos.
- [x] Revisar todas as empresas: nenhum outro acesso local/parceiro com origem ausente ou inválida encontrado.
- [ ] Conferir busca final no portal HOSPITAL com senha válida: credencial anterior recusada; vínculo e correspondência do pedido 27-07 verificados no banco.

## Hemograma de 3 partes

- [x] Bastonetes (%) = 0 nos novos resultados e nos hemogramas ainda não liberados, só na Ielmo; valor manual 1 preservado
- [x] Tipo do aparelho decide as regras: 3 partes estima sem limites e com bastonetes 0; 5 partes não estima; somente Ielmo liberada

## Triagem Lab — T05/T06

- [x] T05 Painel ao vivo, só labsaude
- [x] T06 Relatórios (aba na Triagem + Dashboard Laboratorial), só labsaude
- [ ] Painel bloco Retidos e relatórios 11–12: aguardam T07A
- [ ] Conferência visual com login real na labsaude
