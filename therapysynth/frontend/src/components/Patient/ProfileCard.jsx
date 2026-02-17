import React from 'react';
import { User, Mail, Phone, Calendar, MapPin } from 'lucide-react';

const ProfileCard = ({ patient }) => {
  if (!patient) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-therapy-gray">Informations patient non disponibles</p>
        </div>
      </div>
    );
  }

  const {
    full_name = 'Patient',
    email = 'Non disponible',
    phone = 'Non disponible',
    age = 'Non spécifié',
    symptoms = [],
    assigned_doctor = {},
    created_at
  } = patient;

  const formatDate = (dateString) => {
    if (!dateString) return 'Date inconnue';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR');
    } catch {
      return 'Date inconnue';
    }
  };

  return (
    <div className="card">
      {/* En-tête */}
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 bg-therapy-blue rounded-full flex items-center justify-center text-white text-xl font-bold">
          {full_name.split(' ').map(n => n[0]).join('')}
        </div>
        <div>
          <h3 className="text-xl font-heading font-semibold text-therapy-text">
            {full_name}
          </h3>
          <p className="text-therapy-gray text-sm">
            Patient TherapySynth
          </p>
        </div>
      </div>

      {/* Informations personnelles */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Mail className="w-5 h-5 text-therapy-gray" />
          <div>
            <div className="text-sm text-therapy-gray">Email</div>
            <div className="font-medium">{email}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Phone className="w-5 h-5 text-therapy-gray" />
          <div>
            <div className="text-sm text-therapy-gray">Téléphone</div>
            <div className="font-medium">{phone}</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-therapy-gray" />
          <div>
            <div className="text-sm text-therapy-gray">Âge</div>
            <div className="font-medium">{age} ans</div>
          </div>
        </div>

        {/* Médecin traitant */}
        {assigned_doctor && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <User className="w-4 h-4" />
              Médecin traitant
            </h4>
            <div className="text-sm">
              <div className="font-medium">{assigned_doctor.name || 'Dr. Yassine Amrani'}</div>
              <div className="text-therapy-gray">{assigned_doctor.specialty || 'Psychiatrie'}</div>
            </div>
          </div>
        )}

        {/* Date d'inscription */}
        {created_at && (
          <div className="text-xs text-therapy-gray pt-4 border-t border-gray-200">
            Inscrit le {formatDate(created_at)}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileCard;