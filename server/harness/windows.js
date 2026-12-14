// Windows harness strategy — NOT YET IMPLEMENTED (community contribution welcome).
//
// Implement spawnHarness() to return a node-pty IPty with the SAME shape the server core
// relies on: it must expose `onData`, `onExit`, `write`, `resize`, and `kill`. node-pty
// works on Windows via ConPTY, so the bridge/protocol need no changes — only this file
// plus the Windows deploy/session bits under platforms/windows/.
//
// Windows has no tmux, so session *persistence* must be solved differently — see
// platforms/windows/README.md. Two viable approaches:
//
//   1. No-persistence starting point (harness dies when the socket/bridge closes):
//        import pty from 'node-pty';
//        export function spawnHarness({ cols, rows, env /*, session */ }) {
//          return pty.spawn('claude', [], {
//            name: 'xterm-256color', cols, rows, cwd: env.USERPROFILE, env,
//          });
//        }
//
//   2. True persistence: keep one long-lived child in the server process and re-attach to
//      it on reconnect, or run the whole stack under WSL and reuse unix.js (tmux).

export function spawnHarness() {
  throw new Error(
    'Windows harness strategy not implemented yet — see platforms/windows/README.md',
  );
}

export const sessionLabel = (session) => `windows:${session}`;
