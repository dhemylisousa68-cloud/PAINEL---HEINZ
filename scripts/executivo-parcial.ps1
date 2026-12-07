# Executivo em duas etapas por dia (desde 03/12/2026).
#   -Modo manha : chamado no fim do atualizar.ps1. O visao-geral.html passa a ler dados\executivo\vendas_2026.csv,
#                 com os dias ja publicados completos e so metade das vendas de cada dia novo (cerca de 50% do valor).
#                 Depois do horario da tarde (-HoraTarde) nao corta nada: o executivo fica completo.
#   -Modo tarde : apaga o corte, regera o visao-geral.html e faz commit + push so do executivo.
#                 Roda sozinho pela tarefa agendada "Painel Heinz - executivo tarde".
param([ValidateSet('manha', 'tarde')][string]$Modo = 'manha', [string]$HoraTarde = '15:50')
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dirExec = Join-Path $root 'dados\executivo'
$corte = Join-Path $dirExec 'vendas_2026.csv'

function Gera-Paginas { & (Join-Path $PSScriptRoot 'build-pages.ps1') | Out-Null }

if ($Modo -eq 'manha') {
  if ((Get-Date).TimeOfDay -ge [TimeSpan]::Parse($HoraTarde)) {
    if (Test-Path $corte) { Remove-Item $corte -Force }
    Gera-Paginas
    "executivo: depois das $HoraTarde, vai completo (sem corte)"
    return
  }
  $arq = Join-Path $root 'dados\vendas_2026.csv'
  $txt = [IO.File]::ReadAllText($arq)
  $linhas = @($txt -split "\r?\n" | Where-Object { $_ })
  $cab = $linhas[0]; $corpo = @($linhas | Select-Object -Skip 1)
  $rows = @(Import-Csv $arq -Encoding UTF8)
  if ($rows.Count -ne $corpo.Count) { throw "vendas_2026.csv: $($rows.Count) registros e $($corpo.Count) linhas (campo com quebra de linha?)" }
  # dias novos = datas depois da ultima publicada (dados\vendas_2026.csv do ultimo commit); sem historico, so o dia mais novo
  $ult = $null
  Push-Location $root
  try { $pub = @(git show HEAD:dados/vendas_2026.csv 2>$null) } finally { Pop-Location }
  if ($pub.Count -gt 1) {
    $iData = [array]::IndexOf(($pub[0] -split ','), 'data')
    if ($iData -ge 0) { $ult = ($pub | Select-Object -Skip 1 | ForEach-Object { ($_ -split ',')[$iData] } | Where-Object { $_ -match '^\d{4}-\d\d-\d\d$' } | Sort-Object -Descending | Select-Object -First 1) }
  }
  $maisNovo = ($rows | ForEach-Object data | Sort-Object -Descending | Select-Object -First 1)
  if (-not $ult -or $ult -ge $maisNovo) { $ult = ($rows | ForEach-Object data | Where-Object { $_ -lt $maisNovo } | Sort-Object -Descending | Select-Object -First 1) }
  $novos = @($rows | ForEach-Object data | Where-Object { $_ -gt $ult } | Sort-Object -Unique)
  $dia = $novos -join ', '
  $inv = [Globalization.CultureInfo]::InvariantCulture
  $doDia = @(for ($i = 0; $i -lt $rows.Count; $i++) { if ($rows[$i].data -gt $ult) { [pscustomobject]@{ i = $i; v = [double]::Parse($rows[$i].valor_real, $inv) } } })
  # divide o dia em duas metades de valor parecido: do maior para o menor, cada linha vai para a metade com menos valor
  # (feito dia a dia, para cada dia novo ficar com cerca de metade do valor)
  $somaA = 0.0; $somaB = 0.0; $fica = @{}
  foreach ($g in ($doDia | Group-Object { $rows[$_.i].data })) {
    $a = 0.0; $b = 0.0
    foreach ($x in ($g.Group | Sort-Object { [math]::Abs($_.v) } -Descending)) {
      if ($a -le $b) { $fica[$x.i] = 1; $a += $x.v } else { $b += $x.v }
    }
    $somaA += $a; $somaB += $b
  }
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.AppendLine($cab)
  for ($i = 0; $i -lt $corpo.Count; $i++) { if ($rows[$i].data -le $ult -or $fica.ContainsKey($i)) { [void]$sb.AppendLine($corpo[$i]) } }
  New-Item -ItemType Directory -Force $dirExec | Out-Null
  [IO.File]::WriteAllText($corte, $sb.ToString(), (New-Object Text.UTF8Encoding($false)))
  Gera-Paginas
  $tot = $somaA + $somaB
  "executivo: dias novos $dia com $($fica.Count) de $($doDia.Count) linhas (" + $(if ($tot) { [math]::Round(100 * $somaA / $tot) } else { 0 }) + "% do valor dos dias novos); o restante entra as $HoraTarde"
  return
}

# ---- tarde ----
if (-not (Test-Path $corte)) { 'executivo: ja estava completo, nada a fazer'; return }
Remove-Item $corte -Force
if (-not @(Get-ChildItem $dirExec -ErrorAction SilentlyContinue).Count) { Remove-Item $dirExec -Force }
Gera-Paginas
Push-Location $root
try {
  $caminhos = @('visao-geral.html'); if (git ls-files -- dados/executivo) { $caminhos += 'dados/executivo' }
  git add -A -- $caminhos
  git diff --cached --quiet -- $caminhos
  if (-not $LASTEXITCODE) { 'executivo: completo (nada novo para publicar)'; return }
  git commit -q -m "Executivo: restante do dia liberado" -- $caminhos
  if ($LASTEXITCODE) { throw 'git commit falhou' }
  git push -q
  if ($LASTEXITCODE) { throw 'git push falhou' }
  'executivo: completo e publicado'
} finally { Pop-Location }
