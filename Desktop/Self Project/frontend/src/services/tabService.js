import { api } from './api.js';

export const getTabs = () => api('/api/tabs');
export const createTab = name => api('/api/tabs', { method: 'POST', body: JSON.stringify({ name }) });
export const renameTab = (id, name) => api(`/api/tabs/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) });
export const deleteTab = id => api(`/api/tabs/${id}`, { method: 'DELETE' });
