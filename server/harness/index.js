// Selects the per-OS harness strategy at runtime. macOS/Linux use tmux (unix.js);
// Windows is a stub awaiting a community contribution (see platforms/windows/README.md).
import process from 'node:process';

const mod = process.platform === 'win32'
  ? await import('./windows.js')
  : await import('./unix.js');

export const spawnHarness = mod.spawnHarness;
export const sessionLabel = mod.sessionLabel;
