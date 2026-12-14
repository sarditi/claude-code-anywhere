import React from 'react';

const ESC = '\x1b';

// Keys that are awkward or impossible on a phone soft keyboard.
const KEYS = [
  { label: 'Esc', data: ESC },
  { label: 'Tab', data: '\t' },
  { label: '↑', data: ESC + '[A' },
  { label: '↓', data: ESC + '[B' },
  { label: '←', data: ESC + '[D' },
  { label: '→', data: ESC + '[C' },
  { label: '⏎', data: '\r' },
  { label: '^C', data: '\x03' },
  { label: '^D', data: '\x04' },
  { label: '^L', data: '\x0c' },
  { label: '^R', data: '\x12' },
  { label: '|', data: '|' },
  { label: '/', data: '/' },
  { label: '~', data: '~' },
  { label: '-', data: '-' },
];

export default function KeyBar({ onSend }) {
  return (
    <div className="bar keybar" role="toolbar" aria-label="special keys">
      {KEYS.map((k) => (
        <button key={k.label} className="key" onClick={() => onSend(k.data)}>
          {k.label}
        </button>
      ))}
    </div>
  );
}
