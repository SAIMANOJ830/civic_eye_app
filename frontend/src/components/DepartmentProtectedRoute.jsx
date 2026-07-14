import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

const DepartmentProtectedRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <Loader2 className="h-16 w-16 animate-spin text-primary-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/department-login" state={{ from: location }} replace />;
  }

  // If user is authenticated but not a department user, redirect them to the citizen dashboard
  if (user?.role !== 'department_staff') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default DepartmentProtectedRoute;
