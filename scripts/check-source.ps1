Add-Type -AssemblyName System.Drawing
$img=[System.Drawing.Image]::FromFile((Resolve-Path "assets/icon-source.png"))
Write-Host ("{0}x{1} {2}" -f $img.Width, $img.Height, $img.PixelFormat)
$img.Dispose()
