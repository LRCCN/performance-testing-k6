export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';
export const USER_PASSWORD = __ENV.USER_PASSWORD || 'senha123';

export const SLO_LATENCIA = 400;

// gera os thresholds de latência e erro para cada endpoint informado
export function thresholdsPorEndpoint(endpoints) {
    const thresholds = {};

    for (const nome of endpoints) {
        thresholds[`http_req_duration{name:${nome}}`] = [`avg<=${SLO_LATENCIA}`, `p(95)<=${SLO_LATENCIA}`];
        thresholds[`http_req_failed{name:${nome}}`] = ['rate<0.01'];
    }

    return thresholds;
}
