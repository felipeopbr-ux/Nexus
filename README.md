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


## Guia rápido de manutenção

Para alterar um lançamento, comece em `_src/core`. Os arquivos abaixo separam os dados da apresentação.

| Tarefa | Arquivo |
| --- | --- |
| Cadastro, exclusão e vínculo com reembolso | `movements.js` |
| Edição de uma transação existente | `editor.js` |
| Saldos e fechamento mensal de contas | `account-balances.js` |
| Período, resumos e atualização da aba visível | `totals.js` |
| Tabela de entradas e gastos, botões e reaproveitamento de linhas | `transaction-tables.js` |
| Busca, filtros e registros de cofrinhos | `history.js` |
| Cores e ícones das categorias | `category-display.js` |
| Escape de texto, identificador e data local | `helpers.js` |

Os gestos usam `tr[data-tx-id]`. Mantenha linhas de cofrinho e mensagens vazias sem esse atributo. O gesto de deslizar fica em `_src/features/navigation.js`. A duplicação por toque longo fica em `_src/features/insights.js`.

Ao criar um módulo, inclua-o uma vez em `_src/order.json`. Rode `npm run build` e `npm test`. O primeiro gera os arquivos de distribuição. O segundo verifica a lista de módulos, o código e os fluxos de uso.

Use `npm run performance` para medir com dados fictícios no Chrome. Compare execuções no mesmo computador. A medição de Histórico registra o tempo de JavaScript para montar 1.500 linhas e repetir buscas com os mesmos resultados na aba oculta. Ela não inclui pintura da tela ou latência do banco.

### Patrimônio, gráficos e estilos

Em `_src/order.json`, cada lista interna agrupa arquivos que compartilham um escopo privado. A montagem em `source-files.cjs` é a mesma para os testes estáticos e para o pacote publicado. Adicione funções internas ao grupo correspondente para evitar variáveis globais.

| Área | Onde começar em `_src/features/` |
| --- | --- |
| Contas e transferências | `charts/accounts.js`, `charts/account-statement.js`, `charts/transfers.js` |
| Canvas e gráficos | `charts.js`, `charts/comparison.js`, `charts/donut.js`, `charts/balance-line.js` |
| Patrimônio e metas | `wealth/net-worth.js`, `wealth/snapshots.js`, `wealth/trend.js` |
| Formulários e navegação | `wealth/actions.js`, `wealth/controller.js`, `wealth/navigation.js` |
| Carteira e cotações | `wealth/portfolio.js`, `wealth/portfolio-view.js`, `wealth/price-chart.js`, `wealth/price-series.js` |

Em `_src/styles/`, os arquivos de painéis definem os componentes e os de layout definem a composição das telas. Preserve a ordem da cascata ao mover regras. Edite os arquivos de origem, pois o build compacta `base.css` e `views.css`.

O teste isolado `node --test _tests/series.cjs` usa uma rede simulada. Só cotações públicas ficam no mapa de séries, limitado a seis entradas por instância da página. Cada entrada vale por dois minutos e é descartada na próxima consulta após vencer.

O cenário de Contas em `npm run performance` usa 30 contas, 10 mil lançamentos e mil transferências. O teste mede separadamente a montagem da aba e a troca de extrato, com a mediana de nove operações locais. Para testar o fechamento mensal isoladamente, execute `node --test _tests/accounts.cjs`.

### Teste de uso prolongado

Execute `npm run performance -- --stress` no Chrome local. O cenário usa dados fictícios, testa a restauração da busca do Histórico, mede a visão geral de Análises e a evolução dos Cofrinhos e alterna as duas abas em 30 ciclos. A cada 10 ciclos registra a memória JavaScript após coleta de lixo, os nós do DOM e os ouvintes de eventos. Os números são locais e não representam a memória total do navegador.

O importador lê identificadores bancários dos CSVs como texto para preservar zeros iniciais. Repetições de um identificador no mesmo lote ou na conta selecionada bloqueiam a confirmação até que a linha repetida seja desmarcada. Os vínculos de reembolso continuam dependendo de seleção explícita.
