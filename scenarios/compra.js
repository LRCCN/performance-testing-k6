import { group, sleep } from 'k6';
import { novoUsuario, proximaBusca, tempoDePensar } from '../helpers/dados.js';
import { registrar, login } from '../services/auth.js';
import { listarProdutos, consultarProduto } from '../services/produtos.js';
import { adicionarItem, consultarCarrinho } from '../services/carrinho.js';
import { criarPedido, listarPedidos, consultarPedido } from '../services/pedidos.js';
import { duracaoJornada } from '../metrics/metricas.js';

export function jornadaDeCompra(dados) {
    const inicio = Date.now();
    const usuario = novoUsuario();
    const busca = proximaBusca();
    let token;

    group('cadastro e login', () => {
        if (registrar(usuario)) {
            sleep(tempoDePensar());
            token = login(usuario.email, usuario.password);
        }
    });

    if (!token) {
        sleep(tempoDePensar());
        return;
    }
    sleep(tempoDePensar());

    group('escolha do produto', () => {
        const produtos = listarProdutos(busca.categoria);
        sleep(tempoDePensar());

        if (produtos.length > 0) {
            consultarProduto(produtos[Math.floor(Math.random() * produtos.length)].id);
            sleep(tempoDePensar());
        }
    });

    group('fechamento do pedido', () => {
        if (!adicionarItem(token, dados.produtoId, busca.quantidade)) {
            return;
        }
        sleep(tempoDePensar());

        consultarCarrinho(token);
        sleep(tempoDePensar());

        const pedidoId = criarPedido(token);
        sleep(tempoDePensar());

        listarPedidos(token);

        if (pedidoId) {
            sleep(tempoDePensar());
            consultarPedido(token, pedidoId);
        }
    });

    duracaoJornada.add(Date.now() - inicio);
    sleep(tempoDePensar());
}
