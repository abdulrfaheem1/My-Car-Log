import { useState } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AuthForm({ mode, onSubmit, isLoading, error }) {
  const signup = mode === 'signup';
  const [showPassword, setShowPassword] = useState(false);
  const [values, setValues] = useState({ name: '', carName: '', email: '', password: '' });

  function titleCase(value) {
    return value.replace(/\b\w/g, letter => letter.toUpperCase());
  }

  function submit(event) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand-lockup">
          <span className="brand-mark"><LockKeyhole size={22} /></span>
          <div>
            <p className="brand-name">MyCar <strong>Log</strong></p>
            <p className="brand-tag">Your service record</p>
          </div>
        </div>
        <div className="auth-heading">
          <p className="eyebrow">{signup ? 'Create your account' : 'Welcome back'}</p>
          <h1 id="auth-title">{signup ? 'Start your car log' : 'Log in to MyCar Log'}</h1>
        </div>
        <form onSubmit={submit}>
          {signup && (
            <>
              <label>
                Name
                <input value={values.name} onChange={e => setValues({ ...values, name: titleCase(e.target.value) })} autoComplete="name" required />
              </label>
              <label>
                Your Car
                <input value={values.carName} onChange={e => setValues({ ...values, carName: titleCase(e.target.value) })} placeholder="Toyota Corolla" required />
              </label>
            </>
          )}
          <label>
            Email
            <input type="email" value={values.email} onChange={e => setValues({ ...values, email: e.target.value })} autoComplete="email" required />
          </label>
          <label>
            Password
            <div className="password-wrap">
              <input type={showPassword ? 'text' : 'password'} value={values.password} onChange={e => setValues({ ...values, password: e.target.value })} autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 8 : 1} />
              <button type="button" className="icon-button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={isLoading}>
            {isLoading ? 'Please wait...' : signup ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {signup ? 'Already have an account?' : 'New to MyCar Log?'}
          <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create account'}</Link>
        </p>
      </section>
    </main>
  );
}
