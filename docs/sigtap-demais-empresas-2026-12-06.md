# SIGTAP — demais empresas

Conferência realizada em 06/12/2026 usando os códigos confirmados do catálogo da LabSaúde (UniSUS, competência 11/2026).

**743 exames conferidos em 10 empresas: 560 atualizados, 61 códigos iguais preservados e 122 pendentes sem alterações.**

Correspondência por nome normalizado e tipo, com nove sinônimos específicos revisados. Não foi usada a sigla isoladamente: Bilirrubina Direta (BILD) não recebeu o código do painel Bilirrubina frações (BILD). T3 livre e os demais casos pendentes da origem não foram propagados.

Somente `exams.sigtap_code` mudou. A releitura dos 743 códigos corresponde à revisão, e os demais campos mantêm o mesmo resumo de integridade (incluindo TUSS, nomes, códigos internos, parâmetros e configurações). O catálogo completo da LabSaúde mantém o mesmo resumo de integridade. Não foram criadas sessões nem alterados atendimentos, pacientes, resultados ou laudos históricos.

Códigos gerais de sífilis, HIV e hepatites não substituem códigos específicos para gestantes e parceiros de gestantes. Esta cópia cadastral não certifica regras de faturamento, habilitações ou enquadramento por paciente.

## Totais por empresa

| Empresa | Conferidos | Atualizados | Já iguais | Pendentes |
| --- | ---: | ---: | ---: | ---: |
| Laboratorio do centro de saúde de Serrinha | 68 | 55 | 0 | 13 |
| HOSPITAL MUNICIPAL DE TOUROS | 62 | 51 | 1 | 10 |
| Ipanguaçu | 65 | 54 | 0 | 11 |
| LABORATORIO DE PASSA E FICA | 68 | 55 | 2 | 11 |
| Laboratório do centro de saúde de  Tibau do Sul | 68 | 56 | 3 | 9 |
| PREFEITURA MUNICIPAL DE IELMO MARINHO | 73 | 59 | 2 | 12 |
| PREFEITURA MUNICIPAL DE SÃO JOSE DO SERIDO | 72 | 58 | 2 | 12 |
| Sociedade Beneficente São Camilo | 68 | 57 | 0 | 11 |
| Unidade Mista de Saúde - ACF | 63 | 52 | 0 | 11 |
| teste | 136 | 63 | 51 | 22 |

## Pendências agrupadas

| Exame | Quantidade | Motivo |
| --- | ---: | --- |
| Albumina | 10 | Sem procedimento específico de albumina sérica no índice consultado; não substituir por proteínas totais e frações. |
| Beta-HCG Qualitativo | 10 | Resultado qualitativo em soro; confirmar enquadramento antes de usar o procedimento de dosagem de hCG. |
| Bilirrubina Direta | 5 | Nome diferente da origem: Bilirrubina Direta não equivale ao painel de bilirrubina total e frações. |
| Bilirrubina Indireta | 4 | Nome indica indireta, mas os campos incluem total, direta e indireta; nome e composição divergentes, preservados. |
| Bilirrubina Total | 9 | Procedimento disponível é bilirrubina total e frações; cadastro contém apenas resultado total. Confirmar composição. |
| COAGULOGRAMA | 1 | Painel sem composição definida; não há correspondência única para coagulograma. |
| Colesterol e Frações | 10 | Painel reúne HDL, total, triglicerídeos, LDL e VLDL; códigos individuais, não há código único confirmado. |
| Eletrólitos | 10 | Painel reúne sódio, potássio, cálcio, cloro e pH; não há código único confirmado. |
| Grupo Sanguíneo e Fator Rh | 10 | Grupo ABO e fator Rh são procedimentos distintos (0202120023 e 0202120082). Campo aceita um código. |
| IGG de 2019-nCoV (CLIA) | 1 | Sorologia IgG CLIA para COVID; não equivale ao teste rápido de detecção de SARS-CoV-2. |
| IgM de 2019-nCoV (CLIA) | 1 | Sorologia IgM CLIA para COVID; não equivale ao teste rápido de detecção de SARS-CoV-2. |
| PH URINARIO APOS 12 HORAS DE JEJUM | 1 | pH isolado após jejum sem procedimento específico confirmado; não substituir pelo sumário de urina. |
| PSA Livre | 10 | Índice possui PSA genérico, sem distinguir a fração livre; confirmar enquadramento. |
| PSA TOTAL TESTE RAPIDO | 1 | Teste rápido de PSA; procedimento de dosagem não confirma esse método. |
| Proteínas Totais na Urina (amostra isolada) | 3 | Amostra isolada não equivale ao procedimento de proteínas na urina de 24 horas. |
| Proteínas Totais no Líquor | 3 | Não confirmado procedimento específico para proteínas totais no líquor; não usar o de líquido sinovial/derrames. |
| Raio X | 1 | Falta região anatômica e incidências para escolher o procedimento. |
| T3 - LIVRE | 1 | Código existente 0202060390 corresponde a T3, sem especificação livre; preservado, requer validação técnica. |
| TESTE DE TOLERANCIA A LACTOSE | 1 | Não confirmado procedimento específico para teste de tolerância à lactose; não usar pesquisa de lactose urinária. |
| TESTE IMUNO – RÁPIDO PARA CHIKUNGUNYA IgM E IgG | 1 | Cadastro IgM e IgG; código encontrado 0214010139 é somente teste rápido IgM. |
| TESTE IMUNOCROMATOGRÁFICO PARA COVID 19 - IGG E IGM | 1 | Teste rápido de anticorpos IgG/IgM não equivale ao procedimento de detecção de SARS-CoV-2. |
| Tempo de Sangramento (TS) | 8 | Confirmar método Duke (0202020096) ou Ivy (0202020100). |
| Troponina I (cTnI) Qualitativa | 10 | Resultado qualitativo; confirmar enquadramento no procedimento genérico de dosagem. |
| Urocultura com Antibiograma | 10 | Combina cultura bacteriana e antibiograma (0202080080 e 0202080013); não representar ambos por um único código. |

## Rastreabilidade

O arquivo estruturado `sigtap-demais-empresas-2026-12-06.json` contém todos os 743 exames, identificadores de destino e origem, nomes, códigos anteriores e após a conferência, situação e motivo. Para eventual reversão, usar o valor anterior somente quando o código atual ainda for igual ao aplicado nesta operação; não executar reversão cega.
