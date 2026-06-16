import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, isAdmin, loading, profile } = useAuth();

  if (loading || (session && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-slate-500 text-sm font-medium">Loading...</div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white px-4">
        <div className="text-center max-w-md">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Access Denied</h2>
          <p className="text-slate-600 mb-4">
            Your account does not have admin privileges. Contact an administrator to get access.
          </p>
          <Link to="/" className="text-brand-600 font-medium hover:underline">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
