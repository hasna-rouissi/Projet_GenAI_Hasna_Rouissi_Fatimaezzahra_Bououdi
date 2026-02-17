// pages/patient/ProtocolPage.jsx
import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  Circle, 
  Play, 
  Calendar, 
  Activity, 
  Target, 
  Brain,
  TrendingUp,
  Clock,
  AlertCircle,
  FileText,
  BookOpen,
  Users,
  ChevronRight
} from 'lucide-react';
import { patientAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ProtocolPage = () => {
  const [activeProtocol, setActiveProtocol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startingProtocol, setStartingProtocol] = useState(false);
  const [completingActivity, setCompletingActivity] = useState(null);

  useEffect(() => {
    fetchActiveProtocol();
  }, []);

  const fetchActiveProtocol = async () => {
    try {
      setLoading(true);
      const response = await patientAPI.getActiveProtocol();
      
      if (response && response.protocol) {
        setActiveProtocol(response.protocol);
        console.log('📋 Protocole actif:', response.protocol);
      } else {
        // Si pas de protocole actif, chercher le dernier validé
        const allProtocols = await patientAPI.getProtocols();
        const validatedProtocol = allProtocols.find(p => p.status === 'validated');
        
        if (validatedProtocol) {
          setActiveProtocol(validatedProtocol);
        }
      }
    } catch (error) {
      console.error('Error fetching active protocol:', error);
      toast.error('Erreur lors du chargement du protocole');
    } finally {
      setLoading(false);
    }
  };

  const handleStartProtocol = async () => {
    if (!activeProtocol) return;
    
    try {
      setStartingProtocol(true);
      const protocolId = activeProtocol.id || activeProtocol._id;
      
      const response = await patientAPI.startProtocol(protocolId);
      
      if (response.success) {
        toast.success('🎉 Protocole démarré !');
        fetchActiveProtocol(); // Rafraîchir les données
      }
    } catch (error) {
      console.error('Error starting protocol:', error);
      toast.error('Erreur lors du démarrage du protocole');
    } finally {
      setStartingProtocol(false);
    }
  };

  const handleCompleteActivity = async (activityId, week) => {
    if (!activeProtocol) return;
    
    try {
      setCompletingActivity(activityId);
      const protocolId = activeProtocol.id || activeProtocol._id;
      
      const activityData = {
        activity_id: activityId,
        week: week,
        completed: true,
        notes: `Activité complétée le ${new Date().toLocaleDateString('fr-FR')}`
      };
      
      const response = await patientAPI.completeActivity(protocolId, activityData);
      
      if (response.success) {
        toast.success('✅ Activité complétée !');
        fetchActiveProtocol(); // Rafraîchir les données
        
        // Notifier le médecin (optionnel)
        notifyDoctorActivityCompletion(activityId, week);
      }
    } catch (error) {
      console.error('Error completing activity:', error);
      toast.error('Erreur lors de la complétion de l\'activité');
    } finally {
      setCompletingActivity(null);
    }
  };

  const notifyDoctorActivityCompletion = async (activityId, week) => {
    // Cette fonction pourrait envoyer une notification au médecin
    console.log(`📤 Notification: Activité ${activityId} complétée (Semaine ${week})`);
    // Implémentez ici un appel API pour notifier le médecin
  };

  const calculateProgress = () => {
    if (!activeProtocol) return 0;
    return activeProtocol.progress_percentage || 0;
  };

  const getCompletedActivitiesCount = () => {
    if (!activeProtocol) return 0;
    return activeProtocol.completed_activities || 0;
  };

  const getTotalActivitiesCount = () => {
    if (!activeProtocol) return 0;
    return activeProtocol.total_activities || 0;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  const getWeekActivities = (week) => {
    if (!activeProtocol?.content?.modules) return [];
    
    const module = activeProtocol.content.modules.find(m => m.week === week);
    return module ? module.activities || [] : [];
  };

  const isActivityCompleted = (activityId) => {
    if (!activeProtocol?.content?.modules) return false;
    
    // Parcourir tous les modules et activités
    for (const module of activeProtocol.content.modules) {
      for (const activity of module.activities || []) {
        if (activity.id === activityId) {
          return activity.completed || false;
        }
      }
    }
    return false;
  };

  const getCurrentWeek = () => {
    if (!activeProtocol) return 1;
    return activeProtocol.current_week || 1;
  };

  if (loading) {
    return <LoadingSpinner text="Chargement du protocole..." />;
  }

  if (!activeProtocol) {
    return (
      <div className="min-h-screen bg-therapy-bg pt-6">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <Brain className="w-16 h-16 text-therapy-blue mx-auto mb-4" />
            <h2 className="text-2xl font-heading font-bold text-therapy-text mb-3">
              Aucun protocole disponible
            </h2>
            <p className="text-therapy-gray mb-6">
              Votre médecin n'a pas encore validé de protocole pour vous.
            </p>
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="btn-primary"
            >
              Retour au tableau de bord
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isProtocolActive = activeProtocol.status === 'active';
  const currentWeek = getCurrentWeek();
  const progress = calculateProgress();

  return (
    <div className="min-h-screen bg-therapy-bg pt-6">
      <div className="container mx-auto px-4">
        {/* En-tête du protocole */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <Brain className="w-8 h-8 text-therapy-blue" />
                <div>
                  <h1 className="text-2xl font-heading font-bold text-therapy-text">
                    {activeProtocol.title}
                  </h1>
                  <p className="text-therapy-gray">{activeProtocol.description}</p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-4 mt-4">
                <div className="flex items-center gap-2">
                  <div className="badge badge-success">
                    {activeProtocol.status === 'active' ? 'Actif' : 'Validé'}
                  </div>
                  <div className="badge badge-info">
                    {activeProtocol.severity || 'modéré'}
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-therapy-gray">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {activeProtocol.duration_weeks} semaines
                  </span>
                  <span className="flex items-center gap-1">
                    <Activity className="w-4 h-4" />
                    {getTotalActivitiesCount()} activités
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Créé le {formatDate(activeProtocol.created_at)}
                  </span>
                </div>
              </div>
            </div>
            
            {!isProtocolActive && (
              <button
                onClick={handleStartProtocol}
                disabled={startingProtocol}
                className="btn-primary text-lg px-6 py-3 flex items-center gap-2"
              >
                {startingProtocol ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Démarrage...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Commencer le protocole
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne principale - Activités */}
          <div className="lg:col-span-2 space-y-6">
            {/* Progression globale */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-heading font-semibold flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-therapy-blue" />
                  Progression globale
                </h2>
                <div className="text-2xl font-bold text-therapy-blue">
                  {progress}%
                </div>
              </div>
              
              <div className="mb-2">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-therapy-gray">Activités complétées</span>
                  <span className="font-medium">
                    {getCompletedActivitiesCount()} / {getTotalActivitiesCount()}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-therapy-blue h-3 rounded-full transition-all duration-500" 
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
              
              {activeProtocol.feedback && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <h3 className="font-medium text-blue-800 mb-1">📝 Feedback du médecin</h3>
                  <p className="text-blue-700 text-sm">{activeProtocol.feedback}</p>
                </div>
              )}
            </div>

            {/* Activités par semaine */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-heading font-semibold mb-6 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-therapy-blue" />
                Activités de la semaine {currentWeek}
              </h2>
              
              <div className="space-y-4">
                {activeProtocol.content?.modules
                  ?.filter(module => module.week === currentWeek)
                  .map((module, moduleIndex) => (
                    <div key={module.id || moduleIndex} className="space-y-4">
                      <div>
                        <h3 className="text-lg font-semibold text-therapy-text mb-2">
                          {module.title}
                        </h3>
                        {module.description && (
                          <p className="text-therapy-gray text-sm mb-4">{module.description}</p>
                        )}
                      </div>
                      
                      {module.activities?.map((activity, activityIndex) => (
                        <div 
                          key={activity.id || activityIndex} 
                          className="border border-gray-200 rounded-lg p-4 hover:border-therapy-blue transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <button
                              onClick={() => handleCompleteActivity(activity.id, module.week)}
                              disabled={completingActivity === activity.id || !isProtocolActive || isActivityCompleted(activity.id)}
                              className="flex-shrink-0 mt-1"
                            >
                              {isActivityCompleted(activity.id) ? (
                                <CheckCircle className="w-6 h-6 text-green-500" />
                              ) : (
                                <div className="relative">
                                  <Circle className="w-6 h-6 text-gray-300" />
                                  {completingActivity === activity.id && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                      <div className="w-3 h-3 border-2 border-therapy-blue border-t-transparent rounded-full animate-spin"></div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </button>
                            
                            <div className="flex-1">
                              <h4 className="font-medium text-therapy-text mb-1">
                                {activity.title}
                              </h4>
                              <p className="text-therapy-gray text-sm mb-2">
                                {activity.description}
                              </p>
                              
                              <div className="text-sm text-therapy-gray space-y-1">
                                {activity.instructions && (
                                  <div className="bg-gray-50 p-3 rounded border border-gray-200">
                                    <span className="font-medium">Instructions : </span>
                                    {activity.instructions}
                                  </div>
                                )}
                                
                                <div className="flex flex-wrap gap-4 mt-2">
                                  {activity.frequency && (
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3" />
                                      {activity.frequency}
                                    </span>
                                  )}
                                  {activity.duration_minutes && (
                                    <span>
                                      ⏱️ {activity.duration_minutes} minutes
                                    </span>
                                  )}
                                  {activity.difficulty_level && (
                                    <span className={`badge ${
                                      activity.difficulty_level === 'facile' ? 'badge-success' :
                                      activity.difficulty_level === 'moyen' ? 'badge-warning' :
                                      'badge-danger'
                                    } text-xs`}>
                                      {activity.difficulty_level}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-col items-end">
                              {isActivityCompleted(activity.id) && (
                                <span className="badge badge-success text-xs mb-2">
                                  Complété
                                </span>
                              )}
                              <span className="text-xs text-therapy-gray">
                                Semaine {module.week}
                              </span>
                            </div>
                          </div>
                          
                          {isActivityCompleted(activity.id) && activity.completion_date && (
                            <div className="mt-3 pt-3 border-t border-gray-200">
                              <p className="text-xs text-green-600">
                                ✅ Complété le {new Date(activity.completion_date).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                
                {activeProtocol.content?.modules?.filter(m => m.week === currentWeek).length === 0 && (
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-therapy-gray">Aucune activité programmée cette semaine</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Colonne droite - Statistiques et navigation */}
          <div className="space-y-6">
            {/* Statistiques rapides */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-heading font-semibold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-therapy-blue" />
                Mes statistiques
              </h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-therapy-gray">Semaine en cours</span>
                    <span className="font-bold text-therapy-blue">S{currentWeek}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-therapy-blue h-2 rounded-full" 
                      style={{ width: `${(currentWeek / (activeProtocol.duration_weeks || 8)) * 100}%` }}
                    ></div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="text-xs text-therapy-gray mb-1">Activités faites</div>
                    <div className="text-xl font-bold text-therapy-blue">{getCompletedActivitiesCount()}</div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg">
                    <div className="text-xs text-therapy-gray mb-1">Activités restantes</div>
                    <div className="text-xl font-bold text-green-600">
                      {getTotalActivitiesCount() - getCompletedActivitiesCount()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation des semaines */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-heading font-semibold mb-4">Navigation des semaines</h3>
              
              <div className="space-y-2">
                {Array.from({ length: activeProtocol.duration_weeks || 8 }, (_, i) => i + 1).map(week => (
                  <button
                    key={week}
                    onClick={() => {
                      // Vous pourriez ajouter une fonction pour changer de semaine
                      console.log(`Naviguer vers la semaine ${week}`);
                    }}
                    className={`w-full text-left p-3 rounded-lg flex items-center justify-between transition-colors ${
                      week === currentWeek 
                        ? 'bg-therapy-blue text-white' 
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        week === currentWeek 
                          ? 'bg-white/20' 
                          : 'bg-gray-100'
                      }`}>
                        <span className={week === currentWeek ? 'text-white font-bold' : 'text-gray-600'}>
                          S{week}
                        </span>
                      </div>
                      <div>
                        <div className="font-medium">Semaine {week}</div>
                        <div className="text-xs opacity-75">
                          {getWeekActivities(week).length} activités
                        </div>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 ${
                      week === currentWeek ? 'text-white' : 'text-gray-400'
                    }`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Contact médecin */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-heading font-semibold mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-therapy-blue" />
                Contact médecin
              </h3>
              
              <p className="text-therapy-gray text-sm mb-4">
                Votre médecin peut suivre votre progression en temps réel.
              </p>
              
              <button
                onClick={() => {
                  // Implémentez la fonction de contact ici
                  window.location.href = `mailto:${activeProtocol.doctor_email || 'medecin@example.com'}`;
                }}
                className="w-full btn-outline"
              >
                Contacter mon médecin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProtocolPage;