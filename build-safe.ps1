# Script de build seguro para evitar erros de memória no Windows
# Define variáveis de ambiente antes do build
$env:NODE_OPTIONS = "--max-old-space-size=4096"
# Tenta limitar workers (pode não funcionar em todas as versões do Next.js)
$env:NEXT_PRIVATE_WORKER_COUNT = "1"
# Força uso de menos processos
$env:NUMBER_OF_PROCESSORS = "1"

Write-Host "Building with reduced workers and increased memory..." -ForegroundColor Green
Write-Host "NODE_OPTIONS: $env:NODE_OPTIONS" -ForegroundColor Yellow
Write-Host "Worker Count: $env:NEXT_PRIVATE_WORKER_COUNT" -ForegroundColor Yellow

# Executa o build
# O erro "spawn UNKNOWN" geralmente ocorre quando o Next.js tenta criar muitos processos
# Esta solução aumenta a memória e tenta limitar workers
Write-Host "Starting build process..." -ForegroundColor Cyan
npm run build

# Se o build falhar, tenta novamente com ainda menos recursos
if ($LASTEXITCODE -ne 0) {
    Write-Host "`nBuild failed. Trying with minimal resources..." -ForegroundColor Yellow
    $env:NODE_OPTIONS = "--max-old-space-size=2048"
    $env:NEXT_PRIVATE_WORKER_COUNT = "1"
    npm run build
}
