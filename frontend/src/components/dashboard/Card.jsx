import { useState } from 'react';
import { CalendarDays, CheckSquare, Gauge, Square, Trash2 } from 'lucide-react';
import InlineEdit from './InlineEdit.jsx';
import FieldRow from './FieldRow.jsx';
import AddFieldForm from './AddFieldForm.jsx';
import { calculateCarAverage } from '../../utils/formatText.js';

export default function Card({ card, onRename, onDelete, onAddField, onUpdateField, onDeleteField, customCards = [], onSaveCustom, onRemoveCustom }) {
  const [averageOpen, setAverageOpen] = useState(false);
  const customCard = customCards.find(item => item.heading === card.heading);
  const average = calculateCarAverage(card.fields);
  function addToday() {
    if (card.fields.some(field => field.label.toLowerCase() === 'date' && field.type === 'date')) return;
    const today = new Date();
    const value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    onAddField(card.id, { label: 'Date', type: 'date', value });
  }
  return (
    <article className="card">
      <header className="card-header">
        <InlineEdit value={card.heading} label="card heading" className="card-heading" capitalize onSave={heading => onRename(card.id, heading)} />
        <button type="button" className={`card-custom ${customCard ? 'checked' : ''}`} onClick={() => customCard ? onRemoveCustom(customCard.id) : onSaveCustom(card)} title={customCard ? 'Remove from custom cards inventory' : 'Add to custom cards'} aria-label={customCard ? 'Remove from custom cards inventory' : 'Add to custom cards'}>
          {customCard ? <CheckSquare size={17} /> : <Square size={17} />}
        </button>
        <button type="button" className="card-calendar" onClick={addToday} title="Add today's date" aria-label="Add today's date">
          <CalendarDays size={17} />
        </button>
        <button type="button" className="card-average" onClick={() => setAverageOpen(value => !value)} title="Calculate car average" aria-label="Calculate car average">
          <Gauge size={17} />
        </button>
        <button type="button" className="card-delete" onClick={() => onDelete(card)} aria-label={`Delete ${card.heading}`}>
          <Trash2 size={17} />
        </button>
      </header>
      {averageOpen && (
        <div className="average-result" role="status">
          {average === null
            ? 'Average cannot be calculated. Add fields with the exact spellings: Mileage, Closing Mileage, and Litres.'
            : `${average.toFixed(2)} km/L average`}
        </div>
      )}
      <div className="card-fields">
        {card.fields.map(field => (
          <FieldRow key={field.id} field={field} onUpdate={onUpdateField} onDelete={onDeleteField} />
        ))}
        {card.fields.length === 0 && <p className="no-fields">No fields yet. Add the details you track.</p>}
      </div>
      <AddFieldForm onAdd={field => onAddField(card.id, field)} />
    </article>
  );
}
