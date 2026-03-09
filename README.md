# ⚽ FIFA21 Admin Dashboard

Painel administrativo em **Angular 21** para explorar dados do FIFA 21 com foco em produtividade: autenticação, listagens performáticas, filtros, ordenação e páginas de detalhe.

![Angular](https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Material](https://img.shields.io/badge/UI-Angular%20Material-3F51B5)
![License](https://img.shields.io/badge/license-Private-lightgrey)

---

## ✨ Funcionalidades

- 🔐 **Autenticação completa**: login, cadastro, recuperação, reset e confirmação de email.
- 🧑‍💼 **Players**: paginação server-side, busca com debounce, filtros por posição, ordenação e persistência de estado em sessão.
- 🛡️ **Teams**: tabela paginada com ordenação, busca e navegação para detalhes do time.
- 🧠 **Best Squad**: visualização de elenco ideal com filtros rápidos no cliente.
- 🖼️ **Fallback de mídia** para imagens de jogadores, clubes e bandeiras.
- 🧭 **Rotas protegidas** com guards para áreas autenticadas e fluxo de guest.

---

## 🧰 Stack

- **Framework**: Angular 21
- **UI**: Angular Material + SCSS
- **Gráficos/visual**: ApexCharts
- **Internacionalização**: ngx-translate
- **Lint**: ESLint + angular-eslint
- **Build/Deploy**: Angular CLI + Netlify (SPA redirect)

---

## 🗺️ Rotas principais

| Rota | Descrição |
| --- | --- |
| `/players` | Lista de jogadores com filtros, ordenação e paginação |
| `/players/:id` | Detalhes completos do jogador |
| `/teams` | Lista de times com métricas e busca |
| `/teams/:teamName` | Detalhes do time selecionado |
| `/squads` | Melhor squad com filtros rápidos |
| `/authentication/*` | Fluxos de login/cadastro/recuperação |

---

## 🚀 Começando rápido

### Pré-requisitos

- **Node.js** 20+
- **npm** 10+
- API backend disponível em `http://localhost:3000`

> A aplicação consome endpoints autenticados e públicos da API FIFA21. Sem backend rodando, as telas exibirão erro de conexão.

### Instalação

```bash
npm install
```

### Ambiente de desenvolvimento

```bash
npm start
```

App disponível em: **http://localhost:4200**

---

## 📜 Scripts

| Script | Descrição |
| --- | --- |
| `npm start` | Sobe o servidor de desenvolvimento |
| `npm run build` | Gera build de produção |
| `npm run watch` | Build em modo watch (development) |
| `npm test` | Executa testes com Karma/Jasmine |
| `npm run lint` | Executa validações de lint |

---

## ⚙️ Configuração da API

As constantes principais ficam em `src/app/config.ts`:

```ts
export const FIFA21_API_URL = 'http://localhost:3000';
export const FIFA21_TOKEN_KEY = 'fifa21_access_token';
```

Se necessário, ajuste a URL da API para seu ambiente local/staging.

---

## 🏗️ Estrutura resumida

```text
src/
	app/
		pages/
			players/
			teams/
			squads/
			authentication/
		services/
			fifa21-auth.service.ts
			fifa21-player.service.ts
		guards/
			auth.guard.ts
		layouts/
			full/
			blank/
```

---

## 🌐 Deploy

- Build de produção:

```bash
npm run build
```

- Artefatos em: `dist/FIFA21AdminDashboard`
- `netlify.toml` já está preparado para SPA fallback (`/* -> /index.html`).

---

## 🩺 Troubleshooting

- **Erro 0 / conexão falhou**: confirme se a API está rodando em `http://localhost:3000`.
- **Erro 401**: token expirado/inválido; faça login novamente.
- **Imagens quebradas**: o app aplica fallback automático via proxy/endpoints alternativos.

---

## 👨‍💻 Autor

Desenvolvido por **Erison Neto**.

