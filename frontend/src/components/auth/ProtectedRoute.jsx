import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

export default function ProtectedRoute() {
  const { data, isLoading } = useAuth();
  if (isLoading) return <div className="app-loading">Loading your garage...</div>;
  return data?.user ? <Outlet /> : <Navigate to="/login" replace />;
}
