# doc-sync-check.ps1
# Stop-hook: soft, once-per-turn reminder to keep CLAUDE.md (and other docs) in sync with code.
# If architecture-significant code changed in the working tree this turn but no .md files did,
# nudge Claude once to review/update CLAUDE.md. Guarded by stop_hook_active so it blocks at most
# once per turn, and never nags on doc-only or no-code turns.

$ErrorActionPreference = 'SilentlyContinue'

# --- Read the Stop-hook JSON from stdin -------------------------------------
$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

# Loop guard: we already nudged once this turn -> let Claude stop.
if ($data.stop_hook_active -eq $true) { exit 0 }

# --- Inspect the working tree ------------------------------------------------
$status = git status --porcelain 2>$null
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($status)) { exit 0 }

$codeChanged = $false
$docChanged  = $false

foreach ($line in ($status -split "`n")) {
    $line = $line.TrimEnd("`r")
    if ([string]::IsNullOrWhiteSpace($line)) { continue }

    # Porcelain format: 2 status chars + space + path. Handle rename "old -> new".
    $path = $line.Substring(3).Trim()
    if ($path -match ' -> ') { $path = ($path -split ' -> ')[-1].Trim() }
    $path = $path.Trim('"')

    if ($path -match '\.md$') { $docChanged = $true; continue }

    # Architecture-significant code in this repo: app/feature/library code under src/, the SQL
    # migrations that hold the schema + business logic, and the build/dependency manifests.
    if (($path -match '^src/.*\.(ts|tsx)$') -or
        ($path -match '^db/migrations/.*\.sql$') -or
        ($path -eq 'package.json') -or
        ($path -eq 'next.config.ts')) {
        $codeChanged = $true
    }
}

# --- Nudge once if code changed but docs did not -----------------------------
if ($codeChanged -and -not $docChanged) {
    $reason = 'Code changed this turn but no documentation (.md) was updated. Before finishing, run ' +
              'the sync-docs routine (invoke the sync-docs skill, or /sync-docs): check CLAUDE.md ' +
              '(and README.md / db/tests/README.md) for any claim the change made outdated, apply the ' +
              'fixes, and give a short summary. If nothing needs updating, say so briefly and why.'
    $out = @{ decision = 'block'; reason = $reason } | ConvertTo-Json -Compress
    Write-Output $out
}

exit 0
