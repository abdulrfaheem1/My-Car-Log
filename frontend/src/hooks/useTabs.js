import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTab, deleteTab, getTabs, renameTab } from '../services/tabService.js';

export function useTabs() {
  const queryClient = useQueryClient();
  const tabsQuery = useQuery({ queryKey: ['tabs'], queryFn: getTabs });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['tabs'] });
  return {
    ...tabsQuery,
    createMutation: useMutation({ mutationFn: createTab, onSuccess: invalidate }),
    renameMutation: useMutation({ mutationFn: ({ id, name }) => renameTab(id, name), onSuccess: invalidate }),
    deleteMutation: useMutation({ mutationFn: deleteTab, onSuccess: invalidate })
  };
}
