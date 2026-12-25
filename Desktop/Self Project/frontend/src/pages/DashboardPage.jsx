import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Gauge, LogOut, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth.js';
import { useTabs } from '../hooks/useTabs.js';
import { useCards } from '../hooks/useCards.js';
import TabBar from '../components/dashboard/TabBar.jsx';
import CardGrid from '../components/dashboard/CardGrid.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import WelcomeDialog from '../components/common/WelcomeDialog.jsx';
import { titleCase } from '../utils/formatText.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [activeTabId, setActiveTabId] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem('mycar-theme') === 'dark');
  const [confirm, setConfirm] = useState(null);
  const [addingCard, setAddingCard] = useState(false);
  const [cardName, setCardName] = useState('');
  const [customMenu, setCustomMenu] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const { data: auth, logoutMutation } = useAuth();
  const tabsState = useTabs();
  const tabs = tabsState.data || [];
  const activeTab = tabs.find(tab => tab.id === activeTabId) || tabs[0];
  const cardsState = useCards(activeTab?.id);

  useEffect(() => {
    if (tabs.length && !tabs.some(tab => tab.id === activeTabId)) setActiveTabId(tabs[0].id);
  }, [tabs, activeTabId]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('mycar-theme', dark ? 'dark' : 'light');
  }, [dark]);
  useEffect(() => {
    if (auth?.user && sessionStorage.getItem('mycar-show-welcome') === 'true') {
      setWelcomeOpen(true);
      sessionStorage.removeItem('mycar-show-welcome');
    }
  }, [auth]);

  function handleMutationError(error) {
    if (error) toast.error(error.message);
  }

  function addCard(event) {
    event?.preventDefault();
    if (!cardName.trim()) return;
    cardsState.createCardMutation.mutate({ heading: titleCase(cardName.trim()) }, {
      onSuccess: () => { setCardName(''); setAddingCard(false); },
      onError: handleMutationError
    });
  }

  function saveCardAsCustom(card) {
    cardsState.saveCustomCardMutation.mutate({
      heading: card.heading,
      fields: card.fields.map(field => ({ label: field.label, type: field.type }))
    }, {
      onSuccess: () => toast.success('Added to custom cards'),
      onError: handleMutationError
    });
  }

  function addCustomCard(template) {
    cardsState.createCardMutation.mutate({ heading: template.heading, customCardId: template.id }, {
      onSuccess: card => {
        setAddingCard(false);
        setCustomMenu(false);
        toast.success('Custom card added');
      },
      onError: handleMutationError
    });
  }

  function confirmDelete() {
    if (!confirm) return;
    if (confirm.kind === 'custom-card') {
      cardsState.deleteCustomCardMutation.mutate(confirm.item.id, {
        onSuccess: () => { setConfirm(null); setCustomMenu(true); toast.success('Custom card deleted everywhere'); },
        onError: handleMutationError
      });
    } else if (confirm.kind === 'tab') {
      tabsState.deleteMutation.mutate(confirm.item.id, {
        onSuccess: () => { setConfirm(null); setActiveTabId(null); },
        onError: handleMutationError
      });
    } else {
      cardsState.deleteCardMutation.mutate(confirm.item.id, { onSuccess: () => setConfirm(null), onError: handleMutationError });
    }
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand-lockup compact-brand">
          <span className="brand-mark"><Gauge size={21} /></span>
          <p className="brand-name">MyCar <strong>Log</strong></p>
        </div>
        <div
          className="header-car-name"
          aria-label="Current car"
          title={auth?.user?.car_color ? `Color: ${auth.user.car_color}` : 'Car color not set'}
        >
          My {auth?.user?.car_name || 'Car'}{auth?.user?.registration_year ? ` ${auth.user.registration_year}` : ''}
        </div>
        <div className="topbar-actions">
          <button type="button" className="icon-button theme-button" onClick={() => setDark(value => !value)} aria-label={dark ? 'Use light mode' : 'Use dark mode'}>
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button type="button" className="user-menu profile-trigger" onClick={() => navigate('/profile')} aria-label="Open profile">
            <span className="avatar">{auth?.user?.name?.charAt(0)?.toUpperCase() || 'M'}</span>
            <span className="user-name">{auth?.user?.name}</span>
          </button>
          <button type="button" className="icon-button" onClick={() => logoutMutation.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) })} aria-label="Log out"><LogOut size={19} /></button>
        </div>
      </header>
      <TabBar
        tabs={tabs}
        activeId={activeTab?.id}
        onSelect={setActiveTabId}
        onCreate={name => tabsState.createMutation.mutate(name, { onSuccess: tab => setActiveTabId(tab.id), onError: handleMutationError })}
        onRename={(id, name) => tabsState.renameMutation.mutate({ id, name }, { onError: handleMutationError })}
        onDelete={tab => setConfirm({ kind: 'tab', item: tab })}
      />
      <main className="dashboard-main">
        <div className="dashboard-title-row">
          <div>
            <p className="eyebrow">Maintenance history</p>
            <h1>{activeTab?.name || 'My car'}</h1>
          </div>
          {addingCard ? (
            <div className="add-card-controls">
              <form className="add-card-form" onSubmit={addCard}>
                <input autoFocus value={cardName} onChange={event => setCardName(titleCase(event.target.value))} aria-label="Card heading" placeholder="Card heading" />
                <button type="submit" className="primary-button compact">Add</button>
                <button type="button" className="secondary-button compact" onClick={() => { setAddingCard(false); setCustomMenu(false); }}>Cancel</button>
              </form>
              <button type="button" className="custom-card-trigger" onClick={() => setCustomMenu(value => !value)}>
                <CheckSquare size={16} /> Custom Card
              </button>
              {customMenu && (
                <div className="custom-card-menu">
                  {cardsState.customCards.length ? cardsState.customCards.map(template => (
                    <div className="custom-card-menu-row" key={template.id}>
                      <button type="button" className="custom-card-use" onClick={() => addCustomCard(template)}>
                        <span>{template.heading}</span>
                        <small>{template.fields.length} fields</small>
                      </button>
                      <button type="button" className="custom-card-delete" title={`Delete ${template.heading}`} aria-label={`Delete ${template.heading} from custom cards`}
                        onClick={() => setConfirm({ kind: 'custom-card', item: template })}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )) : <p>No custom cards saved yet</p>}
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="primary-button" onClick={() => setAddingCard(true)}><Plus size={18} /> Add card</button>
          )}
        </div>
        {cardsState.isLoading ? (
          <div className="card-grid">{[1, 2, 3].map(n => <div className="card skeleton" key={n}><div /><div /><div /></div>)}</div>
        ) : (
          <CardGrid
            cards={cardsState.data || []}
            onRename={(id, heading) => cardsState.renameCardMutation.mutate({ id, heading }, { onError: handleMutationError })}
            onDelete={card => setConfirm({ kind: 'card', item: card })}
            onAddCard={() => setAddingCard(true)}
            onAddField={(cardId, field) => cardsState.createFieldMutation.mutate({ cardId, field }, { onError: handleMutationError })}
            onUpdateField={(id, field) => cardsState.updateFieldMutation.mutate({ id, field }, { onError: handleMutationError })}
            onDeleteField={id => cardsState.deleteFieldMutation.mutate(id, { onError: handleMutationError })}
            customCards={cardsState.customCards}
            onSaveCustom={saveCardAsCustom}
            onRemoveCustom={id => cardsState.removeCustomCardMutation.mutate(id, {
              onSuccess: () => toast.success('Removed from custom cards inventory'),
              onError: handleMutationError
            })}
          />
        )}
      </main>
      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'custom-card' ? `Delete "${confirm.item.heading}" everywhere?` : `Delete ${confirm?.kind || 'item'}?`}
        description={
          confirm?.kind === 'custom-card'
            ? 'This will delete this custom card from the inventory and permanently remove every card created from it, including all its fields.'
            : confirm?.kind === 'tab'
              ? `This will permanently remove "${confirm.item.name}" and every card and field inside it.`
              : `This will permanently remove "${confirm?.item?.heading}" and all of its fields.`
        }
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
      <WelcomeDialog
        open={welcomeOpen}
        carName={auth?.user?.car_name}
        onClose={() => setWelcomeOpen(false)}
      />
    </div>
  );
}
