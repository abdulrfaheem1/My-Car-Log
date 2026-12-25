import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { titleCase } from '../../utils/formatText.js';

export default function InlineEdit({ value, onSave, label, className = '', inputType = 'text', placeholder, capitalize = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);
  const editRef = useRef(null);
  const editTokenRef = useRef({});

  useEffect(() => setDraft(value), [value]);
  useEffect(() => { if (editing) inputRef.current?.select(); }, [editing]);
  useEffect(() => {
    if (!editing) return undefined;
    function cancelForOtherEdit(event) {
      if (event.detail !== editTokenRef.current) cancel();
    }
    function cancelOutsideEdit(event) {
      if (editRef.current && !editRef.current.contains(event.target)) cancel();
    }
    window.addEventListener('mycar:inline-edit-started', cancelForOtherEdit);
    document.addEventListener('pointerdown', cancelOutsideEdit);
    return () => {
      window.removeEventListener('mycar:inline-edit-started', cancelForOtherEdit);
      document.removeEventListener('pointerdown', cancelOutsideEdit);
    };
  }, [editing, value]);

  function startEditing() {
    setDraft(value);
    setEditing(true);
    window.dispatchEvent(new CustomEvent('mycar:inline-edit-started', { detail: editTokenRef.current }));
  }

  function save() {
    setEditing(false);
    const next = draft.trim();
    const formatted = capitalize ? titleCase(next) : next;
    if (formatted && formatted !== value) onSave(formatted);
  }
  function cancel() {
    setDraft(value);
    setEditing(false);
  }

  if (!editing) {
    return (
      <button type="button" className={`inline-edit ${className}`} onClick={startEditing} aria-label={`Edit ${label}`}>
        {value || <span className="placeholder">{placeholder || `Add ${label}`}</span>}
      </button>
    );
  }
  return (
    <div ref={editRef} className={`inline-edit-controls ${className}`}>
      <input
        ref={inputRef}
        className={`inline-input ${className}`}
        type={inputType}
        value={draft}
        aria-label={label}
        onChange={event => setDraft(capitalize ? titleCase(event.target.value) : event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') save();
          if (event.key === 'Escape') cancel();
        }}
      />
      <button type="button" className="inline-action inline-save" onClick={save} aria-label={`Save ${label}`} title="Save changes"><Check size={15} /></button>
      <button type="button" className="inline-action inline-cancel" onClick={cancel} aria-label={`Cancel ${label}`} title="Cancel changes"><X size={15} /></button>
    </div>
  );
}
