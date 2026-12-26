import { useEffect, useState } from 'react'
import { api } from './api'
import type { Estoque } from './Estoque'
import type { Produto } from './Produtos'
import './Relatorio.css'

interface DadosRelatorio {
  totalVendas: number
  pedidosPorStatus: Record<string, number>
  vendasPorSku: Record<string, number>
  reposicao: Estoque[]
}

interface Consulta {
  atualizacao: number
  dados: DadosRelatorio | null
  erro: string
}

interface Props {
  atualizacao: number
  produtos: Produto[]
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const statusPedidos = [
  {
    chave: 'PENDENTE',
    nome: 'Pendentes',
    cor: '#d97706',
  },
  {
    chave: 'AGUARDANDO_PAGAMENTO',
    nome: 'Aguardando pagamento',
    cor: '#2563eb',
  },
  {
    chave: 'CONFIRMADO',
    nome: 'Confirmados',
    cor: '#176b5b',
  },
  {
    chave: 'CANCELADO',
    nome: 'Cancelados',
    cor: '#dc6363',
  },
]

function Relatorios({ atualizacao, produtos }: Props) {
  const [consulta, setConsulta] = useState<Consulta | null>(null)

  const resultado =
    consulta?.atualizacao === atualizacao
      ? consulta
      : null

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal

    Promise.all([
      api<number>('/relatorios/vendas/total', { signal }),

      api<Record<string, number>>(
        '/relatorios/pedidos/status',
        { signal },
      ),

      api<Record<string, number>>(
        '/relatorios/vendas/sku',
        { signal },
      ),

      api<Estoque[]>(
        '/relatorios/estoques/reposicao',
        { signal },
      ),
    ])
      .then(([
        totalVendas,
        pedidosPorStatus,
        vendasPorSku,
        reposicao,
      ]) => {
        if (!signal.aborted) {
          setConsulta({
            atualizacao,
            dados: {
              totalVendas,
              pedidosPorStatus,
              vendasPorSku,
              reposicao,
            },
            erro: '',
          })
        }
      })
      .catch((erro) => {
        if (!signal.aborted) {
          setConsulta({
            atualizacao,
            dados: null,
            erro: erro.message,
          })
        }
      })

    return () => controller.abort()
  }, [atualizacao])

  if (!resultado) {
    return <p>Carregando relatórios...</p>
  }

  if (resultado.erro || !resultado.dados) {
    return (
      <p className="dashboard-error">
        {resultado.erro || 'Não foi possível carregar os relatórios.'}
      </p>
    )
  }

  const dados = resultado.dados

  const vendas = Object.entries(dados.vendasPorSku)
    .sort((a, b) => b[1] - a[1])

  const unidadesVendidas = vendas.reduce(
    (total, [, quantidade]) => total + quantidade,
    0
  )

  const maiorQuantidade = Math.max(
    1,
    ...vendas.map(([, quantidade]) => quantidade)
  )

  const maiorStatus = Math.max(
    1,
    ...Object.values(dados.pedidosPorStatus)
  )

  return (
    <div className="reports-page">
      <section className="stats-grid">
        <article className="stat-card">
          <span>Total de vendas confirmadas</span>
          <strong>{moeda.format(dados.totalVendas)}</strong>
        </article>

        <article className="stat-card">
          <span>Pedidos confirmados</span>
          <strong>
            {dados.pedidosPorStatus.CONFIRMADO ?? 0}
          </strong>
        </article>

        <article className="stat-card">
          <span>Unidades vendidas</span>
          <strong>{unidadesVendidas}</strong>
        </article>

        <article className="stat-card">
          <span>Produtos para reposição</span>
          <strong>{dados.reposicao.length}</strong>
        </article>
      </section>

      <div className="reports-grid">
        <section className="report-card">
          <h2>Pedidos por status</h2>

          {statusPedidos.map((status) => {
            const quantidade =
              dados.pedidosPorStatus[status.chave] ?? 0

            return (
              <div className="report-bar-item" key={status.chave}>
                <div className="report-bar-label">
                  <span>{status.nome}</span>
                  <strong>{quantidade}</strong>
                </div>

                <div className="report-bar-track">
                  <div
                    className="report-bar-fill"
                    style={{
                      width: `${quantidade / maiorStatus * 100}%`,
                      background: status.cor,
                    }}
                  />
                </div>
              </div>
            )
          })}
        </section>

        <section className="report-card">
          <h2>Unidades vendidas por produto</h2>

          {vendas.map(([sku, quantidade]) => {
            const produto = produtos.find(
              (item) => item.sku === sku
            )

            return (
              <div className="report-bar-item" key={sku}>
                <div className="report-bar-label">
                  <span>{produto?.nome ?? sku}</span>
                  <strong>{quantidade} un.</strong>
                </div>

                <div className="report-bar-track">
                  <div
                    className="report-bar-fill"
                    style={{
                      width: `${quantidade / maiorQuantidade * 100}%`,
                      background: '#176b5b',
                    }}
                  />
                </div>

                <small>{sku}</small>
              </div>
            )
          })}

          {vendas.length === 0 && (
            <p>Nenhuma venda confirmada.</p>
          )}
        </section>
      </div>

      <section className="table-panel">
        <div className="table-header">
          <h2>Produtos que precisam de reposição</h2>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>SKU</th>
                <th>Disponível</th>
                <th>Estoque mínimo</th>
                <th>Localização</th>
                <th>Situação</th>
              </tr>
            </thead>

            <tbody>
              {dados.reposicao.map((estoque) => (
                <tr key={estoque.produtoId}>
                  <td>{estoque.nomeProduto}</td>
                  <td>{estoque.sku}</td>
                  <td>{estoque.quantidadeDisponivel}</td>
                  <td>{estoque.estoqueMinimo}</td>
                  <td>{estoque.localizacao}</td>

                  <td>
                    <span className="status inativo">
                      REPOR
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {dados.reposicao.length === 0 && (
            <p className="empty-table">
              Nenhum produto precisa de reposição.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

export default Relatorios