# Teste de performance com k6 - API de eCommerce

Trabalho da disciplina de testes de performance. Os testes rodam contra a API [ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api).

SLO considerado (enunciado): latência média de até 400 ms e até 1% de erros. Os thresholds validam também o p95 de 400 ms, que é mais rigoroso.

## Pré-requisitos

- [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/)
- Node.js 18 ou superior (para subir a API)

## Como executar

Subir a API em um terminal:

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start
```

Em outro terminal, na pasta deste projeto:

```bash
# teste de carga principal (cerca de 2 minutos)
k6 run tests/carga.js

# teste para encontrar os gargalos (cerca de 3 min e 30 s)
k6 run tests/gargalos.js
```

Os dois testes terminam com thresholds reprovados. Isso é esperado, porque a API tem endpoints que não atendem ao SLO (ver [Resultados](#resultados)).

A API guarda os dados em memória, então vale reiniciá-la entre uma execução e outra para partir sempre do mesmo estado.

Uma execução do `gargalos.js` já está salva em [evidencias/relatorio-gargalos.html](evidencias/relatorio-gargalos.html). Para gerar o relatório HTML do k6 (PowerShell):

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="relatorio.html"; k6 run tests/carga.js
```

No Linux ou macOS:

```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=relatorio.html k6 run tests/carga.js
```

## Estrutura

```
config/      URL da API, credenciais, SLO e geração de thresholds
data/        massa de dados em JSON
docs/        evidencias.md (endpoints fora do SLO) e imagens usadas neste README
evidencias/  relatório HTML do dashboard, saída e resumo (JSON) das execuções
helpers/     geração de dados, parâmetros das requisições e preparação do ambiente
metrics/     métricas customizadas
services/    uma função por requisição, separadas por recurso, com os checks
scenarios/   fluxos de usuário (compra e navegação no catálogo)
tests/       scripts executados pelo k6
```

## Cenários

**tests/carga.js** executa dois cenários ao mesmo tempo:

- `compra` (modelo fechado): cadastro, login, listagem de produtos, detalhe, carrinho, criação do pedido e consulta dos pedidos.
- `catalogo` (modelo aberto): busca de produtos e consulta do detalhe do primeiro resultado.

**tests/gargalos.js** aumenta a taxa de iterações em patamares (1, 4, 8, 14 e 20 por segundo). Cada iteração faz 6 requisições, o que permite observar como cada endpoint se comporta conforme o volume cresce.

## Conceitos aplicados

### Rampup e Rampdown (stages)

Em [tests/carga.js](tests/carga.js), os dois cenários usam `stages` com três etapas: subida (`RAMPA`), carga constante (`DURACAO`) e descida até zero. Em [tests/gargalos.js](tests/gargalos.js), os `stages` são montados a partir da lista `patamares`, com uma rampa de 10 s antes de cada patamar e um rampdown no final.

### Think Time (sleep)

Em [scenarios/compra.js](scenarios/compra.js) há um `sleep` entre os passos da jornada, simulando o tempo que a pessoa leva para ler a tela e decidir. O tempo é aleatório, entre 1 e 3 segundos, calculado pela função `tempoDePensar` de [helpers/dados.js](helpers/dados.js).

O cenário `catalogo` não tem `sleep` de propósito: no modelo aberto o ritmo é controlado pela taxa de chegada, e o `sleep` só prenderia VUs sem necessidade.

### Checks

Ficam junto de cada requisição, nos arquivos da pasta [services/](services/). Além do status HTTP, validam o conteúdo da resposta. Exemplos: `login: retornou token` em [services/auth.js](services/auth.js), `busca: encontrou resultados` em [services/produtos.js](services/produtos.js) e `pedido por id: id correto` em [services/pedidos.js](services/pedidos.js).

### Thresholds

A função `thresholdsPorEndpoint` em [config/config.js](config/config.js) cria, para cada endpoint, dois limites de latência (`avg<=400` e `p(95)<=400`) e um de erro (`rate<0.01`). Assim o resultado mostra exatamente qual endpoint reprovou.

Em [tests/carga.js](tests/carga.js) também há thresholds para `checks` (mais de 95% de sucesso), para a métrica customizada `taxa_falha_pedidos` e para `dropped_iterations`, que indica se o k6 não conseguiu manter a taxa pedida no modelo aberto.

### Geração dinâmica de dados

A função `novoUsuario` em [helpers/dados.js](helpers/dados.js) gera um e-mail único para cada cadastro, combinando timestamp, número do VU, número da iteração e um número aleatório. A API recusa e-mails repetidos (status 409), inclusive os de execuções anteriores.

