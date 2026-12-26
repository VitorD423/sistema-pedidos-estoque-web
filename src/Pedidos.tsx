import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Cliente } from './Clientes'
import type { Produto } from './Produtos'
import type { Estoque } from './Estoque'
import { api } from './api'
import './Pedidos.css'

type StatusPedido =
  | 'PENDENTE'
  | 'AGUARDANDO_PAGAMENTO'
  | 'CONFIRMADO'
  | 'CANCELADO'

interface ItemPedido {
  produtoId: number
  sku: string
  nomeProduto: string
  quantidade: number
  precoUnitario: number
  subtotal: number
}

export interface Pedido {
  id: number
  clienteId: number
  clienteNome: string
  dataCriacao: string
  dataExpiracao: string | null
  status: StatusPedido
  total: number
  itens: ItemPedido[]
}

interface Props {
  pedidos: Pedido[]
  clientes: Cliente[]
  produtos: Produto[]
  estoques: Estoque[]
  atualizando: boolean
  aoAtualizar: () => void
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function dataFormatada(data: string) {
  const valor = new Date(data)

  return Number.isNaN(valor.getTime())
    ? data
    : valor.toLocaleString('pt-BR')
}

function Pedidos({
  pedidos,
  clientes,
  produtos,
  estoques,
  atualizando,
  aoAtualizar,
}: Props) {
  const [busca, setBusca] = useState('')
  const [novoAberto, setNovoAberto] = useState(false)
  const [selecionadoId, setSelecionadoId] = useState<number | null>(null)
  const [itemEdicao, setItemEdicao] = useState<ItemPedido | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const selecionado = pedidos.find(
    (pedido) => pedido.id === selecionadoId
  )

  const podeEditar = selecionado?.status === 'PENDENTE'

  const podeCancelar =
    selecionado?.status === 'PENDENTE' ||
    selecionado?.status === 'AGUARDANDO_PAGAMENTO'

  const bloqueado = salvando || atualizando

  const filtrados = pedidos.filter((pedido) =>
    `${pedido.id} ${pedido.clienteNome} ${pedido.status}`
      .toLowerCase()
      .includes(busca.toLowerCase())
  )

  const produtosDisponiveis = estoques.filter((estoque) =>
    estoque.quantidadeDisponivel > 0 &&
    produtos.some((produto) =>
      produto.id === estoque.produtoId &&
      produto.status === 'ATIVO'
    ) &&
    !selecionado?.itens.some(
      (item) => item.produtoId === estoque.produtoId
    )
  )

  async function executar(
    operacao: () => Promise<Pedido>,
    mensagem: string,
  ) {
    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      const pedido = await operacao()
      setSelecionadoId(pedido.id)
      setSucesso(mensagem)
      setNovoAberto(false)
      setItemEdicao(null)
      aoAtualizar()
    } catch (erro) {
      setErro((erro as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  async function criarPedido(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    await executar(
      () => api<Pedido>('/pedidos', {
        method: 'POST',
        body: {
          clienteId: Number(form.get('clienteId')),
        },
      }),
      'Pedido criado com sucesso!',
    )
  }

  async function adicionarItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selecionado) return

    const form = new FormData(event.currentTarget)

    await executar(
      () => api<Pedido>(`/pedidos/${selecionado.id}/itens`, {
        method: 'POST',
        body: {
          produtoId: Number(form.get('produtoId')),
          quantidade: Number(form.get('quantidade')),
        },
      }),
      'Item adicionado ao pedido!',
    )
  }

  async function alterarQuantidade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selecionado || !itemEdicao) return

    const form = new FormData(event.currentTarget)

    await executar(
      () => api<Pedido>(
        `/pedidos/${selecionado.id}/itens/${itemEdicao.produtoId}/quantidade`,
        {
          method: 'PATCH',
          body: {
            quantidade: Number(form.get('quantidade')),
          },
        },
      ),
      'Quantidade atualizada!',
    )
  }

  async function removerItem(item: ItemPedido) {
    if (!selecionado) return

    if (!window.confirm(`Remover ${item.nomeProduto} do pedido?`)) {
      return
    }

    await executar(
      () => api<Pedido>(
        `/pedidos/${selecionado.id}/itens/${item.produtoId}`,
        { method: 'DELETE' },
      ),
      'Item removido do pedido!',
    )
  }

  async function finalizarPedido() {
    if (!selecionado) return

    if (!window.confirm('Finalizar o pedido e aguardar pagamento?')) {
      return
    }

    await executar(
      () => api<Pedido>(
        `/pedidos/${selecionado.id}/finalizar`,
        { method: 'PATCH' },
      ),
      'Pedido finalizado. Aguardando pagamento.',
    )
  }

  async function cancelarPedido() {
    if (!selecionado) return

    if (!window.confirm('Deseja cancelar este pedido?')) {
      return
    }

    await executar(
      () => api<Pedido>(
        `/pedidos/${selecionado.id}/cancelar`,
        { method: 'PATCH' },
      ),
      'Pedido cancelado com sucesso!',
    )
  }

  function abrirPedido(pedido: Pedido) {
    setSelecionadoId(pedido.id)
    setNovoAberto(false)
    setItemEdicao(null)
    setErro('')
    setSucesso('')
  }

