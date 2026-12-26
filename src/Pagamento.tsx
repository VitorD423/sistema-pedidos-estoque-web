import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Pedido } from './Pedidos'
import { api } from './api'

interface Pagamento {
  id: number
  pedidoId: number
  valor: number
  formaPagamento: string
  dataCriacao: string
  status: string
  statusPedido: string
}

interface Consulta {
  pedidoId: number
  atualizacao: number
  pagamentos: Pagamento[]
  erro: string
}

interface Props {
  pedidos: Pedido[]
  admin: boolean
  atualizando: boolean
  atualizacao: number
  aoAtualizar: () => void
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function Pagamentos({
  pedidos,
  admin,
  atualizando,
  atualizacao,
  aoAtualizar,
}: Props) {
  const [pedidoId, setPedidoId] = useState<number | null>(null)
  const [consulta, setConsulta] = useState<Consulta | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const pedido = pedidos.find(
    (item) => item.id === pedidoId
  )

  const consultaAtual =
    consulta?.pedidoId === pedidoId &&
    consulta.atualizacao === atualizacao
      ? consulta
      : null

  const pagamentos = consultaAtual?.pagamentos ?? []

  const carregando =
    pedidoId !== null && consultaAtual === null

  const bloqueado = salvando || atualizando || carregando

  const podeCadastrar =
    pedido?.status === 'AGUARDANDO_PAGAMENTO' &&
    consultaAtual !== null &&
    !consultaAtual.erro &&
    !pagamentos.some((pagamento) =>
      pagamento.status === 'PENDENTE' ||
      pagamento.status === 'APROVADO'
    )

  useEffect(() => {
    if (pedidoId === null) return

    const controller = new AbortController()

    api<Pagamento[]>(`/pagamentos/pedido/${pedidoId}`, {
      signal: controller.signal,
    })
      .then((resultado) => {
        if (!controller.signal.aborted) {
          setConsulta({
            pedidoId,
            atualizacao,
            pagamentos: resultado,
            erro: '',
          })
        }
      })
      .catch((erro) => {
        if (!controller.signal.aborted) {
          setConsulta({
            pedidoId,
            atualizacao,
            pagamentos: [],
            erro: erro.message,
          })
        }
      })

    return () => controller.abort()
  }, [pedidoId, atualizacao])

  async function executar(
    operacao: () => Promise<Pagamento>,
    mensagem: string,
  ) {
    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      await operacao()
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

    if (!pedido) return

    const form = new FormData(event.currentTarget)

    await executar(
      () => api<Pagamento>('/pagamentos', {
        method: 'POST',
        body: {
          pedidoId: pedido.id,
          formaPagamento: form.get('formaPagamento'),
        },
      }),
      'Pagamento criado com sucesso!',
    )
  }

  async function alterarStatus(
    pagamento: Pagamento,
    acao: 'aprovar' | 'recusar' | 'reembolsar',
  ) {
    if (!window.confirm(
      `Deseja ${acao} este pagamento de ${moeda.format(pagamento.valor)}?`
    )) {
      return
    }

    await executar(
      () => api<Pagamento>(
        `/pagamentos/${pagamento.id}/${acao}`,
        { method: 'PATCH' },
      ),
      acao === 'aprovar'
        ? 'Pagamento aprovado! Pedido confirmado.'
        : acao === 'recusar'
          ? 'Pagamento recusado.'
          : 'Pagamento reembolsado com sucesso!',
    )
  }

  return (
    <div className="pedidos-page">
      <section className="table-panel">
        <div className="table-header">
          <h2>Gerenciar pagamentos</h2>
        </div>

        <div className="product-form">
          <label>
            Selecionar pedido
            <select
              value={pedidoId ?? ''}
              disabled={salvando}
              onChange={(e) => {
                setPedidoId(
                  e.target.value
                    ? Number(e.target.value)
                    : null
                )
                setErro('')
                setSucesso('')
              }}
            >
              <option value="">Selecione um pedido</option>

              {[...pedidos]
                .sort((a, b) => b.id - a.id)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    #{item.id} — {item.clienteNome} — {moeda.format(item.total)}
                    {' — '}{item.status.replace('_', ' ')}
                  </option>
                ))}
            </select>
          </label>
        </div>

        {erro && (
          <p className="product-error" role="alert">{erro}</p>
        )}

        {consultaAtual?.erro && (
          <p className="product-error" role="alert">
            {consultaAtual.erro}
          </p>
        )}

        {sucesso && (
          <p className="product-success" role="status">{sucesso}</p>
        )}

        {pedido && (
          <div className="pedido-resumo">
            <p>Pedido: <strong>#{pedido.id}</strong></p>
            <p>Cliente: <strong>{pedido.clienteNome}</strong></p>
            <p>Status: <strong>{pedido.status.replace('_', ' ')}</strong></p>

            <strong className="pedido-total">
              Total: {moeda.format(pedido.total)}
            </strong>
          </div>
        )}

        {podeCadastrar && (
          <form className="product-form" onSubmit={cadastrar}>
            <h3>Novo pagamento</h3>

            <p>
              Pagamento simulado. Nenhuma cobrança real será efetuada.
            </p>

            <label>
              Forma de pagamento
              <select name="formaPagamento" required>
                <option value="PIX">PIX</option>
                <option value="CARTAO_CREDITO">
                  Cartão de crédito
                </option>
                <option value="CARTAO_DEBITO">
                  Cartão de débito
                </option>
              </select>
            </label>

            <div className="form-actions">
              <button
                type="submit"
                className="refresh-button"
                disabled={bloqueado}
              >
                {salvando ? 'Salvando...' : 'Criar pagamento'}
              </button>
            </div>
          </form>
        )}

        {carregando && (
          <p className="empty-table">Consultando pagamentos...</p>
        )}

        {consultaAtual && !consultaAtual.erro && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Pagamento</th>
                  <th>Forma</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {pagamentos.map((pagamento) => (
                  <tr key={pagamento.id}>
                    <td>#{pagamento.id}</td>

                    <td>
                      {pagamento.formaPagamento.replace(/_/g, ' ')}
                    </td>

                    <td>{moeda.format(pagamento.valor)}</td>

                    <td>
                      <span className={
                        pagamento.status === 'APROVADO'
                          ? 'status ativo'
                          : pagamento.status === 'PENDENTE'
                            ? 'status pedido-pendente'
                            : 'status inativo'
                      }>
                        {pagamento.status}
                      </span>
                    </td>

                    <td>
                      <div className="product-actions">
                        {pagamento.status === 'PENDENTE' &&
                          pedido?.status === 'AGUARDANDO_PAGAMENTO' && (
                            <>
                              <button
                                className="refresh-button"
                                disabled={bloqueado}
                                onClick={() => alterarStatus(
                                  pagamento,
                                  'aprovar'
                                )}
                              >
                                Aprovar
                              </button>

                              <button
                                className="danger-button"
                                disabled={bloqueado}
                                onClick={() => alterarStatus(
                                  pagamento,
                                  'recusar'
                                )}
                              >
                                Recusar
                              </button>
                            </>
                        )}

                        {admin &&
                          pagamento.status === 'APROVADO' &&
                          pedido?.status === 'CONFIRMADO' && (
                            <button
                              className="danger-button"
                              disabled={bloqueado}
                              onClick={() => alterarStatus(
                                pagamento,
                                'reembolsar'
                              )}
                            >
                              Reembolsar
                            </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {pagamentos.length === 0 && (
              <p className="empty-table">
                Nenhum pagamento registrado para este pedido.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

export default Pagamentos