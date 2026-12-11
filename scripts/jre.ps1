# Gera em build\jre um JRE mínimo (jlink) com os módulos que o backend Spring Boot usa.
# Requer JDK 17+ (usa o JAVA_HOME, se definido; senão o jlink do PATH).
$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent $PSScriptRoot
$saida = Join-Path $raiz 'build\jre'
$jlink = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin\jlink.exe' } else { 'jlink' }

$modulos = @(
    'java.base', 'java.compiler', 'java.desktop', 'java.instrument', 'java.logging',
    'java.management', 'java.naming', 'java.net.http', 'java.prefs', 'java.rmi',
    'java.scripting', 'java.security.jgss', 'java.sql', 'java.transaction.xa', 'java.xml',
    'jdk.crypto.ec', 'jdk.management', 'jdk.unsupported', 'jdk.zipfs'
) -join ','

if (Test-Path $saida) { Remove-Item -Recurse -Force $saida }

& $jlink --add-modules $modulos --strip-debug --no-header-files --no-man-pages --compress=2 --output $saida
if ($LASTEXITCODE -ne 0) { throw "jlink falhou (codigo $LASTEXITCODE)." }

Write-Host "JRE gerado em $saida"
