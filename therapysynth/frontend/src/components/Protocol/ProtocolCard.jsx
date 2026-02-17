import React from 'react';
import { CheckCircle, Clock, Target, Brain, Calendar, TrendingUp } from 'lucide-react';

const ProtocolCard = ({ protocol, onViewDetails }) => {
  if (!protocol) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 text-center">
        <Brain className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-therapy-gray">Aucun protocole disponible</p>
      </div>
    );
  }

  const {
    title = 'Protocole thérapeutique',
    description = '',
    duration_weeks = 8,
    overall_objectives = [],
    modules = [],
    therapeutic_techniques = [],
    status = 'pending',
    severity = 'modéré',
    score = 0,
    created_at,
    progress_percentage = 0,
    ai_metadata = {}
  } = protocol;

  const formatDate = (dateString) => {
    if (!dateString) return 'Date inconnue';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return 'Date inconnue';
    }
  };

  const getSeverityColor = (sev) => {
    switch (sev?.toLowerCase()) {
      case 'sévère': return 'badge-danger';
      case 'modéré': return 'badge-warning';
      case 'léger': return 'badge-info';
      default: return 'badge-info';
    }
  };

  const getStatusColor = (stat) => {
    switch (stat) {
      case 'active': return 'badge-success';
      case 'validated': return 'badge-success';
      case 'pending': return 'badge-warning';
      case 'rejected': return 'badge-danger';
      default: return 'badge-info';
    }
  };

  const getStatusText = (stat) => {
    switch (stat) {
      case 'active': return 'Actif';
      case 'validated': return 'Validé';
      case 'pending': return 'En attente';
      case 'rejected': return 'Rejeté';
      default: return stat || 'Inconnu';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-shadow duration-300">
      {/* En-tête */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-6 h-6 text-therapy-blue" />
            <h2 className="text-xl font-heading font-semibold text-therapy-text">
              {title}
            </h2>
          </div>
          <p className="text-therapy-gray text-sm">
            {description || 'Protocole personnalisé généré pour votre suivi thérapeutique'}
          </p>
        </div>
        
        <div className="flex flex-col gap-2 items-end">
          <span className={`badge ${getStatusColor(status)}`}>
            {getStatusText(status)}
          </span>
          {severity && (
            <span className={`badge ${getSeverityColor(severity)}`}>
              {severity}
            </span>
          )}
          {ai_metadata?.ai_generated && (
            <span className="badge badge-success text-xs">
              <Brain className="w-3 h-3 inline mr-1" />
              Généré par IA
            </span>
          )}
        </div>
      </div>

      {/* Métadonnées */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-therapy-blue" />
          <div>
            <p className="text-sm text-therapy-gray">Durée</p>
            <p className="font-semibold">{duration_weeks} semaines</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-therapy-green" />
          <div>
            <p className="text-sm text-therapy-gray">Progression</p>
            <p className="font-semibold">{progress_percentage}%</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-therapy-purple" />
          <div>
            <p className="text-sm text-therapy-gray">Créé le</p>
            <p className="font-semibold text-sm">{formatDate(created_at)}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-therapy-orange" />
          <div>
            <p className="text-sm text-therapy-gray">Score initial</p>
            <p className="font-semibold">{score || 'N/A'}/27</p>
          </div>
        </div>
      </div>

      {/* Objectifs */}
      {overall_objectives && overall_objectives.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Target className="w-5 h-5" />
            Objectifs principaux
          </h3>
          <ul className="space-y-2">
            {overall_objectives.slice(0, 3).map((objective, index) => (
              <li key={index} className="flex items-start gap-2">
                <div className="w-2 h-2 bg-therapy-green rounded-full mt-2 flex-shrink-0"></div>
                <span className="text-sm">{objective}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Techniques thérapeutiques */}
      {therapeutic_techniques && therapeutic_techniques.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Techniques utilisées</h3>
          <div className="flex flex-wrap gap-2">
            {therapeutic_techniques.slice(0, 3).map((technique, index) => (
              <span 
                key={index}
                className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
              >
                {technique}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Modules (aperçu) */}
      {modules && modules.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Aperçu des modules</h3>
          <div className="space-y-3">
            {modules.slice(0, 2).map((module, index) => (
              <div key={module.id || index} className="border border-gray-200 rounded-lg p-3">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="font-medium text-therapy-text">
                    Semaine {module.week || index + 1}: {module.title || 'Module'}
                  </h4>
                  <span className="text-xs text-therapy-gray">
                    {module.activities?.length || 0} activités
                  </span>
                </div>
                <p className="text-therapy-gray text-sm">
                  {module.description || 'Description du module'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Barre de progression */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-therapy-gray">Progression globale</span>
          <span className="font-medium">{progress_percentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-therapy-blue h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress_percentage}%` }}
          ></div>
        </div>
      </div>

      {/* Boutons d'action */}
      <div className="flex gap-3">
        {onViewDetails && (
          <button
            onClick={() => onViewDetails(protocol)}
            className="btn-primary flex-1"
          >
            Voir le détail
          </button>
        )}
        
        {status === 'validated' && !protocol.started_at && (
          <button className="btn-secondary flex-1">
            Commencer le protocole
          </button>
        )}
        
        {status === 'active' && (
          <button className="btn-secondary flex-1">
            Continuer
          </button>
        )}
      </div>

      {/* Informations IA */}
      {ai_metadata?.model_used && (
        <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-therapy-gray">
          <p>
            Généré par {ai_metadata.model_used} • 
            {ai_metadata.generation_timestamp && ` ${formatDate(ai_metadata.generation_timestamp)}`}
          </p>
        </div>
      )}
    </div>
  );
};

export default ProtocolCard;