import { proximaBusca } from '../helpers/dados.js';
import { buscarProdutos, consultarProduto } from '../services/produtos.js';

// sem sleep: no modelo aberto quem dita o ritmo é a taxa de chegada
export function navegacaoCatalogo() {
    const busca = proximaBusca();
    const produtos = buscarProdutos(busca.termo);

    if (produtos.length > 0) {
        consultarProduto(produtos[0].id);
    }
}
