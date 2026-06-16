import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { VideosProvider } from './context/VideosContext';
import { PublicLayout } from './components/PublicLayout';
import { AdminLayout } from './components/admin/AdminLayout';
import { ProtectedRoute } from './components/admin/ProtectedRoute';
import { Landing } from './pages/Landing';
import { Search } from './pages/Search';
import { AdminLogin } from './pages/admin/Login';
import { Dashboard } from './pages/admin/Dashboard';
import { ManageFAQs } from './pages/admin/ManageFAQs';
import { EditVideo } from './pages/admin/EditVideo';
import { ManageAdmins } from './pages/admin/ManageAdmins';

export function App() {
  return (
    <AuthProvider>
      <VideosProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <PublicLayout>
                  <Landing />
                </PublicLayout>
              }
            />

            <Route
              path="/search"
              element={
                <PublicLayout>
                  <Search />
                </PublicLayout>
              }
            />

            <Route path="/admin/login" element={<AdminLogin />} />

            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            <Route
              path="/admin/*"
              element={
                <ProtectedRoute>
                  <AdminLayout>
                    <Routes>
                      <Route path="dashboard" element={<Dashboard />} />
                      <Route path="faqs" element={<ManageFAQs />} />
                      <Route path="videos" element={<Navigate to="/admin/faqs" replace />} />
                      <Route path="upload" element={<Navigate to="/admin/faqs" replace />} />
                      <Route path="manage" element={<Navigate to="/admin/faqs" replace />} />
                      <Route path="users" element={<ManageAdmins />} />
                      <Route path="edit/:id" element={<EditVideo />} />
                      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                    </Routes>
                  </AdminLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </VideosProvider>
    </AuthProvider>
  );
}
