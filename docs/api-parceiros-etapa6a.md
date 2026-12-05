# API de Parceiros — Etapa 6A

## Entrega

- Super Admin → Gestão de Clientes → empresa → Configurações → Integrações → Restrição de IP — API de Parceiros.
- Desligado, Monitorar e Bloquear por empresa. Todas as empresas permanecem desligadas nesta publicação; nenhuma lista foi populada em produção.
- IPv4, IPv6 e CIDR públicos; limite de 50 entradas por empresa; faixas IPv4 maiores que /24 exigem confirmação e justificativa. Redes privadas, locais, reservadas e universais são recusadas. Remover/desativar o último IP ativo desliga o bloqueio.
- Alterações de lista e estado possuem auditoria com antes/depois e responsável; contagens IP_MONITOR/IP_BLOCKED dos últimos 7 dias no painel.
- IP só dos cabeçalhos de plataforma sb-forwarded-for/cf-connecting-ip, nunca X-Forwarded-For.
- Parceiros: oauth-token, POST/GET partner-orders e catálogo Bearer. IP fora em Bloquear retorna 403 IP_NOT_ALLOWED; OAuth retorna o mesmo 401 invalid_client de credenciais inválidas, com IP_BLOCKED no log. Monitorar permite e grava IP_MONITOR.
- Consulta de IP indisponível permite a chamada de IP e grava IP_CHECK_ERROR; validação de credenciais e assinatura continua obrigatória. Tokens legados não podem ser aceitos sem confirmação da janela de transição.
- Assinatura HMAC SHA-256 derivada da chave mestra com domínio e UUID da empresa, exclusivamente para parceiros. Equipamentos continuam com assinatura global, sem chamada extra de IP; API Key e login não mudaram.
- Empresa inicial em oauth-token vem da credencial; em create-oauth-client vem do perfil do login validado. Chamadas Bearer com empresa filtram a credencial por company_id; tokens antigos sem empresa descobrem pela credencial somente durante a janela. Atualizações e demais consultas identificadas no levantamento agora filtram a empresa.
- Guia 5.1 e /docs usam a mesma fonte: obrigatoriedades independentes, tempos efetivos dos limites, nova seção e IP_NOT_ALLOWED. Nenhum catálogo, resultado, laudo ou pedido existente foi alterado.

## Desempenho

Uma consulta adicional por chamada de parceiro (`partner_api_seguranca_contexto`) reúne IP e janela de tokens. Busca indexada por empresa, máximo 50 redes. Zero consultas adicionais para credenciais de equipamento. Sem cache: a próxima chamada após a gravação usa o novo modo/lista. Sem latência artificial. Os testes verificam a contagem de chamadas; latência de parceiros em produção não foi medida com credenciais reais.

## Testes e limites de verificação

111 testes passaram: 65 de interface/documentação/validação e 46 de SQL/autenticação/OAuth/regeneração. Incluem duas empresas fictícias em banco descartável PGlite, isolamento criptográfico, janela de 7200 segundos, IPs inválidos, permissões e fluxo de cadastro do painel com serviço fictício.

Não foi criada sessão de usuário, não foram usadas contas de produção nem solicitado senha. Nenhuma credencial nova foi criada no banco operacional. As chaves usadas pelos testes são fictícias e só existem nos testes. O uso da tela com login real e uma chamada externa autorizada de parceiro não foram verificados nesta etapa.

## Plano de reversão

1. Restrição de IP: Super Admin seleciona **Desligado** no painel da empresa. Efeito na próxima chamada, sem cache e sem apagar a lista ou auditoria.
2. Transição: `system_settings.partner_api_token_legacy_until` controla o prazo global dos tokens antigos de parceiros (com ou sem empresa). Durante a publicação, o prazo é estabelecido para duas horas. Após o prazo, parceiros renovam pelo OAuth normal; equipamentos não dependem dessa janela.
3. Encerrar antes: botão **Encerrar transição** no painel; RPC `partner_api_token_transicao(false)` define a configuração como nula, com auditoria.
4. Emergência de compatibilidade: Super Admin pode reabrir por duas horas via RPC `partner_api_token_transicao(true)`; isso não muda IPs, credenciais, equipamentos nem dados clínicos.
5. Reversão de código: publicar a versão anterior do emissor OAuth e dos verificadores em conjunto; abrir a janela antes de mudar os verificadores, nunca publicar somente o emissor novo contra verificadores antigos. Preservar tabelas e auditoria; não desfazer dados clínicos.

## Publicação

Autorizada pelo usuário em 05/12/2026 às 13:42 BRT. Verificadores publicados antes do emissor. A publicação da API foi concluída e o prazo final registrado às **16:52:18 UTC (13:52:18 BRT)**; a transição de parceiros termina às **18:52:18 UTC (15:52:18 BRT)** de 05/12/2026. O banco confirmou zero empresas com restrição e zero IPs cadastrados.

A publicação do site foi solicitada às 13:52 BRT; a plataforma a enfileirou, portanto seu término não foi confirmado nesta tarefa. Chamadas externas sem credenciais a OAuth, pedidos e catálogo retornaram 401 esperado, sem token de usuário injetado. Compilação da prévia sem erros. O fluxo com usuário real e parceiro autorizado permanece pendente de nova autorização explícita para teste, sem usar contas de produção.
