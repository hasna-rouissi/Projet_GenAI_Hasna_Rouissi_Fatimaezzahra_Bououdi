// components/Protocol/ProtocolCardDoctor.jsx
import React, { useState } from 'react';
import { 
  Eye, 
  CheckCircle, 
  XCircle,
  User,
  Calendar,
  Activity,
  Brain,
  Clock,
  AlertCircle,
  FileText,
  Users,
  Target
} from 'lucide-react';
import { Link } from 'react-router-dom';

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
                <User className="w-4 h-4" />
                <span>{protocol.patient_age || 'N/A'} ans</span>
              </div>
              <div className="flex items-center gap-1">
                <Activity className="w-4 h-4" />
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

export default ProtocolCardDoctor;