// pages/patient/QuestionnairePage.jsx - VERSION AVEC PCL-5
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, AlertCircle, CheckCircle, Clock, Info, ArrowLeft, Activity, Heart, Shield } from 'lucide-react';
import { toast } from 'react-hot-toast';

// Options d'échelle pour PHQ-9 et GAD-7
const SCALE_OPTIONS_PHQ_GAD = [
  { value: 0, label: "Pas du tout", description: "Jamais" },
  { value: 1, label: "Plusieurs jours", description: "1-6 jours" },
  { value: 2, label: "Plus de la moitié", description: "7-11 jours" },
  { value: 3, label: "Presque tous", description: "12-14 jours" }
];

// Options d'échelle pour PCL-5
const SCALE_OPTIONS_PCL5 = [
  { value: 0, label: "Pas du tout", description: "0 - Pas du tout" },
  { value: 1, label: "Un peu", description: "1 - Un peu" },
  { value: 2, label: "Moyennement", description: "2 - Moyennement" },
  { value: 3, label: "Souvent", description: "3 - Souvent" },
  { value: 4, label: "Extrêmement", description: "4 - Extrêmement" }
];

const QuestionnairePage = () => {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [questionnaireData, setQuestionnaireData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionnaireType, setQuestionnaireType] = useState('');
  const [patientSymptoms, setPatientSymptoms] = useState([]);

  // Charger le questionnaire personnalisé depuis l'API
  useEffect(() => {
    loadPersonalizedQuestionnaire();
  }, []);

  const loadPersonalizedQuestionnaire = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('therapy_token');
      
      if (!token) {
        navigate('/login');
        return;
      }

      console.log('🔄 Chargement questionnaire personnalisé...');
      
      // 1. Récupérer les données du patient pour voir les symptômes
      const patientRes = await fetch('http://localhost:8000/patients/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (patientRes.ok) {
        const patientData = await patientRes.json();
        const symptoms = patientData.symptoms || [];
        console.log('📋 Symptômes patient:', symptoms);
        setPatientSymptoms(symptoms);
      }
      
      // 2. Récupérer le questionnaire personnalisé
      const response = await fetch('http://localhost:8000/questionnaire/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Questionnaire API:', data);
        
        setQuestionnaireData(data);
        
        // Déterminer le type de questionnaire
        const type = data.type || data.questionnaire_type || 'PHQ-9';
        setQuestionnaireType(type);
        
        // Formater les questions
        if (data.questions && Array.isArray(data.questions)) {
          const formattedQuestions = data.questions.map((q, index) => ({
            id: q.id || index + 1,
            text: q.text || `Question ${index + 1}`,
            description: q.description || '',
            warning: q.warning || false,
            required: q.required !== false
          }));
          
          setQuestions(formattedQuestions);
          console.log(`📋 ${formattedQuestions.length} questions chargées (Type: ${type})`);
        } else {
          // Fallback si pas de questions dans la réponse
          console.warn('⚠️ Pas de questions dans la réponse API, utilisation du fallback');
          loadFallbackQuestionnaire(type);
        }
        
        // Debug : Voir pourquoi le type a été choisi
        console.log(`🎯 Type sélectionné: ${type}`);
        console.log(`📊 Raison: ${data.detection_info?.reason || 'Non spécifié'}`);
        console.log(`🎯 Recommandé pour: ${data.detection_info?.recommended_for || 'Non spécifié'}`);
        
      } else {
        console.error('❌ Erreur API questionnaire:', response.status);
        loadFallbackQuestionnaire();
      }
    } catch (error) {
      console.error('❌ Erreur chargement questionnaire:', error);
      loadFallbackQuestionnaire();
    } finally {
      setLoading(false);
    }
  };

  const loadFallbackQuestionnaire = (type = 'PHQ-9') => {
    console.log(`🔄 Fallback: Chargement questionnaire ${type} statique`);
    
    setQuestionnaireType(type);
    
    if (type === 'PCL-5') {
      const pcl5Questions = [
        { id: 1, text: "Des souvenirs répétés, pénibles et involontaires de l'expérience stressante" },
        { id: 2, text: "Des rêves répétés et pénibles de l'expérience stressante" },
        { id: 3, text: "Se sentir soudainement comme si l'expérience stressante recommençait (comme si vous la vivez de nouveau)" },
        { id: 4, text: "Être bouleversé lorsque quelque chose vous rappelle l'expérience stressante" },
        { id: 5, text: "Réagir physiquement lorsque quelque chose vous rappelle l'expérience stressante (p. ex. avoir le cœur qui bat très fort, du mal à respirer, ou avoir des sueurs)" },
        { id: 6, text: "Éviter souvenirs, pensées, ou sentiments en lien avec l'expérience stressante" },
        { id: 7, text: "Éviter les personnes et les choses qui vous rappellent l'expérience stressante (p. ex. des gens, des lieux, des conversations, des activités, des objets, ou des situations)" },
        { id: 8, text: "Avoir du mal à vous rappeler d'éléments importants de l'expérience stressante" },
        { id: 9, text: "Avoir des croyances négatives sur vous-même, les autres ou sur le monde (p. ex avoir des pensées telles que je suis mauvais, il y a quelque chose qui cloche sérieusement chez moi, nul n'est digne de confiance, le monde est un endroit complètement dangereux)" },
        { id: 10, text: "Vous blâmer ou blâmer les autres pour la survenue de l'expérience stressante ou ce qui est arrivé par la suite" },
        { id: 11, text: "Avoir des sentiments négatifs intenses tels que peur, horreur, colère, culpabilité, ou honte" },
        { id: 12, text: "Perdre de l'intérêt pour les activités que vous aimiez auparavant" },
        { id: 13, text: "Vous sentir distant ou coupé des autres" },
        { id: 14, text: "Avoir du mal à éprouver des sentiments positifs (p. ex. être incapable de ressentir la joie ou de l'amour envers vos proches)" },
        { id: 15, text: "Être irritable, avoir des bouffées de colère, ou agir agressivement" },
        { id: 16, text: "Prendre des risques inconsidérés ou encore avoir des conduites qui pourraient vous mettre en danger", warning: true },
        { id: 17, text: "Être 'super-alerte', vigilant, ou sur vos gardes" },
        { id: 18, text: "Sursauter facilement" },
        { id: 19, text: "Avoir du mal à vous concentrer" },
        { id: 20, text: "Avoir du mal à trouver ou garder le sommeil" }
      ];
      setQuestions(pcl5Questions);
    } else if (type === 'GAD-7') {
      const gad7Questions = [
        { id: 1, text: "Se sentir nerveux, anxieux ou à bout" },
        { id: 2, text: "Ne pas pouvoir arrêter ou contrôler l'inquiétude" },
        { id: 3, text: "S'inquiéter trop de différentes choses" },
        { id: 4, text: "Avoir du mal à se détendre" },
        { id: 5, text: "Être si agité qu'il est difficile de rester assis" },
        { id: 6, text: "Devenir facilement irritable ou agacé" },
        { id: 7, text: "Avoir peur que quelque chose de terrible n'arrive" }
      ];
      setQuestions(gad7Questions);
    } else {
      const phq9Questions = [
        { id: 1, text: "Peu d'intérêt ou de plaisir à faire les choses" },
        { id: 2, text: "Se sentir triste, déprimé ou sans espoir" },
        { id: 3, text: "Difficultés à dormir ou trop dormir" },
        { id: 4, text: "Se sentir fatigué ou avoir peu d'énergie" },
        { id: 5, text: "Perte d'appétit ou excès alimentaire" },
        { id: 6, text: "Sentiment d'échec ou déception envers soi-même" },
        { id: 7, text: "Difficultés de concentration" },
        { id: 8, text: "Lenteur ou agitation excessive" },
        { id: 9, text: "Pensées de mort ou de suicide", warning: true }
      ];
      setQuestions(phq9Questions);
    }
  };

  const handleAnswer = (questionId, value) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);
    
    const question = questions.find(q => q.id === questionId);
    if (question?.warning && value >= (questionnaireType === 'PCL-5' ? 2 : 1)) {
      setShowWarning(true);
    }
  };

  const calculateScore = () => {
    return Object.values(answers).reduce((sum, value) => sum + (value || 0), 0);
  };

  const getMaxScore = () => {
    if (questionnaireType === 'PCL-5') return 80;
    if (questionnaireType === 'GAD-7') return 21;
    return 27; // PHQ-9
  };

  const getSeverity = (score) => {
    if (questionnaireType === 'PCL-5') {
      if (score <= 23) return { 
        label: 'Minimal', 
        color: 'text-green-600', 
        badge: 'bg-green-100 text-green-800',
        message: 'Symptômes minimes ou absents de TSPT'
      };
      if (score <= 39) return { 
        label: 'Modéré', 
        color: 'text-yellow-600', 
        badge: 'bg-yellow-100 text-yellow-800',
        message: 'Symptômes modérés de TSPT'
      };
      if (score <= 59) return { 
        label: 'Sévère', 
        color: 'text-orange-600', 
        badge: 'bg-orange-100 text-orange-800',
        message: 'Symptômes sévères de TSPT'
      };
      return { 
        label: 'Très sévère', 
        color: 'text-red-600', 
        badge: 'bg-red-100 text-red-800',
        message: 'Symptômes très sévères de TSPT - Consultez un professionnel'
      };
    } else if (questionnaireType === 'PHQ-9') {
      if (score <= 4) return { label: 'Minimal', color: 'text-green-600', badge: 'bg-green-100 text-green-800', message: 'Symptômes minimes' };
      if (score <= 9) return { label: 'Léger', color: 'text-blue-600', badge: 'bg-blue-100 text-blue-800', message: 'Symptômes légers' };
      if (score <= 14) return { label: 'Modéré', color: 'text-yellow-600', badge: 'bg-yellow-100 text-yellow-800', message: 'Symptômes modérés' };
      if (score <= 19) return { label: 'Modérément sévère', color: 'text-orange-600', badge: 'bg-orange-100 text-orange-800', message: 'Symptômes modérément sévères' };
      return { label: 'Sévère', color: 'text-red-600', badge: 'bg-red-100 text-red-800', message: 'Symptômes sévères' };
    } else if (questionnaireType === 'GAD-7') {
      if (score <= 4) return { label: 'Minimal', color: 'text-green-600', badge: 'bg-green-100 text-green-800', message: 'Anxiété minime' };
      if (score <= 9) return { label: 'Léger', color: 'text-blue-600', badge: 'bg-blue-100 text-blue-800', message: 'Anxiété légère' };
      if (score <= 14) return { label: 'Modéré', color: 'text-yellow-600', badge: 'bg-yellow-100 text-yellow-800', message: 'Anxiété modérée' };
      return { label: 'Sévère', color: 'text-red-600', badge: 'bg-red-100 text-red-800', message: 'Anxiété sévère' };
    }
    return { label: 'Non évalué', color: 'text-gray-600', badge: 'bg-gray-100 text-gray-800', message: 'Non évalué' };
  };

  const getScaleOptions = () => {
    if (questionnaireType === 'PCL-5') {
      return SCALE_OPTIONS_PCL5;
    }
    return SCALE_OPTIONS_PHQ_GAD;
  };

  const handleSubmit = async () => {
    const score = calculateScore();
    const answeredCount = Object.keys(answers).length;
    
    if (answeredCount < questions.length) {
      toast.error(`Veuillez répondre à toutes les questions (${answeredCount}/${questions.length})`);
      return;
    }

    setSubmitting(true);
    
    try {
      const token = localStorage.getItem('therapy_token');
      const userData = JSON.parse(localStorage.getItem('therapy_user') || '{}');
      const patientId = userData.id || userData._id;
      
      if (!patientId || !token) {
        throw new Error('Données utilisateur manquantes');
      }

      // Format correct : Liste de réponses seulement
      const submitData = questions.map(q => ({
        id: q.id,
        text: q.text,
        answer: answers[q.id] || 0
      }));

      console.log('🎯 Soumission questionnaire:', {
        type: questionnaireType,
        score: score,
        maxScore: getMaxScore(),
        questions: submitData.length,
        data_format: 'LIST_OF_ANSWERS'
      });

      // Envoyer au backend
      const response = await fetch('http://localhost:8000/questionnaire/submit', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(submitData)
      });

      console.log('📡 Status réponse:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Réponse backend:', result);
        
        // Sauvegarder le score
        localStorage.setItem('patient_last_score', score.toString());
        localStorage.setItem('last_questionnaire_score', score.toString());
        localStorage.setItem('last_questionnaire_type', questionnaireType);
        localStorage.setItem('last_questionnaire_date', new Date().toISOString());
        
        // Mettre à jour le profil
        userData.last_score = score;
        userData.last_questionnaire_type = questionnaireType;
        localStorage.setItem('therapy_user', JSON.stringify(userData));
        
        toast.success(`✅ Questionnaire ${questionnaireType} soumis ! Score: ${score}/${getMaxScore()}`);
        
        // Rediriger vers le dashboard
        setTimeout(() => {
          navigate('/patient/dashboard', { 
            state: { 
              questionnaire_submitted: true,
              score: score,
              type: questionnaireType,
              severity: getSeverity(score).label
            }
          });
        }, 1500);
        
      } else {
        const errorText = await response.text();
        console.error('❌ Erreur backend:', errorText);
        toast.error('Erreur lors de la soumission');
      }
      
    } catch (error) {
      console.error('❌ Exception:', error);
      toast.error('Erreur de connexion');
    } finally {
      setSubmitting(false);
    }
  };

  const progress = questions.length > 0 
    ? (Object.keys(answers).length / questions.length) * 100 
    : 0;

  const currentScore = calculateScore();
  const severity = getSeverity(currentScore);
  const maxScore = getMaxScore();
  const scaleOptions = getScaleOptions();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Analyse de vos symptômes...</p>
          <p className="text-sm text-gray-500">Chargement du questionnaire personnalisé</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/patient/dashboard')}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 px-3 py-2 rounded-lg hover:bg-blue-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au tableau de bord
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-3">
                {questionnaireType === 'PCL-5' ? (
                  <Shield className="w-6 h-6 text-purple-600" />
                ) : questionnaireType === 'GAD-7' ? (
                  <Activity className="w-6 h-6 text-orange-600" />
                ) : (
                  <Heart className="w-6 h-6 text-blue-600" />
                )}
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Questionnaire {questionnaireType}
                    <span className="ml-2 text-sm font-normal text-gray-600">
                      - {questionnaireType === 'PHQ-9' ? 'Dépression' : 
                         questionnaireType === 'GAD-7' ? 'Anxiété' : 'TSPT'}
                    </span>
                  </h1>
                  <p className="text-gray-600">
                    Personnalisé selon vos symptômes
                    {patientSymptoms.length > 0 && (
                      <span className="ml-2 text-sm text-blue-600">
                        ({patientSymptoms.length} symptôme{patientSymptoms.length > 1 ? 's' : ''} détecté{patientSymptoms.length > 1 ? 's' : ''})
                      </span>
                    )}
                  </p>
                </div>
              </div>
              
              {/* Affichage des symptômes détectés */}
              {patientSymptoms.length > 0 && (
                <div className="mt-2">
                  <div className="flex flex-wrap gap-2">
                    {patientSymptoms.slice(0, 5).map((symptom, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                        {symptom}
                      </span>
                    ))}
                    {patientSymptoms.length > 5 && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                        +{patientSymptoms.length - 5} autre{patientSymptoms.length - 5 > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Colonne principale (questions) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bandeau d'information sur le type */}
            <div className={`rounded-xl p-4 border ${
              questionnaireType === 'PCL-5' 
                ? 'bg-purple-50 border-purple-200' 
                : questionnaireType === 'GAD-7'
                ? 'bg-orange-50 border-orange-200'
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-center gap-3">
                {questionnaireType === 'PCL-5' ? (
                  <>
                    <Shield className="w-5 h-5 text-purple-600" />
                    <div>
                      <h3 className="font-bold text-purple-800">Questionnaire PCL-5 (TSPT)</h3>
                      <p className="text-purple-700 text-sm">
                        Évaluation des symptômes de stress post-traumatique
                        {questionnaireData?.detection_info?.reason && ` - ${questionnaireData.detection_info.reason}`}
                      </p>
                    </div>
                  </>
                ) : questionnaireType === 'GAD-7' ? (
                  <>
                    <Activity className="w-5 h-5 text-orange-600" />
                    <div>
                      <h3 className="font-bold text-orange-800">Questionnaire GAD-7</h3>
                      <p className="text-orange-700 text-sm">
                        Évaluation de l'anxiété générale - Basé sur vos symptômes d'anxiété
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <Heart className="w-5 h-5 text-blue-600" />
                    <div>
                      <h3 className="font-bold text-blue-800">Questionnaire PHQ-9</h3>
                      <p className="text-blue-700 text-sm">
                        Évaluation des symptômes dépressifs - Basé sur vos symptômes de dépression
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Score et progression */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Votre score actuel</h2>
                  <div className="flex items-center gap-4 mt-2">
                    <div className={`text-3xl font-bold ${severity.color}`}>
                      {currentScore}/{maxScore}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${severity.badge}`}>
                      {severity.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {severity.message}
                    {questionnaireType === 'PCL-5' && currentScore >= 33 && (
                      <span className="text-red-600 font-medium ml-2">
                        (Seuil clinique atteint)
                      </span>
                    )}
                  </p>
                </div>
                
                <div className="flex flex-col items-end">
                  <div className="text-sm text-gray-600">Progression</div>
                  <div className="flex items-center gap-2">
                    <div className="w-48 bg-gray-200 rounded-full h-3">
                      <div 
                        className={`h-3 rounded-full transition-all duration-300 ${
                          questionnaireType === 'PCL-5' 
                            ? currentScore >= 60 ? 'bg-red-500' :
                              currentScore >= 40 ? 'bg-orange-500' :
                              currentScore >= 24 ? 'bg-yellow-500' :
                              'bg-green-500'
                            : currentScore >= (maxScore * 0.75) ? 'bg-red-500' :
                              currentScore >= (maxScore * 0.5) ? 'bg-yellow-500' :
                              currentScore >= (maxScore * 0.25) ? 'bg-blue-500' :
                              'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(100, (currentScore / maxScore) * 100)}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{Math.round(progress)}%</span>
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {Object.keys(answers).length}/{questions.length} questions
                  </div>
                </div>
              </div>
              
              {/* Barre de progression générale */}
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Questions répondues</span>
                  <span className="font-medium">{Object.keys(answers).length}/{questions.length}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-300 ${
                      questionnaireType === 'PCL-5' ? 'bg-purple-600' :
                      questionnaireType === 'GAD-7' ? 'bg-orange-600' : 'bg-blue-600'
                    }`}
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Avertissement important */}
            {showWarning && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg animate-fade-in">
                <div className="flex items-center">
                  <AlertCircle className="w-6 h-6 text-red-500 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="text-lg font-semibold text-red-800">
                      ❗ Avertissement important
                    </h3>
                    <p className="text-red-700 mt-1">
                      {questionnaireType === 'PCL-5' ? (
                        <>
                          Si vous avez des pensées suicidaires ou des comportements à risque, contactez immédiatement :<br/>
                          <strong className="text-lg">📞 3114</strong> (Numéro national de prévention du suicide)
                        </>
                      ) : (
                        <>
                          Si vous avez des pensées de vous faire du mal, contactez immédiatement :<br/>
                          <strong className="text-lg">📞 3114</strong> (Numéro national de prévention du suicide)
                        </>
                      )}
                    </p>
                    <p className="text-sm text-red-600 mt-2">
                      Votre sécurité est notre priorité. Ces symptômes sont pris très au sérieux.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Instructions */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Info className="w-5 h-5 text-gray-600" />
                <h3 className="font-medium text-gray-900">Instructions</h3>
              </div>
              <p className="text-gray-800 text-sm">
                {questionnaireType === 'PCL-5' ? (
                  <>
                    Pour chaque question, indiquez <strong>dans quelle mesure</strong> ce problème vous a affecté
                    au cours de la <strong>dernière semaine</strong>.
                  </>
                ) : (
                  <>
                    Pour chaque question, indiquez <strong>combien de jours</strong> vous avez été dérangé(e) par ce problème 
                    au cours des <strong>2 dernières semaines</strong>.
                  </>
                )}
              </p>
              
              <div className={`grid gap-2 mt-4 ${
                questionnaireType === 'PCL-5' 
                  ? 'grid-cols-2 md:grid-cols-5'
                  : 'grid-cols-2 md:grid-cols-4'
              }`}>
                {scaleOptions.map(option => (
                  <div key={option.value} className="bg-white p-2 rounded border text-center">
                    <div className="font-medium text-gray-900">{option.label}</div>
                    <div className="text-xs text-gray-600">
                      {option.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Questions */}
            <div className="space-y-4">
              {questions.map((question) => (
                <div 
                  key={question.id}
                  className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 transition-all duration-200 hover:shadow-md ${
                    question.warning ? 'border-l-4 border-red-400' : ''
                  }`}
                >
                  <div className="flex items-start gap-4 mb-6">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg ${
                      question.warning 
                        ? 'bg-red-100 text-red-800 border border-red-200' 
                        : questionnaireType === 'PCL-5'
                        ? 'bg-purple-100 text-purple-800 border border-purple-200'
                        : questionnaireType === 'GAD-7'
                        ? 'bg-orange-100 text-orange-800 border border-orange-200'
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}>
                      {question.id}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-medium text-gray-900 leading-tight">
                        {question.text}
                      </h3>
                      {question.warning && (
                        <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-4 h-4" />
                          {question.description || "Consultez un professionnel si présent"}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Options de réponse */}
                  <div className={`grid gap-3 ${
                    questionnaireType === 'PCL-5' 
                      ? 'grid-cols-2 md:grid-cols-5'
                      : 'grid-cols-2 md:grid-cols-4'
                  }`}>
                    {scaleOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => handleAnswer(question.id, option.value)}
                        className={`p-3 rounded-xl border-2 transition-all duration-200 ${
                          answers[question.id] === option.value
                            ? question.warning
                              ? 'border-red-500 bg-red-50 ring-2 ring-red-100'
                              : questionnaireType === 'PCL-5'
                              ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-100'
                              : questionnaireType === 'GAD-7'
                              ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-100'
                              : 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="text-center">
                          <div className={`text-xl font-bold mb-1 ${
                            answers[question.id] === option.value 
                              ? (question.warning ? 'text-red-600' :
                                 questionnaireType === 'PCL-5' ? 'text-purple-600' :
                                 questionnaireType === 'GAD-7' ? 'text-orange-600' : 'text-blue-600')
                              : 'text-gray-700'
                          }`}>
                            {option.value}
                          </div>
                          <div className="font-medium text-gray-900 text-sm">
                            {option.label}
                          </div>
                          {option.description && (
                            <div className="text-xs text-gray-600 mt-1">
                              {option.description}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Réponse sélectionnée */}
                  {answers[question.id] !== undefined && (
                    <div className="mt-4 flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="text-green-700 font-medium">
                          Réponse enregistrée: {scaleOptions.find(o => o.value === answers[question.id])?.label}
                          <span className="ml-2 text-gray-600">({answers[question.id]} points)</span>
                        </span>
                      </div>
                      <button
                        onClick={() => handleAnswer(question.id, undefined)}
                        className="text-sm text-red-600 hover:text-red-800 hover:underline"
                      >
                        Changer
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Colonne latérale (résumé) */}
          <div className="space-y-6">
            {/* Résumé */}
            <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Brain className="w-5 h-5 text-blue-600" />
                Résumé du questionnaire
              </h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                    <div className="text-sm text-blue-700 mb-1">Score actuel</div>
                    <div className={`text-2xl font-bold ${severity.color}`}>
                      {currentScore}/{maxScore}
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <div className="text-sm text-gray-700 mb-1">Sévérité</div>
                    <div className={`text-lg font-bold ${severity.color}`}>
                      {severity.label}
                    </div>
                  </div>
                </div>
                
                {questionnaireType === 'PCL-5' && (
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                    <div className="text-sm text-purple-700 mb-1">Interprétation clinique</div>
                    <div className="text-sm">
                      {currentScore >= 33 ? (
                        <span className="text-red-600 font-medium">
                          ⚠️ Score ≥ 33: Diagnostic probable de TSPT
                        </span>
                      ) : (
                        <span className="text-green-600">
                          Score &lt; 33: Sous le seuil diagnostique
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-600">Questions répondues</span>
                    <span className="font-medium">{Object.keys(answers).length}/{questions.length}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        questionnaireType === 'PCL-5' ? 'bg-purple-600' :
                        questionnaireType === 'GAD-7' ? 'bg-orange-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>Durée estimée: {questionnaireType === 'PCL-5' ? '8-10' : '3-5'} minutes</span>
                </div>
                
                <div className="text-sm text-gray-600">
                  <p>🔒 Vos réponses sont <strong>confidentielles</strong> et accessibles uniquement à votre médecin.</p>
                </div>
              </div>
            </div>

            {/* Bouton de soumission */}
            <div className="sticky top-6 bg-white rounded-xl shadow-lg p-6 border border-gray-200">
              <button
                onClick={handleSubmit}
                disabled={submitting || Object.keys(answers).length < questions.length}
                className={`w-full py-4 rounded-xl font-medium text-white transition-all ${
                  submitting 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : Object.keys(answers).length < questions.length
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : questionnaireType === 'PCL-5'
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 shadow-lg hover:shadow-xl'
                        : questionnaireType === 'GAD-7'
                        ? 'bg-gradient-to-r from-orange-600 to-amber-700 hover:from-orange-700 hover:to-amber-800 shadow-lg hover:shadow-xl'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 shadow-lg hover:shadow-xl'
                }`}
              >
                {submitting ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Soumission en cours...
                  </div>
                ) : Object.keys(answers).length < questions.length ? (
                  <div className="text-center">
                    <div className="font-medium">
                      Répondez à {questions.length - Object.keys(answers).length} question(s)
                    </div>
                    <div className="text-sm mt-1">
                      pour soumettre le questionnaire
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-medium text-lg">
                        Soumettre le questionnaire {questionnaireType}
                      </span>
                    </div>
                    <div className="text-sm opacity-90">
                      Score: {currentScore}/{maxScore} • {severity.label}
                    </div>
                  </div>
                )}
              </button>
              
              {Object.keys(answers).length < questions.length && (
                <div className="mt-3 text-center">
                  <div className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded-lg border border-yellow-200">
                    <p className="font-medium">⚠️ Questionnaire incomplet</p>
                    <p className="text-xs mt-1">
                      {questions.length - Object.keys(answers).length} question(s) sans réponse
                    </p>
                  </div>
                </div>
              )}
              
              <div className="mt-4 text-center text-xs text-gray-500">
                <p>En soumettant, vous acceptez la génération d'un protocole personnalisé</p>
              </div>
            </div>

            {/* Informations techniques */}
            <div className="bg-gray-900 text-gray-100 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4" />
                <span className="font-medium">Informations techniques</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Type:</span>
                  <span className={
                    questionnaireType === 'PCL-5' ? 'text-purple-300' :
                    questionnaireType === 'GAD-7' ? 'text-orange-300' : 'text-blue-300'
                  }>
                    {questionnaireType}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Questions:</span>
                  <span>{questions.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Score max:</span>
                  <span>{maxScore}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Symptômes:</span>
                  <span className="text-green-300">{patientSymptoms.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Format:</span>
                  <span className="text-blue-300">Tableau JSON</span>
                </div>
              </div>
              {questionnaireData?.detection_info && (
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <div className="text-xs text-gray-400">Détection:</div>
                  <div className="text-xs text-green-300">
                    {questionnaireData.detection_info.reason}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuestionnairePage;