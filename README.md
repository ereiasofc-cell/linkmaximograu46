# Modelo de página de links

Cópia independente, pronta para um novo perfil e repositório. Não inclui fotos pessoais, dados do perfil anterior, links de destino, senhas, tokens, vínculo com Vercel ou histórico Git.

## O que está pronto

Página pública com fundo neutro, avatar provisório e botão azul com detalhe Clique aqui. Painel em `/admin` com os campos nome do botão e link. Login, sessão e persistência em arquivo GitHub já implementados, mas desativados até configurar a hospedagem.

## Personalização

- `index.html`: substitua `@seu_perfil` pelo novo Instagram.
- `style.css`: use suas novas imagens no fundo e no avatar.
- `config.json`: os campos começam vazios. O botão fica sem destino até ser configurado.
- `.env.example`: somente os nomes das variáveis, todos sem valores.

## Executar e gerar

```sh
npm start
npm run check
npm run build
```

Prévia local: http://127.0.0.1:3002. O build gera `dist`. Para abrir o admin com as APIs, use o servidor local ou a hospedagem, não o arquivo HTML diretamente.

## Novo repositório e Vercel

Crie um repositório novo e envie esta pasta. Na Vercel, crie um projeto novo, use Framework Other, Build `npm run build`, Output `dist` e mantenha `api` na raiz. Não reutilize o projeto Vercel do perfil anterior nem copie suas variáveis. Veja `ADMIN.md` para ativar o novo painel.

Nenhum repositório ou deploy é criado automaticamente por este modelo.
