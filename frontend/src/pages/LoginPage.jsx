import { useNavigate } from 'react-router-dom';
import AuthForm from '../components/auth/AuthForm.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginMutation } = useAuth();
  function submit(values) {
    loginMutation.mutate({ email: values.email, password: values.password }, {
      onSuccess: () => navigate('/')
    });
  }
  return <AuthForm mode="login" onSubmit={submit} isLoading={loginMutation.isPending} error={loginMutation.error?.message} />;
}
