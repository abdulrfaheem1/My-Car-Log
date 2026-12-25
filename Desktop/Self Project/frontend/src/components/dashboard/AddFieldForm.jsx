import { useState } from 'react';
import { Plus } from 'lucide-react';
import { titleCase } from '../../utils/formatText.js';

export default function AddFieldForm({ onAdd }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');

  function submit(event) {
    event.preventDefault();
    if (!label.trim()) return;
    onAdd({ label: titleCase(label.trim()), type: 'text', value: '' });
    setLabel('');
    setOpen(false);
  }

  if (!open) return <button type="button" className="add-field" onClick={() => setOpen(true)}><Plus size={16} /> Add field</button>;
  return (
    <form className="add-field-form" onSubmit={submit}>
      <input autoFocus value={label} onChange={event => setLabel(titleCase(event.target.value))} aria-label="Field label" placeholder="Field label" required />
      <button type="submit" className="primary-button compact">Add</button>
      <button type="button" className="secondary-button compact" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}
