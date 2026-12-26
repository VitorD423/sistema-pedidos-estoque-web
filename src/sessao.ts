export interface Usuario {
  login: string
  perfil: 'ADMIN' | 'OPERADOR'
}

export async function obterCsrf(): Promise<string> {
  const resposta = await fetch('/api/sessao/csrf', {
    credentials: 'same-origin',
    cache: 'no-store',
  })

  if (!resposta.ok) {
    throw new Error('Não foi possível conectar ao servidor.')
  }

  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith('XSRF-TOKEN='))

  if (!cookie) {
    throw new Error('Token de segurança não encontrado.')
  }

  return decodeURIComponent(cookie.substring('XSRF-TOKEN='.length))
}

export async function consultarSessao(): Promise<Usuario | null> {
  const resposta = await fetch('/api/sessao/usuario', {
    credentials: 'same-origin',
    redirect: 'manual',
    cache: 'no-store',
  })

  if (
    resposta.type === 'opaqueredirect' ||
    resposta.status === 401 ||
    resposta.status === 403
  ) {
    return null
  }

  if (!resposta.ok) {
    throw new Error('Não foi possível consultar a sessão.')
  }

  return await resposta.json()
}

export async function autenticar(
  login: string,
  senha: string,
): Promise<Usuario | null> {
  const token = await obterCsrf()

  const resposta = await fetch('/api/login', {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'manual',

    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-XSRF-TOKEN': token,
    },

    body: new URLSearchParams({
      username: login,
      password: senha,
    }),
  })

  if (!resposta.ok && resposta.type !== 'opaqueredirect') {
    throw new Error('Não foi possível realizar a autenticação.')
  }

  const usuario = await consultarSessao()

  if (
    usuario &&
    usuario.login.toLowerCase() === login.trim().toLowerCase()
  ) {
    return usuario
  }

  return null
}

export async function encerrarSessao(): Promise<void> {
  const token = await obterCsrf()

  const resposta = await fetch('/api/logout', {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'manual',

    headers: {
      'X-XSRF-TOKEN': token,
    },
  })

  if (!resposta.ok && resposta.type !== 'opaqueredirect') {
    throw new Error('Não foi possível encerrar a sessão.')
  }

  if (await consultarSessao()) {
    throw new Error('A sessão continua ativa.')
  }
}