  return (
    <div className="pedidos-page">
      <section className="table-panel">
        <div className="table-header">
          <h2>Pedidos cadastrados</h2>

          <div className="product-tools">
            <input
              type="search"
              placeholder="Buscar pedido, cliente ou status"
              aria-label="Buscar pedido"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />

            <button
              className="refresh-button"
              disabled={bloqueado}
              onClick={() => {
                setNovoAberto(true)
                setSelecionadoId(null)
                setItemEdicao(null)
              }}
            >
              + Novo pedido
            </button>
          </div>
        </div>

        {erro && (
          <p className="product-error" role="alert">{erro}</p>
        )}

        {sucesso && (
          <p className="product-success" role="status">{sucesso}</p>
        )}

        {novoAberto && (
          <form className="product-form" onSubmit={criarPedido}>
            <h3>Criar pedido</h3>

            <label>
              Cliente
              <select name="clienteId" defaultValue="" required>
                <option value="" disabled>
                  Selecione o cliente
                </option>

                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nomeCompleto}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setNovoAberto(false)}
                disabled={salvando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="refresh-button"
                disabled={bloqueado || clientes.length === 0}
              >
                Criar pedido
              </button>
            </div>
          </form>
        )}

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Data</th>
                <th>Status</th>
                <th>Total</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {filtrados.map((pedido) => (
                <tr key={pedido.id}>
                  <td>#{pedido.id}</td>
                  <td>{pedido.clienteNome}</td>
                  <td>{dataFormatada(pedido.dataCriacao)}</td>

                  <td>
                    <span
                      className={`status pedido-${pedido.status.toLowerCase()}`}
                    >
                      {pedido.status.replace('_', ' ')}
                    </span>
                  </td>

                  <td>{moeda.format(pedido.total)}</td>

                  <td>
                    <button
                      className="secondary-button"
                      onClick={() => abrirPedido(pedido)}
                      disabled={salvando}
                    >
                      Detalhes
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtrados.length === 0 && (
            <p className="empty-table">Nenhum pedido encontrado.</p>
          )}
        </div>
      </section>

      {selecionado && (
        <section className="table-panel">
          <div className="table-header">
            <h2>Pedido #{selecionado.id}</h2>

            <button
              className="secondary-button"
              disabled={salvando}
              onClick={() => setSelecionadoId(null)}
            >
              Fechar
            </button>
          </div>

          <div className="pedido-resumo">
            <p>Cliente: <strong>{selecionado.clienteNome}</strong></p>
            <p>Status: <strong>{selecionado.status.replace('_', ' ')}</strong></p>

            {podeCancelar && selecionado.dataExpiracao && (
              <p>
                Expira em: {dataFormatada(selecionado.dataExpiracao)}
              </p>
            )}

            <strong className="pedido-total">
              Total: {moeda.format(selecionado.total)}
            </strong>
          </div>

          {podeEditar && (
            <form className="product-form" onSubmit={adicionarItem}>
              <h3>Adicionar produto</h3>

              <div className="product-form-grid">
                <label>
                  Produto
                  <select name="produtoId" defaultValue="" required>
                    <option value="" disabled>
                      Selecione um produto
                    </option>

                    {produtosDisponiveis.map((estoque) => (
                      <option
                        key={estoque.produtoId}
                        value={estoque.produtoId}
                      >
                        {estoque.nomeProduto} — {estoque.quantidadeDisponivel} disponíveis
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Quantidade
                  <input
                    type="number"
                    name="quantidade"
                    min="1"
                    step="1"
                    required
                  />
                </label>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="refresh-button"
                  disabled={bloqueado || produtosDisponiveis.length === 0}
                >
                  Adicionar item
                </button>
              </div>
            </form>
          )}

          {podeEditar && itemEdicao && (
            <form
              className="product-form"
              key={itemEdicao.produtoId}
              onSubmit={alterarQuantidade}
            >
              <h3>Alterar quantidade de {itemEdicao.nomeProduto}</h3>

              <label>
                Nova quantidade
                <input
                  name="quantidade"
                  type="number"
                  min="1"
                  step="1"
                  defaultValue={itemEdicao.quantidade}
                  required
                />
              </label>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setItemEdicao(null)}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="refresh-button"
                  disabled={bloqueado}
                >
                  Salvar quantidade
                </button>
              </div>
            </form>
          )}

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Quantidade</th>
                  <th>Preço unitário</th>
                  <th>Subtotal</th>
                  {podeEditar && <th>Ações</th>}
                </tr>
              </thead>

              <tbody>
                {selecionado.itens.map((item) => (
                  <tr key={item.produtoId}>
                    <td>{item.nomeProduto}</td>
                    <td>{item.quantidade}</td>
                    <td>{moeda.format(item.precoUnitario)}</td>
                    <td>{moeda.format(item.subtotal)}</td>

                    {podeEditar && (
                      <td>
                        <div className="product-actions">
                          <button
                            className="secondary-button"
                            disabled={bloqueado}
                            onClick={() => setItemEdicao(item)}
                          >
                            Alterar quantidade
                          </button>

                          <button
                            className="secondary-button"
                            disabled={bloqueado}
                            onClick={() => removerItem(item)}
                          >
                            Remover
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {selecionado.itens.length === 0 && (
              <p className="empty-table">Pedido sem itens.</p>
            )}
          </div>

          <div className="pedido-actions">
            {podeCancelar && (
              <button
                className="danger-button"
                disabled={bloqueado}
                onClick={cancelarPedido}
              >
                Cancelar pedido
              </button>
            )}

            {podeEditar && (
              <button
                className="refresh-button"
                onClick={finalizarPedido}
                disabled={bloqueado || selecionado.itens.length === 0}
              >
                Finalizar pedido
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

export default Pedidos