import { api } from './api.js';

export const getMe = () => api('/api/auth/me');
export const login = body => api('/api/auth/login', { method: 'POST', body: JSON.stringify(body) });
export const signup = body => api('/api/auth/signup', { method: 'POST', body: JSON.stringify(body) });
export const logout = () => api('/api/auth/logout', { method: 'POST' });
export const updateProfile = body => api('/api/auth/profile', { method: 'PATCH', body: JSON.stringify(body) });
export const updatePassword = body => api('/api/auth/password', { method: 'PATCH', body: JSON.stringify(body) });
