# start-harness.ps1 — Windows harness launcher (STUB — contribution welcome)
#
# Windows equivalent of platforms/macos/scripts/start-harness.sh. There is no tmux on
# Windows, so how the harness persists depends on the approach chosen in
# server/harness/windows.js (see platforms/windows/README.md).
#
# Must, like the macOS version:
#   - launch the real interactive `claude` for the subscription (NOT headless / API)
#   - ensure ANTHROPIC_API_KEY is NOT set in the harness environment
#
# Example (no persistence — harness tied to this process):
#
#   $env:ANTHROPIC_API_KEY = $null
#   claude
#
# TODO: implement a persistence strategy (persistent child / service / WSL+tmux).

Write-Error "start-harness.ps1 not implemented yet — see platforms/windows/README.md"
exit 1
