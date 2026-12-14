// macOS / Linux harness strategy: run the real interactive `claude` inside a tmux session
// so it persists across disconnects. Attaches if the session exists, else creates it.
import pty from 'node-pty';

export function spawnHarness({ cols, rows, env, session }) {
  return pty.spawn('tmux', ['new-session', '-A', '-s', session, 'claude'], {
    name: 'xterm-256color', cols, rows, cwd: env.HOME, env,
  });
}

export const sessionLabel = (session) => `tmux "${session}"`;
