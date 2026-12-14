// macOS / Linux harness strategy: run the real interactive `claude` inside a tmux session
// so it persists across disconnects. Attaches if the session exists, else creates it.
import pty from 'node-pty';

export function spawnHarness({ cols, rows, env, session }) {
  // Ensure Homebrew/common bins are on PATH so `tmux` (and `claude`) resolve even when the
  // bridge is launched from a minimal environment.
  const parts = (env.PATH || '').split(':');
  const extra = ['/opt/homebrew/bin', '/usr/local/bin'].filter((p) => !parts.includes(p));
  const PATH = extra.length ? `${extra.join(':')}:${env.PATH || ''}` : env.PATH;

  return pty.spawn('tmux', ['new-session', '-A', '-s', session, 'claude'], {
    name: 'xterm-256color', cols, rows, cwd: env.HOME, env: { ...env, PATH },
  });
}

export const sessionLabel = (session) => `tmux "${session}"`;
