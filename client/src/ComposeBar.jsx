import React, { useRef, useState } from 'react';

// Compose a prompt by typing or — the point of this bar — dictating with your phone's
// on-device OS keyboard mic (nothing leaves the device). "Send" writes the text to the
// harness followed by Enter; the ↳ button sends the text without Enter.
export default function ComposeBar({ onSend, onFocusChange }) {
  const [text, setText] = useState('');
  const ref = useRef(null);

  const send = (withEnter) => {
    if (!text.trim()) {
      if (withEnter) onSend('\r');
      return;
    }
    onSend(withEnter ? text + '\r' : text);
    setText('');
    if (ref.current) ref.current.style.height = 'auto';
  };

  const autoGrow = (e) => {
    setText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  return (
    <form
      className="bar compose"
      onSubmit={(e) => { e.preventDefault(); send(true); }}
    >
      <textarea
        ref={ref}
        className="compose-input"
        rows={1}
        placeholder="Dictate or type a prompt…  (tap 🎤 on your keyboard)"
        value={text}
        onChange={autoGrow}
        onFocus={onFocusChange}
        onBlur={onFocusChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(true); }
        }}
      />
      <button type="button" className="send ghost" title="send without Enter" onClick={() => send(false)}>
        ↳
      </button>
      <button type="submit" className="send" title="send and press Enter">
        Send
      </button>
    </form>
  );
}