O nome do produto criado em [helpers/preparacao.js](helpers/preparacao.js) também recebe um timestamp.

### Reaproveitamento de dados entre requisições

- O token retornado pelo login é enviado no header `Authorization` das rotas de carrinho e pedidos ([scenarios/compra.js](scenarios/compra.js) e [helpers/http.js](helpers/http.js)).
- O e-mail e a senha usados no cadastro são reutilizados no login.
- O `id` de um produto retornado pela listagem é usado na consulta de detalhe.
- O `id` do pedido criado é usado em `GET /orders/:id`.
- O `id` do produto criado no `setup` é usado nos itens do carrinho.
- Em [scenarios/catalogo.js](scenarios/catalogo.js), o primeiro resultado da busca define qual produto será consultado.

### Variáveis de ambiente

Lidas com `__ENV` em [config/config.js](config/config.js), [tests/carga.js](tests/carga.js) e [tests/gargalos.js](tests/gargalos.js). Todas têm valor padrão.

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | endereço da API |
| `ADMIN_EMAIL` | `admin@ecommerce.local` | usuário usado no setup |
| `ADMIN_PASSWORD` | `123456` | senha do usuário do setup |
| `USER_PASSWORD` | `senha123` | senha dos usuários cadastrados |
| `VUS` | `10` | usuários virtuais do cenário `compra` |
| `TAXA` | `10` | iterações por segundo do cenário `catalogo` |
| `RAMPA` | `30s` | duração do rampup e do rampdown em `carga.js` |
| `DURACAO` | `1m` em `carga.js`, `30s` em `gargalos.js` | tempo de carga constante (em `gargalos.js`, por patamar) |

Exemplo:

```bash
k6 run -e VUS=20 -e TAXA=30 -e DURACAO=3m tests/carga.js
```

### Data Driven Test com SharedArray

Em [helpers/dados.js](helpers/dados.js), os arquivos [data/usuarios.json](data/usuarios.json) e [data/buscas.json](data/buscas.json) são carregados com `SharedArray`, que mantém uma única cópia em memória compartilhada entre os VUs. Cada iteração pega a próxima linha: o nome e o prefixo do e-mail vêm de `usuarios.json`; o termo de busca, a categoria e a quantidade do carrinho vêm de `buscas.json`.

### Função setup

Os dois testes exportam `setup`, que chama `prepararAmbiente` ([helpers/preparacao.js](helpers/preparacao.js)). Ela roda uma única vez antes da carga e:

1. verifica em `GET /status` se a API está no ar, interrompendo o teste caso não esteja;
2. faz login como administrador;
3. cria um produto com estoque alto, para os pedidos não falharem por falta de estoque.

O `id` desse produto é retornado e chega aos cenários pelo parâmetro `dados`.

### Métricas customizadas

Declaradas em [metrics/metricas.js](metrics/metricas.js):

| Métrica | Tipo | O que mede | Onde é alimentada |
|---|---|---|---|
| `pedidos_criados` | Counter | total de pedidos criados | [services/pedidos.js](services/pedidos.js) |
| `taxa_falha_pedidos` | Rate | percentual de pedidos que falharam | [services/pedidos.js](services/pedidos.js) |
| `duracao_jornada_compra` | Trend | tempo da jornada de compra, incluindo o think time | [scenarios/compra.js](scenarios/compra.js) |
| `produtos_encontrados_busca` | Trend | quantidade de resultados por busca | [services/produtos.js](services/produtos.js) |

### Modelo fechado

Cenário `compra` em [tests/carga.js](tests/carga.js), com o executor `ramping-vus`. A carga é definida pela quantidade de usuários virtuais: se a API ficar lenta, cada VU faz menos requisições.

### Modelo aberto

Cenário `catalogo` em [tests/carga.js](tests/carga.js) e o cenário de [tests/gargalos.js](tests/gargalos.js), ambos com `ramping-arrival-rate`. A carga é definida pela quantidade de iterações iniciadas por segundo, independentemente do tempo de resposta. O k6 aloca mais VUs (até `maxVUs`) quando necessário.

### Modularização

