import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff, Brain } from 'lucide-react';
import { patientAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await patientAPI.login(email, password);
      toast.success('Connexion réussie !');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Email ou mot de passe incorrect');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-therapy-bg to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo et titre */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-therapy-blue rounded-2xl mb-4">
            <Brain className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-therapy-text mb-2">
            TherapySynth
          </h1>
          <p className="text-therapy-gray">
            Votre compagnon thérapeutique intelligent
          </p>
        </div>

        {/* Carte de login */}
        <div className="card animate-fade-in">
          <div className="flex items-center gap-2 mb-6">
            <LogIn className="w-5 h-5 text-therapy-blue" />
            <h2 className="text-xl font-heading font-semibold">
              Connexion à votre compte
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-therapy-text mb-2">
                Adresse email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="vous@exemple.com"
                required
              />
            </div>

            {/* Mot de passe */}
            <div>
              <label className="block text-sm font-medium text-therapy-text mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-12"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-therapy-gray hover:text-therapy-text"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Mot de passe oublié */}
            <div className="text-right">
              <Link
                to="/forgot-password"
                className="text-sm text-therapy-blue hover:text-blue-600"
              >
                Mot de passe oublié ?
              </Link>
            </div>

            {/* Bouton de connexion */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Connexion...
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Se connecter
                </>
              )}
            </button>

            {/* Séparateur */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-therapy-gray">
                  Nouveau sur TherapySynth ?
                </span>
              </div>
            </div>

            {/* Lien d'inscription */}
            <div className="text-center">
              <Link
                to="/register"
                className="btn-outline w-full inline-flex items-center justify-center"
              >
                Créer un compte patient
              </Link>
            </div>

            {/* Connexion médecin */}
            <div className="text-center pt-4 border-t border-gray-100">
              <Link
                to="/doctor/login"
                className="text-sm text-therapy-gray hover:text-therapy-text"
              >
                👨‍⚕️ Vous êtes médecin ? Connectez-vous ici
              </Link>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-therapy-gray">
          <p>
            En vous connectant, vous acceptez nos{' '}
            <Link to="/terms" className="text-therapy-blue hover:underline">
              conditions d'utilisation
            </Link>{' '}
            et notre{' '}
            <Link to="/privacy" className="text-therapy-blue hover:underline">
              politique de confidentialité
            </Link>
            .
          </p>
          <p className="mt-2">
            TherapySynth respecte les normes de sécurité médicale RGPD.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;