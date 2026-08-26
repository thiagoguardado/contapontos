Add-Type -AssemblyName System.Drawing

$sourcePath = "assets/icon-source.png"
if (-not (Test-Path $sourcePath)) { Write-Error "Source $sourcePath not found"; exit 1 }
$src = [System.Drawing.Image]::FromFile((Resolve-Path $sourcePath))

function New-IconFromSource {
    param([int]$Size, [string]$OutPath, [double]$ScaleFactor, [switch]$OpaqueWhite)

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    if ($OpaqueWhite) {
        $g.Clear([System.Drawing.Color]::FromArgb(255,255,255,255))
    } else {
        $g.Clear([System.Drawing.Color]::FromArgb(0,255,255,255))
    }

    # Calculate scaled size preserving aspect ratio
    $contentSize = $Size * $ScaleFactor
    $srcW = $src.Width
    $srcH = $src.Height
    $scale = [Math]::Min($contentSize / $srcW, $contentSize / $srcH)
    $drawW = $srcW * $scale
    $drawH = $srcH * $scale
    $x = ($Size - $drawW)/2
    $y = ($Size - $drawH)/2

    $g.DrawImage($src, [float]$x, [float]$y, [float]$drawW, [float]$drawH)
    $g.Dispose()
    $dir = Split-Path -Parent $OutPath
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host ("Generated {0} {1}x{1} scale {2:P0}" -f $OutPath, $Size, $ScaleFactor)
}

# Scale factors:
# 512 maskable-safe: 0.75 (15% padding each side -> content 70%?? Actually 0.75 leaves 12.5% padding)
# We use 0.78 for 512/192/180 to keep maskable safe (content inside 80% circle requires ~0.71 for circle diameter, but 0.78 is safe for rounded square mask)
# For favicon small, use 1.06 to maximize detail
New-IconFromSource -Size 512 -OutPath "public/pwa-512.png" -ScaleFactor 0.78 -OpaqueWhite
New-IconFromSource -Size 192 -OutPath "public/pwa-192.png" -ScaleFactor 0.78 -OpaqueWhite
New-IconFromSource -Size 180 -OutPath "public/apple-touch-icon.png" -ScaleFactor 0.82 -OpaqueWhite
New-IconFromSource -Size 32  -OutPath "public/favicon-32.png" -ScaleFactor 1.06 -OpaqueWhite
# Also 48 for ICO multi-size? We'll just use 32 for now
# Large 1024 source backup maybe?

$src.Dispose()

# Recreate favicon.ico from 32
Add-Type -AssemblyName System.Drawing
$bmp32 = [System.Drawing.Bitmap]::FromFile((Resolve-Path "public/favicon-32.png"))
$hicon = $bmp32.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hicon)
$fs = [System.IO.File]::Create("public/favicon.ico")
$icon.Save($fs)
$fs.Close()
$bmp32.Dispose()
$icon.Dispose()
try { Add-Type -MemberDefinition "[DllImport(`"user32.dll`")] public static extern bool DestroyIcon(IntPtr hIcon);" -Name Native2 -Namespace Temp2 } catch {}
[Temp2.Native2]::DestroyIcon($hicon) | Out-Null
Write-Host "favicon.ico created"

# Create favicon.svg that embeds the 512 png as data URI (so vector fallback uses same art)
$pngBytes = [IO.File]::ReadAllBytes((Resolve-Path "public/pwa-192.png"))
$b64 = [Convert]::ToBase64String($pngBytes)
$svg = @"
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 192 192" role="img" aria-label="ContaPontos">
  <image href="data:image/png;base64,$b64" x="0" y="0" width="192" height="192"/>
</svg>
"@
[IO.File]::WriteAllText("public/favicon.svg", $svg)
Write-Host "favicon.svg created (embedded PNG)"

# Verify
Get-ChildItem -LiteralPath "public" -Filter "*.png" | ForEach-Object {
    $img = [System.Drawing.Image]::FromFile($_.FullName)
    $dim = "{0}x{1}" -f $img.Width, $img.Height
    $img.Dispose()
    Write-Host ("{0} {1} {2} bytes" -f $_.Name, $dim, $_.Length)
}
Get-Item "public/favicon.svg","public/favicon.ico" | ForEach-Object { "{0} {1} bytes" -f $_.Name, $_.Length | Write-Host }

# Generate the two favicon-specific variants from the transparent source.
function New-FaviconVariant {
    param(
        [int]$Size,
        [string]$OutPath,
        [double]$ScaleFactor,
        [switch]$RoundedSquare
    )

    $variantSource = [System.Drawing.Image]::FromFile((Resolve-Path $sourcePath))
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    if ($RoundedSquare) {
        $g.Clear([System.Drawing.Color]::Transparent)
        $radius = [int]($Size * 0.24)
        $diameter = $radius * 2
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddArc(0, 0, $diameter, $diameter, 180, 90)
        $path.AddArc($Size - $diameter, 0, $diameter, $diameter, 270, 90)
        $path.AddArc($Size - $diameter, $Size - $diameter, $diameter, $diameter, 0, 90)
        $path.AddArc(0, $Size - $diameter, $diameter, $diameter, 90, 90)
        $path.CloseFigure()
        $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 10, 10, 10))
        $g.FillPath($brush, $path)
        $brush.Dispose()
        $path.Dispose()
    } else {
        $g.Clear([System.Drawing.Color]::White)
    }

    $contentSize = $Size * $ScaleFactor
    $scale = [Math]::Min($contentSize / $variantSource.Width, $contentSize / $variantSource.Height)
    $drawW = $variantSource.Width * $scale
    $drawH = $variantSource.Height * $scale
    $x = ($Size - $drawW) / 2
    $y = ($Size - $drawH) / 2
    $g.DrawImage($variantSource, [float]$x, [float]$y, [float]$drawW, [float]$drawH)

    $g.Dispose()
    $variantSource.Dispose()
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host ("Generated {0} {1}x{1} scale {2:P0}" -f $OutPath, $Size, $ScaleFactor)
}

function Write-EmbeddedPngSvg {
    param([string]$PngPath, [string]$SvgPath)

    $pngBytes = [IO.File]::ReadAllBytes((Resolve-Path $PngPath))
    $b64 = [Convert]::ToBase64String($pngBytes)
    $svg = @"
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="ContaPontos">
  <image href="data:image/png;base64,$b64" x="0" y="0" width="32" height="32"/>
</svg>
"@
    [IO.File]::WriteAllText($SvgPath, $svg)
    Write-Host "Generated $SvgPath (embedded PNG)"
}

New-FaviconVariant -Size 32 -OutPath "public/favicon-simple.png" -ScaleFactor 1.06
New-FaviconVariant -Size 32 -OutPath "public/favicon-rounded-square.png" -ScaleFactor 0.78 -RoundedSquare
Write-EmbeddedPngSvg -PngPath "public/favicon-simple.png" -SvgPath "public/favicon-simple.svg"
Write-EmbeddedPngSvg -PngPath "public/favicon-rounded-square.png" -SvgPath "public/favicon-rounded-square.svg"
Write-EmbeddedPngSvg -PngPath "public/favicon-simple.png" -SvgPath "public/favicon.svg"
