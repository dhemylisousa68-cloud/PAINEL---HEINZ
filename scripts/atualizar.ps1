# Atualiza os dados do painel a partir da pasta de atualização (sem a planilha grande).
#   .\scripts\atualizar.ps1                       (usa a pasta HEINZ da Área de Trabalho)
#   .\scripts\atualizar.ps1 -Pasta "C:\outra\pasta"
# Lê da pasta a planilha com a base 8184 do mês (cabeçalho com ORIGEM, CODUSUR e FILTRO GERÊNCIA)
# e gera dados\vendas_2026.csv e dados\devolucoes.csv. As equipes (gerente / supervisor de cada RCA)
# vêm de dados\metas_rca.csv. Os outros CSVs ficam como estão até a pasta trazer o arquivo deles.
param([string]$Pasta = (Join-Path ([Environment]::GetFolderPath('Desktop')) 'HEINZ'), [string]$OutDir)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not $OutDir) { $OutDir = Join-Path $root 'dados' }
New-Item -ItemType Directory -Force $OutDir | Out-Null
$inv = [Globalization.CultureInfo]::InvariantCulture
function Q($x) { if ($null -eq $x) { return '' }; if ($x -is [double]) { return $x.ToString('R', $inv) }; $s = "$x".Trim() -replace '\s+', ' '; if ($s -match '[",\r\n]') { return '"' + ($s -replace '"', '""') + '"' }; return $s }
function D($x) { if ($x -is [double] -and $x -gt 40000) { return [DateTime]::FromOADate($x).ToString('yyyy-MM-dd') }; return '' }
function N($x) { if ($x -is [double]) { return $x }; $d = 0.0; if ([double]::TryParse("$x", [Globalization.NumberStyles]::Any, $inv, [ref]$d)) { return $d }; return 0.0 }
function Write-Csv($path, $header, $lines) { $sb = New-Object System.Text.StringBuilder; [void]$sb.AppendLine(($header -join ',')); foreach ($l in $lines) { [void]$sb.AppendLine($l) }; [IO.File]::WriteAllText($path, $sb.ToString(), (New-Object Text.UTF8Encoding($false))) }
# bases mensais (vendas, sem integração, devoluções): guarda os outros meses do arquivo e troca só os meses que vieram agora
function Mescla-Csv($path, $header, $lines) {
  if (-not $lines -or -not $lines.Count) { "  (sem linhas novas: $([IO.Path]::GetFileName($path)) mantido)"; return }
  $meses = @{}; foreach ($l in $lines) { $meses[$l.Substring(0, 7)] = 1 }
  $velhas = @()
  if (Test-Path $path) { $velhas = @(Get-Content $path -Encoding UTF8 | Select-Object -Skip 1 | Where-Object { $_ -and $_ -match '^\d{4}-\d{2}' -and -not $meses.ContainsKey($_.Substring(0, 7)) }) }
  Write-Csv $path $header (@($velhas) + @($lines))
  $outros = @($velhas | ForEach-Object { $_.Substring(0, 7) } | Sort-Object -Unique)
  "  $([IO.Path]::GetFileName($path)): meses novos $((@($meses.Keys) | Sort-Object) -join ', ')" + $(if ($outros.Count) { " | mantidos $($outros -join ', ') ($($velhas.Count) linhas)" } else { '' })
}
# ---- equipes a partir de metas_rca.csv ----
$metas = Import-Csv (Join-Path $root 'dados\metas_rca.csv') -Encoding UTF8
$team = @{}; $gerMap = @{}; $supMap = @{}
foreach ($m in $metas) {
  $team[[int]$m.cod_rca] = @{ gerente = $m.gerente; supervisor = $m.supervisor; rca = $m.rca }
  $gerMap[[int]$m.cod_gerente] = $m.gerente; $supMap[[int]$m.cod_supervisor] = $m.supervisor
}
$supCodeByName = @{ 'DIST. EXTREMO SUL - JOSE HEITOR' = 50; 'DIST. SUL - THARCIO HAFNER' = 12; 'DIST. VENDA EXPRESS OESTE - MARLISON' = 122; 'DIST. VENDA EXPRESS SUL - REINALDO MALTA' = 121; 'DIST. OESTE II - DYOGO GOMES' = 24; 'DIST. OESTE III - JORGE' = 96 }
$rcaMap = @{}
function Resolve-Team($codrca, $cg, $cs, $gn, $sn, $rn) {
  $t = $team[[int]$codrca]
  if ($t) { return @($t.gerente, $t.supervisor, $t.rca) }
  $m = $rcaMap[[int]$codrca]
  if ($m -and [int]$cs -eq 0) { $cg = $m.cg; $cs = $m.cs; if (-not $gn) { $gn = $m.gn }; $sn = $m.sn; if ($m.rn) { $rn = $m.rn } }
  if ([int]$cs -eq 0 -and $supCodeByName.ContainsKey("$sn".Trim())) { $cs = $supCodeByName["$sn".Trim()] }
  if ($supMap.ContainsKey([int]$cs)) {
    $s2 = $supMap[[int]$cs]
    $g2 = ($team.Values | Where-Object { $_.supervisor -eq $s2 } | Select-Object -First 1).gerente
    return @($g2, $s2, $rn)
  }
  $g2 = if ($gerMap.ContainsKey([int]$cg)) { $gerMap[[int]$cg] } elseif ([int]$cg -eq 0) { 'SEM GERENTE (CASA)' } else { $gn }
  $s2 = if ([int]$cs -eq 0 -and -not $sn) { 'SEM SUPERVISOR (CASA)' } else { $sn }
  return @($g2, $s2, $rn)
}

