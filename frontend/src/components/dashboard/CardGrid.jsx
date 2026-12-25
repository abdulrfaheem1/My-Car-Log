import Card from './Card.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function CardGrid({ cards, onRename, onDelete, onAddCard, onAddField, onUpdateField, onDeleteField, customCards, onSaveCustom, onRemoveCustom }) {
  if (!cards.length) {
    return (
      <EmptyState
        title="No cards yet"
        description="Add your first card to start tracking this part of your car."
        action={<button type="button" className="primary-button" onClick={onAddCard}>Add your first card</button>}
      />
    );
  }
  return (
    <div className="card-grid">
      {cards.map(card => (
        <Card key={card.id} card={card} onRename={onRename} onDelete={onDelete} onAddField={onAddField} onUpdateField={onUpdateField} onDeleteField={onDeleteField} customCards={customCards} onSaveCustom={onSaveCustom} onRemoveCustom={onRemoveCustom} />
      ))}
    </div>
  );
}