O código foi dividido por responsabilidade (ver [Estrutura](#estrutura)). Os arquivos em `tests/` só definem as opções e montam o fluxo, importando as funções de `scenarios/`, `services/` e `helpers/`. As requisições de [services/](services/) são reaproveitadas pelos dois testes.

## Resultados

A documentação completa dos endpoints fora do SLO (request, trecho do teste, métricas e causa) está em [docs/evidencias.md](docs/evidencias.md).

Execução local, com a API e o k6 na mesma máquina, usando os valores padrão.

### Teste de carga (carga.js)

Cerca de 17 requisições por segundo e 2.320 requisições no total. Os valores vêm de [evidencias/saida-carga.txt](evidencias/saida-carga.txt). As taxas de erro variam um pouco entre execuções, porque a API sorteia as falhas.

| Endpoint | Média | p95 | Erros |
|---|---|---|---|
| POST /auth/register | 19,5 ms | 22 ms | 0% |
| POST /auth/login | 19,1 ms | 22 ms | 0% |
| GET /products | 57,7 ms | 66 ms | 0% |
| GET /products/:id | 0,5 ms | 1,5 ms | 0% |
| GET /search/products | 59,6 ms | 67 ms | 0% |
| POST /cart/items | 1,1 ms | 1,7 ms | 0% |
| GET /cart | 0,8 ms | 1,1 ms | 0% |
| **POST /orders** | 57,2 ms | 65 ms | **85,00%** |
| GET /orders | 58,3 ms | 65 ms | 0% |
| GET /orders/:id | 0,7 ms | 0,9 ms | 0% |

Mesmo com carga baixa, a criação de pedidos já não atende ao esperado: apenas 9 de 60 pedidos foram criados.

### Gargalos encontrados (gargalos.js)

Cerca de 53 requisições por segundo em média, com picos acima de 200. As faixas abaixo consideram o total de requisições por segundo recebidas pela API, calculadas a partir da saída CSV do k6 (`k6 run --out csv=resultado.csv tests/gargalos.js`). Cada requisição foi classificada pelo volume do segundo em que começou, por isso os valores são aproximados.

| Faixa (req/s) | GET /products (mediana) | GET /search/products (mediana) | GET /orders (erros) | POST /orders (erros) |
|---|---|---|---|---|
| até 10 | 60 ms | 63 ms | 0% | 42,9% |
| 11 a 30 | 59 ms | 64 ms | 0,6% | 89,3% |
| 31 a 60 | 209 ms | 64 ms | 18,3% | 89,5% |
| 61 a 100 | 809 ms | 2.009 ms | 35,9% | 90,6% |
| acima de 100 | 804 ms | 2.007 ms | 61,0% | 88,5% |

1. **POST /orders (erros em degrau):** passa a retornar 503 em cerca de 90% das chamadas assim que o volume passa de aproximadamente 10 req/s. A latência continua baixa, então o problema é só de disponibilidade. A faixa "até 10" aparece com 42,9% porque mistura segundos próximos desse limite.
2. **GET /products (latência gradual):** a latência cresce junto com a carga. Já passa do SLO acima de 60 req/s (cerca de 800 ms) e chega a 2,5 s no p95.
3. **GET /search/products (latência em degrau):** responde em cerca de 60 ms até aproximadamente 60 req/s e depois salta para 2 s.
4. **GET /orders (erros graduais):** começa a falhar acima de 30 req/s e piora conforme a carga aumenta.

Para comparação, `GET /products/:id` e `POST /cart/items` ficaram abaixo de 5 ms (p95) e sem erros em todas as faixas, o que indica que a degradação é específica desses quatro endpoints e não da máquina que executou o teste.

### Dashboard do k6

Imagens do relatório HTML da execução do `gargalos.js` salva em [evidencias/relatorio-gargalos.html](evidencias/relatorio-gargalos.html). A tabela acima vem de outra execução, então os números podem diferir um pouco. Os gráficos somam todos os endpoints e usam intervalos de 5 s (`K6_WEB_DASHBOARD_PERIOD=5s`), por isso os picos aparecem suavizados.

![Visão geral: taxa de requisições, p95 e falhas ao longo do teste](docs/visao-geral.png)

A cada patamar a taxa de requisições sobe e o p95 acompanha em degraus: cerca de 200 ms por volta de 50 req/s, 2 s por volta de 80 req/s e 2,5 s acima de 100 req/s.

![Duração das requisições e taxa de falhas](docs/latencia-erros.png)

A média fica bem abaixo dos percentis altos porque só parte dos endpoints é lenta. A taxa geral de falhas, causada por `POST /orders` e `GET /orders`, vai de cerca de 3% para perto de 27%.

![Usuários virtuais alocados e requisições por segundo](docs/vus.png)

Comportamento do modelo aberto: quando as respostas ficam lentas, o k6 aloca mais VUs para manter a taxa de chegada.
