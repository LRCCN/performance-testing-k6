import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import { USER_PASSWORD } from '../config/config.js';

const usuarios = new SharedArray('usuarios', () => JSON.parse(open('../data/usuarios.json')));
const buscas = new SharedArray('buscas', () => JSON.parse(open('../data/buscas.json')));

export function proximaBusca() {
    return buscas[exec.scenario.iterationInTest % buscas.length];
}

export function novoUsuario() {
    const base = usuarios[exec.scenario.iterationInTest % usuarios.length];
    // timestamp + VU + iteração evitam e-mail repetido, inclusive entre execuções
    const sufixo = `${Date.now()}.${exec.vu.idInTest}.${exec.vu.iterationInInstance}.${Math.floor(Math.random() * 10000)}`;

    return {
        name: base.nome,
        email: `${base.prefixo}.${sufixo}@teste.com`,
        password: USER_PASSWORD,
    };
}

export function tempoDePensar(min = 1, max = 3) {
    return Math.random() * (max - min) + min;
}
