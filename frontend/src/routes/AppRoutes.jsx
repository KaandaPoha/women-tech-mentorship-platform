import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import MainLayout from '../layouts/MainLayout';
import DashboardLayout from '../layouts/DashboardLayout';

// Route Guards
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

// Public Pages
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import MentorList from '../pages/mentors/MentorList';
import MentorDetails from '../pages/mentors/MentorDetails';
import ApplyMentor from '../pages/mentors/ApplyMentor';
import ResourceList from '../pages/resources/ResourceList';
import ResourceDetails from '../pages/resources/ResourceDetails';

// Learner Pages
import LearnerDashboard from '../pages/learner/LearnerDashboard';
import LearnerProfile from '../pages/learner/LearnerProfile';
import MyBookings from '../pages/learner/MyBookings';
import LearnerWallet from '../pages/learner/LearnerWallet';
import LearnerCertificates from '../pages/learner/LearnerCertificates';

// Mentor Pages
import MentorDashboard from '../pages/mentor/MentorDashboard';
import MentorProfileForm from '../pages/mentor/MentorProfileForm';
import ManageAvailability from '../pages/mentor/ManageAvailability';
import BookingRequests from '../pages/mentor/BookingRequests';
import MentorWallet from '../pages/mentor/MentorWallet';

// Shared Pages
import Messages from '../pages/messages/Messages';
import CertificateView from '../pages/certificates/CertificateView';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageUsers from '../pages/admin/ManageUsers';
import ManageMentors from '../pages/admin/ManageMentors';
import ManageResources from '../pages/admin/ManageResources';
import AdminSessions from '../pages/admin/AdminSessions';
import AdminWallets from '../pages/admin/AdminWallets';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Pages with MainLayout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/mentors" element={<MentorList />} />
        <Route path="/mentors/apply" element={<ApplyMentor />} />
        <Route path="/become-a-mentor" element={<ApplyMentor />} />
        <Route path="/mentors/:id" element={<MentorDetails />} />
        <Route path="/resources" element={<ResourceList />} />
        <Route path="/resources/:id" element={<ResourceDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Protected Learner Routes with DashboardLayout */}
      <Route
        path="/learner"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['learner', 'admin']}>
              <DashboardLayout />
            </RoleRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/learner/dashboard" replace />} />
        <Route path="dashboard" element={<LearnerDashboard />} />
        <Route path="profile" element={<LearnerProfile />} />
        <Route path="bookings" element={<MyBookings />} />
        <Route path="messages" element={<Messages />} />
        <Route path="wallet" element={<LearnerWallet />} />
        <Route path="certificates" element={<LearnerCertificates />} />
      </Route>

      {/* Protected Mentor Routes with DashboardLayout */}
      <Route
        path="/mentor"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['mentor', 'admin']}>
              <DashboardLayout />
            </RoleRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/mentor/dashboard" replace />} />
        <Route path="dashboard" element={<MentorDashboard />} />
        <Route path="profile" element={<MentorProfileForm />} />
        <Route path="availability" element={<ManageAvailability />} />
        <Route path="bookings" element={<BookingRequests />} />
        <Route path="messages" element={<Messages />} />
        <Route path="wallet" element={<MentorWallet />} />
      </Route>

      {/* Protected Admin Routes with DashboardLayout */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <RoleRoute allowedRoles={['admin']}>
              <DashboardLayout />
            </RoleRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<ManageUsers />} />
        <Route path="mentors" element={<ManageMentors />} />
        <Route path="resources" element={<ManageResources />} />
        <Route path="sessions" element={<AdminSessions />} />
        <Route path="wallets" element={<AdminWallets />} />
        <Route path="messages" element={<Messages />} />
      </Route>

      {/* Certificate (protected, participants + admin) */}
      <Route element={<MainLayout />}>
        <Route
          path="/certificate/:id"
          element={
            <ProtectedRoute>
              <CertificateView />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* 404 Fallback */}
      <Route element={<MainLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
