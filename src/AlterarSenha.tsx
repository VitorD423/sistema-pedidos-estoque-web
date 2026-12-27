import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import './AlterarSenha.css'

interface Props {
  login: string
  aoAlterarSenha: () => void
  aoCancelar: () => void
}

function AlterarSenha({
  login,
  aoAlterarSenha,
  aoCancelar,
}: Props) {
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')

    if (
      novaSenha.trim().length === 0 ||
      novaSenha.length < 12 ||
      new TextEncoder().encode(novaSenha).length > 72
    ) {
      setErro('A nova senha deve ter pelo menos 12 caracteres e no máximo 72 bytes.')
      return
    }

    if (novaSenha !== confirmacao) {
      setErro('A confirmação da nova senha não confere.')
      return
    }

    if (novaSenha === senhaAtual) {
      setErro('A nova senha deve ser diferente da atual.')
      return
    }

    setSalvando(true)

    try {
      await api<void>('/sessao/senha', {
        method: 'PATCH',
        body: {
          senhaAtual,
          novaSenha,
          confirmacaoNovaSenha: confirmacao,
        },
      })

      setSenhaAtual('')
      setNovaSenha('')
      setConfirmacao('')
      aoAlterarSenha()
    } catch (falha) {
      setSenhaAtual('')
      setErro(
        falha instanceof Error
          ? falha.message
          : 'Não foi possível alterar a senha.',
      )
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section className="senha-panel">
      <h2>Segurança da conta</h2>
      <p className="senha-info">
        Após a alteração, você precisará entrar novamente no sistema.
      </p>

      <form onSubmit={salvar} aria-label="Alterar senha">
        <label htmlFor="senha-login">Usuário</label>
        <input
          id="senha-login"
          name="username"
          value={login}
          autoComplete="username"
          readOnly
        />

        <label htmlFor="senha-atual">Senha atual</label>
        <input
          id="senha-atual"
          name="current-password"
          type="password"
          value={senhaAtual}
          onChange={(event) => setSenhaAtual(event.target.value)}
          autoComplete="current-password"
          disabled={salvando}
          required
        />

        <label htmlFor="nova-senha">Nova senha</label>
        <input
          id="nova-senha"
          name="new-password"
          type="password"
          autoComplete="new-password"
          aria-describedby="senha-requisitos"
          value={novaSenha}
          onChange={(event) => setNovaSenha(event.target.value)}
          minLength={12}
          disabled={salvando}
          required
        />
        <p id="senha-requisitos" className="senha-requisitos">
          Mínimo de 12 caracteres e máximo de 72 bytes.
        </p>

        <label htmlFor="confirmacao-senha">Confirme a nova senha</label>
        <input
          id="confirmacao-senha"
          name="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmacao}
          onChange={(event) => setConfirmacao(event.target.value)}
          disabled={salvando}
          required
        />

        {erro && (
          <p className="dashboard-error" role="alert">{erro}</p>
        )}

        <div className="senha-acoes">
          <button
            type="button"
            className="secondary-button"
            disabled={salvando}
            onClick={aoCancelar}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="refresh-button"
            disabled={salvando}
          >
            {salvando ? 'Salvando...' : 'Alterar senha'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default AlterarSenha
