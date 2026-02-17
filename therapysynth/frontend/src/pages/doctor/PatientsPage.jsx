// pages/doctor/PatientsPage.jsx - VERSION CORRIGÉE
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, Search, Filter, Mail, Phone, Calendar, Clock, AlertTriangle, Eye, PlusCircle } from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const PatientsPage = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('therapy_token');
      
      const response = await fetch('http://localhost:8000/doctors/patients', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      console.log('📋 Patients récupérés:', data);
      
      // S'assurer que nous avons un tableau de patients
      const patientsArray = data.patients || data || [];
      setPatients(patientsArray);
      
    } catch (error) {
      console.error('Error fetching patients:', error);
      toast.error('Erreur lors du chargement des patients');
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = 
      patient.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || 
      (filterStatus === 'active' && patient.has_active_protocol) ||
      (filterStatus === 'needs_attention' && (patient.last_score || 0) >= 15);
    
    return matchesSearch && matchesFilter;
  });

  const getSeverityColor = (score) => {
    if (score >= 20) return 'text-red-600 bg-red-50';
    if (score >= 15) return 'text-yellow-600 bg-yellow-50';
    if (score >= 10) return 'text-blue-600 bg-blue-50';
    return 'text-green-600 bg-green-50';
  };

  const getSeverityLabel = (score) => {
    if (score >= 20) return 'Sévère';
    if (score >= 15) return 'Modérément sévère';
    if (score >= 10) return 'Modéré';
    if (score >= 5) return 'Léger';
    return 'Minimal';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Jamais';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR');
    } catch {
      return 'Date invalide';
    }
  };

  const handleViewPatient = (patientId) => {
    navigate(`/doctor/patients/${patientId}`);
  };

  const handleSendEmail = (email) => {
    window.location.href = `mailto:${email}`;
  };

  if (loading) {
    return <LoadingSpinner text="Chargement des patients..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Mes Patients</h1>
            <p className="text-gray-600 mt-2">
              Gestion et suivi de vos patients
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un patient..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              />
            </div>
            
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="all">Tous les patients</option>
              <option value="active">Avec protocole actif</option>
              <option value="needs_attention">Attention nécessaire (score ≥ 15)</option>
            </select>
          </div>
        </div>

        {/* Stats rapides */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-4 border border-gray-200">
            <div className="text-2xl font-bold text-gray-900">{patients.length}</div>
            <div className="text-sm text-gray-600">Patients total</div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-4 border border-gray-200">
            <div className="text-2xl font-bold text-green-600">
              {patients.filter(p => p.has_active_protocol).length}
            </div>
            <div className="text-sm text-gray-600">Protocoles actifs</div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-4 border border-gray-200">
            <div className="text-2xl font-bold text-yellow-600">
              {patients.filter(p => (p.last_score || 0) >= 15).length}
            </div>
            <div className="text-sm text-gray-600">Attention nécessaire</div>
          </div>
          
          <div className="bg-white rounded-xl shadow p-4 border border-gray-200">
            <div className="text-2xl font-bold text-blue-600">
              {patients.filter(p => p.last_score && p.last_score > 0).length}
            </div>
            <div className="text-sm text-gray-600">Évalués</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
          {filteredPatients.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Patient</th>
                      <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Dernier score</th>
                      <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Protocoles</th>
                      <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Dernière activité</th>
                      <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredPatients.map((patient, index) => (
                      <tr key={patient.id || patient._id || index} className="hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-lg font-bold shadow-md">
                              {patient.full_name?.charAt(0)?.toUpperCase() || 'P'}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{patient.full_name || 'Patient'}</div>
                              <div className="text-sm text-gray-600">{patient.email || 'Email non fourni'}</div>
                              {patient.age && (
                                <div className="text-xs text-gray-500">{patient.age} ans</div>
                              )}
                            </div>
                          </div>
                        </td>
                        
                        <td className="py-4 px-6">
                          {patient.last_score || patient.last_score === 0 ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <div className={`text-lg font-bold ${
                                  patient.last_score >= 20 ? 'text-red-600' :
                                  patient.last_score >= 15 ? 'text-yellow-600' :
                                  patient.last_score >= 10 ? 'text-blue-600' :
                                  'text-green-600'
                                }`}>
                                  {patient.last_score}/27
                                </div>
                                {patient.last_score >= 20 && (
                                  <AlertTriangle className="w-4 h-4 text-red-500" />
                                )}
                              </div>
                              <div className={`text-xs px-2 py-1 rounded-full inline-block ${getSeverityColor(patient.last_score)}`}>
                                {getSeverityLabel(patient.last_score)}
                              </div>
                            </div>
                          ) : (
                            <div className="text-gray-500 flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4" />
                              Non évalué
                            </div>
                          )}
                        </td>
                        
                        <td className="py-4 px-6">
                          <div className="flex flex-col gap-1">
                            {patient.has_active_protocol ? (
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border border-green-200">
                                  <div className="w-2 h-2 bg-green-500 rounded-full mr-1.5"></div>
                                  Protocole actif
                                </span>
                                {patient.active_protocols_count > 1 && (
                                  <span className="text-xs text-gray-500">
                                    +{patient.active_protocols_count - 1} autre{patient.active_protocols_count - 1 > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-300">
                                Aucun protocole
                              </span>
                            )}
                            
                            {patient.last_score && patient.last_score >= 15 && !patient.has_active_protocol && (
                              <span className="text-xs text-yellow-600 mt-1">
                                ⚠️ Recommander un protocole
                              </span>
                            )}
                          </div>
                        </td>
                        
                        <td className="py-4 px-6 text-gray-600">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span>{formatDate(patient.last_activity)}</span>
                          </div>
                          {patient.registration_date && (
                            <div className="text-xs text-gray-500 mt-1">
                              Inscrit: {formatDate(patient.registration_date || patient.created_at)}
                            </div>
                          )}
                        </td>
                        
                        <td className="py-4 px-6">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleViewPatient(patient.id || patient._id)}
                              className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 text-sm font-medium rounded-lg text-blue-700 hover:from-blue-100 hover:to-blue-200 hover:border-blue-300 transition-all"
                            >
                              <Eye className="w-4 h-4 mr-1.5" />
                              Voir détails
                            </button>
                            
                            {patient.email && (
                              <button
                                onClick={() => handleSendEmail(patient.email)}
                                className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all"
                                title={`Envoyer un email à ${patient.email}`}
                              >
                                <Mail className="w-4 h-4 mr-1.5" />
                                Email
                              </button>
                            )}
                          </div>
                          
                          {patient.last_score && patient.last_score >= 15 && (
                            <div className="mt-2">
                              <Link
                                to={`/doctor/questionnaire?patient=${patient.id || patient._id}`}
                                className="inline-flex items-center text-xs text-green-600 hover:text-green-800 font-medium"
                              >
                                <PlusCircle className="w-3 h-3 mr-1" />
                                Nouveau protocole
                              </Link>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination ou info */}
              <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="text-sm text-gray-600">
                    {filteredPatients.length} patient{filteredPatients.length !== 1 ? 's' : ''} trouvé{filteredPatients.length !== 1 ? 's' : ''}
                    {searchTerm && ` pour "${searchTerm}"`}
                    {filterStatus !== 'all' && ` (${filterStatus === 'active' ? 'avec protocole actif' : 'nécessitant attention'})`}
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <button
                      onClick={fetchPatients}
                      className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Actualiser
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun patient trouvé
              </h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || filterStatus !== 'all' 
                  ? 'Aucun patient ne correspond à vos critères de recherche'
                  : 'Aucun patient n\'est encore assigné à votre compte'}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setFilterStatus('all');
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Réinitialiser les filtres
                </button>
                <button
                  onClick={fetchPatients}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Réessayer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Conseils */}
        <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
              <Eye className="w-4 h-4 text-white" />
            </div>
            <div>
              <h4 className="font-medium text-blue-800 mb-1">💡 Conseils de suivi</h4>
              <ul className="text-blue-700 text-sm space-y-1">
                <li>• <strong>Cliquez sur "Voir détails"</strong> pour suivre la progression détaillée d'un patient</li>
                <li>• <strong>Les scores ≥ 15</strong> indiquent une attention particulière nécessaire</li>
                <li>• <strong>Contactez rapidement</strong> les patients avec des scores élevés et aucun protocole actif</li>
                <li>• <strong>Utilisez les filtres</strong> pour identifier les patients nécessitant un suivi</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientsPage;