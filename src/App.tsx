import Dashboard from './Dashboard'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  autenticar,
  consultarSessao,
  encerrarSessao,
} from './sessao'
import type { Usuario } from './sessao'
import './App.css'

function App() {
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [verificando, setVerificando] = useState(true)

  useEffect(() => {
    let ativo = true

    consultarSessao()
      .then((sessao) => {
        if (ativo) setUsuario(sessao)
      })
      .catch(() => {
        if (ativo) setMensagem('Não foi possível conectar ao servidor.')
      })
      .finally(() => {
        if (ativo) setVerificando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setCarregando(true)
    setMensagem('')

    try {
      const sessao = await autenticar(login, senha)

      if (sessao) {
        setUsuario(sessao)
      } else {
        setMensagem('Usuário ou senha incorretos.')
      }
    } catch (erro) {
      setMensagem(
        erro instanceof Error
          ? erro.message
          : 'Erro ao conectar ao servidor.'
      )
    } finally {
      setSenha('')
      setCarregando(false)
    }
  }

  async function sair() {
    setCarregando(true)
    setMensagem('')

    try {
      await encerrarSessao()
      setUsuario(null)
      setLogin('')
    } catch {
      setMensagem('Não foi possível sair do sistema.')
    } finally {
      setCarregando(false)
    }
  }

  function senhaAlterada() {
    setLogin(usuario?.login ?? '')
    setSenha('')
    setMostrarSenha(false)
    setUsuario(null)
    setMensagem('Senha alterada com sucesso! Entre com a nova senha.')
  }

  if (verificando) {
    return (
      <main className="login-page">
        <section className="login-card">
          <p>Verificando sessão...</p>
        </section>
      </main>
    )
  }

  if (usuario) {
    return (
      <Dashboard
        usuario={usuario}
        sair={sair}
        aoAlterarSenha={senhaAlterada}
        carregando={carregando}
        mensagem={mensagem}
      />
    )
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand">
          <div className="brand-icon">PE</div>
          <span>Pedidos & Estoque</span>
        </div>

        <h1>Bem-vindo de volta</h1>

        <p className="subtitle">
          Acesse sua conta para gerenciar o sistema.
        </p>

        <form onSubmit={entrar}>
          <label htmlFor="login">Usuário</label>

          <input
            id="login"
            type="text"
            placeholder="Digite seu usuário"
            value={login}
            onChange={(event) => setLogin(event.target.value)}
            autoComplete="username"
            required
          />

          <label htmlFor="senha">Senha</label>

          <div className="password-field">
            <input
              id="senha"
              type={mostrarSenha ? 'text' : 'password'}
              placeholder="Digite sua senha"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setMostrarSenha(!mostrarSenha)}
            >
              {mostrarSenha ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <button
            className="login-button"
            type="submit"
            disabled={carregando}
          >
            {carregando ? 'Entrando...' : 'Entrar'}
          </button>

          {mensagem && (
            <p className="message" role="status">
              {mensagem}
            </p>
          )}
        </form>
      </section>
    </main>
  )
}

export default App
