# eg-portal — portal da EG Engenharia

Página de entrar do `portal.egenharia.com.br` e o que todos os fronts do
portal usam em comum (sessão, estilo). HTML + JS puro, sem framework e sem
CDN, servido por nginx no Coolify.

```
/                 entrar, esqueci a senha, escolher o front, sair
/nova-senha/      definir senha (link de recuperação e convite)
/comum/           sessao.js, regras.js, config.js, supabase-js, estilo, fonte
/emails/          modelos dos e-mails do Supabase Auth (recuperação, convite)
/diario/          front do diário (recurso próprio no Coolify; a construir)
```

## Como funciona

- **Login:** Supabase Auth (e-mail e senha). A sessão fica no `localStorage`
  do domínio `portal.egenharia.com.br`; todos os fronts são caminhos desse
  domínio, então entrar uma vez vale para todos.
- **Quem vê o quê:** a RLS do banco. Depois de entrar, a página chama
  `minhas_permissoes()` e mostra só os fronts dos segmentos que a pessoa tem;
  conta sem perfil vê "ainda não tem acesso".
- **`config.js`** tem só o endereço da API e a chave `anon` — públicos por
  natureza. Nenhum segredo entra neste repositório.
- **Segurança da página:** CSP estrita (só script deste domínio, só conversa
  com a API), página não pode ser embutida em outro site, `?volta=` só aceita
  caminho do próprio portal.

## Front novo

1. Pasta própria (`diario/`), com `index.html` que carrega
   `/comum/supabase-2.120.1.js` e importa `/comum/sessao.js`:
   ```js
   import { exigirLogin, cliente, sair } from '/comum/sessao.js';
   const usuario = await exigirLogin();
   ```
2. Linha em `FRONTS` (`comum/regras.js`) com o segmento; `no_ar: true` quando
   publicar.
3. Recurso próprio no Coolify com domínio `https://portal.egenharia.com.br/<front>`.

## Testes

```bash
node --test testes/*.test.mjs
```

O GitHub roda os mesmos testes e sobe a imagem do nginx a cada PR.

## Publicar (Coolify)

Recurso novo → repositório público `engerika/eg-portal`, branch `main` →
Build Pack **Dockerfile** → **Ports Exposes = 80** → domínio
`https://portal.egenharia.com.br` → Deploy. Push no `main` + **Redeploy**
publica.

## Versões copiadas

| Arquivo | Origem | Versão |
|---|---|---|
| `comum/supabase-2.120.1.js` | npm `@supabase/supabase-js`, `dist/umd/supabase.js` | 2.120.1 (licença MIT em `comum/LICENSE-supabase-js.txt`) |
| `comum/fontes/Geist-Variable.woff2` | npm `geist` | 1.10.0 (licença OFL em `comum/fontes/LICENSE-Geist.txt`) |
| `comum/tokens.css` | `engerika/eg-marca`, `eg/tokens.css` | copiado em 2026-12-16 |
