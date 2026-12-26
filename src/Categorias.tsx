import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import './Produtos.css'

export interface Categoria {
  id: number
  nome: string
}

interface Props {
  categorias: Categoria[]
  podeGerenciar: boolean
  aoAtualizar: () => void
}

function Categorias({
  categorias,
  podeGerenciar,
  aoAtualizar,
}: Props) {
  const [nome, setNome] = useState('')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      await api('/categorias', {
        method: 'POST',
        body: { nome: nome.trim() },
      })

      setNome('')
      setAberto(false)
      setSucesso('Categoria cadastrada com sucesso!')
      aoAtualizar()
    } catch (erro) {
      setErro((erro as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  const filtradas = categorias.filter((categoria) =>
    categoria.nome.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <section className="table-panel">
      <div className="table-header">
        <h2>Categorias</h2>

        <div className="product-tools">
          <input
            type="search"
            placeholder="Buscar categoria"
            aria-label="Buscar categoria"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />

          {podeGerenciar && (
            <button
              className="refresh-button"
              onClick={() => setAberto(true)}
              disabled={aberto}
            >
              + Nova categoria
            </button>
          )}
        </div>
      </div>

      {erro && (
        <p className="product-error" role="alert">{erro}</p>
      )}

      {sucesso && (
        <p className="product-success" role="status">{sucesso}</p>
      )}

      {podeGerenciar && aberto && (
        <form className="product-form" onSubmit={cadastrar}>
          <h3>Cadastrar categoria</h3>

          <label>
            Nome da categoria
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Bebidas"
              required
            />
          </label>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setAberto(false)}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="refresh-button"
              disabled={salvando}
            >
              {salvando ? 'Salvando...' : 'Cadastrar'}
            </button>
          </div>
        </form>
      )}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nome</th>
            </tr>
          </thead>

          <tbody>
            {filtradas.map((categoria) => (
              <tr key={categoria.id}>
                <td>{categoria.id}</td>
                <td>{categoria.nome}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtradas.length === 0 && (
          <p className="empty-table">
            Nenhuma categoria encontrada.
          </p>
        )}
      </div>
    </section>
  )
}

export default Categorias