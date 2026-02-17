// pages/patient/DashboardPage.jsx - VERSION CORRIGÉE AVEC NOTIFICATIONS REJET
import React, { useState, useEffect } from 'react';
import { 
  Activity, Brain, Calendar, CheckCircle, ChevronRight,
  MessageSquare, TrendingUp, User, Clock, Target,
  AlertCircle, FileText, RefreshCw, BookOpen, Play,
  ArrowRight, Heart, Zap, Award, Eye, Users, Clock as ClockIcon,
  Bell, X, Info, AlertTriangle
} from 'lucide-react';
import { patientAPI, getSeverityInfo } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { toast } from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';

const ProtocolCardPatient = ({ protocol, onStart, onView }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [starting, setStarting] = useState(false);

  const getSeverityBadge = (score) => {
    if (score >= 20) return 'badge-danger';
    if (score >= 15) return 'badge-warning';
    if (score >= 10) return 'badge-info';
    return 'badge-success';
  };

  const getSeverityLabel = (score) => {
    if (score >= 20) return 'Sévère';
    if (score >= 15) return 'Modérément sévère';
    if (score >= 10) return 'Modéré';
    if (score >= 5) return 'Léger';
    return 'Minimal';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  const handleStart = async () => {
    if (onStart) {
      setStarting(true);
      await onStart(protocol.id || protocol._id);
      setStarting(false);
    }
  };

  const handleView = () => {
    if (onView) {
      onView(protocol.id || protocol._id);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200">
      {/* En-tête */}
      <div className="border-b border-gray-100 px-6 py-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold text-lg text-gray-900">
                {protocol.title}
              </h3>
              {protocol.score && (
                <>
                  <span className={`badge ${getSeverityBadge(protocol.score)} text-xs`}>
                    {getSeverityLabel(protocol.score)}
                  </span>
                  <span className="text-xs text-gray-600">
                    Score: {protocol.score}/27
                  </span>
                </>
              )}
            </div>
            
            <p className="text-gray-600 text-sm mb-3">{protocol.description}</p>
            
            <div className="flex flex-wrap gap-3 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{protocol.duration_weeks || 8} semaines</span>
              </div>
              <div className="flex items-center gap-1">
                <FileText className="w-4 h-4" />
                <span>{protocol.total_activities || 0} activités</span>
              </div>
              <div className="flex items-center gap-1">
                <ClockIcon className="w-4 h-4" />
                <span>Créé le {formatDate(protocol.created_at)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>Dr. {protocol.doctor_name || 'Médecin'}</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <span className={`badge ${
              protocol.status === 'active' ? 'badge-success' :
              protocol.status === 'validated' ? 'badge-warning' :
              protocol.status === 'rejected' ? 'badge-danger' :
              'badge-info'
            } text-xs`}>
              {protocol.status === 'active' ? 'Actif' : 
               protocol.status === 'validated' ? 'Validé' :
               protocol.status === 'rejected' ? 'Rejeté' : 'En attente'}
            </span>
            {protocol.ai_generated && (
              <span className="badge badge-info text-xs flex items-center gap-1">
                <Brain className="w-3 h-3" />
                IA
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Contenu */}
      <div className="px-6 py-4">
        {/* Progression - Calculée depuis localStorage */}
        {(protocol.progress_percentage || 0) > 0 && (
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">Progression</span>
              <span className="font-medium">{protocol.progress_percentage || 0}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full" 
                style={{ width: `${protocol.progress_percentage || 0}%` }}
              ></div>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {protocol.completed_activities || 0} activités terminées sur {protocol.total_activities || 0}
            </div>
          </div>
        )}

        {/* Aperçu des objectifs */}
        {protocol.content_preview?.objectives && protocol.content_preview.objectives.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900 text-sm">Objectifs :</h4>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                {isExpanded ? 'Réduire' : 'Voir plus'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {protocol.content_preview.objectives.slice(0, isExpanded ? 10 : 2).map((obj, idx) => (
                <span key={idx} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm border border-blue-100">
                  {obj}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
          <button
            onClick={handleView}
            className="btn-outline flex items-center gap-2 flex-1 justify-center"
          >
            <Eye className="w-4 h-4" />
            Voir détail
          </button>
          
          {protocol.status === 'validated' && (
            <button
              onClick={handleStart}
              disabled={starting}
              className="btn-primary flex items-center gap-2 flex-1 justify-center"
            >
              {starting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Démarrage...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Commencer
                </>
              )}
            </button>
          )}

          {protocol.status === 'rejected' && protocol.can_retry_now && (
            <button
              onClick={() => navigate('/questionnaire')}
              className="btn-primary bg-green-600 hover:bg-green-700 flex items-center gap-2 flex-1 justify-center"
            >
              <RefreshCw className="w-4 h-4" />
              Reprendre
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const RejectionNotificationCard = ({ notification, onDismiss }) => {
  const [dismissed, setDismissed] = useState(false);
  
  const handleDismiss = () => {
    setDismissed(true);
    if (onDismiss) {
      onDismiss(notification.id);
    }
  };

  if (dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4 mb-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-bold text-red-900">{notification.title || 'Protocole rejeté'}</h4>
              <span className="text-xs bg-red-200 text-red-800 px-2 py-0.5 rounded-full">
                Important
              </span>
            </div>
            <p className="text-red-800 text-sm mb-2">
              {notification.message || 'Votre protocole a été rejeté par votre médecin.'}
            </p>
            
            {notification.metadata && (
              <div className="bg-white rounded-lg p-3 border border-red-100 mt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {notification.metadata.protocol_title && (
                    <div>
                      <span className="font-medium text-gray-600">Protocole:</span>{' '}
                      <span className="text-gray-900">{notification.metadata.protocol_title}</span>
                    </div>
                  )}
                  {notification.metadata.rejection_reason && (
                    <div>
                      <span className="font-medium text-gray-600">Raison:</span>{' '}
                      <span className="text-gray-900">{notification.metadata.rejection_reason}</span>
                    </div>
                  )}
                  {notification.metadata.doctor_name && (
                    <div>
                      <span className="font-medium text-gray-600">Médecin:</span>{' '}
                      <span className="text-gray-900">{notification.metadata.doctor_name}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => navigate('/notifications')}
                className="text-sm text-red-700 hover:text-red-900 font-medium"
              >
                Voir toutes les notifications
              </button>
              {notification.metadata?.protocol_id && (
                <button
                  onClick={() => navigate(`/protocols/${notification.metadata.protocol_id}`)}
                  className="text-sm text-blue-700 hover:text-blue-900 font-medium"
                >
                  Voir détails du protocole
                </button>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="text-gray-400 hover:text-gray-600 ml-2"
          title="Masquer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [protocols, setProtocols] = useState([]);
  const [activeProtocol, setActiveProtocol] = useState(null);
  const [loading, setLoading] = useState({
    patient: true,
    protocols: true,
    notifications: false
  });
  const [progressData, setProgressData] = useState(null);
  const [startingProtocol, setStartingProtocol] = useState(false);
  const [rejectionNotifications, setRejectionNotifications] = useState([]);
  const [dismissedNotifications, setDismissedNotifications] = useState([]);

  useEffect(() => {
    fetchDashboardData();
    
    // Écouter les mises à jour de localStorage
    const handleStorageChange = () => {
      console.log('📡 Storage modifié, mise à jour dashboard...');
      updateProgressFromLocalStorage();
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Vérifier localStorage toutes les 2 secondes (pour les updates dans le même onglet)
    const interval = setInterval(updateProgressFromLocalStorage, 2000);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  // Fonction pour calculer la progression depuis localStorage
  const calculateProgressFromLocalStorage = (protocol) => {
    if (!protocol) return { completed: 0, total: 0, percentage: 0 };
    
    const storageKey = `protocol_${protocol.id || protocol._id}_progress`;
    const savedProgress = JSON.parse(localStorage.getItem(storageKey)) || {};
    
    // Si on a des données dans localStorage, les utiliser
    if (Object.keys(savedProgress).length > 0) {
      const completedActivities = Object.values(savedProgress).filter(
        activity => activity.completed === true
      ).length;
      
      // Estimer le total des activités
      let totalActivities = protocol.total_activities || 0;
      if (totalActivities === 0 && protocol.content?.modules) {
        totalActivities = protocol.content.modules.reduce((total, module) => {
          return total + (module.activities?.length || 0);
        }, 0);
      }
      
      const percentage = totalActivities > 0 
        ? Math.round((completedActivities / totalActivities) * 100)
        : 0;
      
      return {
        completed: completedActivities,
        total: totalActivities,
        percentage: percentage
      };
    }
    
    // Sinon utiliser les données du backend
    return {
      completed: protocol.completed_activities || 0,
      total: protocol.total_activities || 0,
      percentage: protocol.progress_percentage || 0
    };
  };

  // Mettre à jour la progression depuis localStorage
  const updateProgressFromLocalStorage = () => {
    if (protocols.length > 0) {
      const updatedProtocols = protocols.map(protocol => {
        const localStorageProgress = calculateProgressFromLocalStorage(protocol);
        
        return {
          ...protocol,
          completed_activities: localStorageProgress.completed,
          progress_percentage: localStorageProgress.percentage
        };
      });
      
      setProtocols(updatedProtocols);
      
      // Mettre à jour le protocole actif
      const active = updatedProtocols.find(p => p.status === 'active') || 
                     updatedProtocols.find(p => p.status === 'validated') || 
                     updatedProtocols[0];
      setActiveProtocol(active);
      
      if (active) {
        const progress = calculateProgressFromLocalStorage(active);
        setProgressData({
          currentWeek: active.current_week || 1,
          totalWeeks: active.duration_weeks || 8,
          completedActivities: progress.completed,
          totalActivities: progress.total,
          progressPercentage: progress.percentage
        });
      }
    }
  };

  // Récupérer les notifications de rejet
  const fetchRejectionNotifications = async () => {
    try {
      setLoading(prev => ({ ...prev, notifications: true }));
      console.log('🔔 Récupération des notifications de rejet...');
      
      const notifications = await patientAPI.getRejectionNotifications();
      console.log('🚫 Notifications de rejet récupérées:', notifications);
      
      // Filtrer celles qui n'ont pas été masquées
      const visibleNotifications = notifications.filter(
        n => !dismissedNotifications.includes(n.id)
      );
      
      setRejectionNotifications(visibleNotifications);
      
      // Afficher une toast si nouvelles notifications
      if (visibleNotifications.length > 0) {
        toast.custom((t) => (
          <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} 
            max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
            <div className="flex-1 w-0 p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                  <Bell className="h-6 w-6 text-red-500" />
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {visibleNotifications.length} nouvelle(s) notification(s)
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Votre médecin a rejeté {visibleNotifications.length} protocole(s)
                  </p>
                </div>
              </div>
            </div>
            <div className="flex border-l border-gray-200">
              <button
                onClick={() => {
                  toast.dismiss(t.id);
                  navigate('/notifications');
                }}
                className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none"
              >
                Voir
              </button>
            </div>
          </div>
        ), {
          duration: 6000,
        });
      }
      
    } catch (error) {
      console.error('❌ Erreur récupération notifications:', error);
    } finally {
      setLoading(prev => ({ ...prev, notifications: false }));
    }
  };

  const fetchDashboardData = async () => {
    try {
      setLoading({ patient: true, protocols: true, notifications: false });
      
      // 1. Profil patient
      try {
        const patientProfile = await patientAPI.getProfile();
        setPatient(patientProfile);
        console.log('👤 Patient profil:', patientProfile);
      } catch (profileError) {
        console.error('Erreur profil:', profileError);
      } finally {
        setLoading(prev => ({ ...prev, patient: false }));
      }
      
      // 2. Protocoles
      let allProtocols = [];
      try {
        const protocolsResponse = await patientAPI.getProtocols();
        console.log('📋 Protocoles API response:', protocolsResponse);
        
        if (Array.isArray(protocolsResponse)) {
          allProtocols = protocolsResponse;
        } else if (protocolsResponse?.protocols) {
          allProtocols = protocolsResponse.protocols;
        } else if (protocolsResponse?.data) {
          allProtocols = protocolsResponse.data;
        } else if (protocolsResponse && typeof protocolsResponse === 'object') {
          if (protocolsResponse.id || protocolsResponse._id) {
            allProtocols = [protocolsResponse];
          }
        }
        
        // Fusionner avec localStorage
        const mergedProtocols = allProtocols.map(protocol => {
          const localStorageProgress = calculateProgressFromLocalStorage(protocol);
          
          return {
            ...protocol,
            completed_activities: localStorageProgress.completed,
            progress_percentage: localStorageProgress.percentage
          };
        });
        
        console.log('📊 Protocoles fusionnés:', mergedProtocols);
        setProtocols(mergedProtocols);
        allProtocols = mergedProtocols;
        
      } catch (protocolsError) {
        console.error('Erreur protocoles:', protocolsError);
        allProtocols = [];
        setProtocols([]);
      } finally {
        setLoading(prev => ({ ...prev, protocols: false }));
      }
      
      // 3. Récupérer les notifications de rejet
      await fetchRejectionNotifications();
      
      // 4. Protocole actif
      let active = null;
      if (allProtocols.length > 0) {
        active = allProtocols.find(p => p.status === 'active') || 
                 allProtocols.find(p => p.status === 'validated') || 
                 allProtocols[0];
      }
      
      console.log('🎯 Protocole actif:', active);
      setActiveProtocol(active);
      
      // 5. Données de progression
      if (active) {
        const progress = calculateProgressFromLocalStorage(active);
        setProgressData({
          currentWeek: active.current_week || 1,
          totalWeeks: active.duration_weeks || 8,
          completedActivities: progress.completed,
          totalActivities: progress.total,
          progressPercentage: progress.percentage
        });
      } else {
        setProgressData(null);
      }
      
    } catch (error) {
      console.error('❌ Erreur dashboard:', error);
      toast.error('Erreur lors du chargement');
    }
  };

  const handleStartProtocol = async (protocolId) => {
    try {
      setStartingProtocol(true);
      await patientAPI.startProtocol(protocolId);
      toast.success('🎉 Protocole démarré !');
      fetchDashboardData();
      setTimeout(() => navigate(`/protocols/${protocolId}`), 1000);
    } catch (error) {
      console.error('Erreur démarrage:', error);
      toast.error(error.response?.data?.detail || 'Erreur lors du démarrage');
    } finally {
      setStartingProtocol(false);
    }
  };

  const handleViewProtocol = (protocolId) => {
    navigate(`/protocols/${protocolId}`);
  };

  const handleDismissNotification = (notificationId) => {
    setDismissedNotifications(prev => [...prev, notificationId]);
    setRejectionNotifications(prev => 
      prev.filter(n => n.id !== notificationId)
    );
    
    // Optionnel: marquer comme lue dans le backend
    if (notificationId) {
      patientAPI.markNotificationAsRead(notificationId).catch(console.error);
    }
  };

  const handleRetryQuestionnaire = () => {
    navigate('/questionnaire');
    toast.success('🎯 Créez un nouveau questionnaire pour reprendre votre parcours');
  };

  if (loading.patient || loading.protocols) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner text="Chargement de votre tableau de bord..." />
      </div>
    );
  }

  const patientName = patient?.full_name || patient?.name || 'Patient';
  
  // Récupérer le score
  let lastScore = 0;
  
  if (activeProtocol) {
    lastScore = activeProtocol.score || 0;
  } else if (patient?.last_score !== undefined && patient?.last_score !== null) {
    lastScore = patient.last_score;
  } else if (protocols.length > 0) {
    lastScore = protocols[0].score || 0;
  }
  
  const severity = getSeverityInfo(lastScore);

  // Compter les protocoles rejetés
  const rejectedProtocolsCount = protocols.filter(p => p.status === 'rejected').length;
  
  // Compter les protocoles actifs/validés
  const activeProtocolsCount = protocols.filter(p => 
    p.status === 'active' || p.status === 'validated'
  ).length;

  // Données de progression réelles
  const dashboardProgressData = progressData || {
    currentWeek: 1,
    totalWeeks: 8,
    completedActivities: 0,
    totalActivities: 0,
    progressPercentage: 0
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* En-tête */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Bonjour, {patientName} 👋
            </h1>
            <p className="text-gray-600 mt-2">
              Votre espace de suivi thérapeutique personnel
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {rejectionNotifications.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => navigate('/notifications')}
                  className="btn-outline border-red-300 text-red-700 hover:bg-red-50 flex items-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  Notifications
                  <span className="badge badge-danger text-xs">
                    {rejectionNotifications.length}
                  </span>
                </button>
              </div>
            )}
            
            <button
              onClick={fetchDashboardData}
              className="btn-outline flex items-center gap-2"
              disabled={loading.patient || loading.protocols}
            >
              <RefreshCw className={`w-4 h-4 ${loading.patient || loading.protocols ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
        </div>

        {/* Notifications de rejet */}
        {rejectionNotifications.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2 text-red-700">
                <AlertTriangle className="w-5 h-5" />
                Notifications importantes
              </h2>
              <button
                onClick={() => setRejectionNotifications([])}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Tout masquer
              </button>
            </div>
            
            {rejectionNotifications.map((notification, index) => (
              <RejectionNotificationCard
                key={notification.id || `rejection-${index}`}
                notification={notification}
                onDismiss={handleDismissNotification}
              />
            ))}
          </div>
        )}

        {/* Bannière d'information */}
        {protocols.length === 0 && (
          <div className="mb-8 bg-gradient-to-r from-blue-100 to-indigo-100 border-l-4 border-blue-500 p-6 rounded-r-lg">
            <div className="flex items-center">
              <AlertCircle className="w-6 h-6 text-blue-500 mr-4" />
              <div>
                <h3 className="font-bold text-blue-800 text-lg">Commencez votre parcours</h3>
                <p className="text-blue-700 mt-1">
                  Complétez votre premier questionnaire pour générer un protocole personnalisé.
                </p>
                <Link 
                  to="/questionnaire"
                  className="inline-flex items-center gap-2 mt-3 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  Remplir un questionnaire
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Statistiques améliorées */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Brain className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {protocols.length || 0}
                </div>
                <div className="text-sm text-gray-600">Protocoles total</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {lastScore}/27
                </div>
                <div className="text-sm text-gray-600">Score actuel</div>
                <span className={`badge ${severity.color} text-xs mt-1`}>
                  {severity.label}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardProgressData.progressPercentage}%
                </div>
                <div className="text-sm text-gray-600">Progression</div>
                <div className="text-xs text-gray-500 mt-1">
                  {dashboardProgressData.completedActivities}/{dashboardProgressData.totalActivities} activités
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {dashboardProgressData.currentWeek}/{dashboardProgressData.totalWeeks}
                </div>
                <div className="text-sm text-gray-600">Semaine actuelle</div>
                <div className="text-xs text-gray-500 mt-1">
                  {Math.round((dashboardProgressData.currentWeek / dashboardProgressData.totalWeeks) * 100)}% du temps
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 ${rejectedProtocolsCount > 0 ? 'bg-red-100' : 'bg-green-100'} rounded-lg flex items-center justify-center`}>
                {rejectedProtocolsCount > 0 ? (
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                ) : (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                )}
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {rejectedProtocolsCount}
                </div>
                <div className="text-sm text-gray-600">Protocoles rejetés</div>
                <div className="text-xs text-gray-500 mt-1">
                  {activeProtocolsCount} actifs/validés
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne principale */}
          <div className="lg:col-span-2 space-y-6">
            {/* Section Notifications si protocoles rejetés */}
            {rejectedProtocolsCount > 0 && (
              <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-300 rounded-xl p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-red-200 rounded-lg flex items-center justify-center">
                      <AlertTriangle className="w-6 h-6 text-red-700" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-red-900 mb-2">
                      {rejectedProtocolsCount} protocole(s) rejeté(s)
                    </h3>
                    <p className="text-red-800 mb-4">
                      Votre médecin a rejeté {rejectedProtocolsCount} de vos protocoles. 
                      Consultez les détails et suivez les recommandations pour reprendre votre parcours.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => navigate('/protocols')}
                        className="btn-outline border-red-300 text-red-700 hover:bg-red-50"
                      >
                        Voir tous les protocoles
                      </button>
                      <button
                        onClick={handleRetryQuestionnaire}
                        className="btn-primary bg-red-600 hover:bg-red-700"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Reprendre un questionnaire
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Section Protocoles */}
            {protocols.length > 0 ? (
              <div className="space-y-6">
                {/* En-tête */}
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Brain className="w-5 h-5 text-blue-600" />
                    Mes protocoles
                    {protocols.length > 0 && (
                      <span className="badge badge-info">
                        {protocols.length}
                      </span>
                    )}
                  </h2>
                  
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Progress sync: localStorage</span>
                    </div>
                  </div>
                </div>

                {loading.protocols ? (
                  <LoadingSpinner size="small" text="Chargement des protocoles..." />
                ) : protocols.length > 0 ? (
                  <div className="space-y-4">
                    {protocols.map((protocol, index) => (
                      <ProtocolCardPatient
                        key={protocol.id || protocol._id || `protocol-${index}`}
                        protocol={protocol}
                        onStart={handleStartProtocol}
                        onView={handleViewProtocol}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-white rounded-xl border">
                    <Brain className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">Aucun protocole disponible</p>
                    <Link 
                      to="/questionnaire"
                      className="inline-flex items-center gap-2 mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      Créer un protocole
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              /* Aucun protocole */
              <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Brain className="w-10 h-10 text-blue-600" />
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Prêt pour votre parcours ?
                </h3>
                
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  Commencez par remplir un questionnaire pour générer votre premier protocole personnalisé basé sur vos besoins.
                </p>
                
                <Link 
                  to="/questionnaire"
                  className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-8 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-800 transition-all shadow-lg hover:shadow-xl inline-flex items-center gap-3 text-lg"
                >
                  <FileText className="w-6 h-6" />
                  Commencer un questionnaire
                </Link>
              </div>
            )}

            {/* Suivi de progression */}
            {activeProtocol && (
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  Votre progression détaillée
                </h3>
                
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Progression globale</span>
                      <span className="font-bold text-blue-600">
                        {dashboardProgressData.progressPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-500" 
                        style={{ width: `${dashboardProgressData.progressPercentage}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {dashboardProgressData.completedActivities} activités terminées sur {dashboardProgressData.totalActivities}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl text-center border border-blue-200">
                      <div className="text-2xl font-bold text-blue-600">{dashboardProgressData.currentWeek}</div>
                      <div className="text-sm text-blue-800 mt-1">Semaine actuelle</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">{dashboardProgressData.totalWeeks}</div>
                      <div className="text-sm text-green-800 mt-1">Semaines totales</div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl text-center border border-purple-200">
                      <div className="text-2xl font-bold text-purple-600">{dashboardProgressData.completedActivities}</div>
                      <div className="text-sm text-purple-800 mt-1">Activités terminées</div>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl text-center border border-orange-200">
                      <div className="text-2xl font-bold text-orange-600">
                        {Math.round((dashboardProgressData.currentWeek / dashboardProgressData.totalWeeks) * 100)}%
                      </div>
                      <div className="text-sm text-orange-800 mt-1">Temps écoulé</div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200">
                    <div className="text-sm text-gray-600 mb-2">
                      <span className="font-medium">Source des données:</span> 
                      {Object.keys(JSON.parse(localStorage.getItem(`protocol_${activeProtocol.id || activeProtocol._id}_progress`) || '{}')).length > 0 
                        ? ' localStorage' 
                        : ' backend'}
                    </div>
                    <button
                      onClick={updateProgressFromLocalStorage}
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Forcer la synchronisation
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Colonne droite */}
          <div className="space-y-6">
            {/* État émotionnel détaillé */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <Heart className="w-5 h-5 text-red-600" />
                <h3 className="text-lg font-bold text-gray-900">État émotionnel</h3>
              </div>
              
              <div className="text-center py-3">
                <div className="text-4xl font-bold text-gray-900 mb-2">
                  {lastScore}/27
                </div>
                <span className={`badge ${severity.color} mb-3`}>
                  {severity.label}
                </span>
                
                <div className="mt-4">
                  <div className="w-full bg-gray-200 rounded-full h-2.5 mb-3">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2.5 rounded-full" 
                      style={{ width: `${(lastScore / 27) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600">
                    {severity.message}
                  </p>
                </div>
              </div>
            </div>

            {/* Message du médecin */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl shadow-lg p-6 border border-blue-200">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                    <User className="w-6 h-6 text-white" />
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <h4 className="font-bold text-gray-900">
                    Votre médecin traitant
                  </h4>
                  <p className="text-gray-700 text-sm mt-1">
                    Dr. {patient?.assigned_doctor?.name || 'Yassine Amrani'}
                  </p>
                  
                  <div className="mt-4 p-3 bg-white rounded-lg border border-blue-100">
                    <p className="text-gray-700 text-sm">
                      "Je suivrai votre progression tout au long de votre parcours thérapeutique. N'hésitez pas à me contacter si vous avez des questions."
                    </p>
                  </div>
                  
                  <button 
                    onClick={() => window.location.href = `mailto:${patient?.assigned_doctor?.email || 'medecin@exemple.com'}`}
                    className="mt-4 w-full bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-4 py-2.5 rounded-lg hover:from-blue-700 hover:to-indigo-800 transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Contacter mon médecin
                  </button>
                </div>
              </div>
            </div>

            {/* Outils rapides */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">⚡ Actions rapides</h3>
              
              <div className="space-y-3">
                <Link 
                  to="/questionnaire"
                  className="w-full btn-outline border-blue-300 text-blue-700 hover:bg-blue-50 flex items-center justify-center gap-2 py-2"
                >
                  <FileText className="w-4 h-4" />
                  Nouveau questionnaire
                </Link>
                
                <button
                  onClick={() => navigate('/protocols')}
                  className="w-full btn-outline border-green-300 text-green-700 hover:bg-green-50 flex items-center justify-center gap-2 py-2"
                >
                  <Activity className="w-4 h-4" />
                  Mes protocoles
                </button>
                
                <button
                  onClick={fetchDashboardData}
                  className="w-full btn-outline border-purple-300 text-purple-700 hover:bg-purple-50 flex items-center justify-center gap-2 py-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Rafraîchir données
                </button>
              </div>
            </div>

            {/* Informations */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Informations</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Patient ID</span>
                  <span className="text-sm font-medium">
                    {patient?.id?.substring(0, 8) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Dernière mise à jour</span>
                  <span className="text-sm font-medium">{new Date().toLocaleTimeString('fr-FR')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Progression</span>
                  <span className="text-sm font-medium text-green-600">{dashboardProgressData.progressPercentage}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Statut</span>
                  <span className="badge badge-success text-xs">Connecté</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;