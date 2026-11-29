// monta os parâmetros das requisições. A tag "name" agrupa as métricas por endpoint
export function parametros(nome, token) {
    const headers = { 'Content-Type': 'application/json' };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    return { headers, tags: { name: nome } };
}
