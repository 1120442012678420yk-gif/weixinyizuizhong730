$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "public"))
$listener = $null
$port = $null

foreach ($candidate in 8765..8785) {
  try {
    $testListener = [System.Net.HttpListener]::new()
    $testListener.Prefixes.Add("http://127.0.0.1:$candidate/")
    $testListener.Start()
    $listener = $testListener
    $port = $candidate
    break
  } catch {
    if ($testListener) { $testListener.Close() }
  }
}

if (-not $listener) {
  Write-Host "Unable to start the local web server."
  Read-Host "Press Enter to close"
  exit 1
}

Start-Process "http://127.0.0.1:$port/"
Write-Host "The website is open in your browser. Keep this window open while viewing it."

$mimeTypes = @{
  ".css" = "text/css; charset=utf-8"
  ".html" = "text/html; charset=utf-8"
  ".jpg" = "image/jpeg"
  ".js" = "text/javascript; charset=utf-8"
  ".mp4" = "video/mp4"
  ".png" = "image/png"
  ".ttf" = "font/ttf"
  ".webp" = "image/webp"
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $requestPath = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($requestPath)) { $requestPath = "index.html" }

    $filePath = [System.IO.Path]::GetFullPath((Join-Path $root $requestPath.Replace('/', '\')))
    if (-not $filePath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
      $context.Response.StatusCode = 404
      $context.Response.Close()
      continue
    }

    $extension = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
    $context.Response.ContentType = if ($mimeTypes.ContainsKey($extension)) { $mimeTypes[$extension] } else { "application/octet-stream" }
    $content = [System.IO.File]::ReadAllBytes($filePath)
    $context.Response.ContentLength64 = $content.Length
    $context.Response.OutputStream.Write($content, 0, $content.Length)
    $context.Response.Close()
  }
} finally {
  $listener.Close()
}
