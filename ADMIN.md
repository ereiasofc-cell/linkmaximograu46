# Ativar o novo admin

O painel `/admin` está montado, mas sem credenciais e sem repositório associado.

No projeto NOVO da Vercel, defina novas variáveis:

- `ADMIN_PASSWORD`: nova senha com pelo menos 12 caracteres.
- `ADMIN_SESSION_SECRET`: novo segredo aleatório com pelo menos 32 caracteres.
- `GITHUB_CONFIG_TOKEN`: novo token restrito ao novo repositório, com Contents Read and write.
- `GITHUB_CONFIG_REPO`: seu-usuario/novo-repositorio.
- `GITHUB_CONFIG_BRANCH`: branch usada pelo novo repositório, normalmente main.

Não reutilize as credenciais do projeto anterior. Depois faça redeploy e abra `/admin`. O painel altera apenas o texto e o destino do botão. O arquivo `config.json` salva esses valores no novo GitHub; não há banco de dados. A página verifica atualizações periodicamente.

Para teste local, defina as variáveis de senha e sessão no terminal e `LOCAL_ADMIN_CONFIG=1`; o salvamento usa o arquivo local. Nunca envie valores reais para o GitHub. A opção de arquivo local é ignorada na Vercel.
