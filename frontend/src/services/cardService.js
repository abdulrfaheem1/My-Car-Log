import { api } from './api.js';

export const getCards = tabId => api(`/api/tabs/${tabId}/cards`);
export const createCard = (tabId, heading, customCardId) => api(`/api/tabs/${tabId}/cards`, { method: 'POST', body: JSON.stringify({ heading, customCardId }) });
export const renameCard = (id, heading) => api(`/api/cards/${id}`, { method: 'PATCH', body: JSON.stringify({ heading }) });
export const deleteCard = id => api(`/api/cards/${id}`, { method: 'DELETE' });
export const createField = (cardId, field) => api(`/api/cards/${cardId}/fields`, { method: 'POST', body: JSON.stringify(field) });
export const updateField = (id, field) => api(`/api/fields/${id}`, { method: 'PATCH', body: JSON.stringify(field) });
export const deleteField = id => api(`/api/fields/${id}`, { method: 'DELETE' });
export const getCustomCards = () => api('/api/custom-cards');
export const saveCustomCard = (heading, fields) => api('/api/custom-cards', {
  method: 'POST',
  body: JSON.stringify({ heading, fields })
});
export const deleteCustomCard = id => api(`/api/custom-cards/${id}`, { method: 'DELETE' });
export const removeCustomCardFromInventory = id => api(`/api/custom-cards/${id}/inventory`, { method: 'DELETE' });
