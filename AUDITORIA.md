# Auditoria do Nexus

## Recuperação

Base `234e7ca`. Antes da refatoração, o histórico foi salvo em `desenvolvimento/backup-234e7ca.bundle`. A verificação do bundle, a restauração em pasta separada e o `git fsck --full` passaram. Para reproduzir, use `git clone desenvolvimento/backup-234e7ca.bundle ../Nexus-recuperado` com destino novo. A cópia cobre o código. O banco permaneceu intacto.

## Correções por prioridade

- Alta — gravações passaram a ser serializadas com revisão pendente e controle de versão. Conflitos exigem escolha do usuário. Sem rede, a edição permanece em memória enquanto a aba estiver aberta.
- Alta — a prévia de extratos voltou a funcionar. A importação valida datas e duplicatas, prepara o JSON antes de aplicar e bloqueia substituição com registros inválidos. A seleção JSON cobre lançamentos, cofrinhos, registros de cofrinhos, contas, transferências, modelos e configurações. Não restaura o bloco adicional `pro`.
- Média — corrigidos seleção de contas, etiquetas em lançamentos rápidos, atalhos de transferência, perfil e perda de rascunhos ao redimensionar.
- Estrutural — fontes separadas por responsabilidade com ordem explícita de execução para preservar integrações existentes. Removidas renderizações antigas e fontes embutidas duplicadas. Bibliotecas de PDF locais sob demanda.

## Desempenho local

Chrome com dados fictícios. O teste `node _tests/performance.cjs` soma bytes decodificados na abertura e mede cinco blocos de 20 atualizações com 1.500 lançamentos após aquecimento.

| Indicador | Base | Revisão |
| --- | ---: | ---: |
| Bytes iniciais | 2.495.012 | 1.457.941 |
| Mediana por bloco | 110,9 ms | 6,9 ms |
| Mutações na navegação em 100 atualizações | 100 | 0 |

Os tempos medem a chamada de renderização local. Rede e pintura completa da página ficam fora dessa medição.

## Verificações e limites

Chrome e WebKit com autenticação e API simuladas. Cobertura das 12 abas, saldos, transferências, cofrinhos, importações, exportações, sessão, conflito, perda de rede e edição durante gravação. Conferência adicional em seis dimensões de tela. Pendente validação física no iPhone e com a conta real.

O npm audit não encontrou vulnerabilidades conhecidas. A busca por padrões de chaves administrativas, tokens GitHub e chaves privadas no histórico local e nas alterações não encontrou correspondências. As políticas RLS do ambiente real não foram verificadas nesta etapa.

## Revisão de interface a partir de 9464bb0

O ponto de recuperação do código é `desenvolvimento/backup-9464bb0.bundle`, verificado antes da revisão. Não houve migração de banco nem alteração intencional das fórmulas financeiras.

- As dez paletas compartilham as variáveis em `_src/styles/palettes.css`. Os gráficos usam essas cores tanto no SVG quanto no Canvas.
- Configurações reúne seis categorias com busca. Os controles reaproveitam as funções de sincronização, notificações, importação e recuperação. Tema e paleta são escolhas independentes.
- A revisão das 12 guias incluiu telas estreitas, texto a 125%, modo paisagem e conferência dos saldos, tabelas e gráficos em Contas e Patrimônio.
- Os testes em `_tests/regression.cjs` usam dados fictícios. Incluem troca de paleta e modo, horário dos avisos, navegação nas seis categorias, preferência de abertura após recarregar e gráficos pelo teclado.

### Próxima conferência

Validar em um iPhone físico o teclado em Configurações, o toque nos gráficos e a rotação com texto ampliado. Na conta real, conferir a sincronização de preferências entre aparelhos. A verificação automatizada usa Supabase simulado e não cobre permissões reais de notificações ou políticas do banco.
