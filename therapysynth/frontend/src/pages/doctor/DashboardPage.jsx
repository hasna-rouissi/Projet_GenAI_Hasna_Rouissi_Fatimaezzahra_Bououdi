// pages/doctor/DashboardPage.jsx - VERSION CORRIGÉE
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  TrendingUp,
  Brain,
  Search,
  RefreshCw,
  MessageSquare,
  Eye,
  Calendar,
  Target,
  XCircle,
  TestTube
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { doctorAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

// Composant ProtocolCardDoctor SIMPLIFIÉ
const ProtocolCardDoctor = ({ protocol, onValidate, onReject }) => {
  const [feedback, setFeedback] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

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

  const handleValidate = () => {
    if (onValidate) {
      const protocolId = protocol.id || protocol._id;
      onValidate(protocolId, feedback);
      setFeedback('');
    }
  };

  // AJOUTEZ CETTE FONCTION MANQUANTE
  const handleReject = () => {
    const reason = window.prompt('Raison du rejet :', 'Le protocole nécessite des ajustements pour mieux correspondre au profil du patient.');
    if (reason && onReject) {
      const protocolId = protocol.id || protocol._id;
      onReject(protocolId, reason);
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
                {protocol.patient_name || 'Patient'}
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
              {protocol.suicidal_risk && (
                <span className="badge badge-danger text-xs">
                  ⚠️ Risque suicidaire
                </span>
              )}
            </div>
            
            <p className="text-gray-700 mb-3">{protocol.title || 'Protocole personnalisé'}</p>
            
            <div className="flex flex-wrap gap-3 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{protocol.patient_age || 'N/A'} ans</span>
              </div>
              <div className="flex items-center gap-1">
                <FileText className="w-4 h-4" />
                <span>{protocol.total_activities || 0} activités</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{protocol.duration_weeks || 8} semaines</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>Créé le {formatDate(protocol.created_at)}</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <span className="badge badge-warning text-xs">
              En attente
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
        {/* Description */}
        <div className="mb-4">
          <p className="text-gray-600 text-sm">
            {protocol.description || 'Pas de description disponible'}
          </p>
        </div>

        {/* Aperçu des objectifs */}
        {protocol.content_preview?.objectives && protocol.content_preview.objectives.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-gray-900 text-sm">Objectifs principaux :</h4>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                {isExpanded ? 'Réduire' : 'Voir plus'}
              </button>
            </div>
            <ul className="space-y-1">
              {protocol.content_preview.objectives.slice(0, isExpanded ? 10 : 2).map((obj, idx) => (
                <li key={idx} className="text-sm text-gray-600 flex items-start">
                  <span className="inline-block w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 mr-2"></span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Feedback */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Feedback (optionnel)
          </label>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Ajouter un commentaire pour le patient..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows="2"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
          <Link
            to={`/doctor/protocols/${protocol.id || protocol._id}`}
            className="btn-outline flex items-center gap-2 flex-1 justify-center"
          >
            <Eye className="w-4 h-4" />
            Voir détail
          </Link>
          
          <button
            onClick={handleValidate}
            className="btn-primary flex items-center gap-2 flex-1 justify-center"
            disabled={!protocol.id && !protocol._id}
          >
            <CheckCircle className="w-4 h-4" />
            Valider
          </button>
          
          <button
            onClick={handleReject}
            className="btn-danger flex items-center gap-2 flex-1 justify-center"
            disabled={!protocol.id && !protocol._id}
          >
            <XCircle className="w-4 h-4" />
            Rejeter
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 px-6 py-3 bg-gray-50 rounded-b-xl">
        <div className="flex justify-between items-center text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <Target className="w-3 h-3" />
            <span>{protocol.questionnaire_type || 'PHQ-9'}</span>
          </div>
          <div>
            <span className="text-gray-400">Symptômes : </span>
            <span className="font-medium">{protocol.patient_symptoms || 'Non spécifié'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [pendingProtocols, setPendingProtocols] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [stats, setStats] = useState({
    totalPatients: 0,
    pendingProtocols: 0,
    needsAttention: 0,
    averageScore: 0,
    highRiskProtocols: 0
  });
  const [loading, setLoading] = useState({
    patients: true,
    protocols: true,
    stats: true
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isTestMode, setIsTestMode] = useState(false);

  // Charger les données
  useEffect(() => {
    fetchDashboardData();
    
    // Polling toutes les 30 secondes
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Réinitialiser l'état de chargement
      setLoading({ patients: true, protocols: true, stats: true });
      
      // 1. Récupérer les patients
      console.log('🔄 Chargement des patients...');
      const patientsResponse = await doctorAPI.getPatients();
      console.log('📋 Patients récupérés:', patientsResponse);
      const patientsList = Array.isArray(patientsResponse) ? patientsResponse : [];
      setPatients(patientsList);
      
      // 2. Récupérer les protocoles en attente
      console.log('🔄 Chargement des protocoles en attente...');
      const pendingResponse = await doctorAPI.getPendingProtocols();
      console.log('📋 Réponse protocoles:', pendingResponse);
      
      if (pendingResponse.success) {
        console.log(`✅ ${pendingResponse.protocols.length} protocole(s) en attente`);
        setPendingProtocols(pendingResponse.protocols || []);
        setPendingCount(pendingResponse.count || pendingResponse.protocols.length || 0);
      } else {
        console.log('⚠️ Aucun protocole ou erreur:', pendingResponse.error);
        setPendingProtocols([]);
        setPendingCount(0);
      }
      
      // 3. Calculer les statistiques
      calculateStats(patientsList, pendingResponse.protocols || []);
      
    } catch (error) {
      console.error('❌ Erreur fetchDashboardData:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading({ patients: false, protocols: false, stats: false });
    }
  };

  const calculateStats = (patientsList, protocolsList) => {
    const totalPatients = patientsList.length;
    const pendingProtocolsCount = protocolsList.length;
    
    // Calculer les patients nécessitant une attention
    const needsAttention = patientsList.filter(patient => {
      const lastScore = patient.last_score || 0;
      return lastScore >= 20;
    }).length;
    
    // Calculer le score moyen
    const scores = patientsList
      .map(p => p.last_score || 0)
      .filter(score => score > 0);
    
    const averageScore = scores.length > 0 
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) 
      : 0;

    // Calculer les protocoles à haut risque
    const highRiskProtocols = protocolsList.filter(p => 
      (p.score || 0) >= 20 || p.suicidal_risk
    ).length;

    // Mettre à jour les stats
    setStats({
      totalPatients,
      pendingProtocols: pendingProtocolsCount,
      needsAttention,
      averageScore,
      highRiskProtocols
    });
  };

  const handleValidateProtocol = async (protocolId, feedbackText = '') => {
    if (!protocolId) {
      toast.error('ID de protocole invalide');
      return;
    }
    
    try {
      toast.loading('Validation en cours...');
      const response = await doctorAPI.validateProtocol(protocolId, feedbackText || 'Protocole validé par le médecin');
      
      if (response.success || response.message) {
        toast.success('✅ Protocole validé avec succès !');
        
        // Mettre à jour la liste localement
        setPendingProtocols(prev => prev.filter(p => {
          const pId = p.id || p._id;
          return pId !== protocolId;
        }));
        
        // Rafraîchir les données
        fetchDashboardData();
        
      } else {
        toast.error(response.message || 'Erreur lors de la validation');
      }
    } catch (error) {
      console.error('❌ Error validating protocol:', error);
      toast.error('Erreur lors de la validation du protocole');
    }
  };

  const handleRejectProtocol = async (protocolId, reason = '') => {
    if (!protocolId) {
      toast.error('ID de protocole invalide');
      return;
    }
    
    // Vérifier si la raison est valide
    if (!reason || reason.trim() === '') {
      toast.error('Veuillez fournir une raison pour le rejet');
      return;
    }

    try {
      toast.loading('Rejet en cours...');
      const response = await doctorAPI.rejectProtocol(protocolId, reason);
      
      if (response.success || response.message) {
        toast.success('Protocole rejeté');
        
        // Mettre à jour la liste localement
        setPendingProtocols(prev => prev.filter(p => {
          const pId = p.id || p._id;
          return pId !== protocolId;
        }));
        
        // Rafraîchir les données
        fetchDashboardData();
        
      } else {
        toast.error(response.message || 'Erreur lors du rejet');
      }
    } catch (error) {
      console.error('Error rejecting protocol:', error);
      toast.error('Erreur lors du rejet du protocole');
    }
  };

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

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         patient.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
                         (filterStatus === 'needs_attention' && ((patient.last_score || 0) >= 20));
    return matchesSearch && matchesFilter;
  });

  if (loading.patients && loading.protocols) {
    return <LoadingSpinner text="Chargement du tableau de bord..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* En-tête */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Tableau de bord médecin
            </h1>
            <p className="text-gray-600 mt-2">
              Gestion des patients et validation des protocoles
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              className="btn-outline flex items-center gap-2"
              disabled={loading.patients || loading.protocols}
            >
              <RefreshCw className={`w-4 h-4 ${loading.patients || loading.protocols ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
            
            {process.env.NODE_ENV === 'development' && (
              <button
                onClick={() => setIsTestMode(!isTestMode)}
                className="btn-outline border-yellow-300 text-yellow-700 flex items-center gap-2"
              >
                <TestTube className="w-4 h-4" />
                Test
              </button>
            )}
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {patients.length || 0}
                </div>
                <div className="text-sm text-gray-600">Patients</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {pendingCount || 0}
                </div>
                <div className="text-sm text-gray-600">En attente</div>
                {stats.highRiskProtocols > 0 && (
                  <div className="text-xs text-red-600 mt-1">
                    {stats.highRiskProtocols} à risque
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {stats.needsAttention || 0}
                </div>
                <div className="text-sm text-gray-600">Attention requise</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {stats.averageScore || 0}/27
                </div>
                <div className="text-sm text-gray-600">Score moyen</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne principale */}
          <div className="lg:col-span-2 space-y-6">
            {/* Protocoles en attente */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Brain className="w-5 h-5 text-blue-600" />
                  Protocoles en attente de validation
                  {pendingProtocols.length > 0 && (
                    <span className="badge badge-warning">
                      {pendingProtocols.length}
                    </span>
                  )}
                </h2>
                {pendingProtocols.length > 0 && (
                  <div className="text-sm text-gray-500">
                    {pendingProtocols.filter(p => p.suicidal_risk).length} à risque suicidaire
                  </div>
                )}
              </div>

              {loading.protocols ? (
                <LoadingSpinner size="small" text="Chargement des protocoles..." />
              ) : pendingProtocols.length > 0 ? (
                <div className="space-y-4">
                  {pendingProtocols.map((protocol, index) => (
                    <ProtocolCardDoctor
                      key={protocol.id || protocol._id || `protocol-${index}`}
                      protocol={protocol}
                      onValidate={handleValidateProtocol}
                      onReject={handleRejectProtocol}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="text-gray-600">Aucun protocole en attente de validation</p>
                  <p className="text-gray-500 text-sm mt-1">
                    Tous les protocoles ont été validés ou rejetés
                  </p>
                </div>
              )}
            </div>

            {/* Liste des patients */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  Liste des patients
                  {patients.length > 0 && (
                    <span className="text-sm font-normal text-gray-600">
                      ({patients.length} patients)
                    </span>
                  )}
                </h2>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Rechercher un patient..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full"
                      disabled={loading.patients}
                    />
                  </div>
                  
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={loading.patients}
                  >
                    <option value="all">Tous les patients</option>
                    <option value="needs_attention">Attention nécessaire</option>
                  </select>
                </div>
              </div>

              {loading.patients ? (
                <LoadingSpinner size="small" text="Chargement des patients..." />
              ) : filteredPatients.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Patient</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Dernier score</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Dernière activité</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Protocoles</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredPatients.map((patient, index) => {
                        const patientId = patient.id || patient._id;
                        const lastScore = patient.last_score || 0;
                        const pendingCount = pendingProtocols.filter(p => p.patient_id === patientId).length;
                        
                        return (
                          <tr 
                            key={patientId || `patient-${index}`} 
                            className="hover:bg-gray-50 transition-colors"
                          >
                            <td className="py-4 px-4">
                              <div>
                                <div className="font-medium text-gray-900">{patient.full_name || 'Patient'}</div>
                                <div className="text-xs text-gray-600">
                                  {patient.email || 'Email non disponible'}
                                </div>
                                {patient.age && (
                                  <div className="text-xs text-gray-600">
                                    {patient.age} ans
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              {lastScore > 0 ? (
                                <div className="flex items-center gap-2">
                                  <div className={`text-sm font-medium ${
                                    lastScore >= 20 ? 'text-red-600' :
                                    lastScore >= 15 ? 'text-yellow-600' :
                                    'text-green-600'
                                  }`}>
                                    {lastScore}/27
                                  </div>
                                  <span className={`badge ${getSeverityBadge(lastScore)} text-xs`}>
                                    {getSeverityLabel(lastScore)}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-sm text-gray-600">Non évalué</span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-sm text-gray-600">
                              {patient.last_activity ? formatDate(patient.last_activity) : 'N/A'}
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex flex-col gap-1">
                                {pendingCount > 0 && (
                                  <span className="badge badge-warning text-xs">
                                    {pendingCount} en attente
                                  </span>
                                )}
                                <span className={`badge ${
                                  patient.has_active_protocol ? 'badge-success' : 'badge-info'
                                } text-xs`}>
                                  {patient.has_active_protocol ? 'Actif' : 'Aucun'}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => navigate(`/doctor/patients/${patientId}`)}
                                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 px-3 py-1 rounded hover:bg-blue-50"
                                  title="Voir le suivi"
                                >
                                  <Eye className="w-3 h-3" />
                                  Suivre
                                </button>
                                <button
                                  onClick={() => {
                                    if (patient.email) {
                                      window.location.href = `mailto:${patient.email}`;
                                    } else {
                                      toast.error('Email non disponible');
                                    }
                                  }}
                                  className="text-sm text-green-600 hover:text-green-800 flex items-center gap-1 px-3 py-1 rounded hover:bg-green-50"
                                  title="Contacter le patient"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  Contacter
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">
                    {searchTerm || filterStatus !== 'all' 
                      ? 'Aucun patient ne correspond aux critères' 
                      : 'Aucun patient assigné'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Colonne droite */}
          <div className="space-y-6">
            {/* Alertes urgentes */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <h3 className="text-lg font-bold text-gray-900">Patients à surveiller</h3>
              </div>
              
              {patients.filter(p => (p.last_score || 0) >= 20).length > 0 ? (
                <div className="space-y-3">
                  {patients
                    .filter(p => (p.last_score || 0) >= 20)
                    .slice(0, 3)
                    .map((patient, index) => {
                      const patientId = patient.id || patient._id;
                      return (
                        <div 
                          key={patientId || `alert-${index}`}
                          className="p-3 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                        >
                          <div className="font-medium text-red-800">{patient.full_name || 'Patient'}</div>
                          <div className="text-sm text-red-700">
                            Score PHQ-9: {patient.last_score}/27 ({getSeverityLabel(patient.last_score)})
                          </div>
                          <div className="text-xs text-red-600 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Dernier questionnaire: {formatDate(patient.last_activity)}
                          </div>
                          <div className="mt-2 flex gap-2">
                            <button
                              onClick={() => navigate(`/doctor/patients/${patientId}`)}
                              className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700 transition-colors"
                            >
                              Suivre
                            </button>
                            <button
                              onClick={() => {
                                if (patient.email) {
                                  window.location.href = `mailto:${patient.email}?subject=Urgence%20m%C3%A9dicale&body=Bonjour%20${patient.full_name}%2C%0A%0AVotre%20score%20r%C3%A9cent%20n%C3%A9cessite%20une%20attention%20imm%C3%A9diate.%20%0AVeuillez%20me%20contacter%20au%20plus%20vite.%0A%0ADr.%20${JSON.parse(localStorage.getItem('therapy_user')).full_name}`;
                                } else {
                                  toast.error('Email non disponible');
                                }
                              }}
                              className="text-xs bg-white text-red-600 border border-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors"
                            >
                              Contacter
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="text-center py-4">
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-gray-600 text-sm">Aucune alerte urgente</p>
                  <p className="text-gray-500 text-xs mt-1">
                    Tous les patients sont en suivi normal
                  </p>
                </div>
              )}
            </div>

            {/* Outils rapides */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">⚡ Outils rapides</h3>
              
              <div className="space-y-3">
                <button
                  onClick={() => navigate('/questionnaire')}
                  className="w-full btn-outline border-blue-300 text-blue-700 hover:bg-blue-50 flex items-center justify-center gap-2 py-2"
                >
                  <FileText className="w-4 h-4" />
                  Nouveau questionnaire
                </button>
                
                <button
                  onClick={() => navigate('/doctor/protocols')}
                  className="w-full btn-outline border-green-300 text-green-700 hover:bg-green-50 flex items-center justify-center gap-2 py-2"
                >
                  <Brain className="w-4 h-4" />
                  Tous les protocoles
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

            {/* Informations système */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Système</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Médecin ID</span>
                  <span className="text-sm font-medium">
                    {JSON.parse(localStorage.getItem('therapy_user') || '{}').id?.substring(0, 8) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Dernière mise à jour</span>
                  <span className="text-sm font-medium">{new Date().toLocaleTimeString('fr-FR')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Statut API</span>
                  <span className="badge badge-success text-xs">Connecté</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Version</span>
                  <span className="text-sm font-medium">1.0.0</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;