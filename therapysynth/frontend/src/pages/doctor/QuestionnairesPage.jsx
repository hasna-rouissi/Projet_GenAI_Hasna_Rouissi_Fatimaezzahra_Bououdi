// pages/doctor/QuestionnairesPage.jsx - VERSION FINALE CORRIGÉE
import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Search, 
  Calendar, 
  User, 
  TrendingUp,
  Plus,
  Activity,
  Shield,
  Users,
  CheckCircle,
  X,
  AlertCircle,
  Heart,
  Clock,
  Mail,
  ArrowRight
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const QuestionnairesPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState(null);
  const [questionnaireSent, setQuestionnaireSent] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Données de questionnaires disponibles
  const availableQuestionnaires = [
    {
      id: 'PHQ-9',
      name: 'PHQ-9',
      title: 'Questionnaire PHQ-9',
      description: 'Évaluation des symptômes dépressifs',
      questions: 9,
      maxScore: 27,
      duration: '3-5 minutes',
      icon: 'Heart',
      color: 'blue',
      instructions: 'Sur les 2 dernières semaines, à quelle fréquence avez-vous été gêné par ces problèmes?',
      severityRanges: [
        { min: 0, max: 4, label: 'Minimal', color: 'text-green-600' },
        { min: 5, max: 9, label: 'Léger', color: 'text-blue-600' },
        { min: 10, max: 14, label: 'Modéré', color: 'text-yellow-600' },
        { min: 15, max: 19, label: 'Modérément sévère', color: 'text-orange-600' },
        { min: 20, max: 27, label: 'Sévère', color: 'text-red-600' }
      ]
    },
    {
      id: 'GAD-7',
      name: 'GAD-7',
      title: 'Questionnaire GAD-7',
      description: 'Évaluation des symptômes anxieux',
      questions: 7,
      maxScore: 21,
      duration: '2-3 minutes',
      icon: 'Activity',
      color: 'orange',
      instructions: 'Sur les 2 dernières semaines, à quelle fréquence avez-vous été gêné par ces problèmes?',
      severityRanges: [
        { min: 0, max: 4, label: 'Minimal', color: 'text-green-600' },
        { min: 5, max: 9, label: 'Léger', color: 'text-yellow-600' },
        { min: 10, max: 14, label: 'Modéré', color: 'text-orange-600' },
        { min: 15, max: 21, label: 'Sévère', color: 'text-red-600' }
      ]
    },
    {
      id: 'PCL-5',
      name: 'PCL-5',
      title: 'Questionnaire PCL-5',
      description: 'Évaluation du stress post-traumatique',
      questions: 20,
      maxScore: 80,
      duration: '8-10 minutes',
      icon: 'Shield',
      color: 'purple',
      instructions: 'Au cours du dernier mois, dans quelle mesure avez-vous été gêné par ces problèmes?',
      severityRanges: [
        { min: 0, max: 23, label: 'Minimal', color: 'text-green-600' },
        { min: 24, max: 39, label: 'Modéré', color: 'text-yellow-600' },
        { min: 40, max: 59, label: 'Sévère', color: 'text-orange-600' },
        { min: 60, max: 80, label: 'Très sévère', color: 'text-red-600' }
      ],
      clinicalCutoff: 33
    }
  ];

  // Fonction pour obtenir l'icône React en fonction du nom
  const getIconComponent = (iconName) => {
    switch(iconName) {
      case 'Heart': return Heart;
      case 'Activity': return Activity;
      case 'Shield': return Shield;
      case 'FileText': return FileText;
      default: return FileText;
    }
  };

  useEffect(() => {
    fetchPatients();
    // Charger les questionnaires déjà envoyés
    const sent = JSON.parse(localStorage.getItem('doctor_sent_questionnaires') || '[]');
    setQuestionnaireSent(sent);
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      
      // Simuler des données de patients (à remplacer par l'API réelle)
      const mockPatients = [
        {
          id: 1,
          full_name: 'Laila Errad',
          age: 25,
          email: 'laila@example.com',
          symptoms: 'anxiété, fatigue, insomnie',
          last_score: 11,
          last_questionnaire: 'PHQ-9',
          last_visit: '2026-01-01'
        },
        {
          id: 2,
          full_name: 'Test Patient',
          age: 30,
          email: 'test@example.com',
          symptoms: 'stress, anxiété',
          last_score: 8,
          last_questionnaire: 'GAD-7',
          last_visit: '2026-01-01'
        },
        {
          id: 3,
          full_name: 'Sophie Martin',
          age: 42,
          email: 'sophie@example.com',
          symptoms: 'traumatisme, cauchemars, évitement',
          last_score: null,
          last_questionnaire: null,
          last_visit: '2025-12-15'
        },
        {
          id: 4,
          full_name: 'Ahmed Benali',
          age: 35,
          email: 'ahmed@example.com',
          symptoms: 'tristesse persistante, perte d\'intérêt',
          last_score: 15,
          last_questionnaire: 'PHQ-9',
          last_visit: '2025-12-20'
        },
        {
          id: 5,
          full_name: 'Julie Dubois',
          age: 28,
          email: 'julie@example.com',
          symptoms: 'hypervigilance, flashbacks',
          last_score: null,
          last_questionnaire: null,
          last_visit: '2025-12-10'
        }
      ];
      setPatients(mockPatients);
      
    } catch (error) {
      console.error('Error fetching patients:', error);
      toast.error('Erreur lors du chargement des patients');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuestionnaire = (patient) => {
    setSelectedPatient(patient);
    setShowCreateModal(true);
  };

  const handleSendQuestionnaire = async () => {
    if (!selectedPatient || !selectedQuestionnaire) {
      toast.error('Veuillez sélectionner un patient et un questionnaire');
      return;
    }

    try {
      // Simuler l'envoi du questionnaire
      const newSent = {
        id: Date.now(),
        patient_id: selectedPatient.id,
        patient_name: selectedPatient.full_name,
        questionnaire_type: selectedQuestionnaire.id,
        questionnaire_name: selectedQuestionnaire.title,
        sent_at: new Date().toISOString(),
        status: 'sent',
        doctor_note: ''
      };

      const updatedSent = [...questionnaireSent, newSent];
      setQuestionnaireSent(updatedSent);
      localStorage.setItem('doctor_sent_questionnaires', JSON.stringify(updatedSent));

      toast.success(
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <span>Questionnaire {selectedQuestionnaire.name} envoyé à {selectedPatient.full_name}</span>
        </div>
      );

      // Reset modal
      setShowCreateModal(false);
      setSelectedPatient(null);
      setSelectedQuestionnaire(null);

    } catch (error) {
      console.error('Error sending questionnaire:', error);
      toast.error('Erreur lors de l\'envoi du questionnaire');
    }
  };

  const filteredPatients = patients.filter(patient => {
    if (!patient) return false;
    const name = patient.full_name || '';
    const email = patient.email || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           email.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getQuestionnaireColor = (type) => {
    switch(type) {
      case 'PHQ-9': return 'bg-blue-100 text-blue-800';
      case 'GAD-7': return 'bg-orange-100 text-orange-800';
      case 'PCL-5': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <LoadingSpinner text="Chargement des patients..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* En-tête */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Questionnaires</h1>
              <p className="text-gray-600 mt-2">
                Créez et envoyez des questionnaires à vos patients
              </p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Nouveau questionnaire
            </button>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{patients.length}</div>
                <div className="text-sm text-gray-600">Patients</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{questionnaireSent.length}</div>
                <div className="text-sm text-gray-600">Questionnaires envoyés</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {patients.filter(p => p.last_score !== null).length}/{patients.length}
                </div>
                <div className="text-sm text-gray-600">Patients actifs</div>
              </div>
            </div>
          </div>
        </div>

        {/* Recherche */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher un patient par nom ou email..."
              className="input-field pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne gauche : Liste des patients */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900">Mes patients</h2>
                <p className="text-gray-600 text-sm mt-1">
                  Sélectionnez un patient pour lui envoyer un questionnaire
                </p>
              </div>

              {filteredPatients.length > 0 ? (
                <div className="divide-y divide-gray-200">
                  {filteredPatients.map((patient) => (
                    <div key={patient.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4 flex-1">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                            {patient.full_name?.charAt(0) || 'P'}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-lg font-medium text-gray-900">
                                {patient.full_name || 'Patient sans nom'}
                              </h3>
                              <span className="text-sm text-gray-600">{patient.age || 'N/A'} ans</span>
                              {patient.last_score !== null && patient.last_score !== undefined && (
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  patient.last_score >= 20 ? 'bg-red-100 text-red-800' :
                                  patient.last_score >= 15 ? 'bg-orange-100 text-orange-800' :
                                  patient.last_score >= 10 ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-green-100 text-green-800'
                                }`}>
                                  Score: {patient.last_score}
                                </span>
                              )}
                            </div>
                            
                            <div className="flex flex-wrap gap-2 mb-3">
                              <div className="flex items-center gap-1 text-sm text-gray-600">
                                <Mail className="w-4 h-4" />
                                {patient.email || 'Email non fourni'}
                              </div>
                              {patient.last_questionnaire && (
                                <div className={`flex items-center gap-1 text-sm px-2 py-1 rounded-full ${getQuestionnaireColor(patient.last_questionnaire)}`}>
                                  <FileText className="w-3 h-3" />
                                  {patient.last_questionnaire}
                                </div>
                              )}
                            </div>

                            <div className="mb-3">
                              <div className="text-sm text-gray-700">
                                <span className="font-medium">Symptômes :</span> {patient.symptoms || 'Aucun symptôme enregistré'}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <Calendar className="w-4 h-4" />
                              Dernière visite: {patient.last_visit ? new Date(patient.last_visit).toLocaleDateString('fr-FR') : 'Non définie'}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleCreateQuestionnaire(patient)}
                          className="btn-outline border-blue-300 text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Envoyer questionnaire
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Aucun patient trouvé
                  </h3>
                  <p className="text-gray-600">
                    {searchTerm ? 'Aucun patient ne correspond à votre recherche' : 'Aucun patient dans votre liste'}
                  </p>
                </div>
              )}
            </div>

            {/* Historique des questionnaires envoyés */}
            {questionnaireSent.length > 0 && (
              <div className="mt-6 bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-xl font-bold text-gray-900">Questionnaires envoyés récemment</h2>
                  <p className="text-gray-600 text-sm mt-1">
                    Historique de vos envois
                  </p>
                </div>
                <div className="divide-y divide-gray-200">
                  {questionnaireSent.slice(0, 5).map((sent) => {
                    const IconComponent = sent.questionnaire_type === 'PHQ-9' ? Heart :
                                        sent.questionnaire_type === 'GAD-7' ? Activity :
                                        Shield;
                    return (
                      <div key={sent.id} className="p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              sent.questionnaire_type === 'PHQ-9' ? 'bg-blue-100' :
                              sent.questionnaire_type === 'GAD-7' ? 'bg-orange-100' :
                              'bg-purple-100'
                            }`}>
                              <IconComponent className={`w-5 h-5 ${
                                sent.questionnaire_type === 'PHQ-9' ? 'text-blue-600' :
                                sent.questionnaire_type === 'GAD-7' ? 'text-orange-600' :
                                'text-purple-600'
                              }`} />
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{sent.patient_name}</div>
                              <div className="text-sm text-gray-600">{sent.questionnaire_name}</div>
                            </div>
                          </div>
                          <div className="text-sm text-gray-500">
                            {new Date(sent.sent_at).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Colonne droite : Questionnaires disponibles */}
          <div>
            <div className="bg-white rounded-xl shadow-lg overflow-hidden sticky top-6">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900">Questionnaires disponibles</h2>
                <p className="text-gray-600 text-sm mt-1">
                  Sélectionnez un questionnaire à envoyer
                </p>
              </div>

              <div className="p-6 space-y-4">
                {availableQuestionnaires.map((questionnaire) => {
                  const IconComponent = getIconComponent(questionnaire.icon);
                  return (
                    <div 
                      key={questionnaire.id}
                      className={`border rounded-xl p-4 transition-all cursor-pointer hover:shadow-md ${
                        selectedQuestionnaire?.id === questionnaire.id 
                          ? `border-${questionnaire.color}-500 ring-2 ring-${questionnaire.color}-100`
                          : 'border-gray-200'
                      }`}
                      onClick={() => setSelectedQuestionnaire(questionnaire)}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`w-12 h-12 ${questionnaire.color === 'blue' ? 'bg-blue-100' : questionnaire.color === 'orange' ? 'bg-orange-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                          <IconComponent className={`w-6 h-6 ${questionnaire.color === 'blue' ? 'text-blue-600' : questionnaire.color === 'orange' ? 'text-orange-600' : 'text-purple-600'}`} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-gray-900">{questionnaire.title}</h3>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              questionnaire.color === 'blue' ? 'bg-blue-100 text-blue-800' :
                              questionnaire.color === 'orange' ? 'bg-orange-100 text-orange-800' :
                              'bg-purple-100 text-purple-800'
                            }`}>
                              {questionnaire.questions} questions
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{questionnaire.description}</p>
                          
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <div className="flex items-center gap-1">
                              <TrendingUp className="w-4 h-4" />
                              Score max: {questionnaire.maxScore}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {questionnaire.duration}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Échelle de sévérité */}
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <div className="text-xs text-gray-600 mb-2">Échelle de sévérité :</div>
                        <div className="flex flex-wrap gap-1">
                          {questionnaire.severityRanges.map((range, idx) => (
                            <div 
                              key={idx}
                              className="flex items-center gap-1 text-xs"
                              title={`${range.min}-${range.max}: ${range.label}`}
                            >
                              <div 
                                className={`w-3 h-3 rounded ${range.color.replace('text-', 'bg-')}`}
                              />
                              <span className="text-gray-700">{range.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {selectedQuestionnaire?.id === questionnaire.id && (
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <div className="flex items-center gap-2 text-sm text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            <span>Prêt à envoyer</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Guide */}
              <div className="p-6 border-t border-gray-200 bg-gray-50">
                <div className="flex items-start gap-2 mb-3">
                  <AlertCircle className="w-5 h-5 text-gray-600 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">Guide de sélection</h4>
                    <p className="text-sm text-gray-600">
                      • <strong>PHQ-9</strong> : Pour évaluer la dépression<br/>
                      • <strong>GAD-7</strong> : Pour évaluer l'anxiété<br/>
                      • <strong>PCL-5</strong> : Pour évaluer les symptômes post-traumatiques
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de création de questionnaire */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  Envoyer un nouveau questionnaire
                </h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setSelectedPatient(null);
                    setSelectedQuestionnaire(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* Étape 1 : Sélection du patient */}
              {!selectedPatient ? (
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900 mb-4">1. Sélectionnez un patient</h3>
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {patients.map((patient) => (
                      <div
                        key={patient.id}
                        onClick={() => setSelectedPatient(patient)}
                        className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                            {patient.full_name?.charAt(0) || 'P'}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">{patient.full_name || 'Patient sans nom'}</div>
                            <div className="text-sm text-gray-600">{patient.age || 'N/A'} ans • {patient.email || 'Email non fourni'}</div>
                          </div>
                          <ArrowRight className="w-5 h-5 text-gray-400" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Étape 2 : Sélection du questionnaire */}
                  {!selectedQuestionnaire ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-medium text-gray-900">2. Sélectionnez un questionnaire pour {selectedPatient.full_name}</h3>
                        <button
                          onClick={() => setSelectedPatient(null)}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          Changer de patient
                        </button>
                      </div>
                      
                      <div className="space-y-4">
                        {availableQuestionnaires.map((questionnaire) => {
                          const IconComponent = getIconComponent(questionnaire.icon);
                          return (
                            <div
                              key={questionnaire.id}
                              onClick={() => setSelectedQuestionnaire(questionnaire)}
                              className={`p-4 border rounded-xl cursor-pointer transition-all ${
                                selectedQuestionnaire?.id === questionnaire.id 
                                  ? `border-${questionnaire.color}-500 bg-${questionnaire.color}-50 ring-2 ring-${questionnaire.color}-100`
                                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                              }`}
                            >
                              <div className="flex items-start gap-4">
                                <div className={`w-12 h-12 ${questionnaire.color === 'blue' ? 'bg-blue-100' : questionnaire.color === 'orange' ? 'bg-orange-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                                  <IconComponent className={`w-6 h-6 ${questionnaire.color === 'blue' ? 'text-blue-600' : questionnaire.color === 'orange' ? 'text-orange-600' : 'text-purple-600'}`} />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-bold text-gray-900">{questionnaire.title}</h4>
                                    <span className={`text-xs px-2 py-1 rounded-full ${
                                      questionnaire.color === 'blue' ? 'bg-blue-100 text-blue-800' :
                                      questionnaire.color === 'orange' ? 'bg-orange-100 text-orange-800' :
                                      'bg-purple-100 text-purple-800'
                                    }`}>
                                      {questionnaire.questions} questions
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-600 mb-2">{questionnaire.description}</p>
                                  <div className="text-xs text-gray-500">
                                    <div className="flex items-center gap-2">
                                      <Clock className="w-3 h-3" />
                                      {questionnaire.duration} • Score max: {questionnaire.maxScore}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Étape 3 : Confirmation */
                    <div className="space-y-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-medium text-gray-900">3. Confirmer l'envoi</h3>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedQuestionnaire(null)}
                            className="text-sm text-blue-600 hover:text-blue-800"
                          >
                            Changer de questionnaire
                          </button>
                          <span className="text-gray-400">•</span>
                          <button
                            onClick={() => setSelectedPatient(null)}
                            className="text-sm text-blue-600 hover:text-blue-800"
                          >
                            Changer de patient
                          </button>
                        </div>
                      </div>

                      {/* Résumé */}
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                            {selectedPatient.full_name?.charAt(0) || 'P'}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">{selectedPatient.full_name}</div>
                            <div className="text-sm text-gray-600">{selectedPatient.age} ans</div>
                            <div className="text-sm text-gray-600 mt-1">{selectedPatient.email}</div>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="flex items-start gap-4">
                            <div className={`w-12 h-12 ${
                              selectedQuestionnaire.color === 'blue' ? 'bg-blue-100' : 
                              selectedQuestionnaire.color === 'orange' ? 'bg-orange-100' : 
                              'bg-purple-100'
                            } rounded-lg flex items-center justify-center`}>
                              {(() => {
                                const IconComponent = getIconComponent(selectedQuestionnaire.icon);
                                return <IconComponent className={`w-6 h-6 ${
                                  selectedQuestionnaire.color === 'blue' ? 'text-blue-600' : 
                                  selectedQuestionnaire.color === 'orange' ? 'text-orange-600' : 
                                  'text-purple-600'
                                }`} />;
                              })()}
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{selectedQuestionnaire.title}</div>
                              <div className="text-sm text-gray-600">{selectedQuestionnaire.description}</div>
                              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                                <span>{selectedQuestionnaire.questions} questions</span>
                                <span>•</span>
                                <span>Score max: {selectedQuestionnaire.maxScore}</span>
                                <span>•</span>
                                <span>{selectedQuestionnaire.duration}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Note facultative */}
                      <div>
                        <label className="block text-sm font-medium text-gray-900 mb-2">
                          Note pour le patient (optionnel)
                        </label>
                        <textarea
                          className="input-field h-24"
                          placeholder="Ex: Veuillez remplir ce questionnaire pour notre prochaine séance..."
                        />
                      </div>

                      {/* Boutons d'action */}
                      <div className="flex gap-3 pt-4">
                        <button
                          onClick={() => {
                            setShowCreateModal(false);
                            setSelectedPatient(null);
                            setSelectedQuestionnaire(null);
                          }}
                          className="btn-outline flex-1"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={handleSendQuestionnaire}
                          className={`btn-primary flex-1 flex items-center justify-center gap-2 ${
                            selectedQuestionnaire.color === 'blue' ? 'bg-blue-600 hover:bg-blue-700' :
                            selectedQuestionnaire.color === 'orange' ? 'bg-orange-600 hover:bg-orange-700' :
                            'bg-purple-600 hover:bg-purple-700'
                          }`}
                        >
                          <FileText className="w-5 h-5" />
                          Envoyer le questionnaire
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionnairesPage;