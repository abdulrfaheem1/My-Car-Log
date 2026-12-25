import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import InlineEdit from './InlineEdit.jsx';

export default function FieldRow({ field, onUpdate, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const timerRef = useRef(null);

  function requestDelete() {
    setDeleting(true);
    toast('Field deleted', {
      duration: 4000,
      action: {
        label: 'Undo',
        onClick: () => {
          clearTimeout(timerRef.current);
          setDeleting(false);
        }
      }
    });
    timerRef.current = window.setTimeout(() => onDelete(field.id), 4000);
  }

  return (
    <div className={`field-row ${deleting ? 'pending-delete' : ''}`}>
      <div className="field-copy">
        <InlineEdit value={field.label} label="field label" className="field-label" capitalize onSave={label => onUpdate(field.id, { label })} />
        <InlineEdit value={field.value} label="field value" className="field-value" inputType={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'} placeholder="Not set" onSave={value => onUpdate(field.id, { value })} />
      </div>
      <button type="button" className="field-delete" onClick={requestDelete} aria-label={`Delete ${field.label}`}>
        <Trash2 size={16} />
      </button>
    </div>
  );
}
