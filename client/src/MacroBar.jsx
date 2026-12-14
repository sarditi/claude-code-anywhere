import React, { useState } from 'react';

// Editable quick-send snippets. A trailing \r sends Enter. Stored in localStorage so you
// can tweak them from the device; edit the raw JSON under key "cca.macros".
const DEFAULTS = [
  { label: 'continue', text: 'continue\r' },
  { label: 'yes', text: 'yes\r' },
  { label: 'no', text: 'no\r' },
  { label: 'status?', text: 'what is the current status?\r' },
  { label: 'tests', text: 'run the tests and report results\r' },
  { label: 'commit', text: 'commit the changes with a clear message\r' },
];

export default function MacroBar({ onSend }) {
  const [macros] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cca.macros'));
      return Array.isArray(saved) && saved.length ? saved : DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  });

  return (
    <div className="bar macrobar" role="toolbar" aria-label="macros">
      {macros.map((m, i) => (
        <button key={i} className="macro" onClick={() => onSend(m.text)}>
          {m.label}
        </button>
      ))}
    </div>
  );
}
