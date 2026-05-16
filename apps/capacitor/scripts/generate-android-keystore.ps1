param(
    [string]$KeystorePath = "$env:USERPROFILE\.keystores\brightsparks-upload.jks",
    [string]$Alias = "upload",
    [string]$ValidityDays = "10000",
    [string]$DName = "CN=Bright Sparks, OU=Mobile, O=Bright Sparks, L=Manila, S=Metro Manila, C=PH"
)

$keytool = Get-Command keytool -ErrorAction SilentlyContinue
if (-not $keytool) {
    Write-Error "keytool was not found. Install Java (JDK 17+) and add it to PATH, then re-run this script."
    exit 1
}

$targetDir = Split-Path -Parent $KeystorePath
if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir | Out-Null
}

Write-Host "Generating keystore at $KeystorePath"
& $keytool.Source -genkeypair `
    -v `
    -keystore $KeystorePath `
    -alias $Alias `
    -keyalg RSA `
    -keysize 2048 `
    -validity $ValidityDays `
    -dname $DName

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to generate keystore."
    exit $LASTEXITCODE
}

Write-Host "Keystore generated successfully."
