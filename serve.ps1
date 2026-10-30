# Minimal static file server for testing games locally: .\serve.ps1 [-Port 8765]
param([int]$Port = 8765)
$root = Join-Path $PSScriptRoot "games"
$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
"Serving $root at http://localhost:$Port/"
while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $name = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if (-not $name) { $name = "tower-defense.html" }
    $path = Join-Path $root $name
    if ((Test-Path $path -PathType Leaf) -and ((Resolve-Path $path).Path.StartsWith($root))) {
        $bytes = [IO.File]::ReadAllBytes($path)
        $ctx.Response.ContentType = "text/html; charset=utf-8"
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
        $ctx.Response.StatusCode = 404
    }
    $ctx.Response.Close()
}
