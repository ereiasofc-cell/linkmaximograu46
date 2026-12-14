# Painel de páginas

O painel /admin mantém o login e o armazenamento no GitHub. Esta atualização reutiliza as variáveis de ambiente já configuradas; não exige trocar senha, segredo de sessão ou token.

## Editar

Entre com a senha atual e escolha Editar na página desejada.

- Editar botão: texto, link e fonte.
- Paleta de cores: duas cores livres para botão, controle, borda da foto, iluminação do topo e brilho circulante.
- Degradê do fundo: duas cores próprias para o fundo.

Clique em Salvar página para validar e gravar no mesmo config.json do GitHub. As páginas antigas continuam válidas: usam a paleta azul e a fonte condensada quando os novos campos estão ausentes. Textos, destinos e endereços existentes são preservados. A foto e o @ abrem o Instagram. O layout não inclui rodapé.

## Variáveis existentes

ADMIN_PASSWORD, ADMIN_SESSION_SECRET, GITHUB_CONFIG_TOKEN, GITHUB_CONFIG_REPO e GITHUB_CONFIG_BRANCH mantêm o funcionamento atual. Não envie seus valores ao repositório.

Para testes locais isolados, use credenciais temporárias com LOCAL_ADMIN_CONFIG=1 e CONFIG_LOCAL_FILE apontando para uma cópia de teste. A opção local é ignorada na Vercel.

## Verificação

- npm run check
- node --test tests/layout.test.js
- npm run build

Os testes usam credenciais geradas e arquivo temporário, sem alterar a produção.
