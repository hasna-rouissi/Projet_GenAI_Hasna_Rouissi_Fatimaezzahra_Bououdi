// components/layout/MainLayout.jsx - VERSION CORRIGÉE COMPLÈTEMENT
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Menu, X, Home, FileText, Brain, MessageSquare, User, 
  LogOut, Settings, ChevronDown, Users, Activity, Bell,
  Shield, Calendar, BarChart3, Heart, HelpCircle, Phone
} from 'lucide-react';
import { authService } from "../services/api";
import { toast } from 'react-hot-toast';
import NotificationBell from '../components/NotificationBell';

const MainLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [isDoctor, setIsDoctor] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [mounted, setMounted] = useState(false);

  // Charger l'utilisateur au montage
  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    const doctorStatus = authService.isDoctor();
    
    console.log('🔍 MainLayout - User:', currentUser);
    console.log('🔍 MainLayout - Is Doctor:', doctorStatus);
    
    setUser(currentUser);
    setIsDoctor(doctorStatus);
    setMounted(true);
    
    // Simuler des notifications
    if (currentUser) {
      setNotifications([
        { id: 1, type: 'info', message: 'Bienvenue sur TherapySynth', read: true },
        { id: 2, type: 'alert', message: 'Nouveau protocole disponible', read: false }
      ]);
    }
  }, []);

  // Menu différent selon le rôle - VERSION CORRIGÉE
  const getMenuItems = () => {
    console.log('🔍 getMenuItems - isDoctor:', isDoctor);
    
    if (isDoctor) {
      // Menu médecin
      return [
        { 
          path: '/doctor/dashboard', 
          icon: Home, 
          label: 'Tableau de bord',
          active: location.pathname === '/doctor/dashboard' || location.pathname === '/doctor'
        },
        { 
          path: '/doctor/patients', 
          icon: Users, 
          label: 'Mes patients',
          active: location.pathname.includes('/doctor/patients')
        },
        { 
          path: '/doctor/protocols', 
          icon: Brain, 
          label: 'Protocoles',
          active: location.pathname.includes('/doctor/protocols')
        },
        { 
          path: '/doctor/questionnaires', 
          icon: FileText, 
          label: 'Questionnaires',
          active: location.pathname.includes('/doctor/questionnaires')
        },
        { 
          path: '/doctor/stats', 
          icon: BarChart3, 
          label: 'Statistiques',
          active: location.pathname.includes('/doctor/stats')
        },
        { 
          path: '/doctor/messages', 
          icon: MessageSquare, 
          label: 'Messages',
          active: location.pathname.includes('/doctor/messages')
        },
        { 
          path: '/doctor/profile', 
          icon: User, 
          label: 'Profil',
          active: location.pathname.includes('/doctor/profile')
        }
      ];
    } else {
      // Menu patient
      return [
        { 
          path: '/dashboard', 
          icon: Home, 
          label: 'Tableau de bord',
          active: location.pathname === '/dashboard' || location.pathname === '/'
        },
        { 
          path: '/questionnaire', 
          icon: FileText, 
          label: 'Questionnaire',
          active: location.pathname === '/questionnaire'
        },
        { 
          path: '/protocol', 
          icon: Brain, 
          label: 'Mon protocole',
          active: location.pathname.includes('protocol')
        },
        { 
          path: '/activities', 
          icon: Activity, 
          label: 'Activités',
          active: location.pathname.includes('activities')
        },
        { 
          path: '/calendar', 
          icon: Calendar, 
          label: 'Calendrier',
          active: location.pathname.includes('calendar')
        },
        { 
          path: '/messages', 
          icon: MessageSquare, 
          label: 'Messages',
          active: location.pathname.includes('messages')
        },
        { 
          path: '/profile', 
          icon: User, 
          label: 'Mon profil',
          active: location.pathname.includes('profile')
        }
      ];
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      toast.success('Déconnexion réussie');
      setTimeout(() => navigate('/login'), 500);
    } catch (error) {
      toast.error('Erreur lors de la déconnexion');
    }
  };

  // Attendre que le composant soit monté avant de rendre
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement de l'interface...</p>
        </div>
      </div>
    );
  }

  const menuItems = getMenuItems();
  const unreadNotifications = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar FIXE - IMPORTANT */}
      <nav className="bg-white shadow-sm border-b border-gray-200 fixed top-0 left-0 right-0 z-50 h-16">
        <div className="container mx-auto px-4 h-full">
          <div className="flex items-center justify-between h-full">
            {/* Logo et menu mobile */}
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 mr-2"
                aria-label="Toggle menu"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              
              <Link to={isDoctor ? "/doctor/dashboard" : "/dashboard"} className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <Brain className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    TherapySynth
                  </span>
                  <div className="text-xs text-gray-500">
                    {isDoctor ? 'Espace médecin' : 'Espace patient'}
                  </div>
                </div>
              </Link>
            </div>

            {/* Actions desktop */}
            <div className="hidden lg:flex items-center gap-4">
              {/* Bouton aide */}
              <button
                onClick={() => navigate('/help')}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Centre d'aide"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
              
              {/* Notifications */}
              <NotificationBell 
                userType={isDoctor ? 'doctor' : 'patient'} 
                notificationCount={unreadNotifications}
              />
              
              {/* Profil dropdown */}
              <div className="relative group">
                <button className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium shadow-sm">
                    {user?.full_name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.full_name || 'Utilisateur'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {isDoctor ? 'Médecin' : 'Patient'}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500 group-hover:text-gray-700" />
                </button>
                
                {/* Dropdown menu */}
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-200 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                  <div className="p-2">
                    {/* En-tête profil */}
                    <div className="px-3 py-2 border-b border-gray-100">
                      <p className="font-medium text-gray-900">{user?.full_name || 'Utilisateur'}</p>
                      <p className="text-sm text-gray-600">{user?.email || ''}</p>
                    </div>
                    
                    {/* Menu */}
                    <div className="py-2">
                      <Link
                        to={isDoctor ? "/doctor/profile" : "/profile"}
                        className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 text-gray-700 rounded-lg text-sm transition-colors"
                      >
                        <User className="w-4 h-4" />
                        Mon profil
                      </Link>
                      <Link
                        to="/settings"
                        className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 text-gray-700 rounded-lg text-sm transition-colors"
                      >
                        <Settings className="w-4 h-4" />
                        Paramètres
                      </Link>
                      {isDoctor && (
                        <Link
                          to="/doctor/admin"
                          className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 text-gray-700 rounded-lg text-sm transition-colors"
                        >
                          <Shield className="w-4 h-4" />
                          Administration
                        </Link>
                      )}
                    </div>
                    
                    {/* Séparateur */}
                    <div className="border-t border-gray-200 my-2"></div>
                    
                    {/* Déconnexion */}
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 w-full rounded-lg text-sm transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Déconnexion
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Menu mobile réduit */}
            <div className="flex lg:hidden items-center gap-2">
              <NotificationBell 
                userType={isDoctor ? 'doctor' : 'patient'} 
                notificationCount={unreadNotifications}
                mobile
              />
              
              <button
                onClick={handleLogout}
                className="p-2 text-gray-600 hover:text-red-600"
                title="Déconnexion"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Sidebar mobile */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          {/* Overlay */}
          <div 
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setSidebarOpen(false)}
          />
          
          {/* Sidebar */}
          <div className="fixed inset-y-0 left-0 w-72 bg-white shadow-xl animate-slide-in">
            {/* En-tête sidebar */}
            <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-white">
              <div className="flex items-center gap-2">
                <Brain className="w-6 h-6 text-blue-600" />
                <span className="font-bold text-gray-900">TherapySynth</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Profil sidebar */}
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium">
                  {user?.full_name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{user?.full_name || 'Utilisateur'}</p>
                  <p className="text-sm text-gray-600">{user?.email || ''}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                    {isDoctor ? 'Médecin' : 'Patient'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Menu navigation */}
            <div className="py-4 overflow-y-auto h-[calc(100vh-12rem)]">
              <div className="px-3 mb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Navigation
              </div>
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-colors ${
                    item.active 
                      ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600' 
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <item.icon className={`w-5 h-5 ${item.active ? 'text-blue-600' : 'text-gray-500'}`} />
                  {item.label}
                </Link>
              ))}
            </div>
            
            {/* Footer sidebar */}
            <div className="absolute bottom-0 left-0 right-0 border-t border-gray-200 bg-gray-50">
              <div className="p-4">
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 w-full rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Déconnexion
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar desktop - UNIQUEMENT POUR DOCTEUR */}
      {isDoctor && (
        <div className="hidden lg:block fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-white border-r border-gray-200 z-30">
          <div className="flex flex-col w-full h-full">
            {/* Profil sidebar desktop */}
            <div className="p-6 border-b border-gray-200 bg-gradient-to-b from-white to-blue-50">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-medium text-lg shadow-md">
                  {user?.full_name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 truncate">{user?.full_name || 'Utilisateur'}</p>
                  <p className="text-sm text-gray-600 truncate">{user?.email || ''}</p>
                  <span className="inline-block mt-1 px-2 py-1 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-800 text-xs font-medium rounded-full">
                    👨‍⚕️ Médecin
                  </span>
                </div>
              </div>
            </div>
            
            {/* Navigation sidebar */}
            <nav className="flex-1 p-4 overflow-y-auto">
              <div className="space-y-1">
                {menuItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                      item.active
                        ? 'bg-gradient-to-r from-blue-50 to-blue-100 text-blue-700 font-medium shadow-sm border border-blue-200'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 hover:translate-x-1'
                    }`}
                  >
                    <item.icon className={`w-5 h-5 ${item.active ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span>{item.label}</span>
                    {item.active && (
                      <div className="ml-auto w-2 h-2 bg-blue-500 rounded-full"></div>
                    )}
                  </Link>
                ))}
              </div>
              
              {/* Section aide */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="px-3 mb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Support
                </div>
                <Link
                  to="/help"
                  className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <HelpCircle className="w-5 h-5 text-gray-500" />
                  <span>Centre d'aide</span>
                </Link>
              </div>
            </nav>
            
            {/* Urgences sidebar */}
            <div className="p-4 border-t border-gray-200 bg-gradient-to-b from-red-50 to-white">
              <div className="text-xs font-semibold text-gray-700 mb-2">📞 Urgences</div>
              <div className="space-y-1 text-xs">
                <a href="tel:3114" className="flex items-center gap-2 text-red-700 hover:text-red-900">
                  <Phone className="w-3 h-3" />
                  <span className="font-medium">3114</span>
                  <span className="text-gray-600">Prévention suicide</span>
                </a>
                <a href="tel:15" className="flex items-center gap-2 text-red-700 hover:text-red-900">
                  <Phone className="w-3 h-3" />
                  <span className="font-medium">15</span>
                  <span className="text-gray-600">SAMU</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main content - DYNAMIQUE selon le rôle */}
      <main className={`min-h-screen pt-16 ${isDoctor ? 'lg:pl-64' : ''}`}>
        <div className={`${isDoctor ? 'container mx-auto px-4 py-6' : 'w-full'}`}>
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-8">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Logo et description */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-8 h-8 text-blue-600" />
                <div>
                  <span className="text-xl font-bold text-gray-900">TherapySynth</span>
                  <p className="text-xs text-gray-600">Suivi thérapeutique intelligent</p>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                Plateforme médicale de suivi et d'accompagnement thérapeutique personnalisé.
              </p>
            </div>
            
            {/* Liens rapides */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Navigation</h4>
              <ul className="space-y-2">
                <li>
                  <Link to={isDoctor ? "/doctor/dashboard" : "/dashboard"} className="text-sm text-gray-600 hover:text-blue-600">
                    Tableau de bord
                  </Link>
                </li>
                <li>
                  <Link to="/questionnaire" className="text-sm text-gray-600 hover:text-blue-600">
                    Questionnaire
                  </Link>
                </li>
                <li>
                  <Link to={isDoctor ? "/doctor/protocols" : "/protocol"} className="text-sm text-gray-600 hover:text-blue-600">
                    Protocoles
                  </Link>
                </li>
                <li>
                  <Link to="/help" className="text-sm text-gray-600 hover:text-blue-600">
                    Centre d'aide
                  </Link>
                </li>
              </ul>
            </div>
            
            {/* Ressources */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Ressources</h4>
              <ul className="space-y-2">
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-blue-600">
                    Documentation
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-blue-600">
                    Blog santé
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-blue-600">
                    Études de cas
                  </a>
                </li>
                <li>
                  <a href="#" className="text-sm text-gray-600 hover:text-blue-600">
                    Recherche
                  </a>
                </li>
              </ul>
            </div>
            
            {/* Contact et légal */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Contact</h4>
              <ul className="space-y-2">
                <li>
                  <a href="mailto:support@therapysynth.com" className="text-sm text-gray-600 hover:text-blue-600">
                    support@therapysynth.com
                  </a>
                </li>
                <li>
                  <a href="tel:+33123456789" className="text-sm text-gray-600 hover:text-blue-600">
                    +33 1 23 45 67 89
                  </a>
                </li>
              </ul>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <a href="#" className="text-sm text-gray-600 hover:text-blue-600">
                  Mentions légales
                </a>
                <span className="mx-2">•</span>
                <a href="#" className="text-sm text-gray-600 hover:text-blue-600">
                  Confidentialité
                </a>
              </div>
            </div>
          </div>
          
          {/* Copyright */}
          <div className="mt-8 pt-8 border-t border-gray-200 text-center">
            <p className="text-sm text-gray-600">
              © {new Date().getFullYear()} TherapySynth. Tous droits réservés.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Plateforme conforme RGPD • Certifié santé • 
              <Heart className="inline w-3 h-3 mx-1 text-red-500" />
              Conçu avec soin
            </p>
          </div>
        </div>
      </footer>

      {/* Styles pour l'animation */}
      <style jsx>{`
        @keyframes slide-in {
          from {
            transform: translateX(-100%);
          }
          to {
            transform: translateX(0);
          }
        }
        
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default MainLayout;