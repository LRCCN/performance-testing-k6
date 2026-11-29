import http from 'k6/http';
import { fail } from 'k6';
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from '../config/config.js';
import { login } from '../services/auth.js';
import { criarProduto } from '../services/produtos.js';

export function prepararAmbiente() {
    const status = http.get(`${BASE_URL}/status`);
    if (status.status !== 200) {
        fail(`API indisponível em ${BASE_URL}`);
    }

    const token = login(ADMIN_EMAIL, ADMIN_PASSWORD);
    if (!token) {
        fail('Não foi possível autenticar o usuário administrador');
    }

    // produto com estoque alto para os pedidos não falharem por falta de estoque
    const produtoId = criarProduto(token, {
        name: `Produto Teste de Carga ${Date.now()}`,
        categoryId: 1,
        price: 99.9,
        stock: 1000000,
    });
    if (!produtoId) {
        fail('Não foi possível criar o produto usado no teste');
    }

    return { produtoId };
}
