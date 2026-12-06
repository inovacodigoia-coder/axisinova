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

## Conferência completa

| Código interno | Exame | SIGTAP anterior | SIGTAP após conferência | Situação |
| --- | --- | --- | --- | --- |
| VITD | 25-Hidroxivitamina D | — | 0202010767 | atualizar |
| AU | Ácido Úrico | 02.02.01.012-0 | 02.02.01.012-0 | correto |
| ALB | Albumina | — | — | pendente |
| AMI | Amilase | — | 0202010180 | atualizar |
| ASLO | Antiestreptolisina O (ASLO) | — | 0202030474 | atualizar |
| — | Audiometria Tonal Limiar | — | 0211070041 | atualizar |
| — | Audiometria Vocal (Logoaudiometria) | — | 0211070211 | atualizar |
| BACI | BACILOSCOPIA | 0202080048 | 0202080048 | correto |
| — | BERA - Potencial Evocado Auditivo | — | — | pendente |
| BHCGQ | Beta-HCG Qualitativo | — | — | pendente |
| BHCG | Beta-HCG Quantitativo | — | 0202060217 | atualizar |
| BILD | Bilirrubina frações | — | 0202010201 | atualizar |
| BILI | Bilirrubina Indireta | — | — | pendente |
| BILT | Bilirrubina Total | — | — | pendente |
| CAL | Cálcio | — | 0202010210 | atualizar |
| CBO2 | CHUMBO - DOSAGEM | 0202070174 | 0202070174 | correto |
| CITG | CITOMEGALOVIRUS IgG | 0202030741 | 0202030741 | correto |
| CITM | CITOMEGALOVIRUS IgM | 0202030857 | 0202030857 | correto |
| CKMB | CK-MB | — | 0202010333 | atualizar |
| CLO | Cloretos | — | 0202010260 | atualizar |
| COAG | COAGULOGRAMA | — | — | pendente |
| COLF | Colesterol e Frações | — | — | pendente |
| HDL | COLESTEROL HDL | 0202010279 | 0202010279 | correto |
| LDL | COLESTEROL LDL | 0202010287 | 0202010287 | correto |
| COLT | Colesterol Total | — | 0202010295 | atualizar |
| COLIN | Colinesterase | — | 0202010309 | atualizar |
| CODI | COOMBS DIRETO | 0202020541 | 0202020541 | correto |
| COO2 | COOMBS INDIRETO ( ALBUMINOSO + SALINA ) | 0202120090 | 0202120090 | correto |
| CREA | Creatinina | — | 0202010317 | atualizar |
| CRT3 | CREATININA - URINA 24 HORAS | 0202010317 | 0202010317 | correto |
| CK | Creatinoquinase Total (CK / CPK) | — | 0202010325 | atualizar |
| CUTG | Culltura em Geral | — | 0202080080 | atualizar |
| TOTG2 | Curva Glicêmica (TOTG - 2 Dosagens) | 0202010040 | 0202010040 | correto |
| CGLI | CURVA GLICEMICA NORMAL (JE-30-60-90-120) | 0202010074 | 0202010074 | correto |
| TRNS1 | Dengue NS1 Qualitativo - Manual | — | 0214010147 | atualizar |
| DENM | DENGUE SOROLOGIA IGM | 0202030903 | 0202030903 | correto |
| DENG | DENGUE, SOROLOGIA IGG | 0202030792 | 0202030792 | correto |
| LDH | Desidrogenase Láctica (LDH) | — | 0202010368 | atualizar |
| ELET | Eletrólitos | — | — | pendente |
| — | Emissões Otoacústicas | — | — | pendente |
| ERIT | ERITROGRAMA | 0202020363 | 0202020363 | correto |
| ESTR | Estradiol | — | 0202060160 | atualizar |
| FVAG | Exame a Fresco do Conteúdo Cérvico-Vaginal (Fluxo Vaginal) | 0202080110 | 0211040037 | atualizar |
| FR | Fator Reumatoide (FR) | — | 0202030075 | atualizar |
| FRQ | Fator Reumatoide Quantitativo (Turbidimetria) | — | 0202030075 | atualizar |
| FARH | FATOR RH | 0202120082 | 0202120082 | correto |
| FERR | Ferritina | — | 0202010384 | atualizar |
| FE | Ferro Sérico | — | 0202010392 | atualizar |
| FV | FLUXO VAGINAL | 0211040037 | 0211040037 | correto |
| FAL | Fosfatase Alcalina | — | 0202010422 | atualizar |
| FOSF | Fósforo | — | 0202010430 | atualizar |
| FSH | FSH - HORMONIO FOLICULO ESTIMULANTE | 0202060233 | 0202060233 | correto |
| GGT | Gama GT (GGT) | — | 0202010465 | atualizar |
| GASO | Gasometria Arterial | — | 0202010732 | atualizar |
| GL | Glicose | — | 0202010473 | atualizar |
| GLPD | GLICOSE - 1 HORA APOS ING. 50 g DEXTROSE | 0202010473 | 0202010473 | correto |
| GLPA | GLICOSE POS PRANDIAL = 2 HORAS (ALMOCO) | 0202010473 | 0202010473 | correto |
| GLP2 | GLICOSE POS PRANDIAL = 2 HORAS (CAFE) | 0202010473 | 0202010473 | correto |
| GSOD | GLICOSE SOBRECARGA DE DEXTROSE | 0202010473 | 0202010473 | correto |
| ABO | Grupo Sanguíneo e Fator Rh | — | — | pendente |
| HEMOA | Hemocultura Automatizada | — | 0202080153 | atualizar |
| HGB | Hemoglobina Glicada (HbA1c) | — | 0202010503 | atualizar |
| H | Hemograma Completo | — | 0202020380 | atualizar |
| HBSA | HEPATITE B - HBSAg | 0202031446 | 0202031446 | correto |
| HCV | HEPATITE VIRUS C - HCV | 0202031470 | 0202031470 | correto |
| HIVS | HIV 1 e 2 ANTICORPOS | 0202031500 | 0202031500 | correto |
| LH | Hormônio Luteinizante (LH) | — | 0202060241 | atualizar |
| TSH | Hormônio Tireoestimulante (TSH) | — | 0202060250 | atualizar |
| COV | IGG de 2019-nCoV (CLIA) | — | — | pendente |
| COVM | IgM de 2019-nCoV (CLIA) | — | — | pendente |
| — | Imitanciometria | — | 0211070203 | atualizar |
| INS | Insulina | — | 0202060268 | atualizar |
| LAC | Lactato | — | 0202010538 | atualizar |
| LEFE | LEUCOCITOS FECAIS, PESQUISA DE | 0202040097 | 0202040097 | correto |
| LEUG | LEUCOGRAMA | 0202020398 | 0202020398 | correto |
| LIP | Lipase | — | 0202010554 | atualizar |
| MG | Magnésio | — | 0202010562 | atualizar |
| EPF | Parasitológico de Fezes (EPF) - Método de Hoffman | — | 0202040127 | atualizar |
| MIF | PARASITOLÓGICO DE FEZES (MIF) | 0202040127 | 0202040127 | correto |
| PAR1 | PARASITOLOGICO SERIADO 1ª AMOSTRA | 0202040127 | 0202040127 | correto |
| PAR2 | PARASITOLOGICO SERIADO 2ª AMOSTRA | 0202040127 | 0202040127 | correto |
| PAR3 | PARASITOLOGICO SERIADO 3ª AMOSTRA | 0202040127 | 0202040127 | correto |
| PBAR | PESQUISA DE BAAR | 0202080064 | 0202080064 | correto |
| PDSO | PESQUISA DE SANGUE OCULTO | 0202040143 | 0202040143 | correto |
| VDRL | Pesquisa de Sífilis (VDRL) | — | 0202031110 | atualizar |
| PH | PH URINARIO APOS 12 HORAS DE JEJUM | — | — | pendente |
| PLAQ | PLAQUETAS, CONTAGEM DE | 0202020029 | 0202020029 | correto |
| K | Potássio | — | 0202010600 | atualizar |
| PROG | PROGESTERONA | 0202060292 | 0202060292 | correto |
| PRL | Prolactina | — | 0202060306 | atualizar |
| PCRA | Proteína C Reativa Automatizada | — | 0202030083 | atualizar |
| PCRL | Proteína C Reativa Qualitativo | — | 0202030202 | atualizar |
| PCR | Proteína C Reativa Quantitativa | 0202030083 | 0202030083 | correto |
| PCRUS | Proteína C Reativa Ultrassensível | — | 0202030083 | atualizar |
| PRTO | PROTEINAS TOTAIS | 0202010619 | 0202010619 | correto |
| PTF | Proteínas Totais e Frações | — | 0202010627 | atualizar |
| PTU | Proteínas Totais na Urina (amostra isolada) | — | — | pendente |
| PTL | Proteínas Totais no Líquor | — | — | pendente |
| PT24 | Proteinúria de 24 horas | — | 0202050114 | atualizar |
| PSAL | PSA Livre | — | — | pendente |
| PSAT | PSA Total | — | 0202030105 | atualizar |
| PSA1 | PSA TOTAL TESTE RAPIDO | — | — | pendente |
| — | Raio X | — | — | pendente |
| RETI | RETICULOCITOS | 0202020037 | 0202020037 | correto |
| RECO | RETRACAO DO COAGULO (Mac Farlane) | 0202020495 | 0202020495 | correto |
| RUGG | RUBÉOLA IgG | 0202030814 | 0202030814 | correto |
| RUGM | RUBÉOLA IgM | 0202030920 | 0202030920 | correto |
| NA | Sódio | — | 0202010635 | atualizar |
| EAS | Sumário de Urina | 40311029 | 0202050017 | atualizar |
| T3LV | T3 - LIVRE | 0202060390 | 0202060390 | pendente |
| T4LI | T4 LIVRE | 0202060381 | 0202060381 | correto |
| TAP | Tempo de Atividade de Protrombina (TAP) | — | 0202020142 | atualizar |
| TC | Tempo de Coagulação (TC) | — | 0202020070 | atualizar |
| TP | Tempo de Protrombina (TP) | — | 0202020142 | atualizar |
| TS | Tempo de Sangramento (TS) | — | — | pendente |
| TTPA | Tempo de Tromboplastina Parcial Ativado (TTPA) | — | 0202020134 | atualizar |
| TOTG | TESTE DE TOLERÂNCIA À GLICOSE | 0202010074 | 0202010074 | correto |
| TTLA | TESTE DE TOLERANCIA A LACTOSE | — | — | pendente |
| CHIK | TESTE IMUNO – RÁPIDO PARA CHIKUNGUNYA IgM E IgG | — | — | pendente |
| COVI | TESTE IMUNOCROMATOGRÁFICO PARA COVID 19 - IGG E IGM | — | — | pendente |
| CVD | Teste Rápido COVID-19 | 0214010163 | 0214010163 | correto |
| TRHB | Teste Rápido para Hepatite B (HBsAg) - Manual | — | 0214010228 | atualizar |
| TRHC | Teste Rápido para Hepatite C (Anti-HCV) - Manual | — | 0214010295 | atualizar |
| TRHIV | Teste Rápido para HIV - Manual | — | 0214010058 | atualizar |
| HIV | Teste Rápido para HIV 1 e 2 | 40306866 | 0214010058 | atualizar |
| TRS | Teste Rápido para Sífilis | 0214010074 | 0214010074 | correto |
| TEST | TESTOSTERONA | 0202060349 | 0202060349 | correto |
| TELI | TESTOSTERONA LIVRE | 0202060357 | 0202060357 | correto |
| TGB | Tireoglobulina (TG) | — | 0202060365 | atualizar |
| T4 | Tiroxina (T4 Total) | — | 0202060373 | atualizar |
| IMTO | TOXOPLASMOSE - IgG | 0202030768 | 0202030768 | correto |
| IMTX | TOXOPLASMOSE - IgM | 0202030873 | 0202030873 | correto |
| TGP | Transaminase Alanina (TGP / ALT) | — | 0202010651 | atualizar |
| TGO | Transaminase Oxalacética (TGO / AST) | — | 0202010643 | atualizar |
| TRI | Triglicerídeos | — | 0202010678 | atualizar |
| T3 | Triiodotironina (T3 Total) | — | 0202060390 | atualizar |
| TROP | Troponina I (cTnI) Qualitativa | — | — | pendente |
| TROPQ | Troponina Quantitativa | 0202031209 | 0202031209 | correto |
| URE | Ureia | — | 0202010694 | atualizar |
| URE2 | UREIA - URINA DE 24 HORAS | 0202010694 | 0202010694 | correto |
| UROC | Urocultura com Antibiograma | — | — | pendente |
| VHS | Velocidade de Hemossedimentação (VHS) | — | 0202020150 | atualizar |
| VB12 | Vitamina B12 | — | 0202010708 | atualizar |
| ZN | Zinco | — | 0202070352 | atualizar |

## Rastreabilidade

A revisão estruturada em `labsaude-sigtap-2026-12-06.json` contém os identificadores dos exames, código anterior, código aplicado, motivo e endereço do procedimento correspondente. Uma eventual reversão deve usar os valores anteriores e exigir que o código atual ainda corresponda ao aplicado nesta revisão; não executar reversão cega.
