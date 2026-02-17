// src/components/doctor/ProtocolRejectModal.jsx
import React, { useState } from 'react';
import { 
  X, AlertCircle, Send, Calendar, MessageSquare, 
  FileText, User, Shield, Clock, CheckCircle 
} from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from 'react-hot-toast';

const REJECTION_REASONS = [
  {
    value: 'needs_more_evaluation',
    label: 'Besoin d\'évaluation complémentaire',
    description: 'Les symptômes rapportés nécessitent une évaluation plus approfondie',
    icon: AlertCircle,
    color: 'yellow'
  },
  {
    value: 'insufficient_data',
    label: 'Données insuffisantes',
    description: 'Les informations fournies ne sont pas suffisantes pour établir un protocole adapté',
    icon: FileText,
    color: 'orange'
  },
  {
    value: 'complex_case',
    label: 'Cas complexe',
    description: 'Ce cas nécessite une approche spécifique qui sera discutée en consultation',
    icon: Shield,
    color: 'purple'
  },
  {
    value: 'needs_specialized_attention',
    label: 'Orientation spécialiste nécessaire',
    description: 'La situation nécessite l\'avis d\'un spécialiste',
    icon: User,
    color: 'red'
  },
  {
    value: 'technical_error',
    label: 'Erreur technique',
    description: 'Une erreur est survenue lors de la génération du protocole',
    icon: AlertCircle,
    color: 'gray'
  },
  {
    value: 'other',
    label: 'Autre raison',
    description: 'Autre raison non listée',
    icon: MessageSquare,
    color: 'blue'
  }
];

const DEFAULT_RECOMMENDATIONS = [
  "Refaire le questionnaire après quelques jours",
  "Consulter votre médecin pour un suivi personnalisé",
  "Pratiquer des exercices de relaxation en attendant",
  "Tenir un journal des symptômes",
  "Consulter un spécialiste si les symptômes persistent"
];

const ProtocolRejectModal = ({ 
  protocol, 
  isOpen, 
  onClose, 
  onSuccess 
}) => {
  const [loading, setLoading] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [detailedReason, setDetailedReason] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [selectedRecommendations, setSelectedRecommendations] = useState([]);
  const [customRecommendation, setCustomRecommendation] = useState('');
  const [retryDays, setRetryDays] = useState(3);
  const [step, setStep] = useState(1); // 1: Raison, 2: Détails, 3: Confirmation

  const handleReject = async () => {
    if (!selectedReason) {
      toast.error('Veuillez sélectionner une raison de rejet');
      return;
    }

    if (step < 3) {
      setStep(step + 1);
      return;
    }

    setLoading(true);
    
    try {
      const rejectionData = {
        reason: selectedReason,
        detailed_reason: detailedReason || undefined,
        doctor_notes: doctorNotes || undefined,
        recommendations: [
          ...selectedRecommendations,
          ...(customRecommendation ? [customRecommendation] : [])
        ],
        suggested_retry_days: retryDays
      };

      const response = await doctorAPI.rejectProtocol(protocol.id, rejectionData);
      
      toast.success(
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <span>Protocole rejeté. Le patient a été notifié.</span>
        </div>
      );

      onSuccess(response);
      handleClose();
      
    } catch (error) {
      console.error('Erreur rejet protocole:', error);
      toast.error(error.response?.data?.detail || 'Erreur lors du rejet du protocole');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedReason('');
    setDetailedReason('');
    setDoctorNotes('');
    setSelectedRecommendations([]);
    setCustomRecommendation('');
    setRetryDays(3);
    setStep(1);
    onClose();
  };

  const handleRecommendationToggle = (recommendation) => {
    setSelectedRecommendations(prev => 
      prev.includes(recommendation)
        ? prev.filter(r => r !== recommendation)
        : [...prev, recommendation]
    );
  };

  if (!isOpen) return null;

  const ReasonIcon = selectedReason 
    ? REJECTION_REASONS.find(r => r.value === selectedReason)?.icon 
    : AlertCircle;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* En-tête */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <AlertCircle className="w-6 h-6 text-red-600" />
                Rejeter le protocole
              </h2>
              <p className="text-gray-600 text-sm mt-1">
                Patient: {protocol.patient_name} • Score: {protocol.score}
              </p>
            </div>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={loading}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Indicateur d'étapes */}
        <div className="px-6 pt-4">
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center">
              {[1, 2, 3].map((stepNum) => (
                <React.Fragment key={stepNum}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    step >= stepNum ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {stepNum}
                  </div>
                  {stepNum < 3 && (
                    <div className={`w-12 h-1 ${step > stepNum ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="text-center mb-4">
            <p className="text-sm font-medium">
              {step === 1 && 'Sélectionnez la raison du rejet'}
              {step === 2 && 'Ajoutez des détails et recommandations'}
              {step === 3 && 'Confirmez le rejet'}
            </p>
          </div>
        </div>

        <div className="p-6">
          {/* Étape 1: Sélection de la raison */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-gray-700 mb-4">
                Pourquoi souhaitez-vous rejeter ce protocole généré par l'IA?
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {REJECTION_REASONS.map((reason) => {
                  const Icon = reason.icon;
                  const isSelected = selectedReason === reason.value;
                  
                  return (
                    <div
                      key={reason.value}
                      onClick={() => setSelectedReason(reason.value)}
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        isSelected 
                          ? `border-${reason.color}-500 ring-2 ring-${reason.color}-100 bg-${reason.color}-50`
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          isSelected ? `bg-${reason.color}-100` : 'bg-gray-100'
                        }`}>
                          <Icon className={`w-5 h-5 ${isSelected ? `text-${reason.color}-600` : 'text-gray-600'}`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{reason.label}</h4>
                          <p className="text-sm text-gray-600 mt-1">{reason.description}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {selectedReason && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Précisez la raison (optionnel)
                  </label>
                  <textarea
                    value={detailedReason}
                    onChange={(e) => setDetailedReason(e.target.value)}
                    className="input-field h-24"
                    placeholder="Décrivez plus en détail pourquoi ce protocole ne convient pas..."
                  />
                </div>
              )}
            </div>
          )}

          {/* Étape 2: Détails et recommandations */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Notes pour le patient (optionnel)
                </label>
                <textarea
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  className="input-field h-32"
                  placeholder="Écrivez un message personnel pour le patient..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-3">
                  Recommandations pour le patient
                </label>
                <div className="space-y-2 mb-4">
                  {DEFAULT_RECOMMENDATIONS.map((rec, idx) => (
                    <div key={idx} className="flex items-center">
                      <input
                        type="checkbox"
                        id={`rec-${idx}`}
                        checked={selectedRecommendations.includes(rec)}
                        onChange={() => handleRecommendationToggle(rec)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label
                        htmlFor={`rec-${idx}`}
                        className="ml-3 text-sm text-gray-700 cursor-pointer"
                      >
                        {rec}
                      </label>
                    </div>
                  ))}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Ajouter une recommandation personnalisée
                  </label>
                  <input
                    type="text"
                    value={customRecommendation}
                    onChange={(e) => setCustomRecommendation(e.target.value)}
                    className="input-field"
                    placeholder="Votre recommandation..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && customRecommendation.trim()) {
                        setSelectedRecommendations(prev => [...prev, customRecommendation.trim()]);
                        setCustomRecommendation('');
                      }
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Quand pourra-t-il refaire le questionnaire?
                </label>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="1"
                      max="14"
                      value={retryDays}
                      onChange={(e) => setRetryDays(parseInt(e.target.value))}
                      className="w-32"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      {retryDays} jour{retryDays > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600">
                    Le patient pourra refaire le questionnaire dans {retryDays} jour{retryDays > 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Étape 3: Confirmation */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 text-red-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-red-900 mb-2">
                      ⚠️ Confirmation du rejet
                    </h4>
                    <p className="text-red-700 text-sm">
                      Vous êtes sur le point de rejeter le protocole de {protocol.patient_name}.
                      Le patient sera notifié et pourra refaire le questionnaire dans {retryDays} jour{retryDays > 1 ? 's' : ''}.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">Récapitulatif</h4>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-32">Raison:</span>
                    <span className="font-medium">
                      {REJECTION_REASONS.find(r => r.value === selectedReason)?.label}
                    </span>
                  </div>
                  
                  {detailedReason && (
                    <div className="flex items-start gap-2">
                      <span className="text-sm text-gray-600 w-32 flex-shrink-0">Détails:</span>
                      <span className="text-sm">{detailedReason}</span>
                    </div>
                  )}
                  
                  {doctorNotes && (
                    <div className="flex items-start gap-2">
                      <span className="text-sm text-gray-600 w-32 flex-shrink-0">Notes:</span>
                      <span className="text-sm">{doctorNotes}</span>
                    </div>
                  )}
                  
                  {selectedRecommendations.length > 0 && (
                    <div className="flex items-start gap-2">
                      <span className="text-sm text-gray-600 w-32 flex-shrink-0">Recommandations:</span>
                      <div className="flex-1">
                        <ul className="list-disc list-inside text-sm">
                          {selectedRecommendations.map((rec, idx) => (
                            <li key={idx}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-32">Reprise possible:</span>
                    <span className="text-sm font-medium">
                      Dans {retryDays} jour{retryDays > 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Boutons */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex gap-3">
            {step === 1 ? (
              <button
                onClick={handleClose}
                className="btn-outline flex-1"
                disabled={loading}
              >
                Annuler
              </button>
            ) : (
              <button
                onClick={() => setStep(step - 1)}
                className="btn-outline flex-1"
                disabled={loading}
              >
                Retour
              </button>
            )}
            
            <button
              onClick={handleReject}
              disabled={loading || (step === 1 && !selectedReason)}
              className={`btn-primary flex-1 flex items-center justify-center gap-2 ${
                step === 3 ? 'bg-red-600 hover:bg-red-700' : ''
              }`}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Traitement...
                </>
              ) : (
                <>
                  {step === 3 ? (
                    <>
                      <AlertCircle className="w-5 h-5" />
                      Confirmer le rejet
                    </>
                  ) : (
                    <>
                      Continuer
                      <Send className="w-5 h-5" />
                    </>
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProtocolRejectModal;