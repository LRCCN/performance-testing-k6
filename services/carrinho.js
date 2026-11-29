import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/config.js';
import { parametros } from '../helpers/http.js';

export function adicionarItem(token, productId, quantity) {
    const body = JSON.stringify({ productId, quantity });
    const res = http.post(`${BASE_URL}/cart/items`, body, parametros('POST /cart/items', token));

    return check(res, { 'carrinho: item adicionado': (r) => r.status === 201 });
}

export function consultarCarrinho(token) {
    const res = http.get(`${BASE_URL}/cart`, parametros('GET /cart', token));

    check(res, {
        'carrinho: status 200': (r) => r.status === 200,
        'carrinho: possui itens': (r) => r.status === 200 && r.json('items').length > 0,
    });
}
