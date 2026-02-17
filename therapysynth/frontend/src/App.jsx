// App.jsx - VERSION CORRIGÉE ET OPTIMISÉE
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Layout
import MainLayout from './layouts/MainLayout';

// Pages Patient
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/patient/DashboardPage';
import QuestionnairePage from './pages/patient/QuestionnairePage';
import ProtocolPage from './pages/patient/ProtocolPage';
import PatientProtocolDetailPage from './pages/patient/ProtocolDetailPage';

// Pages Doctor
import DoctorLogin from './pages/doctor/DoctorLogin';
import DoctorDashboard from './pages/doctor/DashboardPage';
import DoctorProtocolDetailPage from './pages/doctor/ProtocolDetailPage';
import PatientTrackingPage from './pages/doctor/PatientTrackingPage';
import PatientsPage from './pages/doctor/PatientsPage';
import ProtocolsPage from './pages/doctor/ProtocolsPage';
import QuestionnairesPage from './pages/doctor/QuestionnairesPage';
import StatsPage from './pages/doctor/StatsPage';
import MessagesPage from './pages/doctor/MessagesPage';
import ProfilePage from './pages/doctor/ProfilePage';
import PatientDetailPage from './pages/doctor/PatientDetailPage';

// Services
import { authService } from './services/api';

// Composant Loading
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
      <p className="mt-4 text-gray-600">Chargement...</p>
    </div>
  </div>
);

