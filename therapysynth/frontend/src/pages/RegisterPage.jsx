import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, ArrowRight, User, Mail, Lock, Calendar, AlertCircle, Brain, Heart, Activity, Shield } from 'lucide-react';
import { patientAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  // État du formulaire
  const [formData, setFormData] = useState({
    // Étape 1: Informations personnelles
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    
    // Étape 2: Profil médical
    age: '',
    symptoms: [],
    doctor_id: '6958f97af6f607188ebc619f' // ID d'un médecin par défaut (Dr. Salima EL wardi)
  });

  // Symptômes disponibles organisés par catégorie
  const availableSymptoms = {
    'dépression': [
      "Tristesse persistante",
      "Perte d'intérêt ou de plaisir",
      "Se sentir vide ou désespéré",
      "Difficultés de concentration",
      "Sentiment d'inutilité ou de culpabilité excessive",
      "Pensées de mort ou de suicide",
      "Fatigue ou manque d'énergie constant",
      "Changements d'appétit (perte ou gain)",
      "Agitation ou ralentissement psychomoteur",
      "Problèmes de sommeil (insomnie ou hypersomnie)",
      "Auto-dévalorisation"
    ],
    'anxiété': [
      "Sentiment d'anxiété ou d'inquiétude excessive",
      "Difficulté à contrôler les inquiétudes",
      "Stress chronique",
      "Attaques de panique",
      "Phobies spécifiques",
      "Troubles obsessionnels compulsifs (TOC)",
      "Nervosité ou agitation",
      "Tension musculaire",
      "Difficultés à se détendre",
      "Sensation d'être à bout",
      "Peurs irrationnelles",
      "Symptômes physiques d'anxiété (palpitations, transpiration)"
    ],
    'traumatisme': [
      "Souvenirs intrusifs d'événements traumatiques",
      "Cauchemars récurrents",
      "Flashbacks ou sentiment de revivre le traumatisme",
      "Évitement des situations rappelant le traumatisme",
      "Hypervigilance (être constamment sur ses gardes)",
      "Sursauts facilement",
      "Difficultés à dormir suite à un événement stressant",
      "Irritabilité ou crises de colère",
      "Détachement émotionnel",
      "Sentiment d'être en danger constant",
      "Difficultés à se souvenir du traumatisme",
      "Culpabilité ou honte liée au traumatisme",
      "Conduites à risque ou autodestructrices",
      "Difficulté à ressentir des émotions positives"
    ],
    'sociaux': [
      "Isolement social",
      "Difficultés relationnelles",
      "Manque de confiance en soi",
      "Peur du jugement des autres",
      "Évitement des interactions sociales",
      "Sentiment de solitude",
      "Difficulté à exprimer ses émotions",
      "Problèmes de communication"
    ],
    'sommeil': [
      "Insomnie (difficulté à s'endormir)",
      "Réveils nocturnes fréquents",
      "Réveil trop tôt le matin",
      "Hypersomnie (trop dormir)",
      "Somnolence diurne",
      "Cauchemars fréquents",
      "Sommeil non réparateur"
    ],
    'cognitifs': [
      "Difficultés de concentration",
      "Problèmes de mémoire",
      "Difficulté à prendre des décisions",
      "Ralentissement de la pensée",
      "Confusion mentale",
      "Pensées obsédantes"
    ],
    'physiques': [
      "Fatigue chronique",
      "Douleurs inexpliquées",
      "Maux de tête fréquents",
      "Problèmes digestifs",
      "Changements d'appétit",
      "Perte ou gain de poids",
      "Manque d'énergie"
    ]
  };
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSymptomToggle = (symptom) => {
    setFormData(prev => {
      const symptoms = [...prev.symptoms];
      if (symptoms.includes(symptom)) {
        return { ...prev, symptoms: symptoms.filter(s => s !== symptom) };
      } else {
        return { ...prev, symptoms: [...symptoms, symptom] };
      }
    });
  };

  const validateStep1 = () => {
    const { full_name, email, password, confirm_password } = formData;
    
    if (!full_name.trim()) {
      toast.error('Veuillez entrer votre nom complet');
      return false;
    }
    
    if (!email.trim() || !email.includes('@')) {
      toast.error('Veuillez entrer une adresse email valide');
      return false;
    }
    
    if (password.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caractères');
      return false;
    }
    
    if (password !== confirm_password) {
      toast.error('Les mots de passe ne correspondent pas');
      return false;
    }
    
    return true;
  };

  const validateStep2 = () => {
    if (!formData.age || parseInt(formData.age) < 18 || parseInt(formData.age) > 100) {
      toast.error('Veuillez entrer un âge valide (18-100 ans)');
      return false;
    }
    
    if (formData.symptoms.length === 0) {
      toast.error('Veuillez sélectionner au moins un symptôme');
      return false;
    }
    
    return true;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      handleSubmit();
    }
  };

  const handlePreviousStep = () => {
    setStep(step - 1);
  };

  // Fonction pour obtenir le questionnaire recommandé basé sur les symptômes
  const getRecommendedQuestionnaire = () => {
    const { symptoms } = formData;
    if (symptoms.length === 0) return null;

    let ptsdScore = 0;
    let anxietyScore = 0;
    let depressionScore = 0;

    // Mots-clés pour TSPT (PCL-5)
    const ptsdKeywords = ["traumat", "souvenir intrusif", "cauchemar", "flashback", "évitement", "hypervigilance", "revivre", "sursaut", "détachement"];
    
    // Mots-clés pour anxiété (GAD-7)
    const anxietyKeywords = ["anxiété", "inquiétude", "stress", "panique", "phobie", "nervosité", "tension", "agitation"];
    
    // Mots-clés pour dépression (PHQ-9)
    const depressionKeywords = ["tristesse", "désespoir", "perte d'intérêt", "suicide", "inutilité", "culpabilité", "fatigue", "concentration"];

    symptoms.forEach(symptom => {
      const symptomLower = symptom.toLowerCase();
      
      ptsdKeywords.forEach(keyword => {
        if (symptomLower.includes(keyword)) ptsdScore += 2;
      });
      
      anxietyKeywords.forEach(keyword => {
        if (symptomLower.includes(keyword)) anxietyScore += 2;
      });
      
      depressionKeywords.forEach(keyword => {
        if (symptomLower.includes(keyword)) depressionScore += 2;
      });
    });

    // Logique de recommandation
    if (ptsdScore >= 4) return { type: 'PCL-5', icon: Shield, color: 'purple', description: 'Évaluation des symptômes de stress post-traumatique' };
    if (anxietyScore > depressionScore) return { type: 'GAD-7', icon: Activity, color: 'orange', description: 'Évaluation des symptômes anxieux' };
    return { type: 'PHQ-9', icon: Heart, color: 'blue', description: 'Évaluation des symptômes dépressifs' };
  };

  const handleSubmit = async () => {
    if (loading) return;
    
    setLoading(true);
    
    try {
      // Convertir le tableau de symptômes en string
      const symptomsString = formData.symptoms.join(", ");
      
      // Préparer les données pour l'API
      const registrationData = {
        full_name: formData.full_name,
        email: formData.email,
        password: formData.password,
        age: parseInt(formData.age),
        symptoms: symptomsString,
        doctor_id: formData.doctor_id
      };
      
      console.log('Données envoyées:', registrationData);
      
      // Appeler l'API d'inscription
      const response = await patientAPI.register(registrationData);
      
      console.log('Réponse API:', response);
      
      toast.success('Compte créé avec succès ! Redirection...');
      
      // Rediriger vers le dashboard après un court délai
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
      
    } catch (error) {
      console.error('Erreur inscription:', error);
      
      let errorMessage = "Erreur lors de l'inscription";
      
      if (error.response?.data?.detail) {
        if (Array.isArray(error.response.data.detail)) {
          errorMessage = error.response.data.detail
            .map(err => `${err.loc?.join('.')}: ${err.msg}`)
            .join('\n');
        } else {
          errorMessage = error.response.data.detail;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Récupérer la recommandation
  const recommendedQuestionnaire = getRecommendedQuestionnaire();

  return (
    <div className="min-h-screen bg-gradient-to-br from-therapy-bg to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full">
        {/* En-tête */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-therapy-blue rounded-2xl mb-4">
            <UserPlus className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-therapy-text mb-2">
            Créer votre compte TherapySynth
          </h1>
          <p className="text-therapy-gray">
            Rejoignez notre plateforme de suivi thérapeutique intelligent
          </p>
        </div>

        {/* Indicateur d'étapes */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-therapy-blue text-white' : 'bg-gray-200 text-gray-500'}`}>
              <span className="font-semibold">1</span>
            </div>
            <div className={`w-24 h-1 ${step >= 2 ? 'bg-therapy-blue' : 'bg-gray-200'}`}></div>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-therapy-blue text-white' : 'bg-gray-200 text-gray-500'}`}>
              <span className="font-semibold">2</span>
            </div>
          </div>
        </div>

        <div className="text-center mb-6">
          <h2 className="text-xl font-heading font-semibold">
            {step === 1 ? 'Informations personnelles' : 'Profil médical'}
          </h2>
          <p className="text-therapy-gray text-sm mt-1">
            {step === 1 ? 'Remplissez vos informations de base' : 'Aidez-nous à personnaliser votre suivi'}
          </p>
        </div>

        {/* Formulaire */}
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8 border border-gray-100">
          {step === 1 ? (
            // ÉTAPE 1: Informations personnelles
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-therapy-text mb-2 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Nom complet
                </label>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder="Jean Dupont"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-therapy-text mb-2 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Adresse email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder="jean.dupont@exemple.com"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-therapy-text mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Mot de passe
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder="••••••••"
                  required
                  disabled={loading}
                />
                <p className="text-xs text-therapy-gray mt-2">Minimum 8 caractères</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-therapy-text mb-2">
                  Confirmer le mot de passe
                </label>
                <input
                  type="password"
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder="••••••••"
                  required
                  disabled={loading}
                />
              </div>
            </div>
          ) : (
            // ÉTAPE 2: Profil médical
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-therapy-text mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Âge
                </label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder="30"
                  min="18"
                  max="100"
                  required
                  disabled={loading}
                />
              </div>

              {/* Section symptômes avec catégories */}
              <div>
                <label className="block text-sm font-medium text-therapy-text mb-4">
                  <div className="flex items-center justify-between">
                    <span>Symptômes actuels (sélectionnez tous ceux qui s'appliquent)</span>
                    <span className="text-xs font-normal text-gray-500">
                      {formData.symptoms.length} sélectionné(s)
                    </span>
                  </div>
                </label>
                
                {/* Affichage des catégories de symptômes */}
                <div className="space-y-6">
                  {Object.entries(availableSymptoms).map(([category, symptoms]) => (
                    <div key={category} className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                        <h3 className="font-medium text-therapy-text capitalize">
                          {category === 'traumatisme' ? 'Symptômes de traumatisme/TSPT' : 
                           category === 'anxiété' ? 'Symptômes d\'anxiété' : 
                           category === 'dépression' ? 'Symptômes dépressifs' :
                           category === 'sociaux' ? 'Symptômes sociaux' :
                           category === 'sommeil' ? 'Problèmes de sommeil' :
                           category === 'cognitifs' ? 'Symptômes cognitifs' :
                           'Symptômes physiques'}
                        </h3>
                      </div>
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                        {symptoms.map((symptom, index) => (
                          <div key={`${category}-${index}`} className="flex items-center">
                            <input
                              type="checkbox"
                              id={`symptom-${category}-${index}`}
                              checked={formData.symptoms.includes(symptom)}
                              onChange={() => handleSymptomToggle(symptom)}
                              className="h-4 w-4 text-therapy-blue focus:ring-therapy-blue border-gray-300 rounded"
                              disabled={loading}
                            />
                            <label
                              htmlFor={`symptom-${category}-${index}`}
                              className="ml-3 text-sm text-therapy-text cursor-pointer flex-1"
                            >
                              {symptom}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recommandation de questionnaire */}
                {recommendedQuestionnaire && formData.symptoms.length > 0 && (
                  <div className={`mt-6 p-4 rounded-lg border border-${recommendedQuestionnaire.color}-200 bg-${recommendedQuestionnaire.color}-50`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg bg-${recommendedQuestionnaire.color}-100 flex items-center justify-center`}>
                        {recommendedQuestionnaire.icon === Shield ? (
                          <Shield className={`w-5 h-5 text-${recommendedQuestionnaire.color}-600`} />
                        ) : recommendedQuestionnaire.icon === Activity ? (
                          <Activity className={`w-5 h-5 text-${recommendedQuestionnaire.color}-600`} />
                        ) : (
                          <Heart className={`w-5 h-5 text-${recommendedQuestionnaire.color}-600`} />
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          Questionnaire recommandé : <span className={`font-bold text-${recommendedQuestionnaire.color}-600`}>{recommendedQuestionnaire.type}</span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          Basé sur vos symptômes, nous vous recommanderons le {recommendedQuestionnaire.type} : {recommendedQuestionnaire.description}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Informations sur la confidentialité */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-blue-800">
                      <strong>Confidentialité garantie :</strong> Ces informations aident notre système IA à générer des questionnaires et protocoles adaptés à votre situation. 
                      Toutes les données sont chiffrées, confidentielles et protégées conformément au RGPD.
                    </p>
                    <p className="text-xs text-blue-700 mt-2">
                      Basé sur vos symptômes, le système sélectionnera automatiquement le questionnaire le plus adapté (PHQ-9, GAD-7 ou PCL-5).
                    </p>
                  </div>
                </div>
              </div>

              {/* Résumé des symptômes sélectionnés */}
              {formData.symptoms.length > 0 && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Symptômes sélectionnés :</h4>
                  <div className="flex flex-wrap gap-2">
                    {formData.symptoms.map((symptom, index) => (
                      <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full border border-blue-200">
                        {symptom}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Boutons de navigation */}
          <div className="mt-8 flex gap-4">
            {step === 1 ? (
              <Link
                to="/login"
                className="btn-outline flex-1 text-center"
                disabled={loading}
              >
                Retour à la connexion
              </Link>
            ) : (
              <button
                onClick={handlePreviousStep}
                className="btn-outline flex-1"
                disabled={loading}
              >
                Retour
              </button>
            )}
            
            <button
              onClick={handleNextStep}
              disabled={loading}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {step === 2 ? 'Création du compte...' : 'Vérification...'}
                </>
              ) : (
                <>
                  {step === 2 ? 'Créer mon compte' : 'Continuer'}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>

          {/* Lien de connexion */}
          <div className="mt-6 pt-6 border-t border-gray-100 text-center">
            <p className="text-sm text-therapy-gray">
              Déjà un compte ?{' '}
              <Link to="/login" className="text-therapy-blue font-medium hover:underline">
                Connectez-vous ici
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;