# Gera o index.html da raiz (GitHub Pages) a partir de painel/index.html.
# Rode depois de atualizar a página:  .\scripts\build-pages.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$body = [IO.File]::ReadAllText((Join-Path $root 'painel\index.html'), [Text.Encoding]::UTF8)

$head = @'
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Painel Kraft Heinz</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet">
<script src="https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js"></script>
<script src="dash-runtime.js"></script>
<style>
  /* base que o Claude fornece ao artifact */
  :root { --font-anthropic-sans: 'Nunito', system-ui, -apple-system, 'Segoe UI', sans-serif; --font-anthropic-serif: 'Poppins', 'Nunito', system-ui, sans-serif; color-scheme: light; }
  [hidden] { display: none !important; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #f5f5f3; }
  body { font-family: var(--font-anthropic-sans); color: #1d2433; font-size: 14px; line-height: 1.4; -webkit-font-smoothing: antialiased; }
  .kh { container-type: inline-size; min-height: 100vh; }
  .dash-select { font: inherit; font-size: 13px; padding: 7px 34px 7px 12px; border: 1px solid #e6e3de; border-radius: 10px; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23667085' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center / 16px; color: #1d2433; appearance: none; min-width: 220px; cursor: pointer; }
  .kh-empty { color: #667085; font-size: 13px; padding: 12px 0; margin: 0; }
  button { font: inherit; }
</style>
</head>
<body>
'@

# imagens: no Claude ficam em /_blob/<id>; no GitHub, nos arquivos da pasta (assets-map.json)
$map = Get-Content (Join-Path $root 'assets-map.json') -Raw -Encoding UTF8 | ConvertFrom-Json
# cada link de imagem ganha ?v=<hash do arquivo>, para o navegador não mostrar versão antiga guardada
$md5 = [Security.Cryptography.MD5]::Create()
foreach ($a in @($map)) { if ($a.blob -and $a.arquivo) {
  $arq = Join-Path $root $a.arquivo; $v = ''
  if (Test-Path $arq) { $v = '?v=' + ([BitConverter]::ToString($md5.ComputeHash([IO.File]::ReadAllBytes($arq))) -replace '-', '').Substring(0, 8).ToLower() }
  $body = $body.Replace('/_blob/' + $a.blob, $a.arquivo + $v) } }
if ($body.Contains('/_blob/')) { throw 'Há imagens /_blob/ sem arquivo em assets-map.json' }
$html = $head + $body + "`n</body>`n</html>`n"
[IO.File]::WriteAllText((Join-Path $root 'index.html'), $html, (New-Object Text.UTF8Encoding $false))
"index.html gerado ($([math]::Round($html.Length / 1KB)) KB)"

# visao-geral.html: acompanhamento do executivo (COM integração) — o painel todo, menos a aba Cidades,
# o grupo Devoluções e tudo que for só do painel interno (SEM integração).
# Para algo aparecer SÓ no painel interno, envolva o trecho em painel\index.html com:
#   <!-- interno:inicio --> ... <!-- interno:fim -->
# (vale para HTML, CSS e script). O trecho sai inteiro do visao-geral.html.
$vb = [regex]::Replace($body, '(?s)<!--\s*interno:inicio\s*-->.*?<!--\s*interno:fim\s*-->', '')
$vb = [regex]::Replace($vb, '(?s)/\*\s*interno:inicio\s*\*/.*?/\*\s*interno:fim\s*\*/', '')
if ($vb -match 'interno:(inicio|fim)') { throw 'visao-geral.html: marcador interno:inicio / interno:fim sem par' }
# blocos só do executivo ficam comentados no painel interno: /* executivo:inicio ... executivo:fim */ (aqui o comentário sai)
$vb = [regex]::Replace($vb, '(?s)/\*\s*executivo:inicio(.*?)executivo:fim\s*\*/', '$1')
if ($vb -match 'executivo:(inicio|fim)') { throw 'visao-geral.html: marcador executivo:inicio / executivo:fim sem par' }
if ($vb -match 'vendas_2026_sem|data-integ') { throw 'visao-geral.html: sobrou referência à base sem integração' }
$tira = @(
  '(?s)\s*<li><button type="button" class="kh-subitem" data-page="cidades">Cidades</button></li>',
  '(?s)\s*<li>\s*<button type="button" class="kh-item" data-group="g-devolucoes".*?</ul>\s*</li>',
  '(?s)\s*<section class="kh-page" id="cidades" hidden>.*?</section>',
  '(?s)\s*<section class="kh-page" id="devol-rca" hidden>.*?</section>',
  '(?s)\s*<section class="kh-page" id="devol-produto" hidden>.*?</section>',
  # "Como os numeros sao calculados" (03/12/2026): fica so no painel interno
  '(?s)\s*<details class="kh-defs" id="definicoes">.*?</details>',
  # TEMPORARIO (03/12/2026): Evolucao do mes fora do executivo ate o usuario liberar.
  # Para voltar: apague as duas linhas abaixo e troque '2 abas' por '3 abas' na linha do grupo Analises.
  '(?s)\s*<li><button type="button" class="kh-subitem" data-page="evolucao">[^<]*</button></li>',
  '(?s)\s*<section class="kh-page" id="evolucao" hidden>.*?</section>'
)
foreach ($re in $tira) {
  if ($vb -notmatch $re) { throw "visao-geral.html: trecho não encontrado: $re" }
  $vb = ([regex]$re).Replace($vb, '', 1)
}
$vb = $vb.Replace('lises</b><small>4 abas</small>', 'lises</b><small>2 abas</small>')
$vb = $vb.Replace('<b>Oportunidades</b><small>9 abas</small>', '<b>Oportunidades</b><small>6 abas</small>')  # Shelf life, Clientes sem vendas e Acoes ficam so no painel interno
$vb = $vb.Replace('<b>Categorias</b><small>5 abas</small>', '<b>Categorias</b><small>4 abas</small>')  # Por categoria fica so no painel interno  # grupo Análises (sem acento aqui: o PowerShell 5 lê este arquivo como ANSI)
# bases congeladas do executivo: cada CSV em dados\executivo substitui o de dados\ só no visao-geral.html
# (para atualizar o executivo também, apague o arquivo de dados\executivo ou copie o novo para lá)
$exec = @(Get-ChildItem (Join-Path $root 'dados\executivo') -Filter *.csv -ErrorAction SilentlyContinue)
$headVg = $head
if ($exec.Count) {
  $mapa = ($exec | ForEach-Object { "$($_.BaseName): 'dados/executivo/$($_.Name)'" }) -join ', '
  $headVg = $head.Replace('<script src="dash-runtime.js"></script>', "<script>window.KH_DADOS = { $mapa };</script>`n<script src=`"dash-runtime.js`"></script>")
}
$vg = $headVg + $vb + "`n</body>`n</html>`n"
[IO.File]::WriteAllText((Join-Path $root 'visao-geral.html'), $vg, (New-Object Text.UTF8Encoding $false))
"visao-geral.html gerado (sem Cidades e Devolucoes); bases do executivo: " + $(if ($exec.Count) { ($exec | ForEach-Object Name) -join ", " } else { "as mesmas do interno" })
