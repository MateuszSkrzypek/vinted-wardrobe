[CmdletBinding()]
param(
    [string]$CurlFile
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ([string]::IsNullOrWhiteSpace($CurlFile)) {
    $CurlFile = Join-Path $repoRoot 'private\vinted-curl.txt'
}
$curlPath = if ([System.IO.Path]::IsPathRooted($CurlFile)) {
    $CurlFile
}
else {
    Join-Path $repoRoot $CurlFile
}

if (-not (Test-Path -LiteralPath $curlPath -PathType Leaf)) {
    throw "Nie znaleziono pliku cURL: $curlPath`nUtwórz private\\vinted-curl.txt i wklej do niego pełną, aktualną komendę cURL z Vinted."
}

function Invoke-Checked {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Label,
        [Parameter(Mandatory = $true)]
        [scriptblock]$Command
    )

    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "$Label zakończyło się kodem $LASTEXITCODE."
    }
}

Push-Location $repoRoot
try {
    Invoke-Checked -Label 'Pobieranie ogłoszeń' -Command {
        node .\scripts\refresh-vinted.mjs `
            --curl-file $curlPath `
            --output public/data/vinted-items.json `
            --meta-output public/data/vinted-meta.json
    }

    & git diff --quiet -- public/data
    if ($LASTEXITCODE -eq 0) {
        Write-Host 'Brak zmian w danych — nic nie wysłano na GitHub.'
        exit 0
    }
    if ($LASTEXITCODE -ne 1) {
        throw "Nie można sprawdzić zmian Git (kod $LASTEXITCODE)."
    }

    Invoke-Checked -Label 'Dodawanie danych do commita' -Command {
        git add public/data/vinted-items.json public/data/vinted-meta.json
    }
    Invoke-Checked -Label 'Tworzenie commita' -Command {
        git commit -m 'chore: refresh Vinted listings'
    }
    Invoke-Checked -Label 'Wysyłanie danych na GitHub' -Command {
        git push origin HEAD:main
    }

    Write-Host 'Gotowe: dane zostały wysłane na GitHub. GitHub Pages wdroży stronę automatycznie.'
}
finally {
    Pop-Location
}
