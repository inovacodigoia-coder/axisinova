# API de Parceiros — Etapa 5

## Levantamento anterior à mudança

Foram contados 17 pedidos recebidos, sem alterar nenhum registro:

| Parceiro | Pedidos | Sem data_nascimento | Sem protocolo_parceiro |
| --- | ---: | ---: | ---: |
| Hospital Maternidade Belarmina Monte | 14 | 0 | 0 |
| São Camilo | 2 | 0 | 0 |
| PARCEIRO TESTE API (fictício) | 1 | 0 | 0 |

Nenhum pedido tinha código de exame repetido. Como o Belarmina envia os dois campos em todos os pedidos, as chaves `protocolo_parceiro` e `data_nascimento` ficaram ligadas.

## Configuração operacional

- Super Admin → Configurações Globais → API de Parceiros.
- `partner_api_public_base_url`: URL usada somente no PDF, no `/docs` e nos exemplos exibidos.
- `partner_api_post_rules.protocolo_parceiro`: obrigatoriedade de protocolo em novos envios.
- `partner_api_post_rules.data_nascimento`: obrigatoriedade de nascimento em novos envios.
- A URL real das funções não foi alterada. O domínio personalizado do Lovable Cloud serve o aplicativo; a documentação da plataforma não oferece um domínio dedicado às funções. Uma URL futura exige uma camada de proxy/roteamento antes de ser configurada aqui.

## Reversão

1. Para uma indisponibilidade de parceiro por campo ausente, desligue imediatamente a chave correspondente na tela do Super Admin. Isso não exige deploy e não muda pedidos anteriores.
2. Para reverter a URL exibida, informe novamente a URL pública anterior na mesma tela.
3. Para reverter as demais respostas (`DUPLICATE_EXAM_CODE` e os campos extras de `DUPLICATE_ORDER`), publique novamente a versão anterior da função `partner-orders`; as configurações novas podem permanecer no banco sem efeito colateral.
4. Guias já gerados ou enviados não são modificados nem regenerados por essa reversão.

A atualização da função foi feita fora do horário de maior movimento. Nenhum pedido existente foi alterado ou apagado.

## Verificação

- Testes unitários cobrem exame repetido, limites, exemplos, URL configurável e consistência dos códigos de erro.
- Testes PGlite cobrem estado inicial das chaves, leitura dos limites, alteração somente pelo Super Admin e bloqueio de acesso anônimo.
- O teste externo usa somente parceiro e pedido fictícios na empresa `teste`; o parceiro é arquivado e os dados descartáveis removidos ao final.
