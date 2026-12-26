import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import './Produtos.css'

export interface Produto {
  id: number
  sku: string
  nome: string
  marca: string
  embalagem: string
  preco: number
  status: string
  categoriaNome: string
}

interface Categoria {
  id: number
  nome: string
}

interface Props {
  produtos: Produto[]
  podeGerenciar: boolean
  aoAtualizar: () => void
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function Produtos({
  produtos,
  podeGerenciar,
  aoAtualizar,
}: Props) {
  const [busca, setBusca] = useState('')
  const [cadastroAberto, setCadastroAberto] = useState(false)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [tipoProduto, setTipoProduto] = useState('NAO_PERECIVEL')
  const [produtoEdicao, setProdutoEdicao] = useState<Produto | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [carregandoCategorias, setCarregandoCategorias] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const filtrados = produtos.filter((produto) =>
    `${produto.nome} ${produto.sku} ${produto.marca}`
      .toLowerCase()
      .includes(busca.toLowerCase())
  )

  async function abrirCadastro() {
    setCadastroAberto(true)
    setProdutoEdicao(null)
    setErro('')
    setSucesso('')
    setCarregandoCategorias(true)

    try {
      setCategorias(await api<Categoria[]>('/categorias'))
    } catch (erro) {
      setErro((erro as Error).message)
    } finally {
      setCarregandoCategorias(false)
    }
  }

  async function executar(
    operacao: () => Promise<unknown>,
    mensagem: string,
    concluir?: () => void,
  ) {
    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      await operacao()
      concluir?.()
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
      () => api('/produtos', {
        method: 'POST',
        body: {
          nome: String(form.get('nome')).trim(),
          marca: String(form.get('marca')).trim(),
          embalagem: String(form.get('embalagem')).trim(),
          preco: Number(form.get('preco')),
          tipoProduto,
          categoriaId: Number(form.get('categoriaId')),
          dataValidade: tipoProduto === 'PERECIVEL'
            ? form.get('dataValidade')
            : null,
        },
      }),
      'Produto cadastrado com sucesso!',
      () => setCadastroAberto(false),
    )
  }

  async function alterarPreco(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!produtoEdicao) return

    const form = new FormData(event.currentTarget)

    await executar(
      () => api(`/produtos/${produtoEdicao.id}/preco`, {
        method: 'PATCH',
        body: {
          preco: Number(form.get('preco')),
        },
      }),
      'Preço atualizado com sucesso!',
      () => setProdutoEdicao(null),
    )
  }

  async function alterarStatus(produto: Produto) {
    const acao = produto.status === 'ATIVO'
      ? 'desativar'
      : 'ativar'

    if (!window.confirm(`Deseja ${acao} ${produto.nome}?`)) {
      return
    }

    await executar(
      () => api(`/produtos/${produto.id}/${acao}`, {
        method: 'PATCH',
      }),
      'Status atualizado com sucesso!',
    )
  }

  return (
    <section className="table-panel">
      <div className="table-header">
        <h2>Produtos</h2>

        <div className="product-tools">
          <input
            type="search"
            aria-label="Buscar produtos"
            placeholder="Buscar nome, SKU ou marca"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />

          {podeGerenciar && (
            <button
              className="refresh-button"
              onClick={abrirCadastro}
              disabled={salvando || cadastroAberto}
            >
              + Novo produto
            </button>
          )}
        </div>
      </div>

      {erro && (
        <p className="product-error" role="alert">{erro}</p>
      )}

      {sucesso && (
        <p className="product-success" role="status">
          {sucesso}
        </p>
      )}

      {podeGerenciar && cadastroAberto && (
        <form className="product-form" onSubmit={cadastrar}>
          <h3>Cadastrar produto</h3>

          <div className="product-form-grid">
            <label>
              Nome
              <input name="nome" required />
            </label>

            <label>
              Marca
              <input name="marca" required />
            </label>

            <label>
              Embalagem
              <input name="embalagem" placeholder="Ex.: 1 kg" required />
            </label>

            <label>
              Preço (R$)
              <input
                name="preco"
                type="number"
                min="0.01"
                step="0.01"
                required
              />
            </label>

            <label>
              Tipo do produto
              <select
                value={tipoProduto}
                onChange={(e) => setTipoProduto(e.target.value)}
              >
                <option value="NAO_PERECIVEL">
                  Não perecível
                </option>
                <option value="PERECIVEL">
                  Perecível
                </option>
              </select>
            </label>

            <label>
              Categoria
              <select name="categoriaId" defaultValue="" required>
                <option value="" disabled>
                  {carregandoCategorias
                    ? 'Carregando...'
                    : 'Selecione uma categoria'}
                </option>

                {categorias.map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                  </option>
                ))}
              </select>
            </label>

            {tipoProduto === 'PERECIVEL' && (
              <label>
                Data de validade
                <input
                  name="dataValidade"
                  type="date"
                  required
                />
              </label>
            )}
          </div>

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
              type="submit"
              className="refresh-button"
              disabled={
                salvando ||
                carregandoCategorias ||
                categorias.length === 0
              }
            >
              {salvando ? 'Salvando...' : 'Cadastrar'}
            </button>
          </div>
        </form>
      )}

      {podeGerenciar && produtoEdicao && (
        <form
          key={produtoEdicao.id}
          className="product-form"
          onSubmit={alterarPreco}
        >
          <h3>Alterar preço: {produtoEdicao.nome}</h3>

          <label>
            Novo preço (R$)
            <input
              name="preco"
              type="number"
              defaultValue={produtoEdicao.preco}
              min="0.01"
              step="0.01"
              required
            />
          </label>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setProdutoEdicao(null)}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              className="refresh-button"
              type="submit"
              disabled={salvando}
            >
              Salvar preço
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
              <th>Marca</th>
              <th>Preço</th>
              <th>Status</th>
              {podeGerenciar && <th>Ações</th>}
            </tr>
          </thead>

          <tbody>
            {filtrados.map((produto) => (
              <tr key={produto.id}>
                <td>{produto.nome}</td>
                <td>{produto.sku}</td>
                <td>{produto.marca}</td>
                <td>{moeda.format(produto.preco)}</td>

                <td>
                  <span className={
                    produto.status === 'ATIVO'
                      ? 'status ativo'
                      : 'status inativo'
                  }>
                    {produto.status}
                  </span>
                </td>

                {podeGerenciar && (
                  <td>
                    <div className="product-actions">
                      <button
                        className="secondary-button"
                        disabled={salvando}
                        onClick={() => {
                          setCadastroAberto(false)
                          setProdutoEdicao(produto)
                        }}
                      >
                        Alterar preço
                      </button>

                      <button
                        className="secondary-button"
                        disabled={salvando}
                        onClick={() => alterarStatus(produto)}
                      >
                        {produto.status === 'ATIVO'
                          ? 'Desativar'
                          : 'Ativar'}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {filtrados.length === 0 && (
          <p className="empty-table">
            Nenhum produto encontrado.
          </p>
        )}
      </div>
    </section>
  )
}

export default Produtos