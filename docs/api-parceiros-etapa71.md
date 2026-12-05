# Etapa 7.1 — ajustes e fechamento

## Entrega
- Guias de produção e homologação v5.3: nome da empresa, sem identificador interno. A empresa é determinada pela credencial.
- LOCKED saiu dos erros públicos; o retorno público continua RATE_LIMITED. A consistência exclui códigos exclusivamente de log.
- Limites normais permanecem; números, janelas e durações de bloqueio por tentativas inválidas não são publicados. Não houve alteração desses limites no servidor.
- A seção de IP trata somente da API de parceiros, sem instruções sobre equipamentos, API Key ou transição.
- O guia real lê a URL configurada no momento da geração; homologação usa a URL própria quando configurada, senão herda a base da API. O domínio do site não cria um proxy.
- Homologação recusa paciente.nome fora de "Paciente Fictício" com 422 SANDBOX_NAME_NOT_ALLOWED. Produção não recebe essa regra.
- Contatos, RG, endereço, médico e convênio são descartados antes da validação e não são armazenados; campos_ignorados informa o descarte no 202 de homologação. O 202 de produção não foi alterado.
- A identificação armazenada é gerada pelo servidor; CPFs válidos não garantem que não pertençam a pessoas reais. Usar exclusivamente a lista autorizada e nunca dados reais.

## Empresa teste e catálogo
Conferência em 05/12/2026: **teste já está marcada como sandbox e com homologação ativa**, 20 CPFs ativos e 1 exame no catálogo exclusivo. A LabSaúde tem 138 exames ativos com código. Nenhum exame foi copiado nesta tarefa, nenhum dado existente apagado e nenhuma empresa de produção alterada.

### Copiar os 138 exames pela tela
1. Entre com seu próprio acesso de Super Admin.
2. Gestão de Clientes → **teste** → Configurações → Integrações → Homologação de parceiros.
3. Confira **Homologação desta empresa** ligada.
4. Clique **Copiar catálogo de LabSaúde** e confirme.
5. Leia a quantidade copiada e confira Parceiros → Homologação ou gere um novo guia.

A ação copia exclusivamente códigos e nomes para o catálogo de homologação. A LabSaúde não muda; repetir não duplica nem substitui códigos já existentes. A quantidade nova pode ser menor que 138 se houver códigos já presentes. Não é necessário atualizar o catálogo clínico depois da cópia.

## Efeitos externos — item 6 da Etapa 7
O caminho atual de homologação só grava na fila exclusiva partner_sandbox_orders e no histórico de verificações, além dos contadores/logs seguros da API. Não passa pela importação de Pedidos Recebidos, não cria pacientes/atendimentos, não consome sua numeração e não dispara WhatsApp, e-mail, apoio/Pardini, BI clínico, triagem ou prazos de um atendimento.

A empresa dedicada teste também possui guardas BEFORE INSERT no banco para paciente/atendimento. A importação antiga agora confere o ambiente **antes** de criar paciente ou consumir número e recusa empresa dedicada sandbox; isso não bloqueia produção em empresas com homologação paralela ativa. A cópia anterior ainda criava entradas no catálogo clínico da empresa teste; foi corrigida para o catálogo exclusivo de homologação, sem remover entradas antigas.

## Etapa 6A — informações, sem mudança de configuração
### Consultas/escritas service_role e isolamento
- **oauth-token**: a primeira busca é por client_id, sem company_id porque a empresa ainda é desconhecida. É a descoberta da credencial, não uma seleção de dados clínicos. Depois, parceiro é filtrado por ID + empresa, empresa pelo próprio ID e last_used_at por ID + empresa.
- **partner-orders**: parceiro, pedidos, atendimento, catálogo e paciente são filtrados por empresa; consultas de pedido também pelo parceiro/protocolo. Inserções recebem a empresa da credencial, nunca do corpo. Na homologação, CPF, catálogo, fila e duplicidade também filtram empresa, e pedido filtra parceiro.
- **list-exams-for-integration**: exames, bancadas, laudos e vínculo laudo/bancada filtram empresa. O catálogo de homologação também.
- **create-oauth-client**: a primeira leitura do perfil usa o ID do usuário autenticado para descobrir sua empresa. Setores, perfis de acesso e empresas são então limitados à empresa. A inserção inclui a empresa do perfil; regeneração é uma RPC atômica que valida parceiro + empresa.
- Atualizações OAuth last_used_at e leituras dependentes da empresa já estavam corrigidas na Etapa 6A; esta tarefa não alterou essa etapa. Tokens antigos sem empresa têm descoberta pela credencial e só passam com janela válida.
- A autenticação legada de **equipamentos**, fora do escopo, ainda descobre a chave pelo hash e atualiza last_used_at pelo ID da chave, sem filtro adicional de empresa. Não foi modificada.

