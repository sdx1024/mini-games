# Generate or revise a single-file HTML game with the DeepSeek API.
# New game:  .\ds-game.ps1 -Prompt "game description" -Out games\snake.html
# Revise:    .\ds-game.ps1 -Base games\snake.html -Prompt "fix list" -Out games\snake.html
param(
    [Parameter(Mandatory = $true)][string]$Prompt,
    [Parameter(Mandatory = $true)][string]$Out,
    [string]$Base,
    [string]$Model = "deepseek-flash",
    [int]$MaxTokens = 16000
)

$ErrorActionPreference = "Stop"

$key = $env:DEEPSEEK_API_KEY
if (-not $key) { $key = [Environment]::GetEnvironmentVariable("DEEPSEEK_API_KEY", "User") }
if (-not $key) { throw "DEEPSEEK_API_KEY is not set. Run: setx DEEPSEEK_API_KEY `"your-key`"" }

$system = @"
You are an expert browser game developer. Output ONE complete, self-contained HTML file
(inline CSS and JS, no external assets or libraries) inside a single ```html code block, and nothing else.
Requirements: playable with keyboard and touch/mouse, a start screen, score display, game over and restart,
responsive canvas that fits the window, requestAnimationFrame loop with delta time, no console errors.
"@

if ($Base) {
    $code = Get-Content -Raw -Encoding UTF8 $Base
    $user = "Here is the current game:`n``````html`n$code`n```````n`nApply these changes and return the full updated file:`n$Prompt"
} else {
    $user = $Prompt
}

$body = @{
    model      = $Model
    max_tokens = $MaxTokens
    messages   = @(
        @{ role = "system"; content = $system },
        @{ role = "user"; content = $user }
    )
} | ConvertTo-Json -Depth 5

$resp = Invoke-WebRequest -Uri "https://api.deepseek.com/chat/completions" -Method Post -UseBasicParsing `
    -Headers @{ Authorization = "Bearer $key" } -ContentType "application/json; charset=utf-8" `
    -Body ([Text.Encoding]::UTF8.GetBytes($body)) -TimeoutSec 1800

# PowerShell 5.1 guesses the wrong charset, so decode the raw bytes as UTF-8
$reader = New-Object IO.StreamReader($resp.RawContentStream, [Text.Encoding]::UTF8)
$json = $reader.ReadToEnd() | ConvertFrom-Json
$text = $json.choices[0].message.content

$m = [regex]::Match($text, '```(?:html)?\s*\r?\n([\s\S]*?)```')
$html = if ($m.Success) { $m.Groups[1].Value } else { $text }

$dir = Split-Path -Parent $Out
if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force $dir | Out-Null }
$full = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out)
[IO.File]::WriteAllText($full, $html, (New-Object Text.UTF8Encoding($false)))

$u = $json.usage
"Saved $Out ($($html.Length) chars). Tokens: in $($u.prompt_tokens), out $($u.completion_tokens) (reasoning $($u.completion_tokens_details.reasoning_tokens)). Finish: $($json.choices[0].finish_reason)"
