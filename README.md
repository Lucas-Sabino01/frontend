# LiftCore — FrontEnd de Engenharia & Planos de Rigging

![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Normas](https://img.shields.io/badge/Normas-NBR_15637_%7C_ASME_B30.5_%7C_NR--18_%7C_CIRIA_C703-f59e0b)

Interface web de engenharia industrial para **elaboração, simulação vetorial CAD 2D, cálculo determinístico e homologação documental de Planos de Rigging**, projetada para equipes técnicas e avaliadores de campo.

---

## Sobre o Projeto

O **LiftCore FrontEnd** transforma cálculos manuais dispersos em planilhas em uma estação de trabalho guiada em **4 etapas**, validando em tempo real a viabilidade mecânica, geométrica, geotécnica e meteorológica de operações de içamento de cargas pesadas:

1. **Obra & Carga** — Identificação do contratante, dimensões da peça, densidade volumétrica e simulador de **Centro de Gravidade Excêntrico (CG 35%–65%)**.
2. **Guindaste & Simulador CAD 2D** — Seleção de equipamento, interpolação contínua de tabela de carga, cinemática ao vivo, matriz comparativa da frota, simulação de vento e obstáculos.
3. **Lingadas (BOM)** — Composição de cintas, manilhas e balancins com cálculo de tração angular por perna (`T_e`) e botão de auto-dimensionamento normativo.
4. **Solo & Homologação** — Análise geotécnica de patolamento (`P1..P4`), telemetria anemométrica, dossiê fotográfico/documental, assinatura digital e prancha A4 vetorial ABNT.

---

## Principais Funcionalidades

- **Simulador CAD 2D em SVG Puro (`RiggingCanvas2D`)**
  - **3 vistas técnicas parametrizadas:** *Elevação Lateral*, *Planta Baixa (Isolamento NR-18)* e *Detalhe Frontal da Lingada*.
  - Zoom/pan interativo com isolamento de foco, alternância de camadas (`Grade`, `Cotas`, `CG`), detecção de interferência com muro/pipe-rack, **Modo Projetor (Tela Cheia)** e exportação em **SVG vetorial** e **PNG 2x**.
- **Motores Matemáticos Determinísticos (`0 ms` de latência)**
  - Espelham no cliente o cálculo de utilização (`roundHalfUp`), tabelas de carga interpoladas (Lança x Raio), tração angular de lingadas e pressão de contato das 4 patolas no terreno.
- **Auto-Dimensionamento Inteligente**
  - **`Sugerir Guindaste Ideal`** e **Matriz Comparativa da Frota** lado a lado para selecionar o menor guindaste seguro ($\le 78\%$).
  - **`Dimensionar Lingada Ideal (Auto-BOM)`** na Etapa 3 calculando o kit compatível de cintas, manilhas e balancim dentro do limite de $85\%$ da CMT.
- **Copiloto IA de Rigging (Google Gemini 2.5 Flash)**
  - Parecer técnico normativo estruturado em **Cards Executivos**, chat técnico interativo com o contexto vivo do plano e **Extrator de ART CREA**.
- **Prancha Técnica ABNT A4 (4 Folhas Vetoriais)**
  - Geração nativa via `@media print` com memorial de cálculo, croqui CAD P&B, diagrama das 4 patolas, tabela de trabalhadores NR-11, inventário de anexos, **Registro Fotográfico em Base64**, QR Code e selo de homologação SHA-256.
- **Segurança & Resiliência de Rede**
  - `accessToken` mantido exclusivamente em memória RAM + cookie `HttpOnly` para refresh, *Silent Refresh* em *single-flight*, `X-Correlation-ID` por requisição, RBAC por perfil e **fallback automático para Mock Adapter** com reconexão manual pelo cabeçalho.

---

## Fundamentação Matemática & Normas Aplicadas

| Critério | Norma / Método | Fórmula / Regra Aplicada |
| :--- | :--- | :--- |
| **Utilização do Guindaste** | ASME B30.5 | $U(\%) = \frac{Q_{\text{peça}} + Q_{\text{lingada}} + Q_{\text{balancim}}}{C_{\text{raio}}} \times 100$ |
| **Cinemática da Lança** | Trigonometria | $\theta = \arccos(R / L)$ e $H = L \cdot \sin(\theta) + 1{,}80\text{ m}$ |
| **Tração Efetiva por Perna** | ABNT NBR 15637 / ASME B30.9 | $T_e = \frac{Q}{n_{\text{pernas}}} \times \frac{1}{\cos(\alpha)}$ (limite seguro $\le 85\%$) |
| **Patolamento & Solo** | CIRIA C703 | $\sigma_{\text{solo}} = \frac{R_{\text{máx (tf)}}}{A_{\text{dormente (m}^2\text{)}}} \le \sigma_{\text{admissível}}$ |
| **Anemometria & Isolamento** | NR-18.14 | Alerta $> 9{,}8\text{ m/s}$, interdição $> 13{,}8\text{ m/s}$; raio físico $R + 2{,}00\text{ m}$ |

---

## Stack Tecnológica

- **Core:** React `19.3` · TypeScript `6.0` · Vite `8.3` (Rolldown)
- **Estilização:** Tailwind CSS `v4` · Base UI (`@base-ui/react`) · Lucide Icons · `next-themes`
- **Estado & Validação:** Zustand `5` · Zod `4.6`
- **Comunicação HTTP:** Axios (interceptors + fallback offline automático)
- **Tipografia:** `Space Grotesk` (títulos), `Inter` (interface) e `JetBrains Mono` (dados e cotas)

---

## Estrutura de Pastas

```text
frontend/
├── scripts/
│   └── strip-comments.mjs        # Script AST em JS/TS para remoção segura de comentários
├── src/
│   ├── components/
│   │   ├── auth/                 # Guarda de rotas autenticadas (ProtectedRoute)
│   │   ├── common/               # RiggingCanvas2D, CalculationPanel, PrintEngineeringSheet, Copiloto IA, etc.
│   │   ├── layout/               # AppShell, Sidebar, Header (status da API), ThemeToggle
│   │   └── ui/                   # Primitivos de interface Base UI / Shadcn
│   ├── lib/                      # Motores matemáticos (calculation, outrigger, loadCharts), RBAC e schemas Zod
│   ├── mocks/                    # Mock adapter HTTP e dados iniciais para operação sem backend
│   ├── pages/
│   │   ├── auth/                 # Login e cadastro de avaliador
│   │   ├── catalogs/             # Hub de clientes, guindastes, caminhões, acessórios e balancins
│   │   ├── dashboard/            # Centro Operacional e indicadores da frota
│   │   └── plans/                # Listagem e Workspace completo de 4 etapas (PlanWorkspacePage)
│   ├── services/                 # Camada de API (auth, plans, catalogs, attachments, aiService)
│   ├── store/                    # Stores Zustand (authStore, apiStatusStore, validationStore, header)
│   └── types/                    # Contratos TypeScript de domínio
├── Dockerfile                    # Build multi-stage Node 20 -> Nginx Alpine
├── nginx.conf                    # SPA fallback + proxy reverso /api para o backend
└── package.json
```

---

## Como Executar

### 1. Pré-requisitos

- **Node.js 20+** e **npm**
- Backend Kotlin/Spring Boot ativo em `http://localhost:8080` *(opcional: com `VITE_API_MOCK=auto`, o frontend alterna automaticamente para mocks locais se a API estiver indisponível)*

### 2. Variáveis de Ambiente

Copie `.env.example` para `.env.local` caso queira customizar os endpoints:

```bash
cp .env.example .env.local
```

```env
VITE_API_BASE_URL=/api/v1
VITE_PROXY_TARGET=http://localhost:8080
VITE_API_MOCK=off
```

### 3. Desenvolvimento Local

```bash
npm install
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

### 4. Comandos Úteis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite com proxy `/api` |
| `npm run build` | Executa checagem estrita de tipos (`tsc -b`) e gera `dist/` |
| `npm run preview` | Pré-visualiza o bundle de produção localmente |
| `npm run lint` | Executa análise estática com ESLint |
| `npm run clean:comments` | Executa `scripts/strip-comments.mjs` removendo comentários via AST |

### 5. Execução via Docker (Frontend + Nginx)

```bash
docker build -t liftcore-frontend .
docker run -p 80:80 liftcore-frontend
```

> Na raiz completa do projeto, utilize `docker compose up --build` para subir simultaneamente **PostgreSQL 16**, **Backend Spring Boot** e **Frontend Nginx**.
