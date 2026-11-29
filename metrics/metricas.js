import { Counter, Rate, Trend } from 'k6/metrics';

export const pedidosCriados = new Counter('pedidos_criados');
export const falhaPedidos = new Rate('taxa_falha_pedidos');
export const duracaoJornada = new Trend('duracao_jornada_compra', true);
export const produtosEncontrados = new Trend('produtos_encontrados_busca');
