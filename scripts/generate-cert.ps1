$ErrorActionPreference = "Stop"

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$CertDir = Join-Path $ProjectRoot "certs"
$Config = Join-Path $CertDir "localhost.cnf"
$Key = Join-Path $CertDir "localhost-key.pem"
$Cert = Join-Path $CertDir "localhost-cert.pem"

if (-not (Get-Command openssl -ErrorAction SilentlyContinue)) {
    Write-Error "OpenSSL was not found in PATH. Install OpenSSL and run this script again."
    exit 1
}

New-Item -ItemType Directory -Force -Path $CertDir | Out-Null

$ConfigForGeneration = $Config
if ($env:EDUSHIELD_CERT_IP) {
    $ip = $env:EDUSHIELD_CERT_IP
    $parsedIp = $null
    if (-not [System.Net.IPAddress]::TryParse($ip, [ref]$parsedIp) -or $parsedIp.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) {
        Write-Error "EDUSHIELD_CERT_IP must be a valid IPv4 address."
        exit 1
    }
    $ConfigForGeneration = Join-Path $env:TEMP "edushield-localhost-$PID.cnf"
    (Get-Content $Config) -replace "IP\.3 = 127\.0\.0\.1", "IP.3 = $ip" | Set-Content $ConfigForGeneration
} else {
    $ConfigForGeneration = Join-Path $env:TEMP "edushield-localhost-$PID.cnf"
    Copy-Item $Config $ConfigForGeneration -Force
}

& openssl req -x509 -newkey rsa:2048 -sha256 -nodes `
    -keyout $Key -out $Cert -days 365 `
    -config $ConfigForGeneration

if ($LASTEXITCODE -ne 0) {
    Remove-Item -Force -ErrorAction SilentlyContinue $ConfigForGeneration
    Write-Error "Certificate generation failed. Check the OpenSSL installation and $Config."
    exit $LASTEXITCODE
}

Remove-Item -Force -ErrorAction SilentlyContinue $ConfigForGeneration
Write-Host "Generated a local test certificate:"
Write-Host "  $Cert"
Write-Host "  $Key"
Write-Host "This certificate is self-signed and may trigger a browser warning."
