param([string]$Src, [string]$OutDir, [string]$Base)
# -Base: arquivo só com a base 8184 do mês (1ª aba, mesmas colunas da aba base); se vier, substitui a aba base da planilha
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture
New-Item -ItemType Directory -Force $OutDir | Out-Null
function Get-Grid($ws) { $ur = $ws.UsedRange; return @{ v = $ur.Value2; r0 = $ur.Row; c0 = $ur.Column; nr = $ur.Rows.Count; nc = $ur.Columns.Count } }
function C($g, [int]$row, [int]$col) { $i = $row - $g.r0 + 1; $j = $col - $g.c0 + 1; if ($i -lt 1 -or $j -lt 1 -or $i -gt $g.nr -or $j -gt $g.nc) { return $null }; return $g.v[$i, $j] }
function Q($x) { if ($null -eq $x) { return '' }; if ($x -is [double]) { return $x.ToString('R', $inv) }; $s = "$x".Trim() -replace '\s+', ' '; if ($s -match '[",\r\n]') { return '"' + ($s -replace '"', '""') + '"' }; return $s }
function D($x) { if ($x -is [double] -and $x -gt 40000) { return [DateTime]::FromOADate($x).ToString('yyyy-MM-dd') }; return '' }
function N($x) { if ($x -is [double]) { return $x }; $d = 0.0; if ([double]::TryParse("$x", [Globalization.NumberStyles]::Any, $inv, [ref]$d)) { return $d }; return 0.0 }
function Write-Csv($path, $header, $lines) { $sb = New-Object System.Text.StringBuilder; [void]$sb.AppendLine(($header -join ',')); foreach ($l in $lines) { [void]$sb.AppendLine($l) }; [IO.File]::WriteAllText($path, $sb.ToString(), (New-Object Text.UTF8Encoding($false))) }

