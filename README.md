# Nexus

Painel financeiro pessoal em português. [Abrir no GitHub Pages](https://felipeopbr-ux.github.io/Nexus/).

## Acesso e dados

O Supabase autentica a conta existente. Com “Manter conectado” ativo, apenas a sessão do Supabase fica no IndexedDB. Desmarque para usar a sessão em memória. Use Sair para encerrar o acesso no aparelho. A aplicação precisa de internet e não usa persistência financeira no navegador. Aguarde **Salvo no banco** antes de sair. Se faltar conexão, mantenha a aba aberta. Se dois aparelhos editarem a mesma versão, preserve sua edição com a exportação manual antes de optar por carregar a versão remota.

A tabela public.dados guarda uma linha por usuário. O cliente verifica atualizado_em ao atualizar para detectar edições simultâneas. Mantenha o cadastro desativado e as políticas RLS de proprietário nas tabelas públicas. Nunca publique credenciais administrativas, exportações pessoais ou cópias do banco. Antes de qualquer mudança no banco, faça e confira um backup e versione a migração SQL sem dados.

## Uso

No Safari, use Compartilhar e Adicionar à Tela de Início. A barra inferior oferece o lançamento rápido. No computador, N abre um lançamento, Ctrl ou Command + K pesquisa, Alt + 1 a 7 navega pelas abas e ? mostra os atalhos. O app respeita a preferência de movimento reduzido.

## Manutenção

- index.html reúne telas, regras financeiras, autenticação e sincronização.
- nexus.css e nexus.js complementam o layout, a navegação e o movimento.
- O manifesto e os ícones definem o atalho. sw.js apenas retira o cache legado.
- O cliente Supabase está incluído em supabase.js. O manifesto npm registra a versão para alertas do Dependabot. Ao atualizar a versão, rode npm ci --ignore-scripts, atualize o bundle UMD preservando a licença e confira o diff.
- O Pages publica a raiz da branch main. Teste login, gravação, conflitos e falha de rede em ambiente isolado antes de publicar. Nunca use dados reais em testes automatizados.
- Após editar nexus.css ou nexus.js, execute node version-assets.cjs e inclua index.html no commit. Antes de publicar, valide com node version-assets.cjs --check.

### Interface e fluxo mensal
- As superfícies usam variáveis CSS compartilhadas em nexus.css. A camada nexusSurface resolve conflitos com regras antigas do HTML. Preserve o tema e o movimento reduzido.
- Barras e linhas SVG usam a mesma escala e a mesma série anual. A seleção do gráfico é local e independente do filtro global. O diálogo nexusMonth filtra a mesma lista em memória, sem persistência.
- Antes de publicar, confira os dois modos do gráfico, mês vazio, alternância pelo teclado e filtro por tipo. Valide também node quick-amount.test.cjs e node version-assets.cjs --check.