### Consultas extras e cache
Uma RPC adicional por chamada autenticada de parceiro reúne a regra de IP e a janela de transição. Equipamentos fazem zero consultas extras de IP. Somada ao limite e ao registro de log já existentes, são três chamadas de proteção/log (uma de IP + uma de limite + uma de registro); não inclui consultas de negócio/autenticação. create-oauth-client não recebe verificação de IP de parceiro. Credenciais OAuth inválidas não consultam essa lista.

**Não há cache**: atraso de cache é zero, e a próxima chamada iniciada depois da gravação lê a alteração. Requisições já em andamento podem ter lido a regra anterior. Não foi medida uma latência máxima de rede/banco; a contagem não é promessa de tempo de resposta. Se a consulta de IP falha, o comportamento existente permite IP e registra IP_CHECK_ERROR, sem dispensar autenticação.

### Janela de transição
O prazo confirmado foi **05/12/2026 às 18:52:18 UTC (15:52:18 BRT)**; já está encerrado. O banco conserva o horário como registro, mas os verificadores rejeitam tokens globais antigos de parceiros quando o prazo passa, sem cron ou cache. Uma nova abertura dura duas horas a partir da ação administrativa. Para encerrar antes: Gestão de Clientes → Configurações → Integrações → Restrição de IP → **Encerrar transição** (alcance global de parceiros, com auditoria). Nenhuma janela foi aberta ou alterada nesta tarefa.

### Equipamentos
Continuam com assinatura global HS256 e validação da empresa da credencial. A chave derivada por empresa é somente para parceiros; preservar a assinatura evita interromper os servidores de laboratório existentes. Equipamentos não dependem da janela de transição de parceiros.

## Verificação e limites
54 testes passaram: 29 de isolamento/assinatura/SQL e 25 de guia, validação estrita e painel. A cópia idempotente foi exercitada apenas em banco descartável. O processador real do POST foi exercitado com entradas fictícias e armazenamento isolado em memória. PDF de oito páginas gerado com a mesma fonte do guia real e conferido; faixa, CPFs e catálogo permanecem.

Nenhuma sessão de usuário foi criada nesta tarefa; nenhum login de produção, senha ou chamada a Pardini foi usado. O teste autenticado na interface não foi repetido nesta etapa, por ausência de autorização específica; a verificação anterior da Etapa 7 permanece registrada no roteiro.

## Reversão segura
1. Super Admin pode desligar **Homologação desta empresa**, interrompendo só testes; preservar a guarda clínica da empresa dedicada teste.
2. Desautorizar parceiros somente na homologação se necessário. Não promover credenciais de teste a produção.
3. Restaurar a apresentação do guia separadamente se necessário; não remover a regra de descarte/nome nem restaurar a cópia para o catálogo clínico sem revisão explícita.
4. Se uma correção de código exigir nova publicação, validar emissor e verificadores juntos; não desfazer IP/assinatura da Etapa 6A nesta tarefa.
5. Preservar tabelas, catálogo, auditoria, CPFs, pedidos, dados antigos e empresas de origem. Não há exclusão/reversão automática.

## Publicação
Autorizada para agora em **05/12/2026 às 21:11 UTC (18:11 BRT)**. Estrutura da cópia exclusiva aplicada e função de pedidos publicada com sucesso. Publicação do site **solicitada às 21:16 UTC (18:16 BRT)**; a plataforma a enfileirou, portanto seu término ainda não está confirmado. Compilação mais recente conferida às 21:16:34 UTC: sem erros. Os novos guias estarão disponíveis no site após a publicação terminar; já estão na prévia.