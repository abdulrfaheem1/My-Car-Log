import { useNavigate } from 'react-router-dom';
import AuthForm from '../components/auth/AuthForm.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function SignupPage() {
  const navigate = useNavigate();
  const { signupMutation } = useAuth();
  function submit(values) {
    signupMutation.mutate({ ...values, carName: values.carName }, {
      onSuccess: () => {
        sessionStorage.setItem('mycar-show-welcome', 'true');
        navigate('/');
      }
    });
  }
  return <AuthForm mode="signup" onSubmit={submit} isLoading={signupMutation.isPending} error={signupMutation.error?.message} />;
}