// Composant pour vérifier les routes patient
const PatientRoute = ({ children }) => {
  const [loading, setLoading] = React.useState(true);
  const [authorized, setAuthorized] = React.useState(false);

  React.useEffect(() => {
    const checkAuth = () => {
      const isAuth = authService.isAuthenticated();
      const userRole = authService.getUserRole();
      
      console.log('🔍 PatientRoute - Auth check:', { isAuth, userRole });
      
      if (!isAuth) {
        setAuthorized(false);
      } else if (userRole !== 'patient') {
        if (userRole === 'doctor') {
          window.location.href = '/doctor/dashboard';
          return;
        }
        setAuthorized(false);
      } else {
        setAuthorized(true);
      }
      
      setLoading(false);
    };

    checkAuth();
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!authorized) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Composant pour vérifier les routes médecin
const DoctorRoute = ({ children }) => {
  const [loading, setLoading] = React.useState(true);
  const [authorized, setAuthorized] = React.useState(false);

  React.useEffect(() => {
    const checkAuth = () => {
      const isAuth = authService.isAuthenticated();
      const userRole = authService.getUserRole();
      
      console.log('🔍 DoctorRoute - Auth check:', { isAuth, userRole });
      
      if (!isAuth) {
        setAuthorized(false);
      } else if (userRole !== 'doctor') {
        if (userRole === 'patient') {
          window.location.href = '/dashboard';
          return;
        }
        setAuthorized(false);
      } else {
        setAuthorized(true);
      }
      
      setLoading(false);
    };

    checkAuth();
  }, []);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!authorized) {
    return <Navigate to="/doctor/login" replace />;
  }

  return children;
};

function App() {
  return (
    <>
      <Router>
        <Routes>
          {/* ============ ROUTES PUBLIQUES ============ */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/doctor/login" element={<DoctorLogin />} />
          
          {/* ============ ROUTES PATIENT ============ */}
          <Route path="/" element={
            <PatientRoute>
              <MainLayout>
                <DashboardPage />
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/dashboard" element={
            <PatientRoute>
              <MainLayout>
                <DashboardPage />
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/questionnaire" element={
            <PatientRoute>
              <MainLayout>
                <QuestionnairePage />
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/protocol" element={
            <PatientRoute>
              <MainLayout>
                <ProtocolPage />
              </MainLayout>
            </PatientRoute>
          } />
          
          {/* Page détaillée du protocole pour patient */}
          <Route path="/patient/protocols/:protocolId" element={
            <PatientRoute>
              <MainLayout>
                <PatientProtocolDetailPage />
              </MainLayout>
            </PatientRoute>
          } />
          
          {/* Route alternative pour les protocoles - AJOUTÉE */}
          <Route path="/protocols/:protocolId" element={
            <PatientRoute>
              <MainLayout>
                <PatientProtocolDetailPage />
              </MainLayout>
            </PatientRoute>
          } />
          
          {/* Routes supplémentaires patient */}
          <Route path="/activities" element={
            <PatientRoute>
              <MainLayout>
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md">
                    <div className="text-6xl mb-4">🏃‍♂️</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Activités</h1>
                    <p className="text-gray-600">Page en cours de développement</p>
                  </div>
                </div>
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/calendar" element={
            <PatientRoute>
              <MainLayout>
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md">
                    <div className="text-6xl mb-4">📅</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Calendrier</h1>
                    <p className="text-gray-600">Page en cours de développement</p>
                  </div>
                </div>
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/messages" element={
            <PatientRoute>
              <MainLayout>
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md">
                    <div className="text-6xl mb-4">💬</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Messages</h1>
                    <p className="text-gray-600">Page en cours de développement</p>
                  </div>
                </div>
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/profile" element={
            <PatientRoute>
              <MainLayout>
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md">
                    <div className="text-6xl mb-4">👤</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Profil</h1>
                    <p className="text-gray-600">Page en cours de développement</p>
                  </div>
                </div>
              </MainLayout>
            </PatientRoute>
          } />
          
          <Route path="/help" element={
            <PatientRoute>
              <MainLayout>
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md">
                    <div className="text-6xl mb-4">📚</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Centre d'aide</h1>
                    <p className="text-gray-600">Page en cours de développement</p>
                  </div>
                </div>
              </MainLayout>
            </PatientRoute>
          } />
          
          {/* ============ ROUTES MÉDECIN ============ */}
          <Route path="/doctor/dashboard" element={
            <DoctorRoute>
              <MainLayout>
                <DoctorDashboard />
              </MainLayout>
            </DoctorRoute>
          } />
          
          {/* Détail du protocole pour médecin */}
          <Route path="/doctor/protocols/:protocolId" element={
            <DoctorRoute>
              <MainLayout>
                <DoctorProtocolDetailPage />
              </MainLayout>
            </DoctorRoute>
          } />
          
          {/* Suivi patient pour médecin */}
          <Route path="/doctor/patients/:patientId" element={
            <DoctorRoute>
              <MainLayout>
                <PatientTrackingPage />
              </MainLayout>
            </DoctorRoute>
          } />
          
          {/* Toutes les autres pages médecin */}
          <Route path="/doctor/patients" element={
            <DoctorRoute>
              <MainLayout>
                <PatientsPage />
              </MainLayout>
            </DoctorRoute>
          } />

          <Route path="/doctor/patients/:patientId" element={<PatientDetailPage />} />

          <Route path="/doctor/protocols" element={
            <DoctorRoute>
              <MainLayout>
                <ProtocolsPage />
              </MainLayout>
            </DoctorRoute>
          } />

          <Route path="/doctor/questionnaires" element={
            <DoctorRoute>
              <MainLayout>
                <QuestionnairesPage />
              </MainLayout>
            </DoctorRoute>
          } />

          <Route path="/doctor/stats" element={
            <DoctorRoute>
              <MainLayout>
                <StatsPage />
              </MainLayout>
            </DoctorRoute>
          } />

          <Route path="/doctor/messages" element={
            <DoctorRoute>
              <MainLayout>
                <MessagesPage />
              </MainLayout>
            </DoctorRoute>
          } />

          <Route path="/doctor/profile" element={
            <DoctorRoute>
              <MainLayout>
                <ProfilePage />
              </MainLayout>
            </DoctorRoute>
          } />

          <Route path="/doctor/help" element={
            <DoctorRoute>
              <MainLayout>
                <div className="min-h-screen flex items-center justify-center">
                  <div className="text-center p-8 bg-white rounded-2xl shadow-xl max-w-md">
                    <div className="text-6xl mb-4">📚</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Centre d'aide Médecin</h1>
                    <p className="text-gray-600">Page en cours de développement</p>
                  </div>
                </div>
              </MainLayout>
            </DoctorRoute>
          } />
          
          {/* ============ REDIRECTIONS PAR DÉFAUT ============ */}
          <Route path="/doctor" element={<Navigate to="/doctor/dashboard" replace />} />
          <Route path="/patient" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            style: {
              background: '#10b981',
              color: '#fff',
            },
          },
          error: {
            duration: 4000,
            style: {
              background: '#ef4444',
              color: '#fff',
            },
          },
          loading: {
            duration: 4000,
            style: {
              background: '#6366f1',
              color: '#fff',
            },
          },
        }}
      />
    </>
  );
}

export default App;