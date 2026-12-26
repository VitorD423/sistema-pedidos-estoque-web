import { obterCsrf } from './sessao'

interface Opcoes {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function api<T>(
  caminho: string,
  opcoes: Opcoes = {},
): Promise<T> {
  const method = opcoes.method ?? 'GET'

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (method !== 'GET') {
    headers['X-XSRF-TOKEN'] = await obterCsrf()
  }

  if (opcoes.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const resposta = await fetch(`/api${caminho}`, {
    method,
    headers,
    credentials: 'same-origin',
    redirect: 'manual',
    cache: 'no-store',
    signal: opcoes.signal,
    body: opcoes.body === undefined
      ? undefined
      : JSON.stringify(opcoes.body),
  })

  if (
    resposta.type === 'opaqueredirect' ||
    resposta.status === 401
  ) {
    throw new Error('Sua sessão expirou. Entre novamente.')
  }

  if (resposta.status === 403) {
    throw new Error('Você não tem permissão para esta operação.')
  }

  if (!resposta.ok) {
    if (resposta.status >= 500) {
      throw new Error('Erro interno do servidor.')
    }

    const erro = await resposta.json().catch(() => null)

    throw new Error(
      erro?.detail ??
      erro?.message ??
      'Não foi possível realizar a operação.'
    )
  }

  if (resposta.status === 204) {
    return undefined as T
  }

  return await resposta.json()
}