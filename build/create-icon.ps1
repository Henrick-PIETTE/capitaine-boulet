Add-Type -AssemblyName System.Drawing
$bitmap = New-Object System.Drawing.Bitmap 512, 512
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.Color]::Transparent)
$sea = New-Object System.Drawing.Drawing2D.LinearGradientBrush((New-Object System.Drawing.Rectangle 0,0,512,512), [System.Drawing.Color]::FromArgb(255,34,88,102), [System.Drawing.Color]::FromArgb(255,7,25,39), 35.0)
$graphics.FillEllipse($sea, 12, 12, 488, 488)
$gold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255,218,168,79))
$graphics.DrawEllipse((New-Object System.Drawing.Pen($gold, 18)), 22, 22, 468, 468)
$dark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255,9,25,36))
$graphics.FillEllipse($dark, 57, 57, 398, 398)
$bone = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255,239,222,184), 30)
$bone.StartCap = $bone.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$graphics.DrawLine($bone, 137, 338, 374, 442)
$graphics.DrawLine($bone, 374, 338, 137, 442)
foreach ($point in @(@(137,338),@(374,338),@(137,442),@(374,442))) {
    $graphics.FillEllipse($gold, $point[0]-23, $point[1]-23, 46, 46)
}
$cream = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255,244,230,197))
$graphics.FillEllipse($cream, 126, 88, 260, 236)
$graphics.FillRectangle($cream, 192, 257, 128, 66)
$graphics.FillEllipse($dark, 151, 164, 83, 79)
$graphics.FillEllipse($dark, 278, 164, 83, 79)
$nose = New-Object System.Drawing.Drawing2D.GraphicsPath
$nose.AddPolygon(@( (New-Object System.Drawing.Point 256,198), (New-Object System.Drawing.Point 229,253), (New-Object System.Drawing.Point 283,253) ))
$graphics.FillPath($dark, $nose)
$graphics.FillRectangle($dark, 208, 278, 96, 16)
$graphics.FillRectangle($cream, 218, 275, 12, 25)
$graphics.FillRectangle($cream, 250, 275, 12, 25)
$graphics.FillRectangle($cream, 282, 275, 12, 25)
$graphics.Dispose(); $bitmap.Save((Join-Path $PSScriptRoot 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png); $bitmap.Dispose()
