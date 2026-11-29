import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/config.js';
import { parametros } from '../helpers/http.js';

export function registrar(usuario) {
    const res = http.post(`${BASE_URL}/auth/register`, JSON.stringify(usuario), parametros('POST /auth/register'));

    return check(res, {
        'cadastro: status 201': (r) => r.status === 201,
        'cadastro: retornou o e-mail enviado': (r) => r.status === 201 && r.json('user.email') === usuario.email,
    });
}

export function login(email, password) {
    const res = http.post(`${BASE_URL}/auth/login`, JSON.stringify({ email, password }), parametros('POST /auth/login'));

    const ok = check(res, {
        'login: status 200': (r) => r.status === 200,
        'login: retornou token': (r) => r.status === 200 && !!r.json('token'),
    });

    return ok ? res.json('token') : null;
}
