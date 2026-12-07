# Multi-farmácia — Etapa 3B: retirada por receita (balcão)

## Entregue
- Funções novas, inativas em todas as empresas: "Dispensar por receita (balcão)" e "Configurar retirada por receita". Menu "Retirada por receita" só aparece com uma delas ativa e marcada no perfil.
- Paciente: busca no cadastro existente por CPF (11 dígitos), Cartão SUS (15 dígitos) ou nome sem acento; resultados com CPF/CNS mascarados. Cadastro rápido grava no mesmo cadastro de pacientes; CPF ou Cartão SUS já existente na empresa é recusado ("busque o paciente"). Cartão SUS fica no campo CNS do convênio SUS do paciente.
- Receita, prescritor (CRM/CRO, número, UF), uso contínuo, itens (prescrita, dispensada, posologia), terceiro com nome e documento, checklist de documentos.
- Bloqueios no banco: receita vencida (validade padrão/uso contínuo), data futura, dispensada > prescrita, dispensada > saldo, controlado ("Dispensação de controlados exige fluxo específico, indisponível nesta versão"), não padronizado quando configurado para bloquear, checklist sem os obrigatórios.
- Aviso não bloqueante: "Última retirada deste item por este paciente há N dias" abaixo da janela.
- Baixa atômica (linhas de saldo travadas) gerando movimentação "Dispensação" com referência "Balcão · Receita CRM nº/UF · prescritor · paciente" e saldo antes/depois. Retirada e itens são imutáveis; correção por ajuste com justificativa.
- Comprovante imprimível (paciente, CPF mascarado, prescritor, itens, terceiro, atendente, assinatura).
- Configuração por empresa (padrões): receita legível + documento com foto obrigatórios; validade 30 dias; uso contínuo 180 dias; não padronizado = apenas avisar; repetição 30 dias.
- Catálogo de medicamentos: "Controlado" (desmarcado) e "Padronizado (REMUME)" (marcado) para todos os medicamentos existentes, editáveis em Medicamentos.

## Fora
- Controlados, alto custo, anexo da receita, Memed, BI (Etapa 4). A retirada de balcão não entra no consumo do BI hospitalar (sem episódio).
