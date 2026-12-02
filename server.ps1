$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
}

$listener = $null
$chosenPort = $null

foreach ($port in 8765..8775) {
  try {
    $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $port)
    $candidate.Start()
    $listener = $candidate
    $chosenPort = $port
    break
  } catch {
    if ($candidate) { try { $candidate.Stop() } catch {} }
  }
}

if (-not $listener) {
  Write-Host "Could not bind a local port; opening index.html directly."
  Start-Process (Join-Path $root "index.html")
  exit 0
}

$url = "http://localhost:$chosenPort/"
Write-Host "VietTutor AI is running at $url"
Write-Host "Press Ctrl+C or close this window to stop the server."

# Prefer Microsoft Edge on Windows because it includes built-in Natural Vietnamese voices (HoaiMy / NamMinh)
$edgeCandidates = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
)
$edgeExe = $edgeCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $edgeExe) {
  $cmd = Get-Command msedge -ErrorAction SilentlyContinue
  if ($cmd) { $edgeExe = $cmd.Source }
}
if ($edgeExe) {
  Write-Host "Opening in Microsoft Edge: $edgeExe"
  Start-Process $edgeExe $url
} else {
  Write-Host "Microsoft Edge not found, opening default browser."
  Start-Process $url
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      while ($true) {
        $line = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($line)) { break }
      }

      $reqPath = "index.html"
      if ($requestLine -match "^GET\s+/([^\s\?]*)") {
        $reqPath = $Matches[1]
        if ([string]::IsNullOrWhiteSpace($reqPath)) { $reqPath = "index.html" }
      }

      $safeRel = $reqPath -replace "\.\.", ""
      $fullPath = Join-Path $root $safeRel

      if (Test-Path $fullPath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $ct = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $body = [System.IO.File]::ReadAllBytes($fullPath)
        $header = "HTTP/1.1 200 OK`r`nContent-Type: $ct`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
        $stream.Write($headerBytes, 0, $headerBytes.Length)
        $stream.Write($body, 0, $body.Length)
      } else {
        $body = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        $header = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
        $stream.Write($headerBytes, 0, $headerBytes.Length)
        $stream.Write($body, 0, $body.Length)
      }
      $stream.Flush()
    } catch {
      # Ignore malformed client disconnect
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
