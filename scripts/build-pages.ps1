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

# visao-geral.html: link à parte só com a Visão geral (sem o menu lateral e sem as outras abas)
$so = @'
<style>
  .kh-nav, .kh-menu-btn, .kh-page:not(#visao-geral) { display: none !important; }
  .kh-app { grid-template-columns: minmax(0, 1fr) !important; }
  .kh-main { grid-column: 1 / -1 !important; }
</style>
<script>
  // esta página mostra sempre a Visão geral, mesmo que o link traga outra aba
  if (location.hash && location.hash !== '#visao-geral') history.replaceState(null, '', location.pathname + location.search);
</script>
'@
$vg = ($head -replace '<title>[^<]*</title>', '<title>Visão geral Kraft Heinz</title>') + $so + $body + "`n</body>`n</html>`n"
[IO.File]::WriteAllText((Join-Path $root 'visao-geral.html'), $vg, (New-Object Text.UTF8Encoding $false))
"visao-geral.html gerado"
