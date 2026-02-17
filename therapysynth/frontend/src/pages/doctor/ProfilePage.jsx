// frontend/src/pages/doctor/ProfilePage.jsx
import React, { useState } from 'react';
import { User, Mail, Phone, Calendar, MapPin, Shield, Save, Camera } from 'lucide-react';

const ProfilePage = () => {
  const [profile, setProfile] = useState({
    full_name: 'Dr. Mohammed Benfekih',
    email: 'Mohammed@test.com',
    phone: '+33 6 12 34 56 78',
    speciality: 'Psychiatrie',
    experience: '15 ans',
    location: 'Paris, France',
    bio: 'Médecin psychiatre spécialisé en thérapies cognitivo-comportementales et accompagnement thérapeutique personnalisé.',
    verified: true
  });

  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Profil Médecin</h1>
            <p className="text-gray-600 mt-2">
              Gérez vos informations personnelles et professionnelles
            </p>
          </div>
          
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-6 py-3 rounded-xl hover:from-blue-700 hover:to-indigo-800 transition-all shadow-md flex items-center gap-2"
          >
            {isEditing ? (
              <>
                <Save className="w-5 h-5" />
                Enregistrer
              </>
            ) : (
              'Modifier le profil'
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Colonne gauche - Photo et informations basiques */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="relative">
                <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-4xl font-bold">
                  M
                </div>
                <button className="absolute bottom-4 right-1/2 translate-x-16 bg-white p-2 rounded-full shadow-lg hover:shadow-xl">
                  <Camera className="w-5 h-5 text-gray-700" />
                </button>
              </div>
              
              <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">
                {profile.full_name}
              </h2>
              
              <div className="text-center mb-4">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  <Shield className="w-4 h-4" />
                  Médecin vérifié
                </span>
              </div>
              
              <div className="space-y-3 mt-6">
                <div className="flex items-center gap-3 text-gray-700">
                  <Mail className="w-5 h-5 text-gray-500" />
                  <span>{profile.email}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <Phone className="w-5 h-5 text-gray-500" />
                  <span>{profile.phone}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700">
                  <MapPin className="w-5 h-5 text-gray-500" />
                  <span>{profile.location}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne droite - Détails et statistiques */}
          <div className="lg:col-span-2 space-y-8">
            {/* Informations professionnelles */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Informations professionnelles</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Spécialité
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={profile.speciality}
                      onChange={(e) => setProfile({...profile, speciality: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <div className="text-lg text-gray-900">{profile.speciality}</div>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expérience
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={profile.experience}
                      onChange={(e) => setProfile({...profile, experience: e.target.value})}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <div className="text-lg text-gray-900">{profile.experience}</div>
                  )}
                </div>
              </div>
              
              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Biographie
                </label>
                {isEditing ? (
                  <textarea
                    value={profile.bio}
                    onChange={(e) => setProfile({...profile, bio: e.target.value})}
                    rows="4"
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : (
                  <p className="text-gray-700 leading-relaxed">{profile.bio}</p>
                )}
              </div>
            </div>

            {/* Statistiques rapides */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6">
                <div className="text-3xl font-bold text-blue-600 mb-2">15</div>
                <div className="text-sm text-blue-800">Patients actifs</div>
              </div>
              
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6">
                <div className="text-3xl font-bold text-green-600 mb-2">42</div>
                <div className="text-sm text-green-800">Protocoles créés</div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6">
                <div className="text-3xl font-bold text-purple-600 mb-2">98%</div>
                <div className="text-sm text-purple-800">Satisfaction</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;