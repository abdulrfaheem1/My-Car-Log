import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMe, login, logout, signup } from '../services/authService.js';

export function useAuth() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['me'], queryFn: getMe, retry: false });
  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: ({ user }) => queryClient.setQueryData(['me'], { user })
  });
  const signupMutation = useMutation({
    mutationFn: signup,
    onSuccess: ({ user }) => queryClient.setQueryData(['me'], { user })
  });
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => queryClient.setQueryData(['me'], null)
  });
  return { ...query, loginMutation, signupMutation, logoutMutation };
}
