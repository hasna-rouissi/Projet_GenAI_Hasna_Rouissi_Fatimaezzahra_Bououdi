import React, { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  FileText,
  Brain,
  MessageSquare,
  User,
  LogOut,
  Bell,
  Settings,
  ChevronDown
} from 'lucide-react';
import { authService } from '../services/api';
import { toast } from 'react-hot-toast';

const MainLayout = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  
  const user = authService.getCurrentUser();
  const isDoctor = authService.isDoctor();
  
  const handleLogout = () => {
    authService.logout();
    toast.success('Déconnexion réussie');
  };
  
  const patientMenu = [
    { path: '/dashboard', icon: Home, label: 'Tableau de bord' },
    { path: '/questionnaire', icon: FileText, label: 'Questionnaire' },
    { path: '/protocol', icon: Brain, label: 'Mon protocole' },
    { path: '/messages', icon: MessageSquare, label: 'Messages' },
    { path: '/profile', icon: User, label: 'Profil' },
  ];
  
  const doctorMenu = [
    { path: '/doctor/dashboard', icon: Home, label: 'Tableau de bord' },
    { path: '/doctor/patients', icon: User, label: 'Mes patients' },
    { path: '/doctor/protocols', icon: Brain, label: 'Protocoles' },
    { path: '/doctor/messages', icon: MessageSquare, label: 'Messages' },
    { path: '/doctor/settings', icon: Settings, label: 'Paramètres' },
  ];
  
  const menuItems = isDoctor ? doctorMenu : patientMenu;
  
  // Notifications simulées
  const notifications = [
    { id: 1, text: 'Nouveau protocole généré par IA', time: '2 min', read: false },
    { id: 2, text: 'Rappel: questionnaire hebdomadaire', time: '1h', read: true },
    { id: 3, text: 'Message de votre médecin', time: '3h', read: true },
  ];
  
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-therapy-bg">
      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo et menu mobile */}
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg text-therapy-gray hover:bg-gray-100"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              
              <Link to={isDoctor ? '/doctor/dashboard' : '/dashboard'} className="ml-4 lg:ml-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-therapy-blue rounded-lg flex items-center justify-center">
                    <Brain className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xl font-heading font-bold text-therapy-text">
                    TherapySynth
                  </span>
                  {isDoctor && (
                    <span className="ml-2 badge badge-info text-xs">
                      Médecin
                    </span>
                  )}
                </div>
              </Link>
            </div>

            {/* Navigation desktop */}
            <div className="hidden lg:flex items-center space-x-1">
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-therapy-gray hover:text-therapy-blue hover:bg-blue-50"
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Notifications et profil */}
            <div className="flex items-center gap-4">
              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="p-2 rounded-lg text-therapy-gray hover:bg-gray-100 relative"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                
                {/* Dropdown notifications */}
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50">
                    <div className="p-4 border-b border-gray-200">
                      <h3 className="font-semibold">Notifications</h3>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={`p-4 border-b border-gray-100 hover:bg-gray-50 ${
                            !notification.read ? 'bg-blue-50' : ''
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <p className="text-sm">{notification.text}</p>
                            <span className="text-xs text-therapy-gray">
                              {notification.time}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="p-3 border-t border-gray-200">
                      <button className="text-sm text-therapy-blue hover:text-blue-600 w-full text-center">
                        Voir toutes les notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Profil dropdown */}
              <div className="relative">
                <button className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100">
                  <div className="w-8 h-8 bg-therapy-blue rounded-full flex items-center justify-center text-white font-medium">
                    {user?.full_name?.[0] || 'P'}
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium text-therapy-text">
                      {user?.full_name || 'Patient'}
                    </p>
                    <p className="text-xs text-therapy-gray">
                      {isDoctor ? 'Médecin' : 'Patient'}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-therapy-gray" />
                </button>
                
                {/* Dropdown menu */}
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 z-50 hidden group-hover:block">
                  <div className="py-2">
                    <Link
                      to={isDoctor ? '/doctor/profile' : '/profile'}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                    >
                      <User className="w-4 h-4" />
                      Mon profil
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                    >
                      <Settings className="w-4 h-4" />
                      Paramètres
                    </Link>
                    <div className="border-t border-gray-200 my-2"></div>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 w-full text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Déconnexion
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Sidebar mobile */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div 
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={() => setSidebarOpen(false)}
          ></div>
          <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl">
            <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <Brain className="w-6 h-6 text-therapy-blue" />
                <span className="font-heading font-bold">TherapySynth</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="py-4">
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-blue-50 text-therapy-gray hover:text-therapy-blue"
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              ))}
              
              <div className="mt-4 px-4">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 w-full rounded-lg"
                >
                  <LogOut className="w-5 h-5" />
                  Déconnexion
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="container mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-8">
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-6 h-6 text-therapy-blue" />
                <span className="font-heading font-bold">TherapySynth</span>
              </div>
              <p className="text-sm text-therapy-gray">
                Plateforme de suivi thérapeutique intelligente
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3">Ressources</h4>
              <ul className="space-y-2 text-sm text-therapy-gray">
                <li><a href="#" className="hover:text-therapy-blue">Centre d'aide</a></li>
                <li><a href="#" className="hover:text-therapy-blue">Mentions légales</a></li>
                <li><a href="#" className="hover:text-therapy-blue">Confidentialité</a></li>
                <li><a href="#" className="hover:text-therapy-blue">Contact</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3">Urgences</h4>
              <div className="space-y-2 text-sm">
                <p className="text-therapy-gray">
                  📞 <strong>3114</strong> - Prévention suicide
                </p>
                <p className="text-therapy-gray">
                  🏥 <strong>15</strong> - SAMU
                </p>
                <p className="text-therapy-gray">
                  🆘 <strong>112</strong> - Urgences Europe
                </p>
              </div>
            </div>
          </div>
          
          <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-therapy-gray">
            <p>© 2024 TherapySynth. Tous droits réservés.</p>
            <p className="mt-1">Plateforme conforme RGPD et normes de santé</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MainLayout;