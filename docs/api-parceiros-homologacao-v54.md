# Correções da pré-validação — API Parceiros 5.4

## Implementado

- **A1 — nascimento:** homologação exige o campo; ausente, nulo ou vazio recebe 422 `MISSING_FIELD` com `campo`. Quando enviado em qualquer ambiente, aceita somente `AAAA-MM-DD`, com calendário válido, ano ≥ 1900 e sem data futura. As chaves administrativas de obrigatoriedade da produção continuam preservadas, ligadas por padrão; não foram alteradas nesta entrega.
- **A2 — limite:** catálogo, pedidos, homologação e OAuth fornecem `Retry-After` em segundos e `retry_after` numérico, inclusive saturação da fila. O roteamento da homologação preserva os cabeçalhos da resposta. OAuth mantém também `error_description`.
- **A3 — erros:** presença antes de formato/prefixo; nome, CPF e protocolo faltantes recebem `MISSING_FIELD`. Identificadores de empresa recebidos são descartados e informados em `campos_ignorados`, sem substituir a empresa da credencial.
- **A4 — conteúdo:** POST de pedidos exige `application/json`, aceitando `charset=utf-8`; tipo diferente responde 415 `UNSUPPORTED_MEDIA_TYPE`. OAuth permanece JSON/formulário.
- **A6 — andamento:** Super Admin → Parceiros → Homologação → Histórico → Pedidos fictícios recebidos → escolher estado → Simular andamento → confirmar. A RPC confere empresa, homologação ativa e parceiro autorizado, bloqueia regressões e estados encerrados, muda pedido/exames juntos, atualiza horário e registra auditoria. Não altera produção.
- **Reenvios simultâneos:** a colisão na chave única de protocolo da produção passa pela mesma resposta de duplicação usada no reenvio normal, com pedido existente e situação; não cria um segundo pedido.
- Respostas da API usam `Cache-Control: no-store`. Guia PDF e `/docs` atualizados para 5.4.

## Estados oficiais

| Ambiente | Pedido | Exame |
|---|---|---|
| Produção | AGUARDANDO_AUTORIZACAO, ABERTO, AGUARDANDO, COLETA_REALIZADA, EM_ANALISE, VALIDACAO, LIBERADO, CONCLUIDO, CANCELADO, ERRO | RECEBIDO, AGUARDANDO, ABERTO, COLETA_REALIZADA, EM_ANALISE, VALIDACAO, LIBERADO, CONCLUIDO, CANCELADO |
| Homologação | AGUARDANDO_AUTORIZACAO → COLETA_REALIZADA → EM_ANALISE → PRONTO → LIBERADO → CONCLUIDO; CANCELADO/ERRO antes de PRONTO | RECEBIDO; acompanha os estados simulados do pedido |

O POST 202 informa `RECEBIDO`; o GET inicial informa `AGUARDANDO_AUTORIZACAO`. A simulação pode avançar diretamente para PRONTO. A produção conserva LIBERADO/CONCLUIDO; não foi renomeada nem modificada para imitar testes. O protocolo clínico da homologação permanece nulo. Simular não certifica produção física nem conexão externa do hospital.

## A5 — proxy externo: pendente de aplicação no Coolify

Na conferência externa de 08/12/2026, o domínio ainda expunha versão do NGINX, cabeçalhos internos e encaminhava a função de equipamento. Isso é externo ao código do app; não foi alterado por esta entrega.

Template preparado em `docs/api-parceiros-proxy-v54.nginx.conf.template`: somente três funções, status com referência válida, `/healthz`, demais caminhos 404, versão oculta, cabeçalhos internos enumerados ocultos, teto 512 KB, TLS validado, sem cache e sem remover Retry-After. **NGINX não aceita wildcard em `proxy_hide_header`; os nomes devem ser enumerados.** A API mantém seu limite efetivo de corpo em 256 KB.

Antes de aplicar: preservar o upstream e a rede/porta já utilizados pelo serviço, verificar o caminho do certificado CA, renderizar apenas a variável do host, executar `nginx -t` e fazer reload com o responsável pela infraestrutura. Não reiniciar o proxy geral do Coolify nesta tarefa.

### IP real: não certificado

O código atual prioriza `sb-forwarded-for`, depois `cf-connecting-ip`, e ignora `X-Forwarded-For`. Só mandar X-Forwarded-For no NGINX **não garante** que a API verá o IP do hospital: pode ver o IP do proxy. Não ativar Bloquear antes de verificar a cadeia Cloudflare/Traefik/NGINX/plataforma usando o IP público real e uma tentativa de forjar cabeçalhos. O template remove dicas de IP arbitrárias do chamador; preservar o IP real exige configuração de proxies confiáveis pelo responsável da infraestrutura, não aceitar um cabeçalho da internet sem validação. Não foi alterado o modo de IP de nenhuma empresa.

## Próximos passos externos

1. Aplicar e retestar o proxy com o responsável do Coolify.
2. Regenerar a credencial de homologação que foi compartilhada anteriormente; nenhuma credencial foi revogada automaticamente nesta entrega.
3. Hospital executar novamente a pré-validação pelo domínio, inclusive GET antes/depois de Simular andamento e 429 com Retry-After.
4. Produção só depois de confirmar credenciais, IP confiável e andamento clínico real.

## Verificações desta entrega

- 176 testes relacionados aprovados: validações, guias, autenticação, isolamento, simulação e entradas reais das funções com fronteiras de rede substituídas por fixtures.
- Reenvio simultâneo exercitado no código real do POST com armazenamento fictício: um 202, um 409, mesmo pedido, sem duplicação.
- Template do NGINX aprovado por `nginx -t`, sem alterar infraestrutura externa.
- Funções de pedidos, catálogo e OAuth implantadas. Pedidos e catálogo conferidos pelo domínio sem credencial: 401 e `Cache-Control: no-store`, como esperado.
- Compilação da prévia sem erros. Nenhum pedido clínico, resultado, autorização, credencial ou modo de IP foi modificado.
- Teste com login autorizado, mas **ainda não executado**: não há conta correspondente ao solicitante e a criação de conta descartável foi recusada por regra do cadastro (23502). Aguarda o e-mail da conta Super Admin autorizada; nenhuma sessão em nome de outra pessoa foi criada e nenhum fixture foi gravado no banco operacional.