# ---- copia as planilhas da pasta (o Excel pode estar com elas abertas) ----
$tmp = Join-Path $env:TEMP ('painel_heinz_' + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Force $tmp | Out-Null
$arquivos = Get-ChildItem $Pasta -Filter *.xls* | Where-Object { $_.Name -notlike '~$*' }
if (-not $arquivos) { throw "Nenhuma planilha em $Pasta" }

$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false; $xl.AskToUpdateLinks = $false; $xl.EnableEvents = $false
try {
  $base = $null
  foreach ($a in $arquivos) {
    $copia = Join-Path $tmp $a.Name
    $in = [IO.File]::Open($a.FullName, 'Open', 'Read', [IO.FileShare]'ReadWrite, Delete'); $out = [IO.File]::Create($copia); $in.CopyTo($out); $in.Close(); $out.Close()
    $wb = $xl.Workbooks.Open($copia, 0, $true)
    foreach ($ws in $wb.Worksheets) {
      $cab = @(); foreach ($c in 1..37) { $cab += "$($ws.Cells.Item(1, $c).Value2)".Trim().ToUpper() }
      if ($cab[1] -eq 'ORIGEM' -and $cab[6] -eq 'CODUSUR' -and $cab[36] -like 'FILTRO GER*') { $base = @{ arquivo = $a.Name; aba = $ws.Name; wb = $wb; ws = $ws }; break }
    }
    if ($base) { break }
    $wb.Close($false)
  }
  if (-not $base) { throw 'Não achei a base 8184 (cabeçalho com ORIGEM, CODUSUR e FILTRO GERÊNCIA) nas planilhas da pasta.' }
  "Base do mês: $($base.arquivo) / aba $($base.aba)"

  $ur = $base.ws.UsedRange; $v = $ur.Value2; $r0 = $ur.Row; $c0 = $ur.Column; $nr = $ur.Rows.Count; $nc = $ur.Columns.Count
  function C([int]$row, [int]$col) { $i = $row - $r0 + 1; $j = $col - $c0 + 1; if ($i -lt 1 -or $j -lt 1 -or $i -gt $nr -or $j -gt $nc) { return $null }; return $v[$i, $j] }
  $last = $r0 + $nr - 1

  # classificação de produto e dados de cliente da base com integração (planilha Atualização), usados para
  # completar a 8401 bruta e a 8281: produto, cliente, ramo -> faixa, município -> cidade corrigida, gerências do filtro
  $prodInfo = @{}; $cliInfo = @{}; $ramoFaixa = @{}; $cidCorr = @{}; $gerFiltro = @{}
  for ($r = 2; $r -le $last; $r++) {
    $cp = C $r 15; if ($cp -is [double] -and -not $prodInfo.ContainsKey([int64]$cp)) { $prodInfo[[int64]$cp] = @{ marca = (C $r 25); categoria = (C $r 24); cond = "$(C $r 26)"; inno = "$(C $r 27)"; fator = (N (C $r 32)) } }
    $cc = C $r 9; if ($cc -is [double] -and -not $cliInfo.ContainsKey([int64]$cc)) { $cid = "$(C $r 35)"; if (-not $cid -or $cid -eq '0') { $cid = "$(C $r 11)" }; $cliInfo[[int64]$cc] = @{ faixa = (C $r 23); cidade = $cid } }
    $rm = "$(C $r 14)".Trim(); $fx = "$(C $r 23)"; if ($rm -and $fx -and $fx -ne '0' -and -not $ramoFaixa.ContainsKey($rm)) { $ramoFaixa[$rm] = $fx }
    $mu = "$(C $r 11)".Trim(); $cz = "$(C $r 35)"; if ($mu -and $cz -and $cz -ne '0' -and -not $cidCorr.ContainsKey($mu)) { $cidCorr[$mu] = $cz }
    $cg = C $r 3; if ($cg -is [double]) { $k = [int]$cg; if ((N (C $r 37)) -eq 1) { $gerFiltro[$k] = 1 } elseif (-not $gerFiltro.ContainsKey($k)) { $gerFiltro[$k] = 0 } }
  }

  # ---- 8401 bruta (relatório direto, 21 colunas: ORIGEM, CODGERENTE ... VALORVENDA, CODOPER) ----
  # quando ela está na pasta, as vendas do mês saem dela; as colunas calculadas da planilha Atualização
  # (categoria, marca, condimento, INNO, fator de caixa, cidade, FILTRO GERÊNCIA) são completadas aqui
  $bruta = $null
  foreach ($a in $arquivos) {
    if ($a.Name -eq $base.arquivo) { continue }
    $copia = Join-Path $tmp ('bruta_' + $a.Name)
    $in = [IO.File]::Open($a.FullName, 'Open', 'Read', [IO.FileShare]'ReadWrite, Delete'); $out = [IO.File]::Create($copia); $in.CopyTo($out); $in.Close(); $out.Close()
    $wb2 = $xl.Workbooks.Open($copia, 0, $true); $ws2 = $wb2.Worksheets.Item(1)
    $cab = @(); foreach ($c in 1..21) { $cab += "$($ws2.Cells.Item(1, $c).Value2)".Trim().ToUpper() }
    if ($cab[0] -eq 'ORIGEM' -and $cab[5] -eq 'CODUSUR' -and $cab[19] -eq 'VALORVENDA') { $bruta = @{ arquivo = $a.Name; v = $ws2.UsedRange.Value2 } }
    $wb2.Close($false)
    if ($bruta) { break }
  }
  if ($bruta) {
    $prodCsv = @{}; foreach ($p in (Import-Csv (Join-Path $root 'dados\produtos.csv') -Encoding UTF8)) { $prodCsv[[int64]$p.cod_produto] = $p }
    # fator de caixa de produto que não estava na base: o mais frequente (qtd / caixas) nas vendas do ano anterior
    $fatorAnt = @{}
    $ant = Join-Path $root 'dados\vendas_2025.csv'
    if (Test-Path $ant) {
      $cont = @{}
      foreach ($x in (Import-Csv $ant -Encoding UTF8)) { $cx = N $x.caixas; if ($cx -eq 0) { continue }; $f = (N $x.qtd) / $cx; if ([math]::Abs($f - [math]::Round($f)) -gt 0.01 -or $f -le 0) { continue }; $k = "$($x.cod_produto)|$([math]::Round($f))"; $cont[$k] = [int]$cont[$k] + 1 }
      foreach ($k in $cont.Keys) { $p, $f = $k -split '\|'; $p = [int64]$p; if (-not $fatorAnt.ContainsKey($p) -or $cont[$k] -gt $cont["$p|$($fatorAnt[$p])"]) { $fatorAnt[$p] = [double]$f } }
    }
    $bv = $bruta.v; $n = $bv.GetLength(0)
    $nv = [Array]::CreateInstance([object], [int[]]@($n, 37), [int[]]@(1, 1))
    $semProd = @{}; $semGer = @{}
    for ($i = 1; $i -le $n; $i++) {
      for ($c = 1; $c -le 21; $c++) { $nv[$i, ($c + 1)] = $bv[$i, $c] }
      if ($i -eq 1) { continue }
      $prod = [int64](N $bv[$i, 14]); $cli = [int64](N $bv[$i, 8]); $pi = $prodInfo[$prod]; $pc = $prodCsv[$prod]; $ci = $cliInfo[$cli]
      $ramo = "$($bv[$i, 13])".Trim(); $mun = "$($bv[$i, 10])".Trim()
      $nv[$i, 23] = if ($ramoFaixa.ContainsKey($ramo)) { $ramoFaixa[$ramo] } elseif ($ci) { $ci.faixa } else { '' }
      if ($pi) { $nv[$i, 24] = $pi.categoria; $nv[$i, 25] = $pi.marca; $nv[$i, 26] = $pi.cond; $nv[$i, 27] = $pi.inno; $fator = $pi.fator }
      elseif ($pc) { $nv[$i, 24] = $pc.categoria_base; $nv[$i, 25] = $pc.marca; $nv[$i, 26] = $(if ($pc.condimentos -eq '1') { 'CONDIMENTOS' } else { '' }); $nv[$i, 27] = $(if ($pc.inno -eq '1') { 'INNO' } else { '' }); $fator = $(if ($fatorAnt.ContainsKey($prod)) { $fatorAnt[$prod] } else { 0.0 }); if (-not $fator) { $semProd[$prod] = "$($bv[$i, 15])" } }
      else { $nv[$i, 24] = '0'; $nv[$i, 25] = '0'; $nv[$i, 26] = ''; $nv[$i, 27] = ''; $fator = $(if ($fatorAnt.ContainsKey($prod)) { $fatorAnt[$prod] } else { 0.0 }); if ($prod) { $semProd[$prod] = "$($bv[$i, 15]) (fora da base de produtos)" } }
      $nv[$i, 32] = $fator
      $nv[$i, 33] = if ($fator -gt 0) { [math]::Round((N $bv[$i, 19]) / $fator, 0, [MidpointRounding]::AwayFromZero) } else { 0.0 }
      $nv[$i, 35] = if ($cidCorr.ContainsKey($mun)) { $cidCorr[$mun] } elseif ($ci) { $ci.cidade } else { $mun }
      $cg = [int](N $bv[$i, 2])
      if (-not $gerFiltro.ContainsKey($cg)) { $semGer[$cg] = "$($bv[$i, 3])" }
      $nv[$i, 37] = if ($gerFiltro[$cg] -eq 1) { 1.0 } else { 0.0 }
    }
    "8401 bruta: $($bruta.arquivo) ($($n - 1) linhas); colunas calculadas completadas pela base $($base.arquivo) e pela base de produtos"
    "  gerencias no filtro (codigo): " + ((($gerFiltro.GetEnumerator() | Where-Object { $_.Value -eq 1 } | ForEach-Object { $_.Key }) | Sort-Object) -join ', ')
    if ($semProd.Count) { "  AVISO: produtos sem fator de caixa (caixas = 0): " + (($semProd.GetEnumerator() | ForEach-Object { "$($_.Key) $($_.Value)" }) -join '; ') }
    if ($semGer.Count) { "  AVISO: gerencias que nao estavam na base (ficam fora do filtro): " + (($semGer.GetEnumerator() | ForEach-Object { "$($_.Key) $($_.Value)" }) -join '; ') }
    $v = $nv; $r0 = 1; $c0 = 1; $nr = $n; $nc = 37; $last = $n
  }
  for ($r = 2; $r -le $last; $r++) {
    $cr = C $r 7
    if (-not ($cr -is [double])) { continue }
    if (-not $rcaMap.ContainsKey([int]$cr)) { $rcaMap[[int]$cr] = @{ cg = [int](N (C $r 3)); cs = [int](N (C $r 5)); gn = (C $r 4); sn = (C $r 6); rn = (C $r 8) } }
  }
  $lines = @(); $devLines = @(); $dmin = '9999'; $dmax = '0000'; $tot = @{}
  for ($r = 2; $r -le $last; $r++) {
    $codrca = C $r 7
    if (-not ($codrca -is [double])) { continue }
    $dt = D (C $r 19)
    if (-not $dt) { continue }
    if ($dt -lt $dmin) { $dmin = $dt }; if ($dt -gt $dmax) { $dmax = $dt }
    $origem = "$(C $r 2)".Trim()
    $val = N (C $r 21); $qtd = N (C $r 20)
    $tot[$origem] = [double]$tot[$origem] + $val
    if ((N (C $r 37)) -ne 1) { continue }
    $tm = Resolve-Team $codrca (N (C $r 3)) (N (C $r 5)) (C $r 4) (C $r 6) (C $r 8)
    if (-not ($supMap.Values -contains $tm[1])) { $tm[0] = 'FORA DAS GERENCIAS' }
    $cond = "$(C $r 26)"; $inno = "$(C $r 27)"
    $cid = "$(C $r 35)"; if (-not $cid -or $cid -eq '0') { $cid = "$(C $r 11)" }
    $f = @(
      $dt, $tm[0], $tm[1], $codrca, $tm[2], (C $r 9), (C $r 10), (C $r 23), (C $r 14), $cid,
      (C $r 25), (C $r 24), $(if ($cond -eq 'CONDIMENTOS') {1} else {0}), $(if ($inno -eq 'INNO') {1} else {0}),
      (C $r 15), (C $r 16), $qtd,
      $(if ($origem -eq 'FATURADO') { $val } else { 0.0 }),
      $(if ($origem -eq 'DEVOLUCAO') { -$val } else { 0.0 }),
      $val, (N (C $r 33)), $origem, (N (C $r 37)), (N (C $r 5)), (C $r 6)
    )
    $lines += (($f | ForEach-Object { Q $_ }) -join ',')
    if ($origem -eq 'DEVOLUCAO') {
      $devLines += ((@($dt, $tm[0], $tm[1], $codrca, $tm[2], (C $r 9), (C $r 10), $cid, (C $r 14), (C $r 15), (C $r 16), [math]::Abs($qtd), [math]::Abs($val)) | ForEach-Object { Q $_ }) -join ',')
    }
  }
  Mescla-Csv "$OutDir\vendas_2026.csv" @('data','gerente','supervisor','cod_rca','rca','cod_cliente','cliente','faixa_checkout','ramo','cidade','marca','categoria','condimentos','inno','cod_produto','produto','qtd','valor_vendido','devolucao','valor_real','caixas','origem','filtro_gerencia','cod_supervisor_base','supervisor_base') $lines
  "vendas_2026.csv: $($lines.Count) linhas, $dmin .. $dmax | " + (($tot.GetEnumerator() | ForEach-Object { "$($_.Key)=$([math]::Round($_.Value,2))" }) -join '; ')
  Mescla-Csv "$OutDir\devolucoes.csv" @('data','gerente','supervisor','cod_rca','rca','cod_cliente','cliente','cidade','ramo','cod_produto','produto','qtd','valor') $devLines
  "devolucoes: $($devLines.Count)"

  # ---- SEM integração: rotina 8404 (vendas e devoluções por cliente e produto; cabeçalho TIPO_MOV, CODCLI ... PVENDA, VL_DEVOLUCAO) ----
  # gera vendas_2026_sem.csv no mesmo formato de vendas_2026.csv; só aparece no painel interno. Sem a 8404 na pasta, usa a 8281 (abaixo).
  $sem8404 = $null
  foreach ($a in $arquivos) {
    if ($a.Name -eq $base.arquivo) { continue }
    $copia = Join-Path $tmp ('s8404_' + $a.Name)
    $in = [IO.File]::Open($a.FullName, 'Open', 'Read', [IO.FileShare]'ReadWrite, Delete'); $out = [IO.File]::Create($copia); $in.CopyTo($out); $in.Close(); $out.Close()
    $wb4 = $xl.Workbooks.Open($copia, 0, $true); $ws4 = $wb4.Worksheets.Item(1)
    $cab = @(); foreach ($c in 1..32) { $cab += "$($ws4.Cells.Item(1, $c).Value2)".Trim().ToUpper() }
    if ($cab[0] -eq 'TIPO_MOV' -and $cab[1] -eq 'CODCLI' -and $cab[13] -eq 'CODUSUR' -and $cab[29] -eq 'PVENDA') { $sem8404 = @{ arquivo = $a.Name; v = $ws4.UsedRange.Value2 } }
    $wb4.Close($false)
    if ($sem8404) { break }
  }
  if ($sem8404) {
    if (-not $prodCsv) { $prodCsv = @{}; foreach ($p in (Import-Csv (Join-Path $root 'dados\produtos.csv') -Encoding UTF8)) { $prodCsv[[int64]$p.cod_produto] = $p } }
    if (-not $fatorAnt) {
      $fatorAnt = @{}; $ant = Join-Path $root 'dados\vendas_2025.csv'
      if (Test-Path $ant) { $cont = @{}
        foreach ($x in (Import-Csv $ant -Encoding UTF8)) { $cx = N $x.caixas; if ($cx -eq 0) { continue }; $f0 = (N $x.qtd) / $cx; if ([math]::Abs($f0 - [math]::Round($f0)) -gt 0.01 -or $f0 -le 0) { continue }; $k = "$($x.cod_produto)|$([math]::Round($f0))"; $cont[$k] = [int]$cont[$k] + 1 }
        foreach ($k in $cont.Keys) { $pp, $ff = $k -split '\|'; $pp = [int64]$pp; if (-not $fatorAnt.ContainsKey($pp) -or $cont[$k] -gt $cont["$pp|$($fatorAnt[$pp])"]) { $fatorAnt[$pp] = [double]$ff } } }
    }
    $sv = $sem8404.v; $semLines = @(); $sdmin = '9999'; $sdmax = '0000'; $stot = 0.0; $sdev = 0.0; $fora = 0
    for ($i = 2; $i -le $sv.GetLength(0); $i++) {
      $tipo = "$($sv[$i, 1])".Trim().ToUpper(); if ($tipo -ne 'VENDA' -and $tipo -ne 'DEVOLUCAO') { continue }   # última linha = total do relatório
      $codrca = $sv[$i, 14]; if (-not ($codrca -is [double])) { continue }
      $dt = D $sv[$i, 28]; if (-not $dt) { continue }
      if ($dt -lt $sdmin) { $sdmin = $dt }; if ($dt -gt $sdmax) { $sdmax = $dt }
      $cg = [int](N $sv[$i, 10]); $cs = N $sv[$i, 12]
      $tm = Resolve-Team $codrca $cg $cs $sv[$i, 11] $sv[$i, 13] $sv[$i, 15]
      $filtro = if ($gerFiltro[$cg] -eq 1) { 1 } else { 0 }
      if ($filtro -and -not ($supMap.Values -contains $tm[1])) { $tm[0] = 'FORA DAS GERENCIAS' }
      if (-not $filtro) { $fora++ }
      $cli = [int64](N $sv[$i, 2]); $prod = [int64](N $sv[$i, 22])
      $pi = $prodInfo[$prod]; $pc = $prodCsv[$prod]; $ci = $cliInfo[$cli]
      $marca = if ($pi) { $pi.marca } elseif ($pc) { $pc.marca } else { "$($sv[$i, 19])" }
      $categ = if ($pi) { $pi.categoria } elseif ($pc) { $pc.categoria_base } else { "$($sv[$i, 21])" }
      $cond = if ($pi) { $pi.cond -eq 'CONDIMENTOS' } else { $pc -and $pc.condimentos -eq '1' }
      $inno = if ($pi) { $pi.inno -eq 'INNO' } else { $pc -and $pc.inno -eq '1' }
      $fator = if ($pi -and $pi.fator -gt 0) { $pi.fator } elseif ($fatorAnt.ContainsKey($prod)) { $fatorAnt[$prod] } else { 0.0 }
      $mun = "$($sv[$i, 5])".Trim(); $ramo = "$($sv[$i, 9])".Trim()
      $cidade = if ($cidCorr.ContainsKey($mun)) { $cidCorr[$mun] } elseif ($ci) { $ci.cidade } else { $mun }
      $faixa = if ($ramoFaixa.ContainsKey($ramo)) { $ramoFaixa[$ramo] } elseif ($ci) { $ci.faixa } else { '' }
      if ($tipo -eq 'VENDA') { $qtd = N $sv[$i, 29]; $val = N $sv[$i, 30]; $vend = $val; $devl = 0.0; $orig = 'FATURADO'; $stot += $val }
      else { $qtd = N $sv[$i, 31]; $val = N $sv[$i, 32]; if (-not ($val -is [double])) { $val = N ("$($sv[$i, 32])" -replace ',', '.') }; $vend = 0.0; $devl = -$val; $orig = 'DEVOLUCAO'; $sdev += $val }
      $cx = if ($fator -gt 0) { [math]::Round($qtd / $fator, 0, [MidpointRounding]::AwayFromZero) } else { 0.0 }
      $f = @(
        $dt, $tm[0], $tm[1], $codrca, $tm[2], $cli, $sv[$i, 3], $faixa, $ramo, $cidade,
        $marca, $categ, $(if ($cond) {1} else {0}), $(if ($inno) {1} else {0}),
        $prod, $sv[$i, 23], $qtd, $vend, $devl, $val, $cx, $orig, $filtro, $cs, $sv[$i, 13]
      )
      $semLines += (($f | ForEach-Object { Q $_ }) -join ',')
    }
    Mescla-Csv "$OutDir\vendas_2026_sem.csv" @('data','gerente','supervisor','cod_rca','rca','cod_cliente','cliente','faixa_checkout','ramo','cidade','marca','categoria','condimentos','inno','cod_produto','produto','qtd','valor_vendido','devolucao','valor_real','caixas','origem','filtro_gerencia','cod_supervisor_base','supervisor_base') $semLines
    "vendas_2026_sem.csv (sem integração, $($sem8404.arquivo) / 8404): $($semLines.Count) linhas, $sdmin .. $sdmax | vendas R$ $([math]::Round($stot, 2)) | devoluções R$ $([math]::Round($sdev, 2)) | $fora linhas fora das gerências do filtro"
  }

  # ---- SEM integração (antiga): rotina 8281, usada só quando a pasta não tem a 8404 ----
  # gera vendas_2026_sem.csv no mesmo formato de vendas_2026.csv; só aparece no painel interno
  $carteira = @{}
  $mixCsv = Join-Path $OutDir 'mix_obrigatorio.csv'; if (-not (Test-Path $mixCsv)) { $mixCsv = Join-Path $root 'dados\mix_obrigatorio.csv' }
  if (Test-Path $mixCsv) { foreach ($m in (Import-Csv $mixCsv -Encoding UTF8)) { $carteira["$($m.cod_cliente)"] = $m } }
  $sem = $null
  foreach ($a in $(if ($sem8404) { @() } else { $arquivos })) {
    if ($a.Name -eq $base.arquivo) { continue }
    $copia = Join-Path $tmp ('sem_' + $a.Name)
    $in = [IO.File]::Open($a.FullName, 'Open', 'Read', [IO.FileShare]'ReadWrite, Delete'); $out = [IO.File]::Create($copia); $in.CopyTo($out); $in.Close(); $out.Close()
    $wb = $xl.Workbooks.Open($copia, 0, $true); $ws = $wb.Worksheets.Item(1)
    $cab = @(); foreach ($c in 1..26) { $cab += "$($ws.Cells.Item(1, $c).Value2)".Trim().ToUpper() }
    if ($cab[0] -eq 'CODCLI' -and $cab[6] -eq 'CODUSUR' -and $cab[24] -eq 'PVENDA') { $sem = @{ arquivo = $a.Name; wb = $wb; v = $ws.UsedRange.Value2 }; break }
    $wb.Close($false)
  }
  if ($sem) {
    $sv = $sem.v; $semLines = @(); $sdmin = '9999'; $sdmax = '0000'; $stot = 0.0
    for ($i = 2; $i -le $sv.GetLength(0); $i++) {
      $codrca = $sv[$i, 7]; if (-not ($codrca -is [double])) { continue }
      $dt = D $sv[$i, 23]; if (-not $dt) { continue }
      if ($dt -lt $sdmin) { $sdmin = $dt }; if ($dt -gt $sdmax) { $sdmax = $dt }
      $val = N $sv[$i, 25]; $qtd = N $sv[$i, 24]; $stot += $val
      $cs = N $sv[$i, 9]
      $tm = Resolve-Team $codrca 0 $cs '' $sv[$i, 10] $sv[$i, 8]
      if (-not ($supMap.Values -contains $tm[1])) { $tm[0] = 'FORA DAS GERENCIAS' }
      $cli = [int64](N $sv[$i, 1]); $prod = [int64](N $sv[$i, 17])
      $pi = $prodInfo[$prod]; $ci = $cliInfo[$cli]; $ct = $carteira["$cli"]
      $marca = if ($pi) { $pi.marca } else { "$($sv[$i, 14])" }
      $categ = if ($pi) { $pi.categoria } else { "$($sv[$i, 12])" }
      $cidade = if ($ci) { $ci.cidade } elseif ($ct) { $ct.cidade } else { '' }
      $faixa = if ($ci) { $ci.faixa } else { '' }
      $cx = if ($pi -and $pi.fator -gt 0) { $qtd / $pi.fator } else { 0.0 }
      $f = @(
        $dt, $tm[0], $tm[1], $codrca, $tm[2], $cli, $sv[$i, 2], $faixa, $sv[$i, 6], $cidade,
        $marca, $categ, $(if ($pi -and $pi.cond -eq 'CONDIMENTOS') {1} else {0}), $(if ($pi -and $pi.inno -eq 'INNO') {1} else {0}),
        $prod, $sv[$i, 18], $qtd, $val, 0.0, $val, $cx, 'FATURADO', 1, $cs, $sv[$i, 10]
      )
      $semLines += (($f | ForEach-Object { Q $_ }) -join ',')
    }
    $sem.wb.Close($false)
    Mescla-Csv "$OutDir\vendas_2026_sem.csv" @('data','gerente','supervisor','cod_rca','rca','cod_cliente','cliente','faixa_checkout','ramo','cidade','marca','categoria','condimentos','inno','cod_produto','produto','qtd','valor_vendido','devolucao','valor_real','caixas','origem','filtro_gerencia','cod_supervisor_base','supervisor_base') $semLines
    "vendas_2026_sem.csv (sem integração, $($sem.arquivo)): $($semLines.Count) linhas, $sdmin .. $sdmax | total R$ $([math]::Round($stot, 2))"
  } elseif (-not $sem8404) { 'sem integração: nenhuma 8404 (nem 8281) na pasta, vendas_2026_sem.csv mantido' }

  # ---- Estoque (rotina de posição de estoque: Código na col. 2, Descrição na 3, Qt.Estoque CX na 9) ----
  # um arquivo por filial; a filial sai do nome: OESTE = 9, SUL / EXTREMO = 11. Aceita .txt (tabulado) ou .xlsx.
  $estLines = @(); $estArq = @()
  foreach ($a in (Get-ChildItem $Pasta | Where-Object { $_.Name -match '(?i)estoque' -and $_.Name -notlike '~$*' })) {
    $fil = if ($a.Name -match '(?i)oeste') { 9 } elseif ($a.Name -match '(?i)sul|extremo') { 11 } else { $null }
    if (-not $fil) { "AVISO: não sei a filial de '$($a.Name)' (o nome precisa ter OESTE ou SUL/EXTREMO); ignorado"; continue }
    $linhas = @()
    if ($a.Extension -match '(?i)\.xls') {
      $copia = Join-Path $tmp ('est_' + $a.Name)
      $in = [IO.File]::Open($a.FullName, 'Open', 'Read', [IO.FileShare]'ReadWrite, Delete'); $out = [IO.File]::Create($copia); $in.CopyTo($out); $in.Close(); $out.Close()
      $wb = $xl.Workbooks.Open($copia, 0, $true); $ue = $wb.Worksheets.Item(1).UsedRange.Value2
      for ($i = 2; $i -le $ue.GetLength(0); $i++) { $linhas += , @($ue[$i, 2], $ue[$i, 3], $ue[$i, 9], $ue[$i, 8], $ue[$i, 4], $ue[$i, 7], $ue[$i, 5], $ue[$i, 10]) }
      $wb.Close($false)
    } else {
      $bytes = [IO.File]::ReadAllBytes($a.FullName)
      $txt = try { (New-Object Text.UTF8Encoding($false, $true)).GetString($bytes) } catch { [Text.Encoding]::GetEncoding(1252).GetString($bytes) }
      foreach ($l in ($txt -split "\r?\n" | Select-Object -Skip 1)) { $c = $l -split "`t"; if ($c.Count -ge 9) { $linhas += , @($c[1], $c[2], $c[8], $c[7], $c[3], $c[6], $c[4], $c[9]) } }
    }
    $n = 0
    foreach ($x in $linhas) {
      $cod = "$($x[0])".Trim(); if ($cod -notmatch '^\d+$') { continue }
      $cx = $x[2]; if (-not ($cx -is [double])) { $cx = N ("$cx".Trim() -replace '\.', '' -replace ',', '.') }
      $un = $x[3]; if (-not ($un -is [double])) { $un = N ("$un".Trim() -replace '\.', '' -replace ',', '.') }
      $pv = $x[7]; if (-not ($pv -is [double])) { $pv = N ("$pv".Trim() -replace '\.', '' -replace ',', '.') }
      $de = $x[6]; $de = if ($de -is [double]) { [DateTime]::FromOADate($de).ToString('yyyy-MM-dd') } elseif ("$de" -match '^(\d{2})/(\d{2})/(\d{2,4})') { $a4 = if ($Matches[3].Length -eq 2) { '20' + $Matches[3] } else { $Matches[3] }; "$a4-$($Matches[2])-$($Matches[1])" } else { '' }
      $estLines += ((@($fil, [double]$cod, "$($x[1])".Trim(), [double]$cx, [double]$un, "$($x[4])".Trim(), "$($x[5])".Trim(), $de, [double]$pv) | ForEach-Object { Q $_ }) -join ','); $n++
    }
    $estArq += "$($a.Name) (filial $fil): $n produtos"
  }
  if ($estLines.Count) {
    Write-Csv "$OutDir\estoque.csv" @('filial','cod_produto','produto','caixas','unidades','embalagem','classe','ult_entrada','preco') $estLines
    "estoque: " + ($estArq -join '; ')
  } else { 'estoque: nenhum arquivo na pasta, estoque.csv mantido' }
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
# executivo: de manha so metade do dia novo; o restante entra a tarde (scripts\executivo-parcial.ps1, tarefa agendada)
if ($OutDir -eq (Join-Path $root 'dados')) { & (Join-Path $PSScriptRoot 'executivo-parcial.ps1') -Modo manha }
