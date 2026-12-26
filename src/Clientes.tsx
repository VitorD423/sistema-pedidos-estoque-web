import { useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import './Produtos.css'

interface Endereco {
  cep: string
  rua: string
  numero: string
  complemento: string | null
  bairro: string
  cidade: string
  estado: string
}

export interface Cliente {
  id: number
  nomeCompleto: string
  email: string
  telefone: string
  enderecos: Endereco[]
}

interface Props {
  clientes: Cliente[]
  aoAtualizar: () => void
}

type Formulario = 'novo' | 'editar' | 'endereco' | null

function Clientes({ clientes, aoAtualizar }: Props) {
  const [busca, setBusca] = useState('')
  const [formulario, setFormulario] = useState<Formulario>(null)
  const [selecionadoId, setSelecionadoId] = useState<number | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const selecionado = clientes.find(
    (cliente) => cliente.id === selecionadoId
  )

  const filtrados = clientes.filter((cliente) =>
    `${cliente.nomeCompleto} ${cliente.email} ${cliente.telefone}`
      .toLowerCase()
      .includes(busca.toLowerCase())
  )

  function abrirNovo() {
    setSelecionadoId(null)
    setFormulario('novo')
    setErro('')
    setSucesso('')
  }

  function abrirEdicao(cliente: Cliente) {
    setSelecionadoId(cliente.id)
    setFormulario('editar')
    setErro('')
    setSucesso('')
  }

  function abrirEnderecos(cliente: Cliente) {
    setSelecionadoId(cliente.id)
    setFormulario(null)
    setErro('')
    setSucesso('')
  }

  async function executar(
    operacao: () => Promise<Cliente>,
    mensagem: string,
  ) {
    setSalvando(true)
    setErro('')
    setSucesso('')

    try {
      const cliente = await operacao()
      setSelecionadoId(cliente.id)
      setFormulario(null)
      setSucesso(mensagem)
      aoAtualizar()
    } catch (erro) {
      setErro((erro as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  async function salvarCliente(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    const dados = {
      nomeCompleto: String(form.get('nomeCompleto')).trim(),
      email: String(form.get('email')).trim(),
      telefone: String(form.get('telefone')).trim(),
    }

    if (formulario === 'novo') {
      await executar(
        () => api<Cliente>('/clientes', {
          method: 'POST',
          body: {
            ...dados,
            cpf: String(form.get('cpf')).trim(),
          },
        }),
        'Cliente cadastrado com sucesso!',
      )
    } else if (selecionado) {
      await executar(
        () => api<Cliente>(`/clientes/${selecionado.id}/dados`, {
          method: 'PUT',
          body: dados,
        }),
        'Dados atualizados com sucesso!',
      )
    }
  }

  async function salvarEndereco(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selecionado) return

    const form = new FormData(event.currentTarget)

    await executar(
      () => api<Cliente>(`/clientes/${selecionado.id}/enderecos`, {
        method: 'POST',
        body: {
          cep: String(form.get('cep')).trim(),
          rua: String(form.get('rua')).trim(),
          numero: String(form.get('numero')).trim(),
          complemento: String(form.get('complemento')).trim(),
          bairro: String(form.get('bairro')).trim(),
          cidade: String(form.get('cidade')).trim(),
          estado: String(form.get('estado')).trim().toUpperCase(),
        },
      }),
      'Endereço cadastrado com sucesso!',
    )
  }

  async function removerEndereco(indice: number) {
    if (!selecionado) return

    if (!window.confirm('Deseja remover este endereço?')) {
      return
    }

    await executar(
      () => api<Cliente>(
        `/clientes/${selecionado.id}/enderecos/${indice}`,
        { method: 'DELETE' },
      ),
      'Endereço removido com sucesso!',
    )
  }

  return (
    <section className="table-panel">
      <div className="table-header">
        <h2>Clientes cadastrados</h2>

        <div className="product-tools">
          <input
            type="search"
            placeholder="Buscar nome, e-mail ou telefone"
            aria-label="Buscar cliente"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />

          <button
            className="refresh-button"
            onClick={abrirNovo}
            disabled={salvando}
          >
            + Novo cliente
          </button>
        </div>
      </div>

      {erro && (
        <p className="product-error" role="alert">{erro}</p>
      )}

      {sucesso && (
        <p className="product-success" role="status">{sucesso}</p>
      )}

      {(formulario === 'novo' || formulario === 'editar') && (
        <form
          className="product-form"
          key={`${formulario}-${selecionadoId}`}
          onSubmit={salvarCliente}
        >
          <h3>
            {formulario === 'novo'
              ? 'Cadastrar cliente'
              : 'Atualizar dados do cliente'}
          </h3>

          <div className="product-form-grid">
            <label>
              Nome completo
              <input
                name="nomeCompleto"
                defaultValue={selecionado?.nomeCompleto ?? ''}
                required
              />
            </label>

            {formulario === 'novo' && (
              <label>
                CPF
                <input
                  name="cpf"
                  placeholder="000.000.000-00"
                  inputMode="numeric"
                  required
                />
              </label>
            )}

            <label>
              E-mail
              <input
                type="email"
                name="email"
                defaultValue={selecionado?.email ?? ''}
                required
              />
            </label>

            <label>
              Telefone
              <input
                type="tel"
                name="telefone"
                defaultValue={selecionado?.telefone ?? ''}
                required
              />
            </label>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setFormulario(null)}
              disabled={salvando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="refresh-button"
              disabled={salvando}
            >
              {salvando ? 'Salvando...' : 'Salvar cliente'}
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
              <th>E-mail</th>
              <th>Telefone</th>
              <th>Ações</th>
            </tr>
          </thead>

          <tbody>
            {filtrados.map((cliente) => (
              <tr key={cliente.id}>
                <td>{cliente.id}</td>
                <td>{cliente.nomeCompleto}</td>
                <td>{cliente.email}</td>
                <td>{cliente.telefone}</td>

                <td>
                  <div className="product-actions">
                    <button
                      className="secondary-button"
                      onClick={() => abrirEdicao(cliente)}
                      disabled={salvando}
                    >
                      Editar
                    </button>

                    <button
                      className="secondary-button"
                      onClick={() => abrirEnderecos(cliente)}
                      disabled={salvando}
                    >
                      Endereços
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtrados.length === 0 && (
          <p className="empty-table">Nenhum cliente encontrado.</p>
        )}
      </div>

      {selecionado && formulario !== 'editar' && (
        <div className="product-form">
          <div className="product-tools">
            <h3>Endereços de {selecionado.nomeCompleto}</h3>

            <button
              className="refresh-button"
              onClick={() => setFormulario('endereco')}
              disabled={salvando || formulario === 'endereco'}
            >
              + Adicionar endereço
            </button>

            <button
              className="secondary-button"
              disabled={salvando}
              onClick={() => {
                setSelecionadoId(null)
                setFormulario(null)
              }}
            >
              Fechar
            </button>
          </div>

          {formulario === 'endereco' && (
            <form
              className="product-form"
              onSubmit={salvarEndereco}
              key={selecionado.id}
            >
              <div className="product-form-grid">
                <label>
                  CEP
                  <input
                    name="cep"
                    placeholder="00000-000"
                    required
                  />
                </label>

                <label>
                  Rua
                  <input name="rua" required />
                </label>

                <label>
                  Número
                  <input name="numero" required />
                </label>

                <label>
                  Complemento
                  <input name="complemento" />
                </label>

                <label>
                  Bairro
                  <input name="bairro" required />
                </label>

                <label>
                  Cidade
                  <input name="cidade" required />
                </label>

                <label>
                  Estado
                  <select name="estado" defaultValue="" required>
                    <option value="" disabled>Selecione</option>

                    {[
                      'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF',
                      'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
                      'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS',
                      'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
                    ].map((uf) => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setFormulario(null)}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="refresh-button"
                  disabled={salvando}
                >
                  Salvar endereço
                </button>
              </div>
            </form>
          )}

          {selecionado.enderecos.length === 0 ? (
            <p>Nenhum endereço cadastrado.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Endereço</th>
                    <th>Bairro</th>
                    <th>Cidade/UF</th>
                    <th>CEP</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {selecionado.enderecos.map((endereco, indice) => (
                    <tr key={indice}>
                      <td>
                        {endereco.rua}, {endereco.numero}
                        {endereco.complemento
                          ? ` — ${endereco.complemento}`
                          : ''}
                      </td>
                      <td>{endereco.bairro}</td>
                      <td>{endereco.cidade}/{endereco.estado}</td>
                      <td>{endereco.cep}</td>

                      <td>
                        <button
                          className="secondary-button"
                          disabled={salvando}
                          onClick={() => removerEndereco(indice)}
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default Clientes