$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false; $xl.AskToUpdateLinks = $false; $xl.EnableEvents = $false
try {
  $wb = $xl.Workbooks.Open($Src, 0, $true)
  $wbB = if ($Base) { $xl.Workbooks.Open($Base, 0, $true) } else { $null }
  function Sheet($nm) { if ($nm -eq 'base' -and $wbB) { return $wbB.Worksheets.Item(1) }; return $wb.Worksheets.Item($nm) }

  # ---- METAS RCA (B:X igual ao modelo anterior) ----
  $g = Get-Grid $wb.Worksheets.Item('METAS RCA')
  $GerNome = @{ 'EXTREMO SUL - SILVIO' = 'GERENCIA DIST. SUL/EXTREMO SUL'; 'EXPRESS P.E - RENI' = 'GERENCIA DIST. EXPRESS PROPRIA'; 'OESTE - SILVIO' = 'GERENCIA DIST. OESTE' }
  function Rename-Ger($n) { $k = "$n".Trim(); if ($GerNome.ContainsKey($k)) { return $GerNome[$k] }; return $k }
  $team = @{}; $lines = @()
  for ($r = 3; $r -le $g.r0 + $g.nr - 1; $r++) {
    $cod = C $g $r 7
    if (-not ($cod -is [double]) -or -not ((C $g $r 3) -is [double]) -or -not ((C $g $r 5) -is [double])) { continue }
    $row = [ordered]@{
      filial = C $g $r 2; cod_gerente = C $g $r 3; gerente = Rename-Ger (C $g $r 4); cod_supervisor = C $g $r 5; supervisor = C $g $r 6
      cod_rca = $cod; rca = C $g $r 8; meta_pos = N (C $g $r 11); meta_sellout = N (C $g $r 12)
      meta_heinz = N (C $g $r 15); meta_condimentos = N (C $g $r 16); meta_hemmer = N (C $g $r 17); meta_quero = N (C $g $r 18); meta_inno = N (C $g $r 19)
      pos_heinz = N (C $g $r 20); pos_condimentos = N (C $g $r 21); pos_hemmer = N (C $g $r 22); pos_quero = N (C $g $r 23); pos_inno = N (C $g $r 24)
    }
    $team[[int]$cod] = $row
    $lines += (($row.Values | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\metas_rca.csv" @('filial','cod_gerente','gerente','cod_supervisor','supervisor','cod_rca','rca','meta_pos','meta_sellout','meta_heinz','meta_condimentos','meta_hemmer','meta_quero','meta_inno','pos_heinz','pos_condimentos','pos_hemmer','pos_quero','pos_inno') $lines
  "metas_rca: $($lines.Count) RCAs, meta R$ $([math]::Round(($team.Values | ForEach-Object { $_.meta_sellout } | Measure-Object -Sum).Sum,0)), pos $([math]::Round(($team.Values | ForEach-Object { $_.meta_pos } | Measure-Object -Sum).Sum,0))"

  $gerMap = @{}; $supMap = @{}; $rcaMap = @{}
  foreach ($t in $team.Values) { $gerMap[[int]$t.cod_gerente] = $t.gerente; $supMap[[int]$t.cod_supervisor] = $t.supervisor }
  $supCodeByName = @{ 'DIST. EXTREMO SUL - JOSE HEITOR' = 50; 'DIST. SUL - THARCIO HAFNER' = 12; 'DIST. VENDA EXPRESS OESTE - MARLISON' = 122; 'DIST. VENDA EXPRESS SUL - REINALDO MALTA' = 121; 'DIST. OESTE II - DYOGO GOMES' = 24; 'DIST. OESTE III - JORGE' = 96 }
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
  foreach ($nm in 'base', '2025') {
    $gg = Get-Grid (Sheet $nm)
    for ($r = 2; $r -le $gg.r0 + $gg.nr - 1; $r++) {
      $cr = C $gg $r 7
      if (-not ($cr -is [double])) { continue }
      if (-not $rcaMap.ContainsKey([int]$cr)) { $rcaMap[[int]$cr] = @{ cg = [int](N (C $gg $r 3)); cs = [int](N (C $gg $r 5)); gn = (C $gg $r 4); sn = (C $gg $r 6); rn = (C $gg $r 8) } }
    }
  }
  # ---- Bases no formato da rotina 8184 (base = mês atual, 2025 = ano anterior) ----
  $devLines = @()
  foreach ($spec in @(@{ s = 'base'; f = 'vendas_2026.csv'; dev = $true }, @{ s = '2025'; f = 'vendas_2025.csv'; dev = $false })) {
    $g = Get-Grid (Sheet $spec.s)
    $lines = @(); $dmin = '9999'; $dmax = '0000'; $tot = @{}
    for ($r = 2; $r -le $g.r0 + $g.nr - 1; $r++) {
      $codrca = C $g $r 7
      if (-not ($codrca -is [double])) { continue }
      $dt = D (C $g $r 19)
      if (-not $dt) { continue }
      if ($dt -lt $dmin) { $dmin = $dt }; if ($dt -gt $dmax) { $dmax = $dt }
      $origem = "$(C $g $r 2)".Trim()
      $val = N (C $g $r 21); $qtd = N (C $g $r 20)
      $tot[$origem] = [double]$tot[$origem] + $val
      if ((N (C $g $r 37)) -ne 1) { continue }
      $tm = Resolve-Team $codrca (N (C $g $r 3)) (N (C $g $r 5)) (C $g $r 4) (C $g $r 6) (C $g $r 8)
      if (-not ($supMap.Values -contains $tm[1])) { $tm[0] = 'FORA DAS GERENCIAS' }
      $cond = "$(C $g $r 26)"; $inno = "$(C $g $r 27)"
      $cid = "$(C $g $r 35)"; if (-not $cid -or $cid -eq '0') { $cid = "$(C $g $r 11)" }
      $f = @(
        $dt, $tm[0], $tm[1], $codrca, $tm[2], (C $g $r 9), (C $g $r 10), (C $g $r 23), (C $g $r 14), $cid,
        (C $g $r 25), (C $g $r 24), $(if ($cond -eq 'CONDIMENTOS') {1} else {0}), $(if ($inno -eq 'INNO') {1} else {0}),
        (C $g $r 15), (C $g $r 16), $qtd,
        $(if ($origem -eq 'FATURADO') { $val } else { 0.0 }),
        $(if ($origem -eq 'DEVOLUCAO') { -$val } else { 0.0 }),
        $val, (N (C $g $r 33)), $origem, (N (C $g $r 37)), (N (C $g $r 5)), (C $g $r 6)
      )
      $lines += (($f | ForEach-Object { Q $_ }) -join ',')
      if ($spec.dev -and $origem -eq 'DEVOLUCAO') {
        $devLines += ((@($dt, $tm[0], $tm[1], $codrca, $tm[2], (C $g $r 9), (C $g $r 10), $cid, (C $g $r 14), (C $g $r 15), (C $g $r 16), [math]::Abs($qtd), [math]::Abs($val)) | ForEach-Object { Q $_ }) -join ',')
      }
    }
    Write-Csv "$OutDir\$($spec.f)" @('data','gerente','supervisor','cod_rca','rca','cod_cliente','cliente','faixa_checkout','ramo','cidade','marca','categoria','condimentos','inno','cod_produto','produto','qtd','valor_vendido','devolucao','valor_real','caixas','origem','filtro_gerencia','cod_supervisor_base','supervisor_base') $lines
    "$($spec.f): $($lines.Count) linhas, $dmin .. $dmax | " + (($tot.GetEnumerator() | ForEach-Object { "$($_.Key)=$([math]::Round($_.Value,2))" }) -join '; ')
  }
  Write-Csv "$OutDir\devolucoes.csv" @('data','gerente','supervisor','cod_rca','rca','cod_cliente','cliente','cidade','ramo','cod_produto','produto','qtd','valor') $devLines
  "devolucoes: $($devLines.Count)"

  # ---- Mix obrigatório / MSL por cliente (aba MIX OBRIGATORIO: G CNPJ, H cidade, I endereço, J ramo,
  #      K:R os 8 SKUs, T mix do cliente, U status). Células com erro (#REF!) chegam como inteiro: contam zero e marcam a linha.
  $g = Get-Grid $wb.Worksheets.Item('MIX OBRIGATORIO')
  $lines = @()
  function T0($v) { if ($v -is [int] -or $null -eq $v -or "$v" -eq '0') { return '' }; return $v }
  for ($r = 7; $r -le $g.r0 + $g.nr - 1; $r++) {
    $codrca = C $g $r 3
    if (-not ($codrca -is [double])) { continue }
    $tm = Resolve-Team $codrca 0 0 (C $g $r 1) (C $g $r 2) (C $g $r 4)
    $erro = 0; $sk = @()
    for ($c = 11; $c -le 18; $c++) { $x = C $g $r $c; if ($x -is [int]) { $erro = 1; $sk += 0.0 } else { $sk += (N $x) } }
    $skus = @($sk | Where-Object { $_ -gt 0 }).Count
    $mixc = C $g $r 20; if ($mixc -is [int]) { $erro = 1; $mixc = 0.0 } else { $mixc = N $mixc }
    $st = C $g $r 21
    if ($erro -or -not ($st -is [string])) {
      $tot = ($sk | Measure-Object -Sum).Sum
      $st = if ($tot -ne 0 -and $mixc -ne 0) { 'MIX + KRAFT' } elseif ($mixc -ne 0) { 'APENAS KRAFT' } elseif ($tot -ne 0) { 'APENAS OBGT' } else { 'A POSITIVAR' }
    }
    $vals = @($tm[0], $tm[1], $codrca, $tm[2], (C $g $r 5), (C $g $r 6), (T0 (C $g $r 8)), $skus, $mixc, $st, (T0 (C $g $r 7)), (T0 (C $g $r 9)), (T0 (C $g $r 10))) + $sk + @($erro)
    $lines += (($vals | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\mix_obrigatorio.csv" @('gerente','supervisor','cod_rca','rca','cod_cliente','cliente','cidade','skus_obrigatorios','mix_cliente','status','cnpj','endereco','ramo','s_109596','s_109612','s_109611','s_112936','s_109598','s_109608','s_109615','s_110448','erro') $lines
  "mix: $($lines.Count)"

  # ---- Top contas (METAS RCA BB:BO) ----
  $g = Get-Grid $wb.Worksheets.Item('METAS RCA')
  $lines = @()
  for ($r = 5; $r -le $g.r0 + $g.nr - 1; $r++) {
    $cli = C $g $r 59
    if (-not ($cli -is [double]) -or "$(C $g $r 61)" -ne 'TOP CONTAS') { continue }
    $codrca = C $g $r 57
    $tm = Resolve-Team $codrca (N (C $g $r 54)) (N (C $g $r 55)) '' (C $g $r 56) (C $g $r 58)
    $lines += ((@($tm[0], $tm[1], $codrca, $tm[2], $cli, (C $g $r 60), (N (C $g $r 64)), (N (C $g $r 67))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\top_contas.csv" @('gerente','supervisor','cod_rca','rca','cod_cliente','cliente','meta_sellout','meta_pos') $lines
  "top_contas: $($lines.Count)"

  # ---- Mix obrigatório INNO: carteira por RCA e por supervisor (base total/ativa digitadas na planilha) ----
  $g = Get-Grid $wb.Worksheets.Item('MIX OBRIGATORIO INNO RCA')
  $lines = @()
  for ($r = 7; $r -le 80; $r++) {
    $cod = C $g $r 1; $vend = "$(C $g $r 3)".Trim()
    if (-not ($cod -is [double]) -or -not $vend) { continue }
    $lines += ((@($cod, (C $g $r 2), $vend, (N (C $g $r 4)), (N (C $g $r 5))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\mix_inno_rca.csv" @('cod_rca','supervisor_mix','vendedor','base_total','base_ativa') $lines
  "mix_inno_rca: $($lines.Count)"
  $g = Get-Grid $wb.Worksheets.Item('MIX OBRIGATORIO SUP  INNO')
  $lines = @()
  for ($r = 8; $r -le 13; $r++) {
    $nome = "$(C $g $r 2)".Trim(); if (-not $nome) { continue }
    $lines += ((@((C $g $r 1), $nome, (C $g $r 18), (N (C $g $r 3)), (N (C $g $r 4))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\mix_inno_sup.csv" @('cod','supervisor','supervisor_mix','base_total','base_ativa') $lines
  "mix_inno_sup: $($lines.Count)"

  # ---- Mix obrigatório: carteira por RCA e por supervisor (abas MIX OBRIGATORIO RCA / SUP) ----
  $g = Get-Grid $wb.Worksheets.Item('MIX OBRIGATORIO RCA')
  $lines = @()
  for ($r = 7; $r -le 80; $r++) {
    $cod = C $g $r 1; $vend = "$(C $g $r 3)".Trim()
    if (-not ($cod -is [double]) -or -not $vend) { continue }
    $lines += ((@($cod, "$(C $g $r 2)".Trim(), $vend, (N (C $g $r 4)), (N (C $g $r 5))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\mix_obrig_rca.csv" @('cod_rca','supervisor_mix','vendedor','base_total','base_ativa') $lines
  "mix_obrig_rca: $($lines.Count)"
  $g = Get-Grid $wb.Worksheets.Item('MIX OBRIGATORIO SUP')
  $lines = @()
  for ($r = 7; $r -le 12; $r++) {
    $nome = "$(C $g $r 2)".Trim(); if (-not $nome) { continue }
    $lines += ((@((C $g $r 1), $nome, $nome, (N (C $g $r 3)), (N (C $g $r 4))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\mix_obrig_sup.csv" @('cod','supervisor','supervisor_mix','base_total','base_ativa') $lines
  "mix_obrig_sup: $($lines.Count)"
  # ---- Programa de excelência (aba REALIZADO POR RCA): equipe, vendedor e meta de positivação digitada ----
  $g = Get-Grid $wb.Worksheets.Item('REALIZADO POR RCA')
  $lines = @()
  for ($r = 7; $r -le 60; $r++) {
    $cod = C $g $r 7; $vend = "$(C $g $r 8)".Trim()
    if (-not ($cod -is [double]) -or -not $vend) { continue }
    $lines += ((@($cod, $vend, "$(C $g $r 6)".Trim(), (N (C $g $r 12))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\pex_rca.csv" @('cod_rca','vendedor','equipe','meta_pos') $lines
  "pex_rca: $($lines.Count)"
  # ---- Estoque atual em caixas por filial (aba 105: filial, produto, caixas) ----
  $g = Get-Grid $wb.Worksheets.Item('105')
  $lines = @()
  for ($r = 1; $r -le $g.r0 + $g.nr - 1; $r++) {
    $fil = C $g $r 2; $prod = C $g $r 5
    if (-not ($fil -is [double]) -or -not ($prod -is [double])) { continue }
    $lines += ((@($fil, $prod, (C $g $r 6), (N (C $g $r 8))) | ForEach-Object { Q $_ }) -join ',')
  }
  Write-Csv "$OutDir\estoque.csv" @('filial','cod_produto','produto','caixas') $lines
  "estoque: $($lines.Count)"
  if ($wbB) { $wbB.Close($false) }
  $wb.Close($false)
} finally { $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl) }
