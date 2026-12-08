# Deploy na Integrator (plano Node Start)

O plano Node Start tem **256 MB de RAM**, 3 GB de disco e 2 apps Node.js (PM2).
Por isso:

- **O build é feito na sua máquina, não no servidor.** O `next build` precisa de cerca de 1 GB de RAM. Também não rode `npm install` no servidor.
- **Vai para o servidor só a pasta `deploy/`** (cerca de 100 MB). Ela é gerada pelo `npm run build:deploy` e já traz tudo o que precisa.
- **O site também roda o agendamento** (sync + Telegram), com `ENABLE_SCHEDULER=1`. Um processo usa cerca de 190 MB. Site e worker separados somariam cerca de 270 MB e não cabem.

## 1. No painel da Integrator (uma vez)

1. **Banco MySQL:** crie o banco e o usuário. Anote host, porta, nome, usuário e senha.
2. **Tabelas:** importe o **`schema.sql`** que vem no pacote. Ele cria todas as tabelas de uma vez. Pelo phpMyAdmin, ou por SSH:

   ```bash
   mysql -h HOST -u USUARIO -p NOME_DO_BANCO < schema.sql
   ```

   Não use `migrations/*_init` para instalar.
   - O MySQL da Integrator usa **MyISAM** como padrão. O MyISAM limita índices a 1000 bytes, e a migration inicial dá `ERROR 1071: Specified key was too long`.
   - O `schema.sql` força InnoDB e usa índices menores.
   - Se uma tentativa anterior falhou no meio, apague as tabelas criadas antes de importar. Por exemplo, `DROP TABLE Store;`, se só ela foi criada.

   **Atualizações do banco** (versões futuras): aplique em ordem só as pastas **novas** de `migrations/`, ou seja, as que não existiam no último deploy:

   ```bash
   mysql -h HOST -u USUARIO -p NOME_DO_BANCO < migrations/<pasta_nova>/migration.sql
   ```

   A pasta `20261208210000_limit_index_lengths` já está incluída no `schema.sql`. Numa instalação nova, não a aplique.
3. **Aplicação Node.js:** crie uma aplicação no domínio.
   - Versão do Node: **22**.
   - Arquivo de inicialização: **`start.js`**. Ele lê `process.env.PORT`, a porta definida pelo painel, e corrige o endereço de escuta. Não use o `server.js` direto: no Linux, a variável `HOSTNAME` costuma vir com o nome da máquina, e o Next passaria a escutar só nesse endereço. O proxy do painel não alcança o app e o site dá 502 (testado).
   - A variável `PORT` é definida pelo painel. Se ela faltar, o `start.js` para com uma mensagem clara.
   - Modo: produção.
4. **SSL:** ative o SSL grátis do domínio.

## 2. Na sua máquina (a cada nova versão)

1. Crie um arquivo `.env.production` na raiz do projeto. Ele fica fora do git. Os valores `NEXT_PUBLIC_*` entram no código no momento do build:

   ```env
   NEXT_PUBLIC_SITE_URL=https://seudominio.com.br
   NEXT_PUBLIC_TELEGRAM_LINK=https://t.me/seucanal
   NEXT_PUBLIC_SITE_NAME=Comparou
   ```

2. Gere o pacote:

   ```bash
   npm install
   npm run build:deploy
   ```

   O comando para se o `NEXT_PUBLIC_SITE_URL` apontar para localhost. Ao final, cria `deploy/` e `deploy.zip`.

## 3. No servidor

1. Envie e descompacte o pacote:

   ```bash
   # na sua máquina
   scp deploy.zip USUARIO@SERVIDOR:~/PASTA_DA_APLICACAO/
   # no servidor (ssh USUARIO@SERVIDOR)
   cd ~/PASTA_DA_APLICACAO
   unzip -o deploy.zip && rm deploy.zip
   ```

   O zip não contém `.env`, então numa atualização o `.env` do servidor é preservado.
2. Na primeira vez, crie o `.env` a partir do exemplo e preencha com os valores de produção. O `server.js` carrega esse arquivo sozinho.

   ```bash
   cp .env.example .env && nano .env
   ```

   - `DATABASE_URL=mysql://usuario:senha@host:3306/banco`, com os dados do passo 1.
   - Credenciais da Lomadee e do Telegram.
   - `CRON_SECRET`: gere um valor longo e aleatório (`openssl rand -hex 24`).
   - `ENABLE_SCHEDULER=1`.
   - **Não defina `PORT` no `.env`:** quem define é o painel.
3. Inicie ou reinicie a aplicação pelo painel.
4. Faça a primeira carga de dados, sem esperar o agendamento:

   ```bash
   node scripts/sync.mjs
   ```

**Não rode `npm install` nem `npm run build` no servidor.** O pacote já vem pronto, e os 256 MB não bastam para o build. Um `npm install` apagaria parte dos `node_modules` enxutos e derrubaria o site. O `.npmrc` do pacote impede isso, mas evite mesmo assim.

## Comandos úteis no servidor (via SSH)

Os comandos acham o `.env` da pasta da aplicação sozinhos, então podem ser rodados de qualquer pasta:

```bash
node scripts/sync.mjs                    # sincroniza agora
node scripts/dispatch.mjs --dry          # mostra o que iria para o Telegram
node scripts/test-telegram.mjs --dry     # mostra 1 mensagem de teste
node scripts/test-telegram.mjs           # envia 1 oferta de teste ao TELEGRAM_CHAT_ID
```

Se a hospedagem não tiver SSH, use as rotas HTTP:
- `POST /api/cron/sync`;
- `POST /api/cron/telegram?dry=1`.

As duas exigem o header `Authorization: Bearer <CRON_SECRET>`.

## Checklist antes de ligar o Telegram

- [ ] O site abre no domínio com HTTPS e a Lomadee ativou o canal Site/Blog (meta tag já incluída).
- [ ] O bot é **administrador** do canal, com permissão de postar.
- [ ] `TELEGRAM_CHAT_ID` é o `@canal` ou o ID `-100…` (não o seu usuário).
- [ ] `NEXT_PUBLIC_TELEGRAM_LINK` aponta para o **canal**, não para o bot.
- [ ] `node scripts/test-telegram.mjs` publicou a oferta corretamente no canal.

## Problemas comuns

- **App reinicia sozinho ou "out of memory":** confira se não há dois processos rodando, por exemplo site e worker juntos. Com o PM2, use `max_memory_restart` do `ecosystem.config.cjs`.
- **502 / "Bad Gateway":** confira se o arquivo de inicialização é o `start.js` (e não o `server.js`) e veja os logs do app no painel.
- **Página sem dados ou erro 500:** `DATABASE_URL` errado, ou as tabelas não foram importadas (passo 1.2).
- **Ofertas em dobro no Telegram:** o agendamento está ligado em dois lugares. Use só `ENABLE_SCHEDULER=1` no site.
