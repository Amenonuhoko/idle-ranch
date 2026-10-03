# Renders every *.html next to this script to ..\out\m004dir\<name>.png at 375x812 (2x) with headless Edge.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File render.ps1 [-Filter 'barn_*.html']
param([string]$Filter = '*.html')
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"; $here = Split-Path $MyInvocation.MyCommand.Path
$out = "$here\..\out\m004dir"; $prof = "$env:TEMP\ia-edge-profile-m004"; New-Item -ItemType Directory -Force $out | Out-Null
foreach ($f in Get-ChildItem "$here\$Filter") {
  $url = "file:///" + $f.FullName.Replace('\','/'); $png = "$out\$($f.BaseName).png"
  $a = @("--headless=new","--disable-gpu","--hide-scrollbars","--no-first-run","--user-data-dir=`"$prof`"","--force-device-scale-factor=2","--window-size=375,812","--screenshot=`"$png`"",$url)
  $p = Start-Process $edge -ArgumentList $a -PassThru -WindowStyle Hidden
  if (-not $p.WaitForExit(40000)) { Stop-Process -Id $p.Id -Force; "$($f.Name): timed out"; continue }
  "$($f.BaseName): $((Get-Item $png -ErrorAction SilentlyContinue).Length) bytes"
}
