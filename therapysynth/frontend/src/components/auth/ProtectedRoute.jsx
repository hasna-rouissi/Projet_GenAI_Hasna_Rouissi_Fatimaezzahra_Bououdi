import React from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';

const ProtectedRoute = ({ children, allowedRoles = ['patient', 'doctor'] }) => {
  const [loading, setLoading] = React.useState(true);
  const [authorized, setAuthorized] = React.useState(false);

  React.useEffect(() => {
    const checkAuth = () => {
      const isAuth = authService.isAuthenticated();
      const userRole = authService.getUserRole();
      
      if (!isAuth) {
        setAuthorized(false);
      } else if (!allowedRoles.includes(userRole)) {
        // Rediriger selon le rôle
        if (userRole === 'doctor') {
          window.location.href = '/doctor/dashboard';
        } else {
          window.location.href = '/dashboard';
        }
        setAuthorized(false);
      } else {
        setAuthorized(true);
      }
      
      setLoading(false);
    };

    checkAuth();
  }, [allowedRoles]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner text="Vérification d'accès..." />
      </div>
    );
  }

  if (!authorized) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;