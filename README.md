# 🌿 Yarã — Portal Indígena do Maranhão

**Projeto acadêmico | IFMA — Informática para Internet | 2026**

Portal web dedicado à preservação e divulgação das culturas, línguas e territórios dos povos originários do Maranhão.

Esta é a versão finalizada a partir da v1.3 (ver `RELATORIO_REFATORACAO.md` para o
histórico completo do que foi corrigido e por quê).

---

## 🏗️ Estrutura do projeto

```
yar-1.3-main/
├── SQL/
│   ├── 001_refatora_tabela_acervo.sql
│   ├── 002_integridade_dados_up.sql    ← migração para bancos criados com o schema antigo
│   ├── 002_integridade_dados_down.sql  ← desfaz a 002
│   └── legado/                         ← schema e setup antigos, preservados como histórico
│
├── yara-api/              ← Back-end Node.js + Express
│   ├── index.js           ← inicia o servidor (app.listen)
│   ├── app.js              ← monta o Express (middlewares, rotas, erros)
│   ├── yara_db.sql         ← schema completo e ATUAL do banco (idempotente, sem DROP)
│   ├── .env.example        ← copie para .env e ajuste
│   ├── config/              ← env, conexão MySQL, upload
│   ├── middlewares/         ← auth, rate limit, tratamento de erros
│   ├── models/               ← acesso ao banco (um arquivo por tabela)
│   ├── services/              ← regras de negócio
│   ├── controllers/            ← request/response
│   ├── routes/                  ← definição das rotas
│   ├── scripts/                  ← importarDicionario, migrarUsuariosJson, promoverAdmin
│   ├── legado/                    ← dicionario.json, users.json e acervo.json ORIGINAIS (v1.3)
│   └── index.test.js               ← 34 testes (Jest + Supertest), sem depender de banco
│
└── yara-web/               ← Front-end (HTML, CSS, JS puro) + Vite
    ├── index.html
    ├── vite.config.js       ← build multi-página (todas as pages/*.html)
    ├── assets/{css,js}/
    └── pages/{...,etnias/}
```

---

## ▶️ Como rodar

### 1. Banco de dados (MySQL/MariaDB)

```bash
mysql -u root -p < yara-api/yara_db.sql
```

Se você já tinha um banco criado com uma versão **anterior** do schema, não rode o
comando acima (ele não apaga nada, mas também não migra dados antigos). Em vez
disso:

```bash
mysql -u root -p yara_db < SQL/002_integridade_dados_up.sql
```

Para desfazer essa migração: `SQL/002_integridade_dados_down.sql` (faça backup
antes — ver o cabeçalho do arquivo).

### 2. Back-end

```bash
cd yara-api
cp .env.example .env   # edite DB_USER, DB_PASS, JWT_SECRET...
npm install
npm test                # 34 testes, não precisa do MySQL rodando
npm start                # ou: node index.js
```

Dados que existiam na versão antiga do projeto (arquivos JSON, sem banco) estão
preservados em `yara-api/legado/` e podem ser importados:

```bash
node scripts/migrarUsuariosJson.js    # legado/users.json -> tabela usuarios
node scripts/importarDicionario.js    # legado/dicionario.json -> tabela palavras (como "pendente")
node scripts/promoverAdmin.js email@exemplo.com   # torna alguém administrador
```

> ⚠️ `yara-api/legado/users.json` contém e-mails e hashes de senha reais do
> projeto original. Ele está listado no `.gitignore` — não publique nem suba
> esse arquivo para um repositório público.

### 3. Front-end

```bash
cd yara-web
npm install
npm run dev       # desenvolvimento, http://localhost:5173
npm run build     # gera yara-web/dist (todas as páginas)
```

Por padrão o front aponta para `http://localhost:8080` (ver `assets/js/config.js`).
Para outro endereço, defina antes de carregar `config.js`:
`<script>window.YARA_API_URL = 'https://sua-api'</script>`.

---

## 🔐 Papéis e administração

Não há usuário administrador padrão. Cadastre-se normalmente pela tela de
login e promova sua conta com:

```bash
node yara-api/scripts/promoverAdmin.js seu-email@exemplo.com
```

Faça login de novo após promover — o token JWT só reflete o papel atual no
momento em que foi emitido.

---

## 🧭 Integridade dos dados

O Yarã documenta línguas indígenas. Nenhuma rota ou tela deste projeto inventa
palavra, tradução, população ou fato histórico. Regras seguidas em todo o
back-end:

- **Dicionário** (`palavras`): cada entrada tem `fonte`, `variante` e
  `validacao` (`validado` / `hipotese` / `pendente` / `nao_documentado`). Sem
  registro, o tradutor diz explicitamente que a palavra não está cadastrada.
- **População das etnias**: só é exibida se houver `populacao_fonte`
  registrada; sem fonte, a API responde `null` e a página mostra
  "Não documentado".
- **Agente Yarã**: não é um chatbot genérico. Ele busca apenas nos registros
  já existentes no banco (etnias, dicionário, acervo, linha do tempo) e diz
  quando não encontra nada.
- **Nada é apagado em migrações**: `SQL/002_integridade_dados_up.sql` só
  adiciona colunas/tabelas e sinaliza dados sem fonte; nunca faz `DELETE`.
