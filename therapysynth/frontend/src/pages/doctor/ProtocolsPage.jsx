import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Filter, Search, CheckCircle, XCircle, Clock, Brain, Eye } from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const ProtocolsPage = () => {
  const [protocols, setProtocols] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchProtocols();
  }, []);

  const fetchProtocols = async () => {
    try {
      setLoading(true);
      const response = await doctorAPI.getAllProtocols();
      console.log('📋 Protocoles récupérés:', response);
      setProtocols(response.protocols || []);
    } catch (error) {
      console.error('Error fetching protocols:', error);
      toast.error('Erreur lors du chargement des protocoles');
      setProtocols([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredProtocols = protocols.filter(protocol => {
    const matchesSearch = 
      protocol.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      protocol.title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      filterStatus === 'all' || 
      protocol.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const statusStats = {
    all: protocols.length,
    pending: protocols.filter(p => p.status === 'pending').length,
    validated: protocols.filter(p => p.status === 'validated').length,
    active: protocols.filter(p => p.status === 'active').length,
    rejected: protocols.filter(p => p.status === 'rejected').length,
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: 'En attente', color: 'bg-yellow-100 text-yellow-800' },
      validated: { label: 'Validé', color: 'bg-green-100 text-green-800' },
      active: { label: 'Actif', color: 'bg-blue-100 text-blue-800' },
      rejected: { label: 'Rejeté', color: 'bg-red-100 text-red-800' },
    };
    return badges[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
  };

  if (loading) {
    return <LoadingSpinner text="Chargement des protocoles..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Protocoles</h1>
            <p className="text-gray-600 mt-2">
              Gestion de tous les protocoles thérapeutiques
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
            <div className="text-2xl font-bold text-gray-900">{statusStats.all}</div>
            <div className="text-sm text-gray-600">Total</div>
          </div>
          <div className="bg-yellow-50 rounded-xl p-4 shadow-sm border border-yellow-200">
            <div className="text-2xl font-bold text-yellow-700">{statusStats.pending}</div>
            <div className="text-sm text-yellow-600">En attente</div>
          </div>
          <div className="bg-green-50 rounded-xl p-4 shadow-sm border border-green-200">
            <div className="text-2xl font-bold text-green-700">{statusStats.validated}</div>
            <div className="text-sm text-green-600">Validés</div>
          </div>
          <div className="bg-blue-50 rounded-xl p-4 shadow-sm border border-blue-200">
            <div className="text-2xl font-bold text-blue-700">{statusStats.active}</div>
            <div className="text-sm text-blue-600">Actifs</div>
          </div>
          <div className="bg-red-50 rounded-xl p-4 shadow-sm border border-red-200">
            <div className="text-2xl font-bold text-red-700">{statusStats.rejected}</div>
            <div className="text-sm text-red-600">Rejetés</div>
          </div>
        </div>

        {/* Filtres */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-4 py-2 rounded-lg ${filterStatus === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
          >
            Tous ({statusStats.all})
          </button>
          <button
            onClick={() => setFilterStatus('pending')}
            className={`px-4 py-2 rounded-lg ${filterStatus === 'pending' ? 'bg-yellow-600 text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
          >
            En attente ({statusStats.pending})
          </button>
          <button
            onClick={() => setFilterStatus('validated')}
            className={`px-4 py-2 rounded-lg ${filterStatus === 'validated' ? 'bg-green-600 text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
          >
            Validés ({statusStats.validated})
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-4 py-2 rounded-lg ${filterStatus === 'active' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
          >
            Actifs ({statusStats.active})
          </button>
          <button
            onClick={() => setFilterStatus('rejected')}
            className={`px-4 py-2 rounded-lg ${filterStatus === 'rejected' ? 'bg-red-600 text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
          >
            Rejetés ({statusStats.rejected})
          </button>
        </div>

        {/* Liste des protocoles */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {filteredProtocols.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Patient</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Protocole</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Score</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Statut</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Date</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredProtocols.map((protocol, index) => {
                    const statusBadge = getStatusBadge(protocol.status);
                    
                    return (
                      <tr key={protocol.id || index} className="hover:bg-gray-50">
                        <td className="py-4 px-6">
                          <div className="font-medium text-gray-900">{protocol.patient_name}</div>
                          <div className="text-sm text-gray-600">{protocol.patient_age} ans</div>
                        </td>
                        
                        <td className="py-4 px-6">
                          <div className="font-medium text-gray-900">{protocol.title}</div>
                          <div className="text-sm text-gray-600 truncate max-w-xs">
                            {protocol.description}
                          </div>
                          {protocol.ai_generated && (
                            <div className="inline-flex items-center mt-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              <Brain className="w-3 h-3 mr-1" />
                              IA
                            </div>
                          )}
                        </td>
                        
                        <td className="py-4 px-6">
                          <div className={`font-bold ${
                            protocol.score >= 20 ? 'text-red-600' :
                            protocol.score >= 15 ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            {protocol.score}/27
                          </div>
                        </td>
                        
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusBadge.color}`}>
                            {statusBadge.label}
                          </span>
                        </td>
                        
                        <td className="py-4 px-6 text-gray-600">
                          {new Date(protocol.created_at).toLocaleDateString('fr-FR')}
                        </td>
                        
                        <td className="py-4 px-6">
                          <div className="flex gap-2">
                            <Link
                              to={`/doctor/protocols/${protocol.id || protocol._id}`}
                              className="inline-flex items-center px-3 py-1.5 border border-blue-300 text-sm font-medium rounded-lg text-blue-700 bg-white hover:bg-blue-50"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Voir
                            </Link>
                            
                            <Link
                              to={`/doctor/patients/${protocol.patient_id}`}
                              className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50"
                            >
                              Patient
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucun protocole trouvé
              </h3>
              <p className="text-gray-600 mb-6">
                {searchTerm || filterStatus !== 'all' 
                  ? 'Aucun protocole ne correspond à vos critères'
                  : 'Aucun protocole disponible'}
              </p>
              <button
                onClick={fetchProtocols}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Rafraîchir
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProtocolsPage;