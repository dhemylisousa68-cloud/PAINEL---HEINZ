# Prepara a foto de um produto para o painel: corta as bordas vazias, reduz para 110 px de altura
# e salva em JPEG com fundo branco em produtos/<codigo>.jpg
#   .\scripts\foto-produto.ps1 -Src C:\caminho\foto.png -Codigo 113263
param([Parameter(Mandatory)][string]$Src, [Parameter(Mandatory)][string]$Codigo, [int]$Altura = 110, [switch]$TirarFundo)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationCore, WindowsBase, System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$tmp = Join-Path $env:TEMP "foto_$Codigo.png"
# decodifica qualquer formato (png, jpg, webp) pelo WIC e grava PNG temporário
$dec = [Windows.Media.Imaging.BitmapDecoder]::Create([Uri](Resolve-Path $Src).Path, [Windows.Media.Imaging.BitmapCreateOptions]::None, [Windows.Media.Imaging.BitmapCacheOption]::OnLoad)
$enc = New-Object Windows.Media.Imaging.PngBitmapEncoder; $enc.Frames.Add($dec.Frames[0])
$fs = [IO.File]::Create($tmp); $enc.Save($fs); $fs.Close()
$b = New-Object Drawing.Bitmap $tmp
# -TirarFundo: troca por branco a cor do canto (fundo colorido liso, ex.: amarelo)
if ($TirarFundo) {
  $bg = $b.GetPixel(2, 2)
  for ($y = 0; $y -lt $b.Height; $y++) { for ($x = 0; $x -lt $b.Width; $x++) {
    $p = $b.GetPixel($x, $y)
    if ([math]::Abs($p.R - $bg.R) + [math]::Abs($p.G - $bg.G) + [math]::Abs($p.B - $bg.B) -lt 40) { $b.SetPixel($x, $y, [Drawing.Color]::White) } } }
}
$minX = $b.Width; $minY = $b.Height; $maxX = 0; $maxY = 0
for ($y = 0; $y -lt $b.Height; $y += 2) { for ($x = 0; $x -lt $b.Width; $x += 2) {
  $p = $b.GetPixel($x, $y)
  if ($p.A -gt 20 -and -not ($p.R -gt 242 -and $p.G -gt 242 -and $p.B -gt 242)) { if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }; if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y } } } }
$w = $maxX - $minX + 2; $h = $maxY - $minY + 2; $nw = [int]($w * $Altura / $h)
$o = New-Object Drawing.Bitmap $nw, $Altura
$g = [Drawing.Graphics]::FromImage($o); $g.Clear([Drawing.Color]::White); $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'HighQuality'; $g.PixelOffsetMode = 'HighQuality'
$g.DrawImage($b, (New-Object Drawing.Rectangle 0, 0, $nw, $Altura), (New-Object Drawing.Rectangle $minX, $minY, $w, $h), [Drawing.GraphicsUnit]::Pixel); $g.Dispose(); $b.Dispose()
$codec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object Drawing.Imaging.EncoderParameters 1; $ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter -ArgumentList ([Drawing.Imaging.Encoder]::Quality), ([long]85)
New-Item -ItemType Directory -Force (Join-Path $root 'produtos') | Out-Null
$dst = Join-Path $root "produtos\$Codigo.jpg"
$o.Save($dst, $codec, $ep); $o.Dispose(); Remove-Item $tmp
"produtos/$Codigo.jpg: ${nw}x$Altura, $((Get-Item $dst).Length) bytes"
