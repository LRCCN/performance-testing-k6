import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/config.js';
import { parametros } from '../helpers/http.js';
import { produtosEncontrados } from '../metrics/metricas.js';

export function listarProdutos(categoria) {
    const url = `${BASE_URL}/products?category=${encodeURIComponent(categoria)}&limit=10`;
    const res = http.get(url, parametros('GET /products'));

    const ok = check(res, {
        'listagem: status 200': (r) => r.status === 200,
        'listagem: retornou produtos': (r) => r.status === 200 && r.json('items').length > 0,
    });

    return ok ? res.json('items') : [];
}

export function buscarProdutos(termo) {
    const url = `${BASE_URL}/search/products?q=${encodeURIComponent(termo)}&limit=10`;
    const res = http.get(url, parametros('GET /search/products'));

    const ok = check(res, {
        'busca: status 200': (r) => r.status === 200,
        'busca: encontrou resultados': (r) => r.status === 200 && r.json('total') > 0,
    });

    if (ok) {
        produtosEncontrados.add(res.json('total'));
    }

    return ok ? res.json('items') : [];
}

export function consultarProduto(id) {
    const res = http.get(`${BASE_URL}/products/${id}`, parametros('GET /products/:id'));

    check(res, {
        'detalhe: status 200': (r) => r.status === 200,
        'detalhe: produto correto': (r) => r.status === 200 && r.json('id') === id,
    });
}

export function criarProduto(token, produto) {
    const res = http.post(`${BASE_URL}/products`, JSON.stringify(produto), parametros('POST /products', token));

    const ok = check(res, { 'produto: status 201': (r) => r.status === 201 });

    return ok ? res.json('id') : null;
}
