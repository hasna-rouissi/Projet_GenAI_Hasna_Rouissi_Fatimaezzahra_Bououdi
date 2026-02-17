import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  Brain, 
  AlertTriangle,
  CheckCircle,
  Calendar,
  MessageSquare
} from 'lucide-react';
import { getSeverityInfo } from '../../services/api';
import { toast } from 'react-hot-toast';

const QuestionnaireResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { score, answers, response } = location.state || {};
  
  const [loading, setLoading] = useState(false);
  const [protocolGeneration, setProtocolGeneration] = useState('en_attente');

  useEffect(() => {
    if (!score) {
      navigate('/questionnaire');
    }
  }, [score, navigate]);

  const severity = getSeverityInfo(score || 0);
  
  const getRecommendations = () => {
    if (score <= 4) return [
      'Continuez votre routine actuelle',
      'Auto-observation quotidienne',
      'Exercices de gratitude'
    ];
    if (score <= 9) return [
      'Psychoéducation recommandée',
      'Exercices de relaxation',
      'Surveillance régulière'
    ];
    if (score <= 14) return [
      'Psychothérapie (TCC) recommandée',
      'Consultation médicale',
      'Programme structuré de 8 semaines'
    ];
    if (score <= 19) return [
      'Psychothérapie nécessaire',
      'Évaluation médicamenteuse possible',
      'Suivi rapproché'
    ];
    return [
      'Consultation urgente recommandée',
      'Traitement intensif nécessaire',
      'Support psychologique immédiat'
    ];
  };

  const getTimeline = () => {
    const timelines = {
      'Minimal': 'Auto-surveillance pendant 1 mois',
      'Léger': 'Réévaluation dans 2 semaines',
      'Modéré': 'Début du protocole immédiat',
      'Modérément sévère': 'Consultation sous 48h',
      'Sévère': 'Contact immédiat avec un professionnel'
    };
    return timelines[severity.label] || 'Plan personnalisé en cours';
  };

  const handleStartProtocol = () => {
    setLoading(true);
    toast.success('Génération de votre protocole personnalisé en cours...');
    
    // Simulation de génération
    setTimeout(() => {
      setProtocolGeneration('termine');
      setLoading(false);
      navigate('/dashboard');
    }, 2000);
  };

  const renderAnswerChart = () => {
    const questions = [
      'Intérêt/Plaisir',
      'Tristesse',
      'Sommeil',
      'Fatigue',
      'Appétit',
      'Échec',
      'Concentration',
      'Agitation',
      'Pensées'
    ];

    return (
      <div className="space-y-3">
        {questions.map((q, index) => (
          <div key={index} className="flex items-center">
            <div className="w-32 text-sm text-therapy-gray">{q}</div>
            <div className="flex-1 ml-4">
              <div className="flex items-center">
                {[0, 1, 2, 3].map((value) => (
                  <div
                    key={value}
                    className={`w-8 h-8 mx-1 rounded-full flex items-center justify-center text-xs font-medium ${
                      answers[index + 1] === value
                        ? 'bg-therapy-blue text-white'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {value}
                  </div>
                ))}
                <div className="ml-4 text-sm font-medium">
                  {answers[index + 1] || 0}/3
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (!score) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-16 h-16 text-therapy-gray mx-auto mb-4" />
          <h2 className="text-xl font-semibold">Aucun résultat disponible</h2>
          <button 
            onClick={() => navigate('/questionnaire')}
            className="btn-primary mt-4"
          >
            Retour au questionnaire
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-therapy-bg to-blue-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* En-tête */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <Brain className="w-8 h-8 text-therapy-blue" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-therapy-text">
            Résultats de votre évaluation
          </h1>
          <p className="text-therapy-gray mt-2">
            Basé sur vos réponses au questionnaire PHQ-9
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Colonne gauche - Score et sévérité */}
          <div className="lg:col-span-2 space-y-6">
            {/* Carte score principal */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-heading font-semibold">
                  📊 Votre score PHQ-9
                </h2>
                <span className={`badge ${severity.color} px-4 py-2`}>
                  {severity.label}
                </span>
              </div>
              
              <div className="text-center py-6">
                <div className="text-5xl font-bold text-therapy-blue mb-2">
                  {score}/27
                </div>
                <p className="text-therapy-gray">
                  Score total basé sur 9 questions
                </p>
              </div>
              
              {/* Barre de progression */}
              <div className="mt-6">
                <div className="flex justify-between text-sm text-therapy-gray mb-2">
                  <span>Minimal (0-4)</span>
                  <span>Sévère (20-27)</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4">
                  <div 
                    className="h-4 rounded-full bg-gradient-to-r from-green-400 via-yellow-400 to-red-500"
                    style={{ width: `${(score / 27) * 100}%` }}
                  ></div>
                </div>
                <div className="flex justify-between mt-2">
                  {[0, 9, 14, 19, 27].map((val, index) => (
                    <div key={index} className="text-xs text-therapy-gray">
                      {val}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Détail des réponses */}
            <div className="card">
              <h3 className="text-lg font-heading font-semibold mb-4">
                📝 Détail de vos réponses
              </h3>
              {renderAnswerChart()}
            </div>

            {/* Recommandations */}
            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-therapy-yellow" />
                <h3 className="text-lg font-heading font-semibold">
                  🎯 Recommandations
                </h3>
              </div>
              
              <div className="space-y-3">
                {getRecommendations().map((rec, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-therapy-green mt-0.5 flex-shrink-0" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-5 h-5 text-therapy-yellow" />
                  <span className="font-medium">Timeline recommandée:</span>
                </div>
                <p>{getTimeline()}</p>
              </div>
            </div>
          </div>

          {/* Colonne droite - Actions */}
          <div className="space-y-6">
            {/* Message personnalisé */}
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-5 h-5 text-therapy-blue" />
                <h3 className="font-semibold">Message personnalisé</h3>
              </div>
              <p className="text-therapy-gray">
                {severity.message}
              </p>
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Rappel:</strong> Ce questionnaire est un outil de dépistage.
                  Seul un professionnel de santé peut poser un diagnostic.
                </p>
              </div>
            </div>

            {/* Actions suivantes */}
            <div className="card">
              <h3 className="font-semibold mb-4">Prochaines étapes</h3>
              
              <div className="space-y-3">
                <button
                  onClick={handleStartProtocol}
                  disabled={loading}
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Génération en cours...
                    </>
                  ) : (
                    <>
                      <Brain className="w-5 h-5" />
                      Générer mon protocole IA
                    </>
                  )}
                </button>
                
                <button className="w-full btn-outline">
                  📅 Planifier un suivi
                </button>
                
                <button className="w-full border border-therapy-blue text-therapy-blue px-4 py-3 rounded-lg hover:bg-blue-50">
                  💬 Contacter mon médecin
                </button>
                
                <button 
                  onClick={() => navigate('/dashboard')}
                  className="w-full border border-gray-300 text-therapy-gray px-4 py-3 rounded-lg hover:bg-gray-50"
                >
                  Retour au tableau de bord
                </button>
              </div>
              
              {protocolGeneration === 'termine' && (
                <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle className="w-5 h-5" />
                    <span>Protocole généré avec succès !</span>
                  </div>
                </div>
              )}
            </div>

            {/* Statistiques */}
            <div className="card">
              <h3 className="font-semibold mb-4">📈 Statistiques</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-therapy-gray">Score moyen (population)</span>
                  <span className="font-medium">6-8</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-therapy-gray">Votre tendance</span>
                  <div className="flex items-center gap-1">
                    {score > 8 ? (
                      <>
                        <TrendingUp className="w-4 h-4 text-red-500" />
                        <span className="text-red-600">Au-dessus de la moyenne</span>
                      </>
                    ) : (
                      <>
                        <TrendingDown className="w-4 h-4 text-green-500" />
                        <span className="text-green-600">Dans la moyenne</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-therapy-gray">Prochain questionnaire</span>
                  <span className="font-medium">Dans 2 semaines</span>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-therapy-gray">
                  ⏱️ Dernière mise à jour: {new Date().toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer avec ressources */}
        <div className="mt-8 text-center text-sm text-therapy-gray">
          <p>
            💡 <strong>Ressources utiles:</strong> 
            {' '}
            <a href="#" className="text-therapy-blue hover:underline">Guide d'auto-aide</a>
            {' • '}
            <a href="#" className="text-therapy-blue hover:underline">Exercices de relaxation</a>
            {' • '}
            <a href="#" className="text-therapy-blue hover:underline">Annuaire des professionnels</a>
          </p>
          <p className="mt-2">
            Ce questionnaire suit le PHQ-9 validé par la Haute Autorité de Santé (HAS)
          </p>
        </div>
      </div>
    </div>
  );
};

export default QuestionnaireResults;