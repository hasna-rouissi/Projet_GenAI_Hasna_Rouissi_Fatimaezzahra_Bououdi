// src/services/api.js - VERSION COMPLÈTEMENT CORRIGÉE
import axios from 'axios';
import { toast } from 'react-hot-toast';

// Configuration de base
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
console.log(`🌐 API URL: ${API_BASE_URL}`);

// Fonctions de gestion des tokens
const getToken = () => localStorage.getItem('therapy_token');
const saveToken = (token) => localStorage.setItem('therapy_token', token);
const clearTokens = () => {
  localStorage.removeItem('therapy_token');
  localStorage.removeItem('therapy_user');
  localStorage.removeItem('user_role');
};

// Créer l'instance axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Intercepteur pour ajouter le token
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(`📤 ${config.method?.toUpperCase()} ${config.url} avec token`);
    } else {
      console.log(`📤 ${config.method?.toUpperCase()} ${config.url} sans token`);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url}: ${response.status}`);
    return response;
  },
  (error) => {
    const method = error.config?.method?.toUpperCase() || 'UNKNOWN';
    const url = error.config?.url || 'unknown';
    const status = error.response?.status;
    
    let message = 'Erreur inconnue';
    
    if (error.response?.data?.detail) {
      if (Array.isArray(error.response.data.detail)) {
        message = error.response.data.detail.map(err => 
          `${err.loc?.join('.') || 'field'}: ${err.msg}`
        ).join(', ');
      } else if (typeof error.response.data.detail === 'string') {
        message = error.response.data.detail;
      } else {
        message = JSON.stringify(error.response.data.detail);
      }
    } else if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.response?.data?.error) {
      message = error.response.data.error;
    } else if (error.message) {
      message = error.message;
    }
    
    console.error(`❌ ${method} ${url}: ${status} - ${message}`);
    
    // Ne pas afficher les erreurs 404 et 403
    const shouldShowToast = status !== 404 && status !== 403 && status !== 401;
    
    if (status === 401) {
      console.log('🔓 Déconnexion suite à 401');
      clearTokens();
      
      // Ne pas rediriger si on est déjà sur la page de login
      if (!window.location.pathname.includes('/login')) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        setTimeout(() => window.location.href = '/login', 1500);
      }
    } else if (shouldShowToast) {
      // Limiter la longueur du message
      const shortMessage = message.length > 100 ? message.substring(0, 100) + '...' : message;
      toast.error(`Erreur: ${shortMessage}`);
    }
    
    return Promise.reject(error);
  }
);

// ============ SERVICES DOCTEUR ============
export const doctorAPI = {
  // Login docteur
  login: async (email, password) => {
    try {
      console.log('👨‍⚕️ Tentative de connexion docteur:', email);
      const response = await api.post('/doctors/login', { email, password });
      
      if (response.data.access_token) {
        saveToken(response.data.access_token);
        localStorage.setItem('user_role', 'doctor');
        localStorage.setItem('therapy_user', JSON.stringify(response.data.doctor || {
          email,
          full_name: email.split('@')[0],
          specialty: response.data.doctor?.specialty || 'Psychiatrie'
        }));
        console.log('✅ Connexion docteur réussie');
      }
      return response.data;
    } catch (error) {
      console.error('❌ Login doctor error:', error);
      
      // Message d'erreur spécifique
      if (error.response?.status === 401) {
        throw new Error('Email ou mot de passe incorrect');
      } else if (error.response?.status === 404) {
        throw new Error('Compte médecin non trouvé');
      }
      throw error;
    }
  },
  
  // Récupérer les patients
  getPatients: async () => {
    try {
      console.log('📋 Récupération patients du médecin');
      const response = await api.get('/doctors/patients');
      console.log('📊 Réponse patients:', response.data);
      
      // Extraction robuste des patients
      let patients = [];
      if (response.data) {
        if (Array.isArray(response.data)) {
          patients = response.data;
        } else if (response.data.patients && Array.isArray(response.data.patients)) {
          patients = response.data.patients;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          patients = response.data.data;
        }
      }
      
      console.log(`✅ ${patients.length} patient(s) trouvé(s)`);
      return patients;
    } catch (error) {
      console.error('Get patients error:', error);
      return [];
    }
  },
  
  // Tous les patients avec statistiques
  getPatientsWithStats: async () => {
    try {
      console.log('📊 Récupération patients avec statistiques');
      const response = await api.get('/doctors/patients');
      
      let patients = [];
      if (response.data) {
        if (Array.isArray(response.data)) {
          patients = response.data;
        } else if (response.data.patients && Array.isArray(response.data.patients)) {
          patients = response.data.patients;
        }
      }
      
      // Calculer les statistiques
      const stats = {
        total: patients.length,
        withActiveProtocol: patients.filter(p => p.has_active_protocol).length,
        needsAttention: patients.filter(p => (p.last_score || 0) >= 15).length,
        newThisWeek: patients.filter(p => {
          if (!p.created_at) return false;
          try {
            const createdDate = new Date(p.created_at);
            const oneWeekAgo = new Date();
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
            return createdDate > oneWeekAgo;
          } catch {
            return false;
          }
        }).length
      };
      
      return {
        patients,
        statistics: stats
      };
    } catch (error) {
      console.error('Get patients with stats error:', error);
      return { patients: [], statistics: {} };
    }
  },
  
  // Détails d'un patient
  getPatientDetails: async (patientId) => {
    try {
      console.log('👤 Récupération détails patient:', patientId);
      const response = await api.get(`/doctors/patients/${patientId}`);
      console.log('📄 Détails patient reçus:', response.data);
      
      // Extraction robuste
      if (response.data) {
        // Format: { success: true, patient: {...} }
        if (response.data.success && response.data.patient) {
          return response.data.patient;
        }
        // Format: { patient: {...} }
        if (response.data.patient) {
          return response.data.patient;
        }
        // Format direct patient
        if (response.data.id || response.data._id) {
          return response.data;
        }
      }
      
      console.warn('Format de réponse inattendu:', response.data);
      return response.data || {};
      
    } catch (error) {
      console.error('Get patient details error:', error);
      
      if (error.response?.status === 404) {
        throw new Error('Patient non trouvé');
      } else if (error.response?.status === 403) {
        throw new Error('Accès non autorisé à ce patient');
      }
      throw error;
    }
  },
  
  // Protocoles en attente - URL CORRIGÉE
  // Dans doctorAPI - CORRIGER CETTE FONCTION
  getPendingProtocols: async () => {
    try {
      console.log('⏳ Récupération protocoles en attente');
      
      // Créer une promesse avec timeout personnalisé
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Timeout: Serveur trop lent')), 8000);
      });
      
      // Essayer la requête avec timeout
      const response = await Promise.race([
        api.get('/doctors/protocols/pending'),
        timeoutPromise
      ]);
      
      console.log('📊 Réponse protocoles en attente:', response.data);
      
      // Extraction robuste
      let protocols = [];
      let count = 0;
      
      if (response.data) {
        if (response.data.protocols && Array.isArray(response.data.protocols)) {
          protocols = response.data.protocols;
          count = response.data.count || protocols.length;
        } else if (Array.isArray(response.data)) {
          protocols = response.data;
          count = response.data.length;
        }
      }
      
      console.log(`✅ ${count} protocole(s) en attente trouvé(s)`);
      
      return {
        success: true,
        protocols: protocols,
        count: count,
        dashboard_stats: response.data?.dashboard_stats,
        doctor_id: response.data?.doctor_id
      };
      
    } catch (error) {
      console.error('Get pending protocols error:', error.message);
      
      // Si timeout, essayer une URL alternative ou retourner des données mock
      if (error.message.includes('Timeout') || error.code === 'ECONNABORTED') {
        console.log('⚠️ Timeout détecté, essai avec endpoint simplifié...');
        
        try {
          // Essayer une version plus simple
          const quickResponse = await api.get('/doctors/protocols', {
            timeout: 3000 // Timeout plus court
          });
          
          if (quickResponse.data) {
            // Filtrer les protocoles en attente côté client
            const allProtocols = quickResponse.data.protocols || quickResponse.data || [];
            const pendingProtocols = allProtocols.filter(p => 
              p.status === 'pending' || p.status === 'waiting' || !p.status
            );
            
            return {
              success: true,
              protocols: pendingProtocols,
              count: pendingProtocols.length,
              dashboard_stats: {},
              doctor_id: null,
              note: 'Données récupérées avec timeout réduit'
            };
          }
        } catch (quickError) {
          console.log('Échec de la requête rapide:', quickError.message);
        }
      }
      
      // Retourner des données par défaut pour que l'UI fonctionne
      return {
        success: false,
        protocols: [],
        count: 0,
        dashboard_stats: {},
        doctor_id: null,
        error: error.message,
        note: 'Utilisation de données par défaut suite à timeout'
      };
    }
  },
  
  // Tous les protocoles
  getAllProtocols: async (status = null) => {
    try {
      console.log('📋 Récupération tous les protocoles', status ? `(status: ${status})` : '');
      const url = status 
        ? `/doctors/protocols/all?status=${status}`
        : '/doctors/protocols/all';
      
      const response = await api.get(url);
      
      // Extraction robuste
      const data = response.data || {};
      return {
        protocols: data.protocols || [],
        statistics: data.statistics || {},
        count: data.count || 0,
        success: true
      };
    } catch (error) {
      console.error('Get all protocols error:', error);
      return { 
        protocols: [], 
        statistics: {}, 
        count: 0,
        success: false,
        error: error.message
      };
    }
  },
  
  // Valider un protocole - URL CORRIGÉE
  validateProtocol: async (protocolId, feedback = '') => {
    try {
      console.log('✅ Validation protocole:', protocolId);
      const response = await api.post(`/doctors/protocols/${protocolId}/validate`, { feedback });
      return response.data;
    } catch (error) {
      console.error('Validate protocol error:', error);
      throw error;
    }
  },
  
  // Rejeter un protocole - URL CORRIGÉE
  // Dans api.js - SIMPLIFIEZ rejectProtocol
  // Dans api.js - MODIFIEZ rejectProtocol
  rejectProtocol: async (protocolId, reason) => {
    try {
      console.log('❌ Rejet protocole:', protocolId);
      
      // Encoder la raison pour l'URL
      const encodedReason = encodeURIComponent(reason);
      
      // Envoyer comme query parameter
      const response = await api.post(
        `/doctors/protocols/${protocolId}/reject?reason=${encodedReason}`
      );
      
      return response.data;
    } catch (error) {
      console.error('Reject protocol error:', error);
      throw error;
    }
  },
    
  // Historique des rejets
  getRejectionHistory: async (limit = 50) => {
    try {
      console.log('📜 Récupération historique rejets');
      const response = await api.get(`/doctors/protocols/rejections/history?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Get rejection history error:', error);
      return { rejections: [], count: 0 };
    }
  },
  
  // Statistiques des rejets
  getRejectionStatistics: async (days = 30) => {
    try {
      console.log('📊 Récupération statistiques rejets');
      const response = await api.get(`/doctors/protocols/rejections/statistics?days=${days}`);
      return response.data;
    } catch (error) {
      console.error('Get rejection statistics error:', error);
      return { statistics: {} };
    }
  },
  
  // Protocoles d'un patient
  getPatientProtocols: async (patientId) => {
    try {
      console.log('📋 Récupération protocoles patient:', patientId);
      const response = await api.get(`/doctors/patients/${patientId}/protocols`);
      
      // Extraction robuste
      if (response.data) {
        if (response.data.protocols && Array.isArray(response.data.protocols)) {
          return response.data.protocols;
        } else if (Array.isArray(response.data)) {
          return response.data;
        }
      }
      return [];
    } catch (error) {
      console.error('Get patient protocols error:', error);
      return [];
    }
  },
  
  // Détails d'un protocole
  getProtocolDetails: async (protocolId) => {
    try {
      console.log('📄 Détails protocole médecin:', protocolId);
      const response = await api.get(`/doctors/protocols/${protocolId}`);
      return response.data?.protocol || response.data;
    } catch (error) {
      console.error('Get protocol details error:', error);
      throw error;
    }
  },
  
  // Mettre à jour un protocole
  updateProtocol: async (protocolId, updates) => {
    try {
      console.log('✏️  Mise à jour protocole:', protocolId);
      const response = await api.put(`/doctors/protocols/${protocolId}`, updates);
      return response.data;
    } catch (error) {
      console.error('Update protocol error:', error);
      throw error;
    }
  },
  
  // Mettre à jour un patient
  updatePatient: async (patientId, updates) => {
    try {
      console.log('✏️  Mise à jour patient:', patientId);
      const response = await api.put(`/doctors/patients/${patientId}`, updates);
      return response.data;
    } catch (error) {
      console.error('Update patient error:', error);
      throw error;
    }
  },
  
  // Ajouter un nouveau patient
  addPatient: async (patientData) => {
    try {
      console.log('➕ Ajout patient:', patientData.email);
      const response = await api.post('/doctors/patients', patientData);
      return response.data;
    } catch (error) {
      console.error('Add patient error:', error);
      throw error;
    }
  },
  
  // Ajouter une note à un patient
  addPatientNote: async (patientId, note) => {
    try {
      console.log('📝 Ajout note patient:', patientId);
      const response = await api.post(`/doctors/patients/${patientId}/notes`, { note });
      return response.data;
    } catch (error) {
      console.error('Add patient note error:', error);
      throw error;
    }
  },
  
  // Récupérer les notes d'un patient
  getPatientNotes: async (patientId) => {
    try {
      console.log('📖 Récupération notes patient:', patientId);
      const response = await api.get(`/doctors/patients/${patientId}/notes`);
      return response.data || { notes: [] };
    } catch (error) {
      console.error('Get patient notes error:', error);
      return { notes: [] };
    }
  },
  
  // Notifications médecin
  getNotifications: async () => {
    try {
      console.log('🔔 Récupération notifications médecin');
      const response = await api.get('/doctors/notifications');
      
      if (response.data) {
        return {
          notifications: response.data.notifications || [],
          unread_count: response.data.unread_count || 0
        };
      }
      
      return { notifications: [], unread_count: 0 };
    } catch (error) {
      console.error('Get notifications error:', error);
      return { notifications: [], unread_count: 0 };
    }
  }
};

// ============ SERVICES PATIENTS ============
export const patientAPI = {
  // Login patient
  // Dans api.js - patientAPI.login
  login: async (email, password) => {
    try {
      console.log('🔐 Tentative de connexion patient:', email);
      
      // URL CORRIGÉE : /patients/patients/login
      const response = await api.post('/patients/login', { email, password });
      
      if (response.data.access_token) {
        saveToken(response.data.access_token);
        localStorage.setItem('user_role', 'patient');
        localStorage.setItem('therapy_user', JSON.stringify(response.data.patient || {
          email,
          full_name: email.split('@')[0]
        }));
        console.log('✅ Connexion patient réussie');
      }
      return response.data;
    } catch (error) {
      console.error('❌ Login patient error:', error);
      throw error;
    }
  },
  
  // Register patient
  register: async (data) => {
    try {
      console.log('📤 Inscription patient:', data.email);
      
      // Préparer les données
      const requestData = { ...data };
      if (Array.isArray(requestData.symptoms)) {
        requestData.symptoms = requestData.symptoms.join(", ");
      }
      
      // Convertir l'âge en nombre
      if (requestData.age) {
        requestData.age = parseInt(requestData.age, 10);
      }
      
      const response = await api.post('/patients/register', requestData);
      
      if (response.data.access_token) {
        saveToken(response.data.access_token);
        localStorage.setItem('user_role', 'patient');
        localStorage.setItem('therapy_user', JSON.stringify(response.data.patient || {
          id: response.data.patient_id || data.email,
          full_name: data.full_name,
          email: data.email,
          age: data.age,
          doctor_id: data.doctor_id || '694daf3a4cc25102bdb08736'
        }));
        console.log('✅ Inscription patient réussie');
      }
      return response.data;
    } catch (error) {
      console.error('❌ Register patient error:', error);
      
      // Message d'erreur spécifique
      if (error.response?.status === 409) {
        throw new Error('Cet email est déjà utilisé');
      } else if (error.response?.status === 400) {
        const message = error.response.data?.detail || 'Données invalides';
        throw new Error(message);
      }
      throw error;
    }
  },
  
  // Profil patient
  getProfile: async () => {
    try {
      const response = await api.get('/patients/me');
      
      if (response.data) {
        localStorage.setItem('therapy_user', JSON.stringify(response.data));
      }
      return response.data || {};
    } catch (error) {
      console.error('Get profile error:', error);
      
      // Fallback au cache
      const cachedUser = localStorage.getItem('therapy_user');
      if (cachedUser) {
        console.log('⚠️ Utilisation des données en cache');
        return JSON.parse(cachedUser);
      }
      
      throw error;
    }
  },
  
  // Protocoles du patient
  // Protocoles du patient - À MODIFIER
  // MODIFIEZ SEULEMENT CES FONCTIONS :

  getProtocols: async () => {
    try {
      // Utiliser le NOUVEAU endpoint
      const response = await api.get('/patients/protocols');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      console.error('Get protocols error:', error);
      return [];
    }
  },
  getRejectionNotifications: async () => {
    try {
      console.log('🚫 Recherche protocoles rejetés');
      
      // Essayer d'abord l'endpoint spécifique
      try {
        const response = await api.get('/patients/protocols/rejected');
        if (response.data) {
          console.log('✅ Protocoles rejetés via endpoint:', response.data.length);
          return response.data;
        }
      } catch (error) {
        console.log('❌ Endpoint rejetés non disponible');
      }
      
      // Sinon, filtrer depuis tous les protocoles
      const allProtocols = await patientAPI.getProtocols();
      const rejected = allProtocols.filter(p => p.status === 'rejected');
      console.log(`✅ ${rejected.length} protocole(s) rejeté(s) trouvé(s)`);
      return rejected;
      
    } catch (error) {
      console.error('Get rejection notifications error:', error);
      return [];
    }
  },
  
  // Protocole actif
  // Protocole actif - À MODIFIER
  getActiveProtocol: async () => {
    try {
      console.log('🎯 Récupération protocole actif');
      
      // REMPLACER CETTE LIGNE :
      // const response = await api.get('/protocols/me/active');
      
      // PAR CETTE VERSION :
      //const response = await api.get('/patients/patients/protocols/active');
      const response = await api.get('/patients/protocols/active');

      if (response.status === 200) {
        const data = response.data;
        
        // Si c'est un array avec des éléments
        if (Array.isArray(data) && data.length > 0) {
          // Chercher le protocole actif
          const active = data.find(p => 
            p.status === 'active' || 
            p.status === 'started' || 
            p.status === 'validated' ||
            p.status === 'in_progress'
          );
          
          if (active) {
            console.log('✅ Protocole actif trouvé');
            return active;
          }
        }
        
        // Si c'est un objet avec un champ protocol
        if (data.protocol) {
          console.log('✅ Protocole actif trouvé');
          return data.protocol;
        }
      }
      
      console.log('ℹ️ Aucun protocole actif trouvé');
      return null;
      
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('ℹ️ Aucun protocole actif trouvé');
        return null;
      }
      console.error('Get active protocol error:', error);
      return null;
    }
  },
  
  // Démarrer un protocole
  startProtocol: async (protocolId) => {
    try {
      console.log('🚀 Démarrage protocole:', protocolId);
      const response = await api.post(`/protocols/me/${protocolId}/start`);
      return response.data;
    } catch (error) {
      console.error('Start protocol error:', error);
      throw error;
    }
  },
  
  // Compléter une activité
  completeActivity: async (protocolId, activityData) => {
    try {
      console.log('✅ Complétion activité:', activityData.activity_id);
      const response = await api.post(`/protocols/me/${protocolId}/complete-activity`, activityData);
      return response.data;
    } catch (error) {
      console.error('Complete activity error:', error);
      throw error;
    }
  },
  
  // Détails d'un protocole
  getProtocolDetails: async (protocolId) => {
    try {
      console.log('📄 Détails protocole:', protocolId);
      const response = await api.get(`/protocols/me/${protocolId}`);
      return response.data?.protocol || response.data;
    } catch (error) {
      console.error('Get protocol details error:', error);
      throw error;
    }
  },
  
  // Progression d'un protocole
  getProtocolProgress: async (protocolId) => {
    try {
      console.log('📈 Progression protocole:', protocolId);
      
      // Essayer d'abord l'endpoint progress
      try {
        const response = await api.get(`/protocols/me/${protocolId}/progress`);
        return response.data?.progress || response.data;
      } catch (progressError) {
        // Si l'endpoint n'existe pas, récupérer le protocole et calculer la progression
        console.log('⚠️  Endpoint progress non trouvé, calcul à partir des données du protocole');
        
        const protocol = await patientAPI.getProtocolDetails(protocolId);
        if (!protocol) {
          throw new Error('Protocole non trouvé');
        }
        
        const completed = protocol.completed_activities || 0;
        const total = protocol.total_activities || 1;
        const percentage = Math.round((completed / total) * 100);
        
        return {
          completed_activities: completed,
          total_activities: total,
          progress_percentage: percentage,
          current_week: protocol.current_week || 1,
          status: protocol.status,
          started_at: protocol.started_at,
          last_activity_at: protocol.updated_at
        };
      }
    } catch (error) {
      console.error('Get protocol progress error:', error);
      return { 
        completed_activities: 0, 
        total_activities: 0, 
        progress_percentage: 0,
        current_week: 1,
        status: 'unknown'
      };
    }
  },
  getAllNotifications: async () => {
    try {
      console.log('🔔 Récupération toutes les notifications patient');
      
      // Essayer plusieurs endpoints possibles
      const urlsToTry = [
        '/patients/notifications/all',
        '/notifications/all',
        '/patients/notifications',
        '/notifications'
      ];
      
      for (const url of urlsToTry) {
        try {
          const response = await api.get(url);
          if (response.data) {
            console.log(`✅ Notifications trouvées via ${url}:`, response.data.length || 'données');
            return response.data;
          }
        } catch (err) {
          console.log(`❌ ${url} échoué:`, err.response?.status);
          continue;
        }
      }
      
      console.log('⚠️ Aucun endpoint notifications trouvé');
      return { notifications: [] };
      
    } catch (error) {
      console.error('Get all notifications error:', error);
      return { notifications: [] };
    }
  },

   // Récupérer les notifications de rejet spécifiquement
  // Dans api.js - MODIFIEZ cette fonction
  

  // Marquer une notification comme lue
  markNotificationAsRead: async (notificationId) => {
    try {
      console.log('📝 Marquage notification comme lue:', notificationId);
      
      const urlsToTry = [
        `/notifications/${notificationId}/read`,
        `/patients/notifications/${notificationId}/read`
      ];
      
      for (const url of urlsToTry) {
        try {
          const response = await api.post(url);
          return response.data;
        } catch (err) {
          continue;
        }
      }
      
      return { success: false };
      
    } catch (error) {
      console.error('Mark notification as read error:', error);
      return { success: false };
    }
  },

  // Notifications patient
  getNotifications: async () => {
    try {
      console.log('🔔 Récupération notifications patient');
      const response = await api.get('/notifications/me');
      
      if (response.data) {
        return {
          notifications: response.data.notifications || [],
          unread_count: response.data.unread_count || 0
        };
      }
      
      return { notifications: [], unread_count: 0 };
    } catch (error) {
      console.error('Get notifications error:', error);
      
      // Si l'endpoint n'existe pas
      if (error.response?.status === 404) {
        console.log('⚠️  Endpoint notifications non trouvé');
      }
      
      return { notifications: [], unread_count: 0 };
    }
  },
  
  // Vérifier si on peut refaire un questionnaire après rejet
  canRetryQuestionnaire: async (protocolId) => {
    try {
      console.log('🔄 Vérification reprise questionnaire:', protocolId);
      const response = await api.get(`/protocols/patient/${protocolId}/can-retry`);
      return response.data;
    } catch (error) {
      console.error('Check can retry error:', error);
      return { can_retry: false, reason: 'Erreur de vérification' };
    }
  }
};

// ============ SERVICES QUESTIONNAIRE ============
export const questionnaireAPI = {
  // Récupérer le questionnaire personnalisé
  getQuestionnaire: async () => {
    try {
      console.log('📝 Récupération questionnaire');
      const response = await api.get('/questionnaire/me');
      return response.data;
    } catch (error) {
      console.error('Get questionnaire error:', error);
      throw error;
    }
  },
  
  // Soumettre le questionnaire
  submitQuestionnaire: async (data) => {
    try {
      console.log('📤 Soumission questionnaire:', data.questionnaire_type);
      const response = await api.post('/questionnaire/submit', data);
      return response.data;
    } catch (error) {
      console.error('Submit questionnaire error:', error);
      throw error;
    }
  },
  
  // Historique
  getHistory: async () => {
    try {
      console.log('📜 Récupération historique questionnaires');
      const response = await api.get('/questionnaire/history');
      return response.data || { history: [] };
    } catch (error) {
      console.error('Get history error:', error);
      return { history: [] };
    }
  }
};

// ============ SERVICES COMMUNS ============
export const commonAPI = {
  // Générer un protocole de test
  testGenerateProtocol: async (patientId) => {
    try {
      console.log('🧪 Test génération protocole pour:', patientId);
      const response = await api.post('/protocols/test/gemini', { patient_id: patientId });
      return response.data;
    } catch (error) {
      console.error('Test generate protocol error:', error);
      throw error;
    }
  },
  
  // Diagnostic Gemini
  diagnosticGemini: async () => {
    try {
      console.log('🔍 Diagnostic Gemini AI');
      const response = await api.get('/protocols/diagnostic/gemini');
      return response.data;
    } catch (error) {
      console.error('Diagnostic gemini error:', error);
      throw error;
    }
  }
};

// ============ UTILS ============
export const authService = {
  isAuthenticated: () => {
    const token = getToken();
    return !!token && token !== 'undefined' && token !== 'null';
  },
  
  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem('therapy_user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },
  
  getUserRole: () => {
    const role = localStorage.getItem('user_role');
    return role || 'patient';
  },
  
  logout: () => {
    console.log('🚪 Déconnexion utilisateur');
    clearTokens();
    
    // Rediriger vers la page de login
    setTimeout(() => {
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }, 100);
  },
  
  isDoctor: () => authService.getUserRole() === 'doctor',
  isPatient: () => authService.getUserRole() === 'patient',
  
  getPatientId: () => {
    const user = authService.getCurrentUser();
    return user?.id || user?._id || null;
  },
  
  getDoctorId: () => {
    const user = authService.getCurrentUser();
    return user?.id || user?._id || null;
  },
  
  // Vérifier si le token est expiré
  isTokenExpired: () => {
    const token = getToken();
    if (!token) return true;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000; // Convertir en ms
      return Date.now() >= exp;
    } catch {
      return true;
    }
  }
};

// Fonction pour déterminer la sévérité
export const getSeverityInfo = (score, questionnaireType = 'PHQ-9') => {
  let label = 'Minimal';
  let color = 'badge-success';
  let message = 'Votre état émotionnel est stable';
  
  if (questionnaireType === 'PHQ-9') {
    if (score <= 4) {
      label = 'Minimal';
      color = 'badge-success';
      message = 'Votre état émotionnel est stable';
    } else if (score <= 9) {
      label = 'Léger';
      color = 'badge-info';
      message = 'Surveillance recommandée';
    } else if (score <= 14) {
      label = 'Modéré';
      color = 'badge-warning';
      message = 'Psychothérapie recommandée';
    } else if (score <= 19) {
      label = 'Modérément sévère';
      color = 'badge-warning';
      message = 'Consultation médicale nécessaire';
    } else {
      label = 'Sévère';
      color = 'badge-danger';
      message = 'Évaluation urgente recommandée';
    }
  } else if (questionnaireType === 'GAD-7') {
    if (score <= 4) {
      label = 'Minimal';
      color = 'badge-success';
      message = 'Anxiété minime';
    } else if (score <= 9) {
      label = 'Léger';
      color = 'badge-info';
      message = 'Anxiété légère';
    } else if (score <= 14) {
      label = 'Modéré';
      color = 'badge-warning';
      message = 'Anxiété modérée - Consultation recommandée';
    } else {
      label = 'Sévère';
      color = 'badge-danger';
      message = 'Anxiété sévère - Évaluation urgente';
    }
  }
  
  return { label, color, message };
};

// Fonction pour les badges de sévérité
export const getSeverityBadge = (score) => {
  if (score >= 20) return 'badge-danger';
  if (score >= 15) return 'badge-warning';
  if (score >= 10) return 'badge-info';
  return 'badge-success';
};

// Fonction pour formater la date
export const formatDate = (dateString) => {
  if (!dateString) return 'Date inconnue';
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Date invalide';
    
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch (error) {
    return 'Date invalide';
  }
};

// Fonction pour formater la date et l'heure
export const formatDateTime = (dateString) => {
  if (!dateString) return 'Date inconnue';
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Date invalide';
    
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    return 'Date invalide';
  }
};

// Fonction pour formater la durée
export const formatDuration = (weeks) => {
  if (!weeks || weeks <= 0) return 'Durée non spécifiée';
  if (weeks === 1) return '1 semaine';
  return `${weeks} semaines`;
};

// Fonction pour obtenir l'icône du questionnaire
export const getQuestionnaireIcon = (type) => {
  const icons = {
    'PHQ-9': '🫀',
    'GAD-7': '⚡',
    'PCL-5': '🛡️',
  };
  return icons[type] || '📋';
};

// Fonction pour obtenir la couleur du questionnaire
export const getQuestionnaireColor = (type) => {
  const colors = {
    'PHQ-9': 'blue',
    'GAD-7': 'orange',
    'PCL-5': 'purple',
  };
  return colors[type] || 'gray';
};

export default api;