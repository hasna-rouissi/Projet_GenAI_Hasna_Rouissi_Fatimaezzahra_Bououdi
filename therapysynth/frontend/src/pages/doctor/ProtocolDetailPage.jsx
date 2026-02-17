// pages/doctor/ProtocolDetailPage.jsx - VERSION DYNAMIQUE
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Edit,
  Eye,
  Brain,
  Calendar,
  User,
  Activity,
  Target,
  FileText,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Users,
  BookOpen,
  ListChecks,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  AlertTriangle,
  MessageSquare
} from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ProtocolDetailPage = () => {
  const { protocolId } = useParams();
  const navigate = useNavigate();
  
  // États
  const [protocol, setProtocol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [expandedModules, setExpandedModules] = useState({});
  const [apiStatus, setApiStatus] = useState({ status: 'checking', message: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Vérifier la santé de l'API
  const checkApiHealth = async () => {
    try {
      const response = await fetch('http://localhost:8000/health');
      const data = await response.json();
      setApiStatus({
        status: response.ok ? 'healthy' : 'unhealthy',
        message: data.message || 'API connectée'
      });
    } catch (error) {
      setApiStatus({
        status: 'error',
        message: `API non disponible: ${error.message}`
      });
    }
  };

  // Charger le protocole depuis l'API
  const fetchProtocolDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log(`🔄 Chargement du protocole ${protocolId} depuis l'API...`);

      // Vérifier d'abord la santé de l'API
      await checkApiHealth();
      
      if (apiStatus.status === 'error') {
        throw new Error('API non disponible');
      }

      // Essayer plusieurs endpoints possibles
      let protocolData;
      
      try {
        // 1. Essayer l'endpoint spécifique
        const response = await doctorAPI.getProtocolDetails(protocolId);
        if (response.success) {
          protocolData = response.protocol;
        } else {
          throw new Error('Endpoint spécifique a échoué');
        }
      } catch (error) {
        console.warn('⚠️ Endpoint spécifique échoué, tentative de fallback...');
        
        // 2. Fallback: récupérer tous les protocoles pending et filtrer
        const allProtocols = await doctorAPI.getPendingProtocols();
        if (allProtocols.protocols && Array.isArray(allProtocols.protocols)) {
          const foundProtocol = allProtocols.protocols.find(p => {
            const possibleIds = [
              p.id,
              p._id,
              p._id?.toString(),
              p.protocol_id?.toString()
            ];
            return possibleIds.includes(protocolId);
          });
          
          if (foundProtocol) {
            protocolData = foundProtocol;
          } else {
            throw new Error('Protocole non trouvé dans les données');
          }
        } else {
          throw new Error('Aucun protocole disponible');
        }
      }

      // Vérifier si on a des données
      if (!protocolData) {
        throw new Error('Aucune donnée reçue');
      }

      console.log('✅ Données reçues:', {
        id: protocolData.id || protocolData._id,
        titre: protocolData.title,
        patient: protocolData.patient_name,
        score: protocolData.score,
        statut: protocolData.status
      });

      setProtocol(protocolData);
      
      // Initialiser le contenu éditable
      const content = protocolData.content || protocolData.protocol_content || {};
      setEditedContent(JSON.parse(JSON.stringify(content)));
      
      // Initialiser l'expansion des modules
      const modules = content.modules || [];
      const initialExpanded = {};
      modules.forEach((_, index) => {
        initialExpanded[index] = true;
      });
      setExpandedModules(initialExpanded);

    } catch (error) {
      console.error('❌ Erreur de chargement:', error);
      setError(error.message);
      toast.error(`Erreur: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProtocolDetails();
  }, [protocolId]);

  // Toggle l'expansion d'un module
  const toggleModule = (index) => {
    setExpandedModules(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // Sauvegarder les modifications
  const handleSaveChanges = async () => {
    if (!protocol || !editedContent) {
      toast.error('Aucune donnée à sauvegarder');
      return;
    }

    try {
      setSaving(true);
      
      const updates = {
        content: editedContent,
        doctor_modified: true,
        doctor_feedback: feedback || 'Modifié par le médecin',
        status: 'pending'
      };

      console.log('💾 Sauvegarde des modifications:', updates);

      const response = await doctorAPI.updateProtocol(protocolId, updates);
      
      if (response.success) {
        setProtocol(prev => ({
          ...prev,
          ...updates,
          content: editedContent
        }));
        setIsEditing(false);
        toast.success('Modifications sauvegardées !');
      } else {
        throw new Error(response.message || 'Erreur de sauvegarde');
      }
    } catch (error) {
      console.error('❌ Erreur de sauvegarde:', error);
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Valider le protocole
  const handleValidate = async () => {
    if (!protocolId) {
      toast.error('ID de protocole manquant');
      return;
    }

    if (!feedback.trim()) {
      const confirm = window.confirm('Aucun feedback fourni. Valider quand même ?');
      if (!confirm) return;
    }

    try {
      toast.loading('Validation en cours...');
      
      const response = await doctorAPI.validateProtocol(protocolId, feedback);
      
      if (response.success) {
        toast.success('✅ Protocole validé !');
        setTimeout(() => navigate('/doctor/dashboard'), 1500);
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      toast.error(`Erreur: ${error.message}`);
    }
  };

  // Rejeter le protocole
  const handleReject = async () => {
    if (!protocolId) {
      toast.error('ID de protocole manquant');
      return;
    }

    const reason = window.prompt('Raison du rejet :', '');
    if (!reason || reason.trim() === '') {
      toast.error('La raison est obligatoire');
      return;
    }

    try {
      toast.loading('Rejet en cours...');
      
      const response = await doctorAPI.rejectProtocol(protocolId, reason);
      
      if (response.success) {
        toast.success('Protocole rejeté');
        setTimeout(() => navigate('/doctor/dashboard'), 1500);
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      toast.error(`Erreur: ${error.message}`);
    }
  };

  // Gérer les changements dans le contenu éditable
  const handleContentChange = (path, value) => {
    if (!editedContent) return;

    const newContent = JSON.parse(JSON.stringify(editedContent));
    const keys = path.split('.');
    let current = newContent;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = isNaN(keys[i + 1]) ? {} : [];
      }
      current = current[keys[i]];
    }

    const lastKey = keys[keys.length - 1];
    if (Array.isArray(current) && !isNaN(lastKey)) {
      current[parseInt(lastKey)] = value;
    } else {
      current[lastKey] = value;
    }

    setEditedContent(newContent);
  };

  // Utilitaires
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Date invalide';
    }
  };

  const getSeverityInfo = (score) => {
    if (score === undefined || score === null) return { badge: 'badge-gray', label: 'Non évalué' };
    if (score >= 20) return { badge: 'badge-danger', label: 'Sévère' };
    if (score >= 15) return { badge: 'badge-warning', label: 'Modérément sévère' };
    if (score >= 10) return { badge: 'badge-info', label: 'Modéré' };
    if (score >= 5) return { badge: 'badge-success', label: 'Léger' };
    return { badge: 'badge-success', label: 'Minimal' };
  };

  const getStatusInfo = (status) => {
    switch(status) {
      case 'pending': return { badge: 'badge-warning', label: 'En attente' };
      case 'approved': return { badge: 'badge-success', label: 'Validé' };
      case 'rejected': return { badge: 'badge-danger', label: 'Rejeté' };
      default: return { badge: 'badge-gray', label: status || 'Inconnu' };
    }
  };

  // Calculer le nombre total d'activités
  const calculateTotalActivities = (content) => {
    if (!content || !content.modules) return 0;
    return content.modules.reduce((total, module) => {
      return total + (module.activities?.length || 0);
    }, 0);
  };

  // États de chargement/erreur
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoadingSpinner text="Chargement depuis la base de données..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center bg-white p-8 rounded-xl shadow-lg max-w-md">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="space-y-3">
            <p className="text-sm text-gray-500">
              Protocol ID: {protocolId}<br />
              API: {apiStatus.status} - {apiStatus.message}
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={fetchProtocolDetails}
                className="btn-primary flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Réessayer
              </button>
              <button
                onClick={() => navigate('/doctor/dashboard')}
                className="btn-outline"
              >
                Retour au dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!protocol) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Protocole introuvable</h2>
          <p className="text-gray-600 mb-4">Le protocole demandé n'existe pas dans la base de données.</p>
          <button
            onClick={() => navigate('/doctor/dashboard')}
            className="btn-primary"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  // Déterminer le contenu à afficher
  const currentContent = isEditing ? editedContent : (protocol.content || protocol.protocol_content || {});
  const severity = getSeverityInfo(protocol.score);
  const status = getStatusInfo(protocol.status);
  const totalActivities = calculateTotalActivities(currentContent);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/doctor/dashboard')}
                className="btn-outline flex items-center gap-2 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Retour
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Détail du protocole</h1>
                <p className="text-gray-600">
                  Patient: <span className="font-semibold">{protocol.patient_name || 'Non spécifié'}</span>
                  {protocol.score !== undefined && (
                    <span className="ml-3">
                      Score: <span className="font-semibold">{protocol.score}/27</span>
                    </span>
                  )}
                </p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={fetchProtocolDetails}
                className="btn-outline flex items-center gap-2"
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Rafraîchir
              </button>
              
              {isEditing ? (
                <>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="btn-outline"
                    disabled={saving}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleSaveChanges}
                    className="btn-primary flex items-center gap-2"
                    disabled={saving}
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="btn-secondary flex items-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Modifier
                  </button>
                  <button
                    onClick={handleValidate}
                    className="btn-primary flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Valider
                  </button>
                  <button
                    onClick={handleReject}
                    className="btn-danger flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Rejeter
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Banner d'état API */}
      {apiStatus.status !== 'healthy' && (
        <div className="bg-yellow-50 border-b border-yellow-200">
          <div className="container mx-auto px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-yellow-800">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">
                  {apiStatus.message}
                </span>
              </div>
              <button
                onClick={checkApiHealth}
                className="text-sm text-yellow-600 hover:text-yellow-800"
              >
                Vérifier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenu principal */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Colonne gauche - Contenu du protocole */}
          <div className="lg:col-span-2 space-y-8">
            {/* En-tête du protocole */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <div className="flex justify-between items-start mb-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1">
                      <h2 className="text-xl font-bold text-gray-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editedContent?.title || protocol.title || ''}
                            onChange={(e) => handleContentChange('title', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xl font-bold bg-gray-50"
                            placeholder="Titre du protocole"
                          />
                        ) : (
                          protocol.title || 'Protocole sans titre'
                        )}
                      </h2>
                      <p className="text-gray-600 mt-1">
                        {isEditing ? (
                          <textarea
                            value={editedContent?.description || protocol.description || ''}
                            onChange={(e) => handleContentChange('description', e.target.value)}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-50"
                            rows="2"
                            placeholder="Description"
                          />
                        ) : (
                          protocol.description || 'Pas de description'
                        )}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`badge ${severity.badge}`}>
                        {severity.label}
                      </span>
                      <span className={`badge ${status.badge}`}>
                        {status.label}
                      </span>
                    </div>
                  </div>

                  {/* Statistiques rapides */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="text-xs text-gray-500 mb-1">Score PHQ-9</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {protocol.score !== undefined ? `${protocol.score}/27` : 'N/A'}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="text-xs text-gray-500 mb-1">Durée</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {protocol.duration_weeks || currentContent.duration_weeks || 8} semaines
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="text-xs text-gray-500 mb-1">Activités</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {totalActivities}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <div className="text-xs text-gray-500 mb-1">Créé le</div>
                      <div className="text-sm font-semibold text-gray-900">
                        {formatDate(protocol.created_at)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Objectifs */}
            {(currentContent.overall_objectives || []).length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  Objectifs généraux
                </h3>
                
                {isEditing ? (
                  <div className="space-y-3">
                    {(currentContent.overall_objectives || []).map((obj, idx) => (
                      <div key={idx} className="flex gap-2">
                        <span className="inline-block w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2"></span>
                        <textarea
                          value={obj}
                          onChange={(e) => handleContentChange(`overall_objectives.${idx}`, e.target.value)}
                          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                          rows="2"
                        />
                        <button
                          onClick={() => {
                            const newObjectives = [...(currentContent.overall_objectives || [])];
                            newObjectives.splice(idx, 1);
                            handleContentChange('overall_objectives', newObjectives);
                          }}
                          className="text-red-600 hover:text-red-800"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => {
                        const newObjectives = [...(currentContent.overall_objectives || []), 'Nouvel objectif'];
                        handleContentChange('overall_objectives', newObjectives);
                      }}
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      + Ajouter un objectif
                    </button>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {(currentContent.overall_objectives || []).map((obj, idx) => (
                      <li key={idx} className="text-gray-700 flex items-start">
                        <span className="inline-block w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3"></span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Modules */}
            {(currentContent.modules || []).length > 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                    Modules du protocole
                  </h3>
                  <div className="text-sm text-gray-500">
                    {currentContent.modules.length} module(s)
                  </div>
                </div>
                
                <div className="space-y-4">
                  {currentContent.modules.map((module, moduleIndex) => (
                    <div key={module.id || moduleIndex} className="border border-gray-200 rounded-lg overflow-hidden">
                      {/* En-tête du module */}
                      <div 
                        className="bg-gray-50 px-4 py-3 flex justify-between items-center cursor-pointer hover:bg-gray-100"
                        onClick={() => toggleModule(moduleIndex)}
                      >
                        <div className="flex items-center gap-3">
                          {expandedModules[moduleIndex] ? (
                            <ChevronUp className="w-4 h-4 text-gray-500" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-gray-500" />
                          )}
                          <div>
                            <h4 className="font-bold text-gray-900">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={module.title || ''}
                                  onChange={(e) => handleContentChange(`modules.${moduleIndex}.title`, e.target.value)}
                                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                                  placeholder="Titre"
                                />
                              ) : (
                                `Semaine ${module.week || moduleIndex + 1}: ${module.title || 'Module'}`
                              )}
                            </h4>
                            {!isEditing && module.description && (
                              <p className="text-sm text-gray-600 mt-1">{module.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-sm text-gray-500">
                          {module.activities?.length || 0} activité(s)
                        </div>
                      </div>
                      
                      {/* Contenu du module (si expandé) */}
                      {expandedModules[moduleIndex] && (
                        <div className="p-4 bg-white">
                          {/* Description éditable */}
                          {isEditing && (
                            <div className="mb-4">
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Description
                              </label>
                              <textarea
                                value={module.description || ''}
                                onChange={(e) => handleContentChange(`modules.${moduleIndex}.description`, e.target.value)}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                                rows="2"
                                placeholder="Description du module"
                              />
                            </div>
                          )}
                          
                          {/* Activités */}
                          {(module.activities || []).length > 0 ? (
                            <div className="space-y-4">
                              <h5 className="font-medium text-gray-900 flex items-center gap-2">
                                <ListChecks className="w-4 h-4" />
                                Activités
                              </h5>
                              
                              {module.activities.map((activity, activityIndex) => (
                                <div key={activity.id || activityIndex} className="border border-gray-200 rounded-lg p-4">
                                  <div className="mb-3">
                                    <h6 className="font-semibold text-gray-900 mb-2">
                                      {isEditing ? (
                                        <input
                                          type="text"
                                          value={activity.title || ''}
                                          onChange={(e) => handleContentChange(`modules.${moduleIndex}.activities.${activityIndex}.title`, e.target.value)}
                                          className="w-full border border-gray-300 rounded px-2 py-1"
                                          placeholder="Titre"
                                        />
                                      ) : (
                                        activity.title || 'Activité sans titre'
                                      )}
                                    </h6>
                                    
                                    {isEditing ? (
                                      <textarea
                                        value={activity.description || ''}
                                        onChange={(e) => handleContentChange(`modules.${moduleIndex}.activities.${activityIndex}.description`, e.target.value)}
                                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm mt-2"
                                        rows="2"
                                        placeholder="Description"
                                      />
                                    ) : activity.description && (
                                      <p className="text-sm text-gray-600">{activity.description}</p>
                                    )}
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    {activity.instructions && (
                                      <div>
                                        <label className="text-gray-500 block mb-1">Instructions</label>
                                        {isEditing ? (
                                          <textarea
                                            value={activity.instructions}
                                            onChange={(e) => handleContentChange(`modules.${moduleIndex}.activities.${activityIndex}.instructions`, e.target.value)}
                                            className="w-full border border-gray-300 rounded px-2 py-1"
                                            rows="3"
                                          />
                                        ) : (
                                          <p className="text-gray-700 whitespace-pre-line">{activity.instructions}</p>
                                        )}
                                      </div>
                                    )}
                                    
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <label className="text-gray-500 block mb-1">Fréquence</label>
                                        {isEditing ? (
                                          <input
                                            type="text"
                                            value={activity.frequency || ''}
                                            onChange={(e) => handleContentChange(`modules.${moduleIndex}.activities.${activityIndex}.frequency`, e.target.value)}
                                            className="w-full border border-gray-300 rounded px-2 py-1"
                                          />
                                        ) : (
                                          <p className="text-gray-700">{activity.frequency || 'Non spécifié'}</p>
                                        )}
                                      </div>
                                      
                                      <div>
                                        <label className="text-gray-500 block mb-1">Durée</label>
                                        {isEditing ? (
                                          <input
                                            type="number"
                                            value={activity.duration_minutes || ''}
                                            onChange={(e) => handleContentChange(`modules.${moduleIndex}.activities.${activityIndex}.duration_minutes`, parseInt(e.target.value) || 0)}
                                            className="w-full border border-gray-300 rounded px-2 py-1"
                                          />
                                        ) : (
                                          <p className="text-gray-700">{activity.duration_minutes || 0} min</p>
                                        )}
                                      </div>
                                      
                                      <div>
                                        <label className="text-gray-500 block mb-1">Difficulté</label>
                                        {isEditing ? (
                                          <select
                                            value={activity.difficulty_level || 'moyen'}
                                            onChange={(e) => handleContentChange(`modules.${moduleIndex}.activities.${activityIndex}.difficulty_level`, e.target.value)}
                                            className="w-full border border-gray-300 rounded px-2 py-1"
                                          >
                                            <option value="facile">Facile</option>
                                            <option value="moyen">Moyen</option>
                                            <option value="difficile">Difficile</option>
                                          </select>
                                        ) : (
                                          <p className="text-gray-700 capitalize">{activity.difficulty_level || 'moyen'}</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-gray-500">
                              <p>Aucune activité définie</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 text-center">
                <p className="text-gray-500">Aucun module défini</p>
              </div>
            )}
          </div>

          {/* Colonne droite - Informations et actions */}
          <div className="space-y-6">
            {/* Informations patient */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Informations patient
              </h3>
              
              <div className="space-y-4">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Nom complet</div>
                  <div className="font-medium">{protocol.patient_name || 'Non spécifié'}</div>
                </div>
                
                {protocol.patient_age && (
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Âge</div>
                    <div className="font-medium">{protocol.patient_age} ans</div>
                  </div>
                )}
                
                {protocol.patient_symptoms && (
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Symptômes</div>
                    <div className="font-medium">{protocol.patient_symptoms}</div>
                  </div>
                )}
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Email</div>
                  <div className="font-medium">{protocol.patient_email || 'Non spécifié'}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500 mb-1">Médecin</div>
                  <div className="font-medium">{protocol.doctor_name || 'Vous'}</div>
                </div>
              </div>
            </div>

            {/* Feedback */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Feedback</h3>
              
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Ajoutez un commentaire pour le patient..."
                className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows="6"
              />
              
              <div className="mt-3 text-sm text-gray-500">
                Ce feedback sera visible par le patient.
              </div>
            </div>

            {/* Actions rapides */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Actions</h3>
              
              <div className="space-y-3">
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="w-full btn-outline flex items-center justify-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  {isEditing ? 'Annuler' : 'Modifier'}
                </button>
                
                <button
                  onClick={handleValidate}
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Valider
                </button>
                
                <button
                  onClick={handleReject}
                  className="w-full btn-danger flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Rejeter
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProtocolDetailPage;