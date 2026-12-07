# Multi-Farmácia — Etapa 4: BI da Farmácia

Tela: Farmácia → BI da Farmácia (`/app/farmacia/bi`). Aparece só com a função "Ver BI da Farmácia"; exportar CSV/Excel exige "Exportar BI da Farmácia". As duas continuam desligadas em todas as empresas.

## Fonte e classificação (almox_movimentos, `farmacia__bi_classe`)
Entradas: Entrada do Almoxarifado (origem almoxarifado) · Transferência recebida · Ajuste positivo · Outra entrada (legado com destino numa farmácia).
Saídas: Transferência enviada · Dispensação (prescrição) · Dispensação (balcão) · Ajuste negativo (inclui estorno) · Outra saída.

## Escopo (banco, `farmacia__bi_escopo`)
Farmácia ativa Central: todas as farmácias da empresa ou uma escolhida. Farmácia ativa Unidade: só ela; pedir outra é recusado.

## Cálculos
- Consumo do período = dispensações + transferências enviadas; média diária = consumo ÷ dias do período; cobertura = saldo atual ÷ média ("sem consumo" quando 0).
- Conciliação: final = saldo atual − movimento líquido após o período; inicial = final − (entradas − saídas). "Confere" compara com saldo antes/depois gravados no 1º/último movimento.
- Solicitações: % atendido = quantidade aprovada ÷ solicitada (aprovadas, parciais e recusadas); tempo médio = decisão − criação.
- Período máximo 367 dias; tabela paginada (50), exportação em blocos de 5.000.

Teste: `src/lib/farmaciaBiSql.test.ts` (7 casos, inclui 20 mil movimentações).
