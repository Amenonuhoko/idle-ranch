# Renders every *.html next to this script into the out folder as PNG with headless Edge. Each page must set data-wh (see SKILL.md) so the size is known. Copy next to your pages; run: powershell -File render.ps1
param([string]$Filter = '*.html')   # e.g. -Filter 'zz-*.html' to render only some pages
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"; $here = Split-Path $MyInvocation.MyCommand.Path
$prof = "$env:TEMP\ia-edge-profile3"; New-Item -ItemType Directory -Force "$here\out" | Out-Null
function Run($a, $stdout) {
  $args2 = @("--headless=new","--disable-gpu","--hide-scrollbars","--no-first-run","--user-data-dir=`"$prof`"","--force-device-scale-factor=1") + $a
  $p = if ($stdout) { Start-Process $edge -ArgumentList $args2 -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdout } else { Start-Process $edge -ArgumentList $args2 -PassThru -WindowStyle Hidden }
  if (-not $p.WaitForExit(40000)) { Stop-Process -Id $p.Id -Force; throw "edge timed out" }
}
foreach ($f in Get-ChildItem "$here\$Filter") {
  $url = "file:///" + $f.FullName.Replace('\','/'); $dom = "$env:TEMP\ia-dom.txt"
  Run @("--window-size=1200,1800","--dump-dom",$url) $dom
  $m = [regex]::Match((Get-Content $dom -Raw), 'data-wh="(\d+)x(\d+)"')
  if (-not $m.Success) { "$($f.Name): could not measure"; continue }
  $out = "$here\out\$($f.BaseName).png"
  Run @("--window-size=$($m.Groups[1].Value),$($m.Groups[2].Value)","--screenshot=`"$out`"",$url) $null
  "$($f.BaseName): $($m.Groups[1].Value)x$($m.Groups[2].Value) $((Get-Item $out -ErrorAction SilentlyContinue).Length) bytes"
}
