import { thresholdsPorEndpoint } from '../config/config.js';
import { prepararAmbiente } from '../helpers/preparacao.js';

export { jornadaDeCompra } from '../scenarios/compra.js';
export { navegacaoCatalogo } from '../scenarios/catalogo.js';

const VUS = Number(__ENV.VUS || 10);
const TAXA = Number(__ENV.TAXA || 10);
const RAMPA = __ENV.RAMPA || '30s';
const DURACAO = __ENV.DURACAO || '1m';

export const options = {
    scenarios: {
        // modelo fechado: carga definida pela quantidade de usuários virtuais
        compra: {
            executor: 'ramping-vus',
            exec: 'jornadaDeCompra',
            startVUs: 0,
            stages: [
                { duration: RAMPA, target: VUS },
                { duration: DURACAO, target: VUS },
                { duration: RAMPA, target: 0 },
            ],
            gracefulRampDown: '30s',
        },
        // modelo aberto: carga definida pela quantidade de iterações por segundo
        catalogo: {
            executor: 'ramping-arrival-rate',
            exec: 'navegacaoCatalogo',
            startRate: 1,
            timeUnit: '1s',
            preAllocatedVUs: 20,
            maxVUs: 100,
            stages: [
                { duration: RAMPA, target: TAXA },
                { duration: DURACAO, target: TAXA },
                { duration: RAMPA, target: 0 },
            ],
        },
    },
    thresholds: {
        ...thresholdsPorEndpoint([
            'POST /auth/register',
            'POST /auth/login',
            'GET /products',
            'GET /products/:id',
            'GET /search/products',
            'POST /cart/items',
            'GET /cart',
            'POST /orders',
            'GET /orders',
            'GET /orders/:id',
        ]),
        checks: ['rate>0.95'],
        taxa_falha_pedidos: ['rate<0.01'],
        dropped_iterations: ['count<10'],
    },
};

export function setup() {
    return prepararAmbiente();
}
