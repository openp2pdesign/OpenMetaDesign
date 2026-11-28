import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import Layout from './layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MePage from './pages/MePage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ProjectsListPage from './pages/ProjectsListPage.jsx';
import ProjectPage from './pages/ProjectPage.jsx';
import { AboutPage, HelpPage } from './pages/StaticPages.jsx';
import { TOSPage, PrivacyPage } from './pages/LegalPages.jsx';

function PrivateRoute({ children }) {
  const { userId, loggingIn } = useTracker(() => ({ userId: Meteor.userId(), loggingIn: Meteor.loggingIn() }), []);
  if (loggingIn) return <div className="d-flex justify-content-center mt-5"><div className="spinner-border" /></div>;
  return userId ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const isAdmin = useTracker(() => {
    const uid = Meteor.userId();
    return !!uid && Roles.userIsInRole(uid, 'admin');
  }, []);
  // Not a redirect: the role arrives a moment after the login, and this updates by itself
  return isAdmin ? children : <div className="alert alert-warning">Only administrators can see this page.</div>;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="tos" element={<TOSPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="projects" element={<PrivateRoute><ProjectsListPage /></PrivateRoute>} />
          <Route path="projects/:id" element={<PrivateRoute><ProjectPage /></PrivateRoute>} />
          <Route path="me" element={<PrivateRoute><MePage /></PrivateRoute>} />
          <Route path="admin" element={<PrivateRoute><AdminRoute><AdminPage /></AdminRoute></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
