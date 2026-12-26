import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Produto } from './Produtos'
import { api } from './api'
import './Produtos.css'

export interface Estoque {
  produtoId: number
  sku: string
  nomeProduto: string
  quantidadeFisica: number
  quantidadeReservada: number
  quantidadeDisponivel: number
  estoqueMinimo: number
  localizacao: string
  precisaReposicao: boolean
}

interface Props {
  estoques: Estoque[]
  produtos: Produto[]
  podeGerenciar: boolean
  aoAtualizar: () => void
}

function Estoques({
  estoques,
  produtos,
  podeGerenciar,
  aoAtualizar,
}: Props) {
  const [busca, setBusca] = useState('')
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [entrada, setEntrada] = useState<Estoque | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const produtosSemEstoque = produtos.filter((produto) =>
    !estoques.some((estoque) =>
      estoque.produtoId === produto.id
    )
  )

  const filtrados = estoques.filter((estoque) =>
    `${estoque.nomeProduto} ${estoque.sku} ${estoque.localizacao}`
      .toLowerCase()
      .includes(busca.toLowerCase())
  )

  async function executar(
    operacao: () => Promise<unknown>,
    mensagem: string,
    concluir: () => void,
  ) {
    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      await operacao()
      concluir()
      setSucesso(mensagem)
      aoAtualizar()
    } catch (erro) {
      setErro((erro as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    await executar(
      () => api('/estoques', {
        method: 'POST',
        body: {
          produtoId: Number(form.get('produtoId')),
          quantidadeFisica: Number(form.get('quantidadeFisica')),
          estoqueMinimo: Number(form.get('estoqueMinimo')),
          localizacao: String(form.get('localizacao')).trim(),
        },
      }),
      'Estoque cadastrado com sucesso!',
      () => setCadastroAberto(false),
    )
  }

  async function registrarEntrada(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!entrada) return

    const form = new FormData(event.currentTarget)

    await executar(
      () => api(`/estoques/${entrada.produtoId}/entrada`, {
        method: 'PATCH',
        body: {
          quantidade: Number(form.get('quantidade')),
        },
      }),
      'Entrada registrada com sucesso!',
      () => setEntrada(null),
    )
  }

  return (
    <section className="table-panel">
      <div className="table-header">
        <h2>Controle de estoque</h2>

        <div className="product-tools">
          <input
            type="search"
            placeholder="Buscar produto, SKU ou local"
            aria-label="Buscar estoque"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />

          {podeGerenciar && (
            <button
              className="refresh-button"
              disabled={cadastroAberto || salvando}
              onClick={() => {
                setCadastroAberto(true)
                setEntrada(null)
              }}
            >
              + Novo estoque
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

      {podeGerenciar && cadastroAberto && (
        <form className="product-form" onSubmit={cadastrar}>
          <h3>Cadastrar estoque</h3>

          <div className="product-form-grid">
            <label>
              Produto
              <select name="produtoId" defaultValue="" required>
                <option value="" disabled>
                  Selecione um produto
                </option>

                {produtosSemEstoque.map((produto) => (
                  <option key={produto.id} value={produto.id}>
                    {produto.nome} — {produto.sku}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Quantidade física
              <input
                type="number"
                name="quantidadeFisica"
                min="0"
                step="1"
                required
              />
            </label>

            <label>
              Estoque mínimo
              <input
                type="number"
                name="estoqueMinimo"
                min="0"
                step="1"
                required
              />
            </label>

            <label>
              Localização
              <input
                name="localizacao"
                placeholder="Ex.: Prateleira B1"
                required
              />
            </label>
          </div>

          {produtosSemEstoque.length === 0 && (
            <p>Todos os produtos já possuem estoque cadastrado.</p>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setCadastroAberto(false)}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              className="refresh-button"
              type="submit"
              disabled={salvando || produtosSemEstoque.length === 0}
            >
              {salvando ? 'Salvando...' : 'Cadastrar'}
            </button>
          </div>
        </form>
      )}

      {podeGerenciar && entrada && (
        <form
          className="product-form"
          key={entrada.produtoId}
          onSubmit={registrarEntrada}
        >
          <h3>Registrar entrada: {entrada.nomeProduto}</h3>

          <p>Quantidade física atual: {entrada.quantidadeFisica}</p>

          <label>
            Quantidade de entrada
            <input
              name="quantidade"
              type="number"
              min="1"
              step="1"
              required
            />
          </label>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setEntrada(null)}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="refresh-button"
              disabled={salvando}
            >
              Registrar entrada
            </button>
          </div>
        </form>
      )}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>SKU</th>
              <th>Físico</th>
              <th>Reservado</th>
              <th>Disponível</th>
              <th>Mínimo</th>
              <th>Localização</th>
              <th>Situação</th>
              {podeGerenciar && <th>Ações</th>}
            </tr>
          </thead>

          <tbody>
            {filtrados.map((estoque) => (
              <tr key={estoque.produtoId}>
                <td>{estoque.nomeProduto}</td>
                <td>{estoque.sku}</td>
                <td>{estoque.quantidadeFisica}</td>
                <td>{estoque.quantidadeReservada}</td>
                <td>{estoque.quantidadeDisponivel}</td>
                <td>{estoque.estoqueMinimo}</td>
                <td>{estoque.localizacao}</td>

                <td>
                  <span className={
                    estoque.precisaReposicao
                      ? 'status inativo'
                      : 'status ativo'
                  }>
                    {estoque.precisaReposicao
                      ? 'REPOR'
                      : 'NORMAL'}
                  </span>
                </td>

                {podeGerenciar && (
                  <td>
                    <button
                      className="secondary-button"
                      disabled={salvando}
                      onClick={() => {
                        setCadastroAberto(false)
                        setEntrada(estoque)
                      }}
                    >
                      + Entrada
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {filtrados.length === 0 && (
          <p className="empty-table">
            Nenhum estoque encontrado.
          </p>
        )}
      </div>
    </section>
  )
}

export default Estoques