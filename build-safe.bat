@echo off
REM Script de build seguro para evitar erros de memória no Windows
set NODE_OPTIONS=--max-old-space-size=4096
set NEXT_PRIVATE_WORKER_COUNT=1

echo Building with reduced workers and increased memory...
echo NODE_OPTIONS: %NODE_OPTIONS%
echo Worker Count: %NEXT_PRIVATE_WORKER_COUNT%

REM Executa o build
call npm run build
