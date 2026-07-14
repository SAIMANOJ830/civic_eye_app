import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DepartmentLoginPage from './pages/DepartmentLoginPage';
import CitizenDashboard from './pages/CitizenDashboard';
import SubmitComplaint from './pages/SubmitComplaint';
import TrackComplaint from './pages/TrackComplaint';
import DepartmentView from './pages/DepartmentView';
import DepartmentComplaints from './pages/DepartmentComplaints';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminComplaints from './pages/admin/AdminComplaints';
import AdminUsers from './pages/admin/AdminUsers';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import CitizenLayout from './layouts/CitizenLayout';
import DepartmentLayout from './layouts/DepartmentLayout';
import AdminLayout from './layouts/AdminLayout';

// Auth
import ProtectedRoute from './components/ProtectedRoute';
import DepartmentProtectedRoute from './components/DepartmentProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        
        {/* Standalone Route for Department Login */}
        <Route path="/department-login" element={<DepartmentLoginPage />} />

        {/* Auth / Public Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Citizen Routes */}
        <Route element={<CitizenLayout />}>
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute roles={['citizen']}>
                <CitizenDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/submit" 
            element={
              <ProtectedRoute roles={['citizen']}>
                <SubmitComplaint />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/track/:id" 
            element={
              <ProtectedRoute roles={['citizen', 'department_staff', 'admin']}>
                <TrackComplaint />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />
        </Route>

        {/* Department Routes */}
        <Route element={<DepartmentLayout />}>
          <Route 
            path="/department/dashboard" 
            element={
              <DepartmentProtectedRoute>
                <DepartmentView />
              </DepartmentProtectedRoute>
            } 
          />
          <Route 
            path="/department/complaints" 
            element={
              <DepartmentProtectedRoute>
                <DepartmentComplaints />
              </DepartmentProtectedRoute>
            } 
          />
        </Route>

        {/* Admin Routes */}
        <Route element={<AdminLayout />}>
          <Route 
            path="/admin/dashboard" 
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            } 
          />
          <Route 
            path="/admin/complaints" 
            element={
              <AdminProtectedRoute>
                <AdminComplaints />
              </AdminProtectedRoute>
            } 
          />
          <Route 
            path="/admin/users" 
            element={
              <AdminProtectedRoute>
                <AdminUsers />
              </AdminProtectedRoute>
            } 
          />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
        
      </Routes>
    </BrowserRouter>
  );
}

export default App;
