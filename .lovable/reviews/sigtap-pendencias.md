# Conferência SIGTAP — LabSaúde

Data: 06/12/2026. Fonte: [UniSUS](https://unisus.com.br/sigtap/procedimento), dados da competência **11/2026**.

**144 exames conferidos: 68 atualizados, 51 códigos existentes compatíveis preservados e 25 pendentes de confirmação técnica.**

Somente `exams.sigtap_code` foi alterado. A releitura dos 144 códigos corresponde à revisão; o resumo de integridade dos demais campos permanece idêntico. Os 743 exames de outras empresas permanecem idênticos. Nenhuma sessão de usuário foi criada. Nenhum atendimento ou laudo histórico foi atualizado.

Os códigos gerais de sífilis, HIV e hepatites não substituem os específicos para gestantes ou parceiros de gestantes; esta revisão cadastral não certifica regras de faturamento, habilitações ou enquadramento por paciente.

## Correções de incompatibilidade

- Sumário de Urina: `40311029` (não SIGTAP) → `0202050017`.
- Teste Rápido para HIV 1 e 2: `40306866` (não SIGTAP) → `0214010058`.
- Exame a Fresco do Conteúdo Cérvico-Vaginal: `0202080110` (cultura de micobactérias) → `0211040037`.

## Pendências — preservadas sem alteração

| Código interno | Exame | Motivo |
| --- | --- | --- |
| ALB | Albumina | Sem procedimento específico de albumina sérica no índice consultado; não substituir por proteínas totais e frações. |
| — | BERA - Potencial Evocado Auditivo | Confirmar modalidade/latência: há potencial evocado auditivo genérico e de curta, média e longa latência. |
| BHCGQ | Beta-HCG Qualitativo | Resultado qualitativo em soro; confirmar enquadramento antes de usar o procedimento de dosagem de hCG. |
| BILI | Bilirrubina Indireta | Nome indica indireta, mas os campos incluem total, direta e indireta; nome e composição divergentes, preservados. |
| BILT | Bilirrubina Total | Procedimento disponível é bilirrubina total e frações; cadastro contém apenas resultado total. Confirmar composição. |
| COAG | COAGULOGRAMA | Painel sem composição definida; não há correspondência única para coagulograma. |
| COLF | Colesterol e Frações | Painel reúne HDL, total, triglicerídeos, LDL e VLDL; códigos individuais, não há código único confirmado. |
| ELET | Eletrólitos | Painel reúne sódio, potássio, cálcio, cloro e pH; não há código único confirmado. |
| — | Emissões Otoacústicas | Confirmar triagem auditiva ou estudo diagnóstico (0211070149/0211070157). |
| ABO | Grupo Sanguíneo e Fator Rh | Grupo ABO e fator Rh são procedimentos distintos (0202120023 e 0202120082). Campo aceita um código. |
| COV | IGG de 2019-nCoV (CLIA) | Sorologia IgG CLIA para COVID; não equivale ao teste rápido de detecção de SARS-CoV-2. |
| COVM | IgM de 2019-nCoV (CLIA) | Sorologia IgM CLIA para COVID; não equivale ao teste rápido de detecção de SARS-CoV-2. |
| PH | PH URINARIO APOS 12 HORAS DE JEJUM | pH isolado após jejum sem procedimento específico confirmado; não substituir pelo sumário de urina. |
| PTU | Proteínas Totais na Urina (amostra isolada) | Amostra isolada não equivale ao procedimento de proteínas na urina de 24 horas. |
| PTL | Proteínas Totais no Líquor | Não confirmado procedimento específico para proteínas totais no líquor; não usar o de líquido sinovial/derrames. |
| PSAL | PSA Livre | Índice possui PSA genérico, sem distinguir a fração livre; confirmar enquadramento. |
| PSA1 | PSA TOTAL TESTE RAPIDO | Teste rápido de PSA; procedimento de dosagem não confirma esse método. |
| — | Raio X | Falta região anatômica e incidências para escolher o procedimento. |
| T3LV | T3 - LIVRE | Código existente 0202060390 corresponde a T3, sem especificação livre; preservado, requer validação técnica. |
| TS | Tempo de Sangramento (TS) | Confirmar método Duke (0202020096) ou Ivy (0202020100). |
| TTLA | TESTE DE TOLERANCIA A LACTOSE | Não confirmado procedimento específico para teste de tolerância à lactose; não usar pesquisa de lactose urinária. |
| CHIK | TESTE IMUNO – RÁPIDO PARA CHIKUNGUNYA IgM E IgG | Cadastro IgM e IgG; código encontrado 0214010139 é somente teste rápido IgM. |
| COVI | TESTE IMUNOCROMATOGRÁFICO PARA COVID 19 - IGG E IGM | Teste rápido de anticorpos IgG/IgM não equivale ao procedimento de detecção de SARS-CoV-2. |
| TROP | Troponina I (cTnI) Qualitativa | Resultado qualitativo; confirmar enquadramento no procedimento genérico de dosagem. |
| UROC | Urocultura com Antibiograma | Combina cultura bacteriana e antibiograma (0202080080 e 0202080013); não representar ambos por um único código. |

