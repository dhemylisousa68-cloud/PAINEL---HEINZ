# Painel gerencial Kraft Heinz (C&S, sem integração)

**Painel online:** https://dhemylisousa68-cloud.github.io/PAINEL---HEINZ/

Acompanhamento interno de sell-out, cobertura, mix e top contas da Kraft Heinz, montado a partir da planilha **ACOMP C&S - KRAFT - HEINZ INTEGRAÇÃO.xlsx** (base da rotina 8184).

> `index.html` (raiz) é a versão do GitHub Pages: a página do painel + `dash-runtime.js`, que carrega os CSVs de `dados/` e faz os cálculos no navegador. `painel/index.html` é a mesma página no formato do Claude. Depois de alterar `painel/index.html`, rode `.\scripts\build-pages.ps1` para regerar o `index.html`.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `painel/` | Página do painel (HTML, estilos, cálculos e gráficos) |
| `dados/` | CSVs exportados da planilha: vendas do mês, ano anterior, metas por RCA, devoluções, mix obrigatório e top contas |
| `scripts/` | `export8184.ps1`, que lê a planilha pelo Excel e gera os CSVs |
| `logos/` | Logos usadas no cabeçalho e no dashboard de categorias |

## Como atualizar os dados

A planilha grande não é mais usada. Os arquivos de atualização ficam na pasta **HEINZ** da Área de Trabalho.

1. Coloque na pasta o relatório **8401** do mês (`8401.xls`, direto do sistema). A planilha `Atualização Heinz.xlsx` continua na pasta: dela saem as colunas calculadas (fator de caixa, cidade corrigida, faixa de checkout e as gerências do FILTRO GERÊNCIA); marca e categoria de produto novo vêm de `dados\produtos.csv`. Sem a 8401 na pasta, o script usa a base colada na `Atualização Heinz.xlsx`.
2. Rode no PowerShell (precisa do Excel instalado):

   ```powershell
   .\scripts\atualizar.ps1
   ```

   Ele gera `dados\vendas_2026.csv` e `dados\devolucoes.csv` (com integração) e, com o relatório **8404** na pasta, `dados\vendas_2026_sem.csv` (sem integração, só no painel interno). Os outros CSVs (metas, ano anterior, carteira, estoque, mix) ficam como estão até a pasta trazer o arquivo deles.
3. Suba os CSVs novos para o painel no Claude e faça commit aqui (inclua `dados\executivo\`).

**Executivo em duas etapas:** antes das 15h50, o `atualizar.ps1` termina chamando `scripts\executivo-parcial.ps1 -Modo manha`, que grava `dados\executivo\vendas_2026.csv` com os dias anteriores completos e só metade das vendas do dia mais novo (cerca de 50% do valor). Às 15h50 a tarefa agendada do Windows **Painel Heinz - executivo tarde** roda `-Modo tarde`: apaga esse corte, regera o `visao-geral.html` e faz commit + push só do executivo. Se o computador estiver desligado às 15h50, ela roda quando ele ligar. Depois das 15h50, o `atualizar.ps1` não corta nada.

**Atualizar só o painel interno:** antes de rodar o script, copie os CSVs atuais que o executivo deve manter (por exemplo `vendas_2026.csv` e `devolucoes.csv`) para `dados\executivo\`. O `build-pages.ps1` faz o `visao-geral.html` ler esses arquivos no lugar dos de `dados\`. Para o executivo voltar a acompanhar o interno, apague a pasta `dados\executivo`.

`scripts\export8184.ps1` é a exportação antiga, a partir da planilha grande.

## Regras principais (iguais à planilha)

- **Real** = faturado + a faturar − devolução; **Fat** = faturado líquido de devolução.
- Só entram linhas com **FILTRO GERÊNCIA = 1**; a verba do gerente (supervisão 100) conta no total, mas em nenhuma gerência.
- **Dias úteis**: segunda a sexta do mês; decorridos até hoje (NETWORKDAYS até TODAY()).
- **Tendência** = realizado ÷ dias decorridos × dias do mês.
- **Cobertura** = clientes distintos com qualquer movimento no mês (inclusive só devolução).
- **Mix geral** = soma dos clientes de cada um dos 8 SKUs do mix ÷ cobertura (meta 3).
- **Categorias vs ano anterior**: INNO; Condimentos (exceto Promopack); o resto pela marca.
