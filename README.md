# Nexus

Painel financeiro pessoal em português. [Abrir no GitHub Pages](https://felipeopbr-ux.github.io/Nexus/).

## Acesso e dados

O Supabase autentica a conta existente. Com “Manter conectado” ativo, apenas a sessão do Supabase fica no IndexedDB. Desmarque para usar a sessão em memória. Use Sair para encerrar o acesso no aparelho. A aplicação precisa de internet e não usa persistência financeira no navegador. Aguarde **Salvo no banco** antes de sair. Se faltar conexão, mantenha a aba aberta. Se dois aparelhos editarem a mesma versão, preserve sua edição com a exportação manual antes de optar por carregar a versão remota.

A tabela public.dados guarda uma linha por usuário. O cliente verifica atualizado_em ao atualizar para detectar edições simultâneas. Mantenha o cadastro desativado e as políticas RLS de proprietário nas tabelas públicas. Nunca publique credenciais administrativas, exportações pessoais ou cópias do banco. Antes de qualquer mudança no banco, faça e confira um backup e versione a migração SQL sem dados.

## Uso

No Safari, use Compartilhar e Adicionar à Tela de Início. A barra inferior oferece o lançamento rápido. No computador, N abre um lançamento, Ctrl ou Command + K pesquisa, Alt + 1 a 7 navega pelas abas e ? mostra os atalhos. O app respeita a preferência de movimento reduzido.

## Manutenção

Use Node 24 e Chrome instalados. Execute `npm ci` e `npx playwright install webkit` para preparar os testes.

- Edite a estrutura em `index.html`, as regras em `_src/core`, as telas em `_src/features` e os estilos em `_src/styles`. A ordem dos arquivos está em `_src/order.json`. A navegação, os gráficos e a apresentação compartilhada também usam `nexus.js` e `nexus.css`.
- Execute `npm run build` e inclua no commit o HTML atualizado, os recursos em `assets` e os arquivos gerados `base.css`, `views.css`, `core.js` e `features.js`. O comando verifica o cliente Supabase contra a versão instalada. Preserve o aviso de licença ao atualizar o cliente.
- Rode `npm test`. A suíte verifica a geração dos arquivos, analisa o código e testa os fluxos com dados fictícios e Supabase simulado no Chrome e WebKit. Use `node _tests/performance.cjs` para medir o painel separadamente.
- O GitHub Pages serve a raiz da branch main. Antes de publicar, revise o diff, execute `npm audit` e confira as telas afetadas. Nunca inclua dados pessoais nos testes.

O gráfico anual usa a mesma série nos dois modos. O detalhe mensal filtra a lista em memória. O manifesto e os ícones configuram o atalho. O arquivo `sw.js` apenas retira o cache legado.

Consulte o [registro de auditoria](AUDITORIA.md) para medições, limitações e recuperação.
