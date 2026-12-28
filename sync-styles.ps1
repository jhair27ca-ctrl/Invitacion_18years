# Actualiza los estilos integrados en index.html desde style.css.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$htmlPath = Join-Path $root 'index.html'
$cssPath = Join-Path $root 'style.css'
$html = [System.IO.File]::ReadAllText($htmlPath)
$css = [System.IO.File]::ReadAllText($cssPath)
$pattern = '(?s)<style id="invitation-styles">.*?</style>'
if (-not [regex]::IsMatch($html, $pattern)) {
    throw 'No se encontró el bloque invitation-styles.'
}
$replacement = '<style id="invitation-styles">' + [Environment]::NewLine + $css + [Environment]::NewLine + '</style>'
$updated = [regex]::Replace($html, $pattern, [System.Text.RegularExpressions.MatchEvaluator]{ param($match) $replacement })
[System.IO.File]::WriteAllText($htmlPath, $updated, [System.Text.UTF8Encoding]::new($false))
Write-Output 'Estilos integrados en index.html.'
