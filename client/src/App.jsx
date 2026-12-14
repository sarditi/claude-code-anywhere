import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import KeyBar from './KeyBar.jsx';
import MacroBar from './MacroBar.jsx';
import ComposeBar from './ComposeBar.jsx';

const WS_URL =
  (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';

export default function App() {
  const termElRef = useRef(null);
  const termRef = useRef(null);
  const fitRef = useRef(null);
  const wsRef = useRef(null);
  const [status, setStatus] = useState('connecting');

  const sendInput = useCallback((data) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'i', d: data }));
  }, []);

  const sendResize = useCallback((c, r) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: 'r', c, r }));
  }, []);

  useEffect(() => {
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      theme: { background: '#0b0e14', foreground: '#c9d1d9', cursor: '#58a6ff' },
      scrollback: 5000,
      macOptionIsMeta: true,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(termElRef.current);
    try { fit.fit(); } catch { /* */ }
    termRef.current = term;
    fitRef.current = fit;

    term.onData((d) => sendInput(d));

    let closed = false;
    let retry;
    const connect = () => {
      if (closed) return;
      setStatus('connecting');
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;
      ws.onopen = () => {
        setStatus('connected');
        try { fit.fit(); } catch { /* */ }
        sendResize(term.cols, term.rows);
      };
      ws.onmessage = (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch { return; }
        if (m.t === 'o') term.write(m.d);
        else if (m.t === 'exit') term.write('\r\n\x1b[31m[session ended]\x1b[0m\r\n');
      };
      ws.onclose = () => {
        setStatus('disconnected');
        if (!closed) retry = setTimeout(connect, 1500);
      };
      ws.onerror = () => { try { ws.close(); } catch { /* */ } };
    };
    connect();

    const onResize = () => {
      try { fit.fit(); sendResize(term.cols, term.rows); } catch { /* */ }
    };
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(termElRef.current);

    return () => {
      closed = true;
      clearTimeout(retry);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      try { wsRef.current && wsRef.current.close(); } catch { /* */ }
      term.dispose();
    };
  }, [sendInput, sendResize]);

  // Keep the terminal sized after the on-screen keyboard shows/hides.
  const refit = useCallback(() => {
    const t = termRef.current, f = fitRef.current;
    if (!t || !f) return;
    try { f.fit(); sendResize(t.cols, t.rows); } catch { /* */ }
  }, [sendResize]);

  return (
    <div className="app">
      <header className="bar status">
        <span className={'dot ' + status} />
        <span>claude-code-anywhere</span>
        <span className="muted">{status}</span>
      </header>
      <div className="term" ref={termElRef} />
      <MacroBar onSend={sendInput} />
      <KeyBar onSend={sendInput} />
      <ComposeBar onSend={sendInput} onFocusChange={refit} />
    </div>
  );
}
