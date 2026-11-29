import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/config.js';
import { parametros } from '../helpers/http.js';
import { pedidosCriados, falhaPedidos } from '../metrics/metricas.js';

export function criarPedido(token) {
    const res = http.post(`${BASE_URL}/orders`, null, parametros('POST /orders', token));

    const ok = check(res, { 'pedido: status 201': (r) => r.status === 201 });

    falhaPedidos.add(!ok);
    if (ok) {
        pedidosCriados.add(1);
    }

    return ok ? res.json('id') : null;
}

export function listarPedidos(token) {
    const res = http.get(`${BASE_URL}/orders`, parametros('GET /orders', token));

    check(res, { 'lista de pedidos: status 200': (r) => r.status === 200 });
}

export function consultarPedido(token, id) {
    const res = http.get(`${BASE_URL}/orders/${id}`, parametros('GET /orders/:id', token));

    check(res, {
        'pedido por id: status 200': (r) => r.status === 200,
        'pedido por id: id correto': (r) => r.status === 200 && r.json('id') === id,
    });
}
