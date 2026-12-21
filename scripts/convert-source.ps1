Add-Type -AssemblyName System.Drawing

$sourcePath = "assets/icon-source.png"
if (-not (Test-Path $sourcePath)) { Write-Error "Source $sourcePath not found"; exit 1 }
$src = [System.Drawing.Image]::FromFile((Resolve-Path $sourcePath))

function New-IconFromSource {
    param([int]$Size, [string]$OutPath, [double]$ScaleFactor, [switch]$OpaqueBlack)

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

    if ($OpaqueBlack) {
        $g.Clear([System.Drawing.Color]::Black)
    } else {
        $g.Clear([System.Drawing.Color]::Transparent)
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

# The source already includes padding. Leave a little extra room for launcher masks.
New-IconFromSource -Size 96  -OutPath "public/app-mark.png" -ScaleFactor 1
New-IconFromSource -Size 512 -OutPath "public/pwa-512.png" -ScaleFactor 0.95 -OpaqueBlack
New-IconFromSource -Size 192 -OutPath "public/pwa-192.png" -ScaleFactor 1 -OpaqueBlack
New-IconFromSource -Size 180 -OutPath "public/apple-touch-icon.png" -ScaleFactor 1 -OpaqueBlack
New-IconFromSource -Size 32  -OutPath "public/favicon-32.png" -ScaleFactor 1.06 -OpaqueBlack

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
