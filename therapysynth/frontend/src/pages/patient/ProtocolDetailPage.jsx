// pages/patient/ProtocolDetailPage.jsx - VERSION FINALE CORRIGÉE
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Calendar, Clock, Target, CheckCircle, PlayCircle,
  TrendingUp, Brain, ChevronRight, ChevronLeft,
  Activity, BookOpen, Star, Zap, Heart,
  Info, ArrowLeft, FileText,
  Check, Circle, AlertCircle, Loader2, Sparkles
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const ProtocolDetailPage = () => {
  const { protocolId } = useParams();
  const navigate = useNavigate();
  const [protocol, setProtocol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeWeek, setActiveWeek] = useState(1);
  const [completingActivity, setCompletingActivity] = useState(null);

  // Clé pour localStorage
  const storageKey = `protocol_${protocolId}_progress`;

  useEffect(() => {
    fetchProtocol();
  }, [protocolId]);

  const fetchProtocol = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('therapy_token');
      
      const response = await fetch(`http://localhost:8000/protocols/me/${protocolId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      const protocolData = data.protocol || data;
      
      console.log('🎯 Protocole chargé:', protocolData);
      setProtocol(protocolData);
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      toast.error('Erreur de chargement du protocole');
    } finally {
      setLoading(false);
    }
  };

  // Récupérer la progression depuis localStorage
  const getProgress = () => {
    const modules = protocol?.content?.modules || [];
    let totalActivities = 0;
    let completedActivities = 0;
    
    modules.forEach((module, moduleIndex) => {
      const week = module.week || moduleIndex + 1;
      const moduleActivities = module.activities || [];
      totalActivities += moduleActivities.length;
      
      moduleActivities.forEach((activity, activityIndex) => {
        // Générer un ID cohérent basé sur le titre et la semaine
        const activityId = generateActivityId(week, activity.title, activityIndex);
        const progress = JSON.parse(localStorage.getItem(storageKey)) || {};
        if (progress[activityId]?.completed) {
          completedActivities++;
        }
      });
    });
    
    const percentage = totalActivities > 0 
      ? Math.round((completedActivities / totalActivities) * 100) 
      : 0;
    
    return { completed: completedActivities, total: totalActivities, percentage };
  };

  // Générer un ID d'activité cohérent
  const generateActivityId = (week, title, index) => {
    // Créer un ID stable basé sur la semaine et le titre
    const cleanTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    return `week-${week}-${cleanTitle}-${index}`;
  };

  const handleCompleteActivity = async (week, activity, activityIndex) => {
    const activityId = generateActivityId(week, activity.title, activityIndex);
    
    try {
      setCompletingActivity(activityId);
      
      console.log(`✅ Marquage activité comme terminée:`, { 
        week, 
        title: activity.title,
        activityId 
      });
      
      // Sauvegarder dans localStorage
      const progress = JSON.parse(localStorage.getItem(storageKey)) || {};
      
      progress[activityId] = {
        id: activityId,
        title: activity.title,
        week: week,
        completed: true,
        completed_at: new Date().toISOString(),
        duration_minutes: parseInt(activity.duration_minutes) || 10,
        difficulty: activity.difficulty_level || 'moyen',
        notes: `Activité complétée le ${new Date().toLocaleDateString('fr-FR')}`,
        original_data: activity // Garder les données originales
      };
      
      localStorage.setItem(storageKey, JSON.stringify(progress));
      
      // Simuler un délai pour l'UI
      await new Promise(resolve => setTimeout(resolve, 300));
      
      toast.success(
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <span>"{activity.title}" terminée !</span>
        </div>,
        { duration: 2000 }
      );
      
      // Forcer le re-render pour montrer la mise à jour
      setProtocol(prev => ({ ...prev }));
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setCompletingActivity(null);
    }
  };

  const isActivityCompleted = (week, title, index) => {
    const activityId = generateActivityId(week, title, index);
    const progress = JSON.parse(localStorage.getItem(storageKey)) || {};
    return progress[activityId]?.completed || false;
  };

  const getWeekProgress = (week) => {
    const modules = protocol?.content?.modules || [];
    const module = modules.find(m => m.week === week) || modules[week - 1];
    if (!module) return { completed: 0, total: 0 };
    
    const weekActivities = module.activities || [];
    let completedCount = 0;
    
    weekActivities.forEach((activity, index) => {
      if (isActivityCompleted(week, activity.title, index)) {
        completedCount++;
      }
    });
    
    return { completed: completedCount, total: weekActivities.length };
  };

  const handleStartProtocol = async () => {
    try {
      const token = localStorage.getItem('therapy_token');
      
      const response = await fetch(`http://localhost:8000/protocols/me/${protocolId}/start`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const result = await response.json();
      console.log('🎉 Protocole démarré:', result);
      
      toast.success('🎉 Protocole démarré ! Vous pouvez maintenant cocher les activités.');
      fetchProtocol();
      
    } catch (error) {
      console.error('❌ Erreur démarrage:', error);
      toast.error('Erreur lors du démarrage');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Chargement de votre protocole...</p>
        </div>
      </div>
    );
  }

  if (!protocol) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Protocole non trouvé</h2>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  const content = protocol.content || {};
  const modules = content.modules || [];
  const progress = getProgress();
  
  const currentModule = modules.find(m => m.week === activeWeek) || modules[0] || null;
  const currentWeekActivities = currentModule?.activities || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Navigation */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au tableau de bord
          </button>
        </div>

        {/* En-tête */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                    {protocol.title || 'Protocole personnalisé'}
                  </h1>
                  <p className="text-gray-600 text-lg mt-2">
                    {protocol.description || 'Votre parcours de bien-être personnalisé'}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2 mt-4">
                <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                  protocol.status === 'active' 
                    ? 'bg-green-100 text-green-800 border border-green-200' 
                    : 'bg-blue-100 text-blue-800 border border-blue-200'
                }`}>
                  {protocol.status === 'active' ? '▶️ Actif' : '✅ Validé'}
                </span>
                
                <span className="px-3 py-1.5 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium border border-indigo-200">
                  Score: {protocol.score || 0}/27
                </span>
                
                {protocol.ai_generated && (
                  <span className="px-3 py-1.5 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-800 rounded-full text-sm font-medium border border-purple-200 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Généré par IA
                  </span>
                )}
              </div>
            </div>
            
            {/* Statistiques */}
            <div className="bg-white rounded-xl shadow-lg p-6 min-w-[300px] border border-gray-200">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    <span className="text-sm text-gray-600">Semaines</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">
                    {protocol.duration_weeks || modules.length}
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Activity className="w-5 h-5 text-green-600" />
                    <span className="text-sm text-gray-600">Activités</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">
                    {progress.total}
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Target className="w-5 h-5 text-yellow-600" />
                    <span className="text-sm text-gray-600">Score</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">
                    {protocol.score || 0}/27
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                    <span className="text-sm text-gray-600">Progression</span>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">
                    {progress.percentage}%
                  </div>
                </div>
              </div>
              
              {/* Barre de progression */}
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">{progress.completed}/{progress.total} activités</span>
                  <span className="font-medium text-blue-600">{progress.percentage}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2.5 rounded-full transition-all duration-500" 
                    style={{ width: `${progress.percentage}%` }}
                  ></div>
                </div>
              </div>
              
              {protocol.status === 'validated' && (
                <button
                  onClick={handleStartProtocol}
                  className="w-full mt-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-3 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  <PlayCircle className="w-5 h-5" />
                  Démarrer le protocole
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation par semaine */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Navigation par semaine
            </h2>
            <div className="text-sm text-gray-500">
              {modules.length} semaine{modules.length > 1 ? 's' : ''}
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mb-6">
            {modules.map((module, index) => {
              const week = module.week || index + 1;
              const weekProgress = getWeekProgress(week);
              
              return (
                <button
                  key={week}
                  onClick={() => setActiveWeek(week)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-lg border transition-all ${
                    activeWeek === week
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-700 text-white border-blue-600 shadow-lg transform scale-105'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:shadow-md'
                  }`}
                >
                  <div className="font-medium">Semaine {week}</div>
                  <div className={`flex items-center gap-1 text-xs ${
                    activeWeek === week ? 'text-white/90' : 'text-green-600'
                  }`}>
                    <CheckCircle className="w-3 h-3" />
                    <span>{weekProgress.completed}/{weekProgress.total}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenu de la semaine active */}
        {currentModule && (
          <div className="mb-8 bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-6">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl flex items-center justify-center font-bold text-xl shadow-lg">
                    {currentModule.week}
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">
                      {currentModule.title || `Semaine ${currentModule.week}`}
                    </h3>
                    <p className="text-gray-600 mt-1">{currentModule.description}</p>
                  </div>
                </div>
                
                {/* Indicateur de progression de la semaine */}
                {currentWeekActivities.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Activity className="w-4 h-4" />
                      <span>
                        {currentWeekActivities.filter((activity, index) => 
                          isActivityCompleted(currentModule.week, activity.title, index)
                        ).length}/{currentWeekActivities.length} activités terminées
                      </span>
                    </div>
                  </div>
                )}
              </div>
              
              {modules.length > 1 && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveWeek(Math.max(1, activeWeek - 1))}
                    disabled={activeWeek <= 1}
                    className="p-2 rounded-lg border border-gray-300 hover:border-blue-400 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setActiveWeek(Math.min(modules.length, activeWeek + 1))}
                    disabled={activeWeek >= modules.length}
                    className="p-2 rounded-lg border border-gray-300 hover:border-blue-400 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
            
            {/* Activités de la semaine */}
            {currentWeekActivities.length > 0 ? (
              <div className="space-y-6">
                <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-600" />
                  Activités de la semaine ({currentWeekActivities.length})
                </h4>
                
                {currentWeekActivities.map((activity, index) => {
                  const week = currentModule.week || 1;
                  const isCompleted = isActivityCompleted(week, activity.title, index);
                  
                  return (
                    <div key={index} className={`border rounded-xl p-5 transition-all ${
                      isCompleted
                        ? 'border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 shadow-md'
                        : 'border-gray-200 hover:border-blue-300 hover:shadow-lg bg-white'
                    }`}>
                      <div className="flex items-start justify-between gap-4">
                        {/* Checkbox et titre */}
                        <div className="flex items-start gap-3 flex-1">
                          <button
                            onClick={() => handleCompleteActivity(week, activity, index)}
                            disabled={completingActivity === generateActivityId(week, activity.title, index) || isCompleted || protocol.status !== 'active'}
                            className="flex-shrink-0 mt-1"
                            title={protocol.status !== 'active' ? 'Démarrez le protocole pour cocher les activités' : isCompleted ? 'Activité terminée' : 'Marquer comme terminée'}
                          >
                            {isCompleted ? (
                              <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center shadow-md">
                                <Check className="w-4 h-4 text-white" />
                              </div>
                            ) : (
                              <div className={`w-6 h-6 border-2 rounded-lg flex items-center justify-center transition-all ${
                                completingActivity === generateActivityId(week, activity.title, index)
                                  ? 'border-blue-500 bg-blue-50'
                                  : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                              }`}>
                                {completingActivity === generateActivityId(week, activity.title, index) ? (
                                  <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                                ) : (
                                  <Circle className="w-4 h-4 text-gray-400" />
                                )}
                              </div>
                            )}
                          </button>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h5 className="font-bold text-gray-900 text-lg">
                                {activity.title}
                              </h5>
                              {isCompleted && (
                                <span className="text-xs bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 px-2 py-1 rounded-full flex items-center gap-1 border border-green-200">
                                  <CheckCircle className="w-3 h-3" />
                                  Terminée
                                </span>
                              )}
                            </div>
                            
                            <p className="text-gray-600 mb-4">
                              {activity.description}
                            </p>
                            
                            {/* Métadonnées */}
                            <div className="flex flex-wrap gap-4 text-sm mb-4">
                              {activity.duration_minutes && (
                                <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg">
                                  <Clock className="w-4 h-4" />
                                  <span>{activity.duration_minutes} minutes</span>
                                </div>
                              )}
                              
                              {activity.difficulty_level && (
                                <div className="flex items-center gap-2 bg-yellow-50 text-yellow-700 px-3 py-1.5 rounded-lg">
                                  <Zap className="w-4 h-4" />
                                  <span className="capitalize">
                                    {activity.difficulty_level}
                                  </span>
                                </div>
                              )}
                            </div>
                            
                            {/* Instructions */}
                            {activity.instructions && (
                              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 mb-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                                    <Info className="w-4 h-4" />
                                  </div>
                                  <h6 className="font-medium text-gray-900">Instructions :</h6>
                                </div>
                                <div className="pl-10">
                                  <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                                    {activity.instructions}
                                  </p>
                                </div>
                              </div>
                            )}
                            
                            {/* Bouton de complétion */}
                            {!isCompleted && protocol.status === 'active' && (
                              <button
                                onClick={() => handleCompleteActivity(week, activity, index)}
                                disabled={completingActivity === generateActivityId(week, activity.title, index)}
                                className="mt-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-4 py-2.5 rounded-lg hover:from-blue-700 hover:to-indigo-800 transition-all shadow-md flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {completingActivity === generateActivityId(week, activity.title, index) ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    En cours...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="w-4 h-4" />
                                    Marquer comme terminée
                                  </>
                                )}
                              </button>
                            )}
                            
                            {/* Message si protocole non actif */}
                            {!isCompleted && protocol.status !== 'active' && (
                              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                <div className="flex items-center gap-2 text-yellow-700 text-sm">
                                  <AlertCircle className="w-4 h-4" />
                                  <span>
                                    {protocol.status === 'validated' 
                                      ? 'Démarrez le protocole pour pouvoir cocher cette activité'
                                      : 'Ce protocole n\'est pas actif'}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">Aucune activité pour cette semaine</p>
              </div>
            )}
          </div>
        )}

        {/* Message d'encouragement */}
        {progress.completed > 0 && (
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                <Star className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="font-medium text-green-800 mb-1">🎉 Bravo pour votre progression !</h4>
                <p className="text-green-700 text-sm">
                  Vous avez complété {progress.completed} activité{progress.completed > 1 ? 's' : ''} sur {progress.total}. 
                  Continuez sur cette belle lancée ! Chaque petite étape compte vers votre bien-être.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Conseils */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-medium text-blue-800 mb-1">💖 Conseils pour votre parcours</h4>
              <ul className="text-blue-700 text-sm space-y-1">
                <li>• <strong>Cochez chaque activité terminée</strong> pour suivre votre progression</li>
                <li>• <strong>Suivez l'ordre des semaines</strong> pour un bénéfice optimal</li>
                <li>• <strong>Prenez votre temps</strong> - chaque personne avance à son rythme</li>
                <li>• <strong>Célébrez vos réussites</strong>, même les plus petites</li>
                <li>• <strong>Votre progression est sauvegardée</strong> automatiquement</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProtocolDetailPage;