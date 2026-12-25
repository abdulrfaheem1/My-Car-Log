import { Layers3, LayoutTemplate, X } from 'lucide-react';

export default function WelcomeDialog({ open, onClose, carName }) {
  if (!open) return null;
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section className="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <button type="button" className="icon-button welcome-close" onClick={onClose} aria-label="Close welcome message"><X size={18} /></button>
        <div className="welcome-icon"><Layers3 size={24} /></div>
        <p className="eyebrow">Welcome to MyCar Log</p>
        <h2 id="welcome-title">Make {carName || 'your car'} yours</h2>
        <p className="welcome-description">Build your maintenance history exactly the way you need it.</p>
        <div className="welcome-options">
          <div><span><Layers3 size={18} /></span><div><strong>Custom tabs</strong><p>Add tabs for any part of your car or type of record.</p></div></div>
          <div><span><LayoutTemplate size={18} /></span><div><strong>Custom cards</strong><p>Create reusable cards and save their fields to your custom card inventory.</p></div></div>
        </div>
        <button type="button" className="primary-button welcome-button" onClick={onClose}>Start logging</button>
      </section>
    </div>
  );
}
