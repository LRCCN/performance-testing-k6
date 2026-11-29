import { sleep } from 'k6';
import { thresholdsPorEndpoint } from '../config/config.js';
import { prepararAmbiente } from '../helpers/preparacao.js';
import { novoUsuario, proximaBusca } from '../helpers/dados.js';
import { registrar, login } from '../services/auth.js';
import { listarProdutos, buscarProdutos, consultarProduto } from '../services/produtos.js';
import { adicionarItem } from '../services/carrinho.js';
import { criarPedido, listarPedidos } from '../services/pedidos.js';

const DURACAO = __ENV.DURACAO || '30s';

// cada iteração faz 6 requisições, então a taxa total fica em torno de 6x o target
const patamares = [1, 4, 8, 14, 20];

export const options = {
    scenarios: {
        gargalos: {
            executor: 'ramping-arrival-rate',
            startRate: 1,
            timeUnit: '1s',
            preAllocatedVUs: 50,
            maxVUs: 300,
            stages: [
                ...patamares.flatMap((target) => [
                    { duration: '10s', target },
                    { duration: DURACAO, target },
                ]),
                { duration: '10s', target: 0 },
            ],
        },
    },
    thresholds: thresholdsPorEndpoint([
        'GET /products',
        'GET /products/:id',
        'GET /search/products',
        'POST /cart/items',
        'POST /orders',
        'GET /orders',
    ]),
};

export function setup() {
    return prepararAmbiente();
}

// cada VU mantém o próprio token para não dividir carrinho com os outros
let token;

export default function (dados) {
    if (!token) {
        const usuario = novoUsuario();
        if (registrar(usuario)) {
            token = login(usuario.email, usuario.password);
        }
        if (!token) {
            sleep(1);
            return;
        }
    }

    const busca = proximaBusca();

    listarProdutos(busca.categoria);
    buscarProdutos(busca.termo);
    consultarProduto(dados.produtoId);
    adicionarItem(token, dados.produtoId, 1);
    criarPedido(token);
    listarPedidos(token);
}
