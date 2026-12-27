# Pedidos & Estoque — Painel web

Painel em React e TypeScript para acompanhar uma venda desde a escolha dos produtos até a confirmação do pagamento. A tela de estoque distingue as unidades físicas, reservadas e disponíveis para que o operador saiba quanto ainda pode vender.

![Visão geral do painel de demonstração com vendas confirmadas, pedidos e catálogo de produtos](docs/imagens/visao-geral.webp)

### Um pedido na prática

1. O operador seleciona o cliente, adiciona os produtos e confere o total. Cada item preserva o preço praticado no pedido.
2. Ao finalizar, o pedido passa a **Aguardando pagamento**. Uma tentativa de pagamento simulada pode ser aprovada ou recusada.
3. A aprovação confirma o pedido. Se o administrador reembolsar o pagamento, o pedido é cancelado e as unidades voltam ao estoque.

[Conheça a API Java e seus 116 testes](https://github.com/VitorD423/sistema-pedidos-estoque-api) · [Execute o painel localmente](#como-executar)

## Tecnologias

- React
- TypeScript
- Vite
- CSS
- Fetch API
- ESLint
- Git e GitHub

## Funcionalidades

- Login e logout integrados ao Spring Security.
- Alteração da própria senha pelo painel, disponível para ADMIN e OPERADOR, com novo login obrigatório após a alteração.
- Controle de acesso por perfil de usuário.
- Dashboard com informações reais da API.
- Cadastro e gerenciamento de produtos.
- Cadastro de categorias.
- Controle de estoque e entrada de mercadorias.
- Cadastro de clientes e gerenciamento de endereços.
- Criação de pedidos e gerenciamento de itens.
- Pagamentos simulados, aprovação, recusa e reembolso.
- Relatórios administrativos com gráficos.
- Layout responsivo.

## Segurança

A aplicação utiliza autenticação por sessão, proteção CSRF e controle de acesso baseado nos perfis ADMIN e OPERADOR.

As permissões são verificadas pelo backend. O frontend adapta a interface de acordo com o perfil autenticado.

## Backend

O código da API está disponível em:

https://github.com/VitorD423/sistema-pedidos-estoque-api

## Como executar

### Pré-requisitos

- Node.js compatível com a versão do Vite utilizada.
- npm.
- Backend Spring Boot em execução na porta 8080.
- Banco Oracle configurado conforme as instruções do backend.

### Instalar dependências

```powershell
npm.cmd ci
```

### Iniciar o frontend

```powershell
npm.cmd run dev
```

Acesse:

http://localhost:5173/

Durante o desenvolvimento, o proxy do Vite encaminha as chamadas de /api para o backend em http://localhost:8080.

### Gerar a build

```powershell
npm.cmd run build
```

### Verificar o código com ESLint

```powershell
npm.cmd run lint
```

## Validação

- Compilação TypeScript aprovada.
- Build Vite aprovada.
- ESLint aprovado.
- 116 testes automatizados aprovados no backend.
- Fluxos principais e alteração de senha dos dois perfis validados manualmente pela interface.

## Status do projeto

Primeira versão funcional do sistema full stack.

Projeto desenvolvido para fins educacionais e de portfólio. Os pagamentos são simulados. A configuração atual utiliza um ambiente local de desenvolvimento e ainda requer configurações específicas para implantação em produção.

## Autor

**Vitor Diego**

Estudante de Análise e Desenvolvimento de Sistemas.

GitHub: https://github.com/VitorD423
