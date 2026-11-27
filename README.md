# Painel gerencial Kraft Heinz (C&S, sem integração)

Acompanhamento interno de sell-out, cobertura, mix e top contas da Kraft Heinz, montado a partir da planilha **ACOMP C&S - KRAFT - HEINZ INTEGRAÇÃO.xlsx** (base da rotina 8184).

> A página `painel/index.html` roda dentro do Claude (artifact com `dash.calc` e `dash.draw`). Aberta direto do GitHub ela não carrega os dados. Este repositório guarda o código, o script de exportação e os dados de cada atualização.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `painel/` | Página do painel (HTML, estilos, cálculos e gráficos) |
| `dados/` | CSVs exportados da planilha: vendas do mês, ano anterior, metas por RCA, devoluções, mix obrigatório e top contas |
| `scripts/` | `export8184.ps1`, que lê a planilha pelo Excel e gera os CSVs |
| `logos/` | Logos usadas no cabeçalho e no dashboard de categorias |

## Como atualizar os dados

1. Salve a planilha nova (com a aba `base` da rotina 8184, `2025`, `METAS RCA` e `MIX OBRIGATORIO`).
2. Rode no PowerShell (precisa do Excel instalado):

   ```powershell
   .\scripts\export8184.ps1 -Src "C:\caminho\ACOMP C&S  - KRAFT - HEINZ INTEGRAÇÃO.xlsx" -OutDir .\dados
   ```

3. Suba os CSVs novos para o painel no Claude e faça commit aqui.

## Regras principais (iguais à planilha)

- **Real** = faturado + a faturar − devolução; **Fat** = faturado líquido de devolução.
- Só entram linhas com **FILTRO GERÊNCIA = 1**; a verba do gerente (supervisão 100) conta no total, mas em nenhuma gerência.
- **Dias úteis**: segunda a sexta do mês; decorridos até hoje (NETWORKDAYS até TODAY()).
- **Tendência** = realizado ÷ dias decorridos × dias do mês.
- **Cobertura** = clientes distintos com qualquer movimento no mês (inclusive só devolução).
- **Mix geral** = soma dos clientes de cada um dos 8 SKUs do mix ÷ cobertura (meta 3).
- **Categorias vs ano anterior**: INNO; Condimentos (exceto Promopack); o resto pela marca.
