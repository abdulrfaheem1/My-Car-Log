import { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Gauge, Pencil, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth.js';
import { updatePassword, updateProfile } from '../services/authService.js';

function titleCase(value) {
  return value.replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { data } = useAuth();
  const [profile, setProfile] = useState({ name: '', carName: '', registrationYear: '', carColor: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [originalProfile, setOriginalProfile] = useState(profile);

  useEffect(() => {
    if (data?.user) {
      const nextProfile = {
      name: data.user.name || '',
      carName: data.user.car_name || '',
      registrationYear: data.user.registration_year || '',
      carColor: data.user.car_color || ''
      };
      setProfile(nextProfile);
      setOriginalProfile(nextProfile);
    }
  }, [data]);

  function startEditing() {
    setOriginalProfile(profile);
    setEditing(true);
  }

  function cancelEditing() {
    setProfile(originalProfile);
    setEditing(false);
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateProfile(profile);
      setOriginalProfile(profile);
      setEditing(false);
      toast.success('Profile saved');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    try {
      await updatePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password changed');
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <main className="profile-page">
      <header className="profile-header">
        <button type="button" className="icon-button" onClick={() => navigate('/')} aria-label="Back to dashboard"><ArrowLeft size={20} /></button>
        <div className="brand-lockup compact-brand">
          <span className="brand-mark"><Gauge size={21} /></span>
          <p className="brand-name">MyCar <strong>Log</strong></p>
        </div>
      </header>
      <div className="profile-content">
        <div className="profile-heading">
          <p className="eyebrow">Account</p>
          <h1>Profile</h1>
        </div>
        <form className="profile-card" onSubmit={saveProfile}>
          <div className="profile-card-heading">
            <h2>Personal details</h2>
            {editing ? (
              <button type="button" className="secondary-button compact" onClick={cancelEditing}>Cancel</button>
            ) : (
              <button type="button" className="secondary-button compact" onClick={startEditing}><Pencil size={16} /> Edit</button>
            )}
          </div>
          <div className="profile-grid">
            <label>Name<input value={profile.name} onChange={event => setProfile({ ...profile, name: titleCase(event.target.value) })} disabled={!editing} required /></label>
            <label>Email<input value={data?.user?.email || ''} disabled title="Email address cannot be changed" /></label>
            <label>Your Car<input value={profile.carName} onChange={event => setProfile({ ...profile, carName: titleCase(event.target.value) })} disabled={!editing} required /></label>
            <label>Registration year<input value={profile.registrationYear} onChange={event => setProfile({ ...profile, registrationYear: event.target.value.replace(/\D/g, '').slice(0, 4) })} inputMode="numeric" placeholder="2024" disabled={!editing} /></label>
            <label>Color<input value={profile.carColor} onChange={event => setProfile({ ...profile, carColor: titleCase(event.target.value) })} placeholder="Blue" disabled={!editing} /></label>
          </div>
          <button type="submit" className="primary-button" disabled={!editing || saving}><Save size={17} /> {saving ? 'Saving...' : 'Save changes'}</button>
        </form>
        <form className="profile-card" onSubmit={savePassword}>
          <h2>Change password</h2>
          <div className="profile-grid">
            <label>Current password<div className="password-wrap"><input type={showPassword ? 'text' : 'password'} value={passwords.currentPassword} onChange={event => setPasswords({ ...passwords, currentPassword: event.target.value })} required /><button type="button" className="icon-button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            <label>New password<div className="password-wrap"><input type={showPassword ? 'text' : 'password'} value={passwords.newPassword} onChange={event => setPasswords({ ...passwords, newPassword: event.target.value })} minLength={8} required /><button type="button" className="icon-button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
          </div>
          <button type="submit" className="primary-button">Change password</button>
        </form>
      </div>
    </main>
  );
}
