import { useState } from 'react';
import { Plus } from 'lucide-react';
import InlineEdit from './InlineEdit.jsx';
import { titleCase } from '../../utils/formatText.js';

export default function TabBar({ tabs, activeId, onSelect, onCreate, onRename, onDelete }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  function add(event) {
    event.preventDefault();
    const next = titleCase(name.trim());
    if (next) {
      onCreate(next);
      setName('');
      setAdding(false);
    }
  }

  return (
    <nav className="tab-bar" aria-label="Car tabs">
      <div className="tab-scroll">
        {tabs.map(tab => (
          <div className={`tab-item ${tab.id === activeId ? 'active' : ''}`} key={tab.id}>
            {tab.id === activeId ? (
              <div className="tab-select active-tab-name" aria-current="page">
                <InlineEdit value={tab.name} label="tab name" className="tab-name-edit" capitalize onSave={next => onRename(tab.id, next)} />
              </div>
            ) : (
              <button type="button" className="tab-select" onClick={() => onSelect(tab.id)}>
                {tab.name}
              </button>
            )}
          </div>
        ))}
        {adding ? (
          <form className="add-tab-form" onSubmit={add}>
            <input autoFocus value={name} onChange={event => setName(titleCase(event.target.value))} aria-label="New tab name" placeholder="Tab name" onBlur={() => !name && setAdding(false)} />
            <button type="submit" className="icon-button" aria-label="Save tab"><Plus size={16} /></button>
          </form>
        ) : (
          <button type="button" className="add-tab" onClick={() => setAdding(true)}><Plus size={16} /> Add tab</button>
        )}
      </div>
    </nav>
  );
}
