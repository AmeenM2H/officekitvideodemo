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
import { ManageVideos } from './pages/admin/ManageVideos';
import { UploadVideo } from './pages/admin/UploadVideo';
import { EditVideo } from './pages/admin/EditVideo';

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

            <Route path="/admin" element={<Navigate to="/admin/manage" replace />} />

            <Route
              path="/admin/*"
              element={
                <ProtectedRoute>
                  <AdminLayout>
                    <Routes>
                      <Route path="manage" element={<ManageVideos />} />
                      <Route path="upload" element={<UploadVideo />} />
                      <Route path="edit/:id" element={<EditVideo />} />
                      <Route path="*" element={<Navigate to="/admin/manage" replace />} />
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
