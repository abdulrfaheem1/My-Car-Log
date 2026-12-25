import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCard, createField, deleteCard, deleteCustomCard, deleteField, getCards, getCustomCards, removeCustomCardFromInventory, renameCard, saveCustomCard, updateField } from '../services/cardService.js';

export function useCards(tabId) {
  const queryClient = useQueryClient();
  const cardsQuery = useQuery({ queryKey: ['cards', tabId], queryFn: () => getCards(tabId), enabled: !!tabId });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['cards', tabId] });
  const customCardsQuery = useQuery({ queryKey: ['custom-cards'], queryFn: getCustomCards });
  return {
    ...cardsQuery,
    createCardMutation: useMutation({ mutationFn: ({ heading, customCardId }) => createCard(tabId, heading, customCardId), onSuccess: invalidate }),
    renameCardMutation: useMutation({ mutationFn: ({ id, heading }) => renameCard(id, heading), onSuccess: invalidate }),
    deleteCardMutation: useMutation({ mutationFn: deleteCard, onSuccess: invalidate }),
    createFieldMutation: useMutation({ mutationFn: ({ cardId, field }) => createField(cardId, field), onSuccess: invalidate }),
    updateFieldMutation: useMutation({ mutationFn: ({ id, field }) => updateField(id, field), onSuccess: invalidate }),
    deleteFieldMutation: useMutation({ mutationFn: deleteField, onSuccess: invalidate }),
    customCards: customCardsQuery.data || [],
    customCardsLoading: customCardsQuery.isLoading,
    saveCustomCardMutation: useMutation({
      mutationFn: ({ heading, fields }) => saveCustomCard(heading, fields),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom-cards'] })
    }),
    deleteCustomCardMutation: useMutation({
      mutationFn: deleteCustomCard,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom-cards'] })
    }),
    removeCustomCardMutation: useMutation({
      mutationFn: removeCustomCardFromInventory,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['custom-cards'] })
    })
  };
}
