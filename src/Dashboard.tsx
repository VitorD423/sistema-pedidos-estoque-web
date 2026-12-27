import { useEffect, useState } from 'react'
import type { Usuario } from './sessao'
import { api } from './api'
import Produtos from './Produtos'
import type { Produto } from './Produtos'
import Categorias from './Categorias'
import type { Categoria } from './Categorias'
import Estoques from './Estoque'
import type { Estoque } from './Estoque'
import Clientes from './Clientes'
import type { Cliente } from './Clientes'
import Pedidos from './Pedidos'
import type { Pedido } from './Pedidos'
import Pagamentos from './Pagamento'
import Relatorios from './Relatorio'
import AlterarSenha from './AlterarSenha'
import './Dashboard.css'

type Pagina =
  | 'inicio'
  | 'produtos'
  | 'categorias'
  | 'estoque'
  | 'clientes'
  | 'pedidos'
  | 'pagamentos'
  | 'relatorios'
  | 'senha'

const paginas: {
  id: Pagina
  titulo: string
  apenasAdmin?: boolean
}[] = [
  { id: 'inicio', titulo: 'Visão geral' },
  { id: 'produtos', titulo: 'Produtos' },
  { id: 'categorias', titulo: 'Categorias' },
  { id: 'estoque', titulo: 'Estoque' },
  { id: 'clientes', titulo: 'Clientes' },
  { id: 'pedidos', titulo: 'Pedidos' },
  { id: 'pagamentos', titulo: 'Pagamentos' },
  { id: 'relatorios', titulo: 'Relatórios', apenasAdmin: true },
  { id: 'senha', titulo: 'Alterar senha' },
]

interface Dados {
  produtos: Produto[]
  categorias: Categoria[]
  clientes: Cliente[]
  pedidos: Pedido[]
  estoques: Estoque[]
  vendas: number | null
}

interface Props {
  usuario: Usuario
  sair: () => Promise<void>
  aoAlterarSenha: () => void
  carregando: boolean
  mensagem: string
}

const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function Dashboard({
  usuario,
  sair,
  aoAlterarSenha,
  carregando,
  mensagem,
}: Props) {
  const [pagina, setPagina] = useState<Pagina>('inicio')
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  const [atualizacao, setAtualizacao] = useState(0)
  const [carregandoDados, setCarregandoDados] = useState(true)

  const admin = usuario.perfil === 'ADMIN'

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal

    Promise.all([
      api<Produto[]>('/produtos', { signal }),
      api<Categoria[]>('/categorias', { signal }),
      api<Cliente[]>('/clientes', { signal }),
      api<Pedido[]>('/pedidos', { signal }),
      api<Estoque[]>('/estoques', { signal }),

      admin
        ? api<number>('/relatorios/vendas/total', { signal })
        : Promise.resolve(null),
    ])
      .then(([
        produtos,
        categorias,
        clientes,
        pedidos,
        estoques,
        vendas,
      ]) => {
        if (!signal.aborted) {
          setDados({
            produtos,
            categorias,
            clientes,
            pedidos,
            estoques,
            vendas,
          })
        }
      })
      .catch((erro) => {
        if (!signal.aborted) {
          setErro(erro.message)
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          setCarregandoDados(false)
        }
      })

    return () => controller.abort()
  }, [admin, atualizacao])

  function atualizar() {
    setErro('')
    setCarregandoDados(true)
    setAtualizacao((valor) => valor + 1)
  }

  const titulo = paginas.find(
    (item) => item.id === pagina
  )?.titulo

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="dashboard-brand">
          <div className="brand-icon">PE</div>
          <span>Pedidos & Estoque</span>
        </div>

        <nav className="dashboard-nav">
          {paginas
            .filter((item) => !item.apenasAdmin || admin)
            .map((item) => (
              <button
                key={item.id}
                className={pagina === item.id ? 'active' : ''}
                onClick={() => setPagina(item.id)}
              >
                {item.titulo}
              </button>
            ))}
        </nav>

        <div className="sidebar-footer">
          <strong>{usuario.login}</strong>
          <span>{usuario.perfil}</span>

          <button onClick={sair} disabled={carregando}>
            {carregando ? 'Saindo...' : 'Sair'}
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>{titulo}</h1>

            {pagina === 'inicio' && (
              <p>Bem-vindo, {usuario.login}.</p>
            )}
          </div>

          {pagina !== 'senha' && (
            <button
              className="refresh-button"
              onClick={atualizar}
              disabled={carregandoDados}
            >
              {carregandoDados ? 'Atualizando...' : 'Atualizar'}
            </button>
          )}
        </header>

        {mensagem && <p role="alert">{mensagem}</p>}
        {pagina !== 'senha' && erro && (
          <p className="dashboard-error" role="alert">{erro}</p>
        )}

        {pagina === 'senha' && (
          <AlterarSenha
            login={usuario.login}
            aoAlterarSenha={aoAlterarSenha}
            aoCancelar={() => setPagina('inicio')}
          />
        )}

        {pagina !== 'senha' && !dados && carregandoDados && (
          <p>Carregando dados...</p>
        )}

        {pagina !== 'senha' && dados && (
          <>
            {pagina === 'inicio' && (
              <section className="stats-grid">
                {admin && (
                  <article className="stat-card">
                    <span>Total de vendas</span>
                    <strong>{moeda.format(dados.vendas ?? 0)}</strong>
                  </article>
                )}

                <article className="stat-card">
                  <span>Produtos cadastrados</span>
                  <strong>{dados.produtos.length}</strong>
                </article>

                <article className="stat-card">
                  <span>Clientes</span>
                  <strong>{dados.clientes.length}</strong>
                </article>

                <article className="stat-card">
                  <span>Pedidos</span>
                  <strong>{dados.pedidos.length}</strong>
                </article>

                <article className="stat-card">
                  <span>Registros de estoque</span>
                  <strong>{dados.estoques.length}</strong>
                </article>
              </section>
            )}

            {(pagina === 'inicio' || pagina === 'produtos') && (
              <Produtos
                key={pagina}
                produtos={dados.produtos}
                podeGerenciar={admin && pagina === 'produtos'}
                aoAtualizar={atualizar}
              />
            )}

            {pagina === 'categorias' && (
              <Categorias
                categorias={dados.categorias}
                podeGerenciar={admin}
                aoAtualizar={atualizar}
              />
            )}

            {pagina === 'estoque' && (
              <Estoques
                estoques={dados.estoques}
                produtos={dados.produtos}
                podeGerenciar={admin}
                aoAtualizar={atualizar}
              />
            )}

            {pagina === 'clientes' && (
              <Clientes
                clientes={dados.clientes}
                aoAtualizar={atualizar}
              />
            )}

            {pagina === 'pedidos' && (
              <Pedidos
                pedidos={dados.pedidos}
                clientes={dados.clientes}
                produtos={dados.produtos}
                estoques={dados.estoques}
                atualizando={carregandoDados}
                aoAtualizar={atualizar}
              />
            )}

            {pagina === 'pagamentos' && (
              <Pagamentos
                pedidos={dados.pedidos}
                admin={admin}
                atualizando={carregandoDados}
                atualizacao={atualizacao}
                aoAtualizar={atualizar}
              />
            )}

            {pagina === 'relatorios' && admin && (
              <Relatorios
                atualizacao={atualizacao}
                produtos={dados.produtos}
              />
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Dashboard
