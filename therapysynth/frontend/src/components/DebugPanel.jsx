import React, { useState, useEffect } from 'react';
import { Bug, RefreshCw, Database, Server, User, Bell } from 'lucide-react';

const DebugPanel = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [systemInfo, setSystemInfo] = useState({});
  const [apiStatus, setApiStatus] = useState({});

  useEffect(() => {
    if (isOpen) {
      fetchSystemInfo();
      checkApiStatus();
    }
  }, [isOpen]);

  const fetchSystemInfo = () => {
    const info = {
      token: localStorage.getItem('therapy_token')?.substring(0, 30) || 'Non trouvé',
      userRole: localStorage.getItem('user_role') || 'Non défini',
      userId: JSON.parse(localStorage.getItem('therapy_user') || '{}')?.id || 'Non défini',
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent.substring(0, 50)
    };
    setSystemInfo(info);
  };

  const checkApiStatus = async () => {
    const endpoints = [
      { name: 'Health', url: 'http://localhost:8000/health' },
      { name: 'Auth', url: 'http://localhost:8000/patients/me', auth: true },
      { name: 'Protocols', url: 'http://localhost:8000/protocols/me', auth: true }
    ];

    const statuses = {};
    
    for (const endpoint of endpoints) {
      try {
        const headers = {};
        if (endpoint.auth) {
          headers['Authorization'] = `Bearer ${localStorage.getItem('therapy_token')}`;
        }
        
        const response = await fetch(endpoint.url, { headers });
        statuses[endpoint.name] = {
          status: response.status,
          ok: response.ok,
          time: new Date().toLocaleTimeString()
        };
      } catch (error) {
        statuses[endpoint.name] = {
          status: 'ERROR',
          ok: false,
          error: error.message
        };
      }
    }
    
    setApiStatus(statuses);
  };

  const clearLocalStorage = () => {
    localStorage.clear();
    window.location.reload();
  };

  const testNotification = async () => {
    try {
      const response = await fetch('http://localhost:8000/notifications/me', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('therapy_token')}`
        }
      });
      const data = await response.json();
      alert(`Notifications: ${data.notifications?.length || 0}`);
    } catch (error) {
      alert('Erreur notifications');
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 bg-gray-800 text-white p-3 rounded-full shadow-lg hover:bg-gray-700 z-50"
        title="Debug Panel"
      >
        <Bug className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Bug className="w-8 h-8 text-gray-700" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">Debug Panel</h2>
                <p className="text-sm text-gray-600">Informations système et tests</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* System Info */}
          <div>
            <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
              <Server className="w-5 h-5" />
              Informations Système
            </h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <pre className="text-sm text-gray-700 overflow-auto">
                {JSON.stringify(systemInfo, null, 2)}
              </pre>
            </div>
          </div>

          {/* API Status */}
          <div>
            <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
              <Database className="w-5 h-5" />
              Statut API
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(apiStatus).map(([name, status]) => (
                <div 
                  key={name}
                  className={`p-3 rounded-lg ${status.ok ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}
                >
                  <div className="font-medium">{name}</div>
                  <div className="text-sm">
                    Status: <span className={status.ok ? 'text-green-600' : 'text-red-600'}>
                      {status.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div>
            <h3 className="font-bold text-gray-900 mb-3">Actions de Test</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={checkApiStatus}
                className="flex items-center justify-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
              >
                <RefreshCw className="w-4 h-4" />
                Vérifier API
              </button>
              
              <button
                onClick={testNotification}
                className="flex items-center justify-center gap-2 p-3 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100"
              >
                <Bell className="w-4 h-4" />
                Tester Notifs
              </button>
              
              <button
                onClick={clearLocalStorage}
                className="flex items-center justify-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg hover:bg-red-100"
              >
                <User className="w-4 h-4" />
                Clear Storage
              </button>
              
              <button
                onClick={() => window.location.reload()}
                className="flex items-center justify-center gap-2 p-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                <RefreshCw className="w-4 h-4" />
                Recharger
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DebugPanel;