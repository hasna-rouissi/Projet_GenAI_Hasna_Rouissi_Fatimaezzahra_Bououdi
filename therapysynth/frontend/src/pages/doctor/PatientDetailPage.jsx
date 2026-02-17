// pages/doctor/PatientDetailPage.jsx - VERSION CORRIGÉE
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Mail, FileText, Brain, Target, AlertCircle,
  CheckCircle, Zap, Clock as ClockIcon, ChevronLeft, ChevronRight,
  Activity, BarChart, Loader2, CheckSquare, Calendar, Star,
  User, TrendingUp, MessageSquare, Users as UsersIcon, Home, Phone
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { doctorAPI } from '../../services/api';

const PatientDetailPage = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [protocols, setProtocols] = useState([]);
  const [activeProtocol, setActiveProtocol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeWeek, setActiveWeek] = useState(1);

  useEffect(() => {
    fetchPatientData();
  }, [patientId]);

  const fetchPatientData = async () => {
    try {
      setLoading(true);
      
      console.log(`🔄 Chargement données patient: ${patientId}`);
      
      // 1. Récupérer les détails du patient - VERSION CORRIGÉE
      const patientData = await doctorAPI.getPatientDetails(patientId);
      console.log('📋 Détails patient reçus:', patientData);
      
      // Vérifier si les données sont valides
      if (!patientData || (!patientData.id && !patientData._id)) {
        console.error('❌ Données patient invalides:', patientData);
        toast.error('Données patient invalides');
        navigate('/doctor/patients');
        return;
      }
      
      setPatient(patientData);
      
      // 2. Récupérer les protocoles du patient
      try {
        const protocolsData = await doctorAPI.getPatientProtocols(patientId);
        console.log('📊 Protocoles:', protocolsData);
        setProtocols(protocolsData || []);
        
        // 3. Trouver un protocole actif
        if (protocolsData && protocolsData.length > 0) {
          const active = protocolsData.find(p => 
            p.status === 'active' || p.status === 'validated'
          ) || protocolsData[0];
          
          if (active) {
            setActiveProtocol(active);
            console.log('🎯 Protocole actif:', active.title);
          }
        }
      } catch (protocolError) {
        console.error('❌ Erreur protocoles:', protocolError);
        setProtocols([]);
      }
      
    } catch (error) {
      console.error('❌ Erreur chargement patient:', error);
      
      if (error.message === 'Patient non trouvé') {
        toast.error('Patient non trouvé');
        navigate('/doctor/patients');
      } else if (error.message === 'Accès non autorisé à ce patient') {
        toast.error('Vous n\'avez pas accès à ce patient');
        navigate('/doctor/patients');
      } else {
        toast.error('Erreur lors du chargement des données');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour calculer la progression
  const calculateProtocolProgress = (protocol) => {
    if (!protocol) {
      return {
        totalActivities: 0,
        completedActivities: 0,
        overallPercentage: 0,
        weekProgress: [],
        completedWeeks: 0
      };
    }
    
    const content = protocol.content || {};
    const modules = content.modules || [];
    
    let totalActivities = 0;
    let completedActivities = 0;
    const weekProgress = [];
    
    modules.forEach((module, index) => {
      const week = module.week || index + 1;
      const activities = module.activities || [];
      const weekTotal = activities.length;
      
      // Compter les activités complétées
      let weekCompleted = 0;
      activities.forEach(activity => {
        if (activity.completed === true || activity.status === 'completed') {
          weekCompleted++;
        }
      });
      
      totalActivities += weekTotal;
      completedActivities += weekCompleted;
      
      weekProgress.push({
        week,
        title: module.title || `Semaine ${week}`,
        description: module.description || '',
        total: weekTotal,
        completed: weekCompleted,
        percentage: weekTotal > 0 ? Math.round((weekCompleted / weekTotal) * 100) : 0,
        activities: activities.map((a, idx) => ({
          ...a,
          id: a.id || `week-${week}-activity-${idx}`,
          completed: a.completed === true || a.status === 'completed',
          duration_minutes: a.duration_minutes || 10,
          difficulty_level: a.difficulty_level || 'moyen'
        }))
      });
    });
    
    const overallPercentage = totalActivities > 0 
      ? Math.round((completedActivities / totalActivities) * 100) 
      : 0;
    
    return {
      totalActivities,
      completedActivities,
      overallPercentage,
      weekProgress,
      completedWeeks: weekProgress.filter(w => w.percentage === 100).length
    };
  };

  // Fonction pour obtenir la couleur selon le score
  const getSeverityColor = (score) => {
    if (score >= 20) return 'bg-red-100 text-red-800 border-red-200';
    if (score >= 15) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (score >= 10) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (score >= 5) return 'bg-green-100 text-green-800 border-green-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Fonction pour obtenir le label selon le score
  const getSeverityLabel = (score) => {
    if (score >= 20) return 'Sévère';
    if (score >= 15) return 'Modérément sévère';
    if (score >= 10) return 'Modéré';
    if (score >= 5) return 'Léger';
    return 'Minimal';
  };

  // Fonction pour formater la date
  const formatDate = (dateString) => {
    if (!dateString) return 'Date non disponible';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return 'Date invalide';
    }
  };

  // Fonction pour rafraîchir les données
  const handleRefresh = () => {
    fetchPatientData();
    toast.success('Données actualisées');
  };

  // Fonction pour obtenir l'ID du patient (support multiple formats)
  const getPatientId = () => {
    return patient?.id || patient?._id || patientId;
  };

  // Fonction pour obtenir le nom du patient
  const getPatientName = () => {
    return patient?.full_name || patient?.name || 'Patient';
  };

  // Fonction pour obtenir l'email du patient
  const getPatientEmail = () => {
    return patient?.email || 'Email non disponible';
  };

  // Fonction pour obtenir l'âge du patient
  const getPatientAge = () => {
    return patient?.age ? `${patient.age} ans` : 'Âge non renseigné';
  };

  // Fonction pour obtenir les symptômes
  const getPatientSymptoms = () => {
    if (!patient?.symptoms) return [];
    if (Array.isArray(patient.symptoms)) return patient.symptoms;
    if (typeof patient.symptoms === 'string') {
      return patient.symptoms.split(',').map(s => s.trim()).filter(s => s);
    }
    return [];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Chargement des données du patient...</p>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient non trouvé</h2>
          <p className="text-gray-600 mb-6">Impossible de charger les données du patient.</p>
          <button
            onClick={() => navigate('/doctor/patients')}
            className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-6 py-2.5 rounded-lg hover:from-blue-700 hover:to-indigo-800 transition-all"
          >
            Retour à la liste des patients
          </button>
        </div>
      </div>
    );
  }

  // Calculer la progression du protocole actif
  const protocolProgress = activeProtocol ? calculateProtocolProgress(activeProtocol) : {
    totalActivities: 0,
    completedActivities: 0,
    overallPercentage: 0,
    weekProgress: [],
    completedWeeks: 0
  };

  // Obtenir les données de la semaine active
  const currentWeekData = protocolProgress.weekProgress?.find(w => w.week === activeWeek) || 
                         protocolProgress.weekProgress?.[0];

  // Obtenir les symptômes formatés
  const symptoms = getPatientSymptoms();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* En-tête avec navigation */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/doctor/patients')}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Retour aux patients
              </button>
              
              <button
                onClick={handleRefresh}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 px-3 py-2 rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Actualiser
              </button>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => window.location.href = `mailto:${getPatientEmail()}`}
                disabled={!patient.email}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all ${
                  patient.email 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-700 text-white hover:from-blue-700 hover:to-indigo-800 shadow-md'
                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Mail className="w-4 h-4" />
                Contacter
              </button>
              
              <Link
                to={`/doctor/questionnaire?patient=${getPatientId()}`}
                className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-4 py-2.5 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-md"
              >
                <FileText className="w-4 h-4" />
                Nouveau protocole
              </Link>
            </div>
          </div>
          
          {/* Carte d'information patient */}
          <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
            <div className="flex flex-col lg:flex-row lg:items-start gap-6">
              {/* Avatar et informations de base */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                  {getPatientName().charAt(0).toUpperCase()}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {getPatientName()}
                  </h1>
                  
                  <div className="flex flex-wrap gap-4 mb-3">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Mail className="w-4 h-4" />
                      <span>{getPatientEmail()}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-gray-600">
                      <User className="w-4 h-4" />
                      <span>{getPatientAge()}</span>
                    </div>
                    
                    {patient.created_at && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>Inscrit le {formatDate(patient.created_at)}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Score actuel */}
                  {patient.last_score || patient.last_score === 0 ? (
                    <div className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-2 rounded-xl border border-blue-200">
                      <div className="text-xl font-bold text-gray-900">
                        Score: {patient.last_score}/27
                      </div>
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${getSeverityColor(patient.last_score)}`}>
                        {getSeverityLabel(patient.last_score)}
                      </div>
                      {patient.last_activity && (
                        <div className="text-sm text-gray-500">
                          Dernière activité: {formatDate(patient.last_activity)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 bg-yellow-50 border border-yellow-200 px-4 py-2 rounded-xl">
                      <AlertCircle className="w-5 h-5 text-yellow-600" />
                      <span className="text-yellow-700 font-medium">Non évalué</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Statistiques rapides */}
              <div className="lg:ml-auto">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 p-3 rounded-lg text-center">
                    <div className="text-2xl font-bold text-gray-900">{protocols.length}</div>
                    <div className="text-sm text-gray-600">Protocoles</div>
                  </div>
                  
                  <div className="bg-green-50 p-3 rounded-lg text-center border border-green-200">
                    <div className="text-2xl font-bold text-green-600">
                      {protocols.filter(p => p.status === 'active').length}
                    </div>
                    <div className="text-sm text-green-700">Actifs</div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Symptômes */}
            {symptoms.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                  Symptômes rapportés
                </h3>
                <div className="flex flex-wrap gap-2">
                  {symptoms.map((symptom, index) => (
                    <span 
                      key={index} 
                      className="px-3 py-1.5 bg-gradient-to-r from-yellow-50 to-amber-50 text-yellow-800 rounded-lg text-sm border border-yellow-200"
                    >
                      {symptom}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contenu principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Colonne gauche - Liste des protocoles */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 sticky top-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-600" />
                  Protocoles ({protocols.length})
                </h2>
                <span className="text-sm text-gray-500">
                  {activeProtocol ? 'Actif' : 'Aucun'}
                </span>
              </div>
              
              {protocols.length > 0 ? (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                  {protocols.map((protocol, index) => {
                    const progress = calculateProtocolProgress(protocol);
                    const isActive = activeProtocol?.id === protocol.id;
                    
                    return (
                      <button
                        key={protocol.id || index}
                        onClick={() => {
                          setActiveProtocol(protocol);
                          setActiveWeek(1);
                        }}
                        className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-300 shadow-md'
                            : 'border-gray-200 hover:border-blue-200 hover:bg-blue-50'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="font-bold text-gray-900 mb-1">
                              {protocol.title || `Protocole ${index + 1}`}
                            </h3>
                            <div className="text-sm text-gray-600">
                              {formatDate(protocol.created_at)}
                            </div>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ${
                            protocol.status === 'active' ? 'bg-green-100 text-green-800' :
                            protocol.status === 'validated' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {protocol.status === 'active' ? 'Actif' :
                             protocol.status === 'validated' ? 'Validé' : protocol.status}
                          </span>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Score: {protocol.score || 0}/27</span>
                            {progress.overallPercentage > 0 && (
                              <span className="font-medium text-blue-600">
                                {progress.overallPercentage}%
                              </span>
                            )}
                          </div>
                          
                          {progress.overallPercentage > 0 && (
                            <div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full"
                                  style={{ width: `${progress.overallPercentage}%` }}
                                ></div>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                {progress.completedActivities}/{progress.totalActivities} activités
                              </div>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">Aucun protocole</p>
                  <p className="text-gray-500 text-sm">
                    Créez un premier protocole pour ce patient
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Colonne principale - Détails du protocole */}
          <div className="lg:col-span-2">
            {activeProtocol ? (
              <>
                {/* En-tête du protocole */}
                <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 mb-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        {activeProtocol.title || 'Protocole'}
                      </h2>
                      <p className="text-gray-600">
                        {activeProtocol.description || 'Suivi de progression'}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-3xl font-bold text-blue-600">
                          {protocolProgress.overallPercentage}%
                        </div>
                        <div className="text-sm text-gray-600">Progression</div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Statistiques */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-xl text-center border border-blue-200">
                      <div className="text-2xl font-bold text-blue-600">
                        {activeProtocol.duration_weeks || activeProtocol.content?.modules?.length || 0}
                      </div>
                      <div className="text-sm text-blue-700 mt-1">Semaines</div>
                    </div>
                    
                    <div className="bg-green-50 p-4 rounded-xl text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">{protocolProgress.totalActivities}</div>
                      <div className="text-sm text-green-700 mt-1">Activités totales</div>
                    </div>
                    
                    <div className="bg-purple-50 p-4 rounded-xl text-center border border-purple-200">
                      <div className="text-2xl font-bold text-purple-600">{protocolProgress.completedActivities}</div>
                      <div className="text-sm text-purple-700 mt-1">Activités terminées</div>
                    </div>
                    
                    <div className="bg-orange-50 p-4 rounded-xl text-center border border-orange-200">
                      <div className="text-2xl font-bold text-orange-600">{protocolProgress.completedWeeks}</div>
                      <div className="text-sm text-orange-700 mt-1">Semaines terminées</div>
                    </div>
                  </div>
                  
                  {/* Barre de progression */}
                  <div className="mb-6">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Progression globale</span>
                      <span className="font-medium text-blue-600">
                        {protocolProgress.overallPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full transition-all duration-500" 
                        style={{ width: `${protocolProgress.overallPercentage}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-2">
                      <span>{protocolProgress.completedActivities} activités terminées</span>
                      <span>{protocolProgress.totalActivities} activités totales</span>
                    </div>
                  </div>
                  
                  {/* Navigation par semaine */}
                  {protocolProgress.weekProgress.length > 0 && (
                    <div>
                      <h3 className="font-bold text-gray-900 mb-4">Navigation par semaine</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {protocolProgress.weekProgress.map((week, index) => (
                          <button
                            key={index}
                            onClick={() => setActiveWeek(week.week)}
                            className={`p-4 rounded-xl border text-center transition-all ${
                              activeWeek === week.week
                                ? 'border-blue-300 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-sm'
                                : 'border-gray-200 hover:border-blue-200 hover:bg-blue-50'
                            }`}
                          >
                            <div className="font-bold text-gray-900">Semaine {week.week}</div>
                            <div className="text-sm text-gray-600 mt-1">
                              {week.completed}/{week.total}
                            </div>
                            <div className={`mt-2 text-sm font-medium ${
                              week.percentage === 100 ? 'text-green-600' :
                              week.percentage > 0 ? 'text-blue-600' : 'text-gray-400'
                            }`}>
                              {week.percentage}%
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Détails de la semaine */}
                {currentWeekData && (
                  <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl flex items-center justify-center font-bold text-xl shadow-lg">
                          {currentWeekData.week}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">
                            {currentWeekData.title}
                          </h3>
                          <p className="text-gray-600 text-sm mt-1">
                            {currentWeekData.description}
                          </p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-sm text-gray-600">
                              {currentWeekData.completed}/{currentWeekData.total} activités
                            </span>
                            <span className="text-sm font-bold text-blue-600">
                              {currentWeekData.percentage}%
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {protocolProgress.weekProgress.length > 1 && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setActiveWeek(Math.max(1, activeWeek - 1))}
                            disabled={activeWeek <= 1}
                            className="p-2 rounded-lg border border-gray-300 hover:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setActiveWeek(Math.min(protocolProgress.weekProgress.length, activeWeek + 1))}
                            disabled={activeWeek >= protocolProgress.weekProgress.length}
                            className="p-2 rounded-lg border border-gray-300 hover:border-blue-400 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    {/* Activités */}
                    {currentWeekData.activities.length > 0 ? (
                      <div className="space-y-4">
                        <h4 className="font-bold text-gray-900">Activités de la semaine</h4>
                        {currentWeekData.activities.map((activity, index) => (
                          <div key={index} className={`border rounded-xl p-4 ${
                            activity.completed 
                              ? 'border-green-200 bg-green-50' 
                              : 'border-gray-200 bg-white'
                          }`}>
                            <div className="flex items-start gap-3">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center mt-1 flex-shrink-0 ${
                                activity.completed 
                                  ? 'bg-green-500' 
                                  : 'border-2 border-gray-300'
                              }`}>
                                {activity.completed && (
                                  <CheckCircle className="w-4 h-4 text-white" />
                                )}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <h5 className="font-medium text-gray-900">
                                    {activity.title}
                                  </h5>
                                  {activity.completed && (
                                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                                      Terminée
                                    </span>
                                  )}
                                </div>
                                
                                <p className="text-gray-600 text-sm mb-3">
                                  {activity.description}
                                </p>
                                
                                <div className="flex flex-wrap gap-3 text-sm mb-3">
                                  {activity.duration_minutes && (
                                    <span className="flex items-center gap-1 text-gray-600">
                                      <ClockIcon className="w-4 h-4" />
                                      {activity.duration_minutes} min
                                    </span>
                                  )}
                                  
                                  {activity.difficulty_level && (
                                    <span className="flex items-center gap-1 text-gray-600">
                                      <Zap className="w-4 h-4" />
                                      {activity.difficulty_level}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-600">Aucune activité pour cette semaine</p>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              /* Aucun protocole sélectionné */
              <div className="bg-white rounded-xl shadow-lg p-8 text-center">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Brain className="w-10 h-10 text-blue-600" />
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  {protocols.length > 0 ? 'Sélectionnez un protocole' : 'Aucun protocole'}
                </h3>
                
                <p className="text-gray-600 mb-6">
                  {protocols.length > 0 
                    ? 'Sélectionnez un protocole dans la liste pour voir la progression détaillée.'
                    : 'Ce patient n\'a pas encore de protocole. Créez-en un pour commencer le suivi.'}
                </p>
                
                {protocols.length === 0 && (
                  <Link
                    to={`/doctor/questionnaire?patient=${getPatientId()}`}
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-800"
                  >
                    <FileText className="w-5 h-5" />
                    Créer un premier protocole
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDetailPage;