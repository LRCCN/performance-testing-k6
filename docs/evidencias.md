# Evidências: endpoints fora do SLO

SLO da API (todos os endpoints): latência média de até 400 ms e até 1% de erros da aplicação.

Os testes encontraram **4 endpoints** que violam o SLO, mais que os 2 exigidos. Esta evidência vem do teste [tests/gargalos.js](../tests/gargalos.js), executado contra a API local (`npm start`, porta 3100), com os valores padrão.

Arquivos desta execução:

- [Relatório HTML do web dashboard](../evidencias/relatorio-gargalos.html)
- [Saída completa do k6](../evidencias/saida-gargalos.txt)
- [Resumo em JSON](../evidencias/resumo-gargalos.json)

## Resumo das métricas

| Endpoint | Latência média | SLO (400 ms) | Erros | SLO (1%) |
|---|---|---|---|---|
| GET /products | **975 ms** | violado | 0% | ok |
| GET /search/products | **1,36 s** | violado | 0% | ok |
| POST /orders | 59 ms | ok | **88,22%** (1626 de 1843) | violado |
| GET /orders | 60 ms | ok | **37,16%** (685 de 1843) | violado |
| GET /products/:id (controle) | 0,85 ms | ok | 0% | ok |
| POST /cart/items (controle) | 0,79 ms | ok | 0% | ok |

Os dois endpoints de controle ficam bem dentro do SLO na mesma execução. Isso mostra que o problema é específico dos quatro endpoints e não da máquina do teste.

Os thresholds do k6 confirmam: a execução terminou com `thresholds on metrics 'http_req_duration{name:GET /products}, http_req_duration{name:GET /search/products}, http_req_failed{name:GET /orders}, http_req_failed{name:POST /orders}' have been crossed`.

## 1. GET /products: latência gradual

**Request** (feita em [services/produtos.js](../services/produtos.js)):

```js
const url = `${BASE_URL}/products?category=${encodeURIComponent(categoria)}&limit=10`;
const res = http.get(url, parametros('GET /products'));
```

Exemplo: `GET /products?category=Electronics&limit=10`

**Métrica:** `http_req_duration{name:GET /products}`: média 975 ms, mediana 803 ms, p95 2,5 s.

**Causa no código da API** (`src/utils/performance.js`, perfil `gradual-latency`): o atraso depende da taxa de requisições por segundo recebida:

| Req/s na API | Atraso |
|---|---|
| até 30 | 50 ms |
| até 60 | 200 ms |
| até 100 | 800 ms |
| acima de 100 | 2.500 ms |

## 2. GET /search/products: latência em degrau

**Request** ([services/produtos.js](../services/produtos.js)):

```js
const url = `${BASE_URL}/search/products?q=${encodeURIComponent(termo)}&limit=10`;
const res = http.get(url, parametros('GET /search/products'));
```

Exemplo: `GET /search/products?q=Notebook&limit=10`

**Métrica:** `http_req_duration{name:GET /search/products}`: média 1,36 s, mediana 2 s, p95 2,01 s.

**Causa no código da API** (perfil `abrupt-latency`): 50 ms até 60 req/s e 2.000 ms acima disso.

## 3. POST /orders: erros em degrau

**Request** ([services/pedidos.js](../services/pedidos.js)):

```js
const res = http.post(`${BASE_URL}/orders`, null, parametros('POST /orders', token));
const ok = check(res, { 'pedido: status 201': (r) => r.status === 201 });
```

Antes do pedido, o teste cadastra o usuário, faz login e adiciona o produto ao carrinho (`POST /cart/items` com `{"productId": <id>, "quantity": 1}`). Portanto a requisição é válida e o carrinho não está vazio.

**Métricas:**

- `http_req_failed{name:POST /orders}`: 88,22% (1626 de 1843).
- `taxa_falha_pedidos` (métrica customizada): 88,22%.
- Check `pedido: status 201`: 11% de sucesso (217 de 1843).
- `pedidos_criados`: apenas 217.

**Causa no código da API** (perfil `abrupt-errors`): até 10 req/s não há erro. Acima disso, 90% das chamadas retornam `503 Falha temporária ao processar a solicitação`. A latência continua baixa (média de 59 ms), então o problema é só de disponibilidade.

## 4. GET /orders: erros graduais

**Request** ([services/pedidos.js](../services/pedidos.js)):

```js
const res = http.get(`${BASE_URL}/orders`, parametros('GET /orders', token));
```

**Métrica:** `http_req_failed{name:GET /orders}`: 37,16% (685 de 1843).

**Causa no código da API** (perfil `gradual-errors`): a chance de erro 503 cresce com a taxa de requisições.

| Req/s na API | Chance de 503 |
|---|---|
| até 30 | 0% |
| até 60 | 15% |
| até 100 | 30% |
| acima de 100 | 80% |

## Como reproduzir

```bash
# na pasta da API
npm install && npm start

# na pasta deste projeto
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=relatorio.html k6 run tests/gargalos.js
```

No PowerShell: `$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="relatorio.html"; k6 run tests/gargalos.js`.

As taxas de erro variam um pouco entre execuções, porque a API sorteia as falhas.
