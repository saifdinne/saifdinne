# Builds the folder a shop receives: the program, its libraries and Node.js itself. Run after npm ci and npm run build.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
$out = "package\Rackwell-$version"
if (Test-Path package) { Remove-Item package -Recurse -Force }
New-Item -ItemType Directory $out | Out-Null
Copy-Item server, shared, dist, package.json, package-lock.json, .npmrc, windows\installer.ps1, windows\Installer.cmd, windows\Demo.cmd $out -Recurse
Copy-Item (Get-Command node).Source "$out\node.exe"
Push-Location $out
npm ci --omit=dev --no-audit --no-fund
if ($LASTEXITCODE) { throw 'npm ci failed' }
Remove-Item package-lock.json, .npmrc
Pop-Location
# Windows PowerShell 5.1 reads accents correctly only when the file starts with a byte order mark.
$script = [IO.File]::ReadAllText("$PWD\$out\installer.ps1")
[IO.File]::WriteAllText("$PWD\$out\installer.ps1", $script, [Text.UTF8Encoding]::new($true))
Compress-Archive $out "package\Rackwell-$version-windows.zip"
Get-Item "package\*.zip" | ForEach-Object { Write-Host "$($_.Name) : $([math]::Round($_.Length / 1MB)) Mo" }
