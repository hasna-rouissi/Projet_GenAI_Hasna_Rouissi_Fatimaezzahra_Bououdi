# app/core/config.py - VERSION CORRIGÉE
from pydantic_settings import BaseSettings
from typing import Optional, Any
from pydantic import ConfigDict
import os
from dotenv import load_dotenv

# Charge les variables d'environnement
load_dotenv()

class Settings(BaseSettings):
    """Configuration de l'application"""
    
    # MongoDB
    MONGODB_URL: str = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
    DATABASE_NAME: str = os.getenv("DATABASE_NAME", "therapysynth2")
    
    # JWT
    SECRET_KEY: str = os.getenv("SECRET_KEY", "votre-secret-key-super-securisee")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 jours
    
    # Gemini AI (facultatif)
    GEMINI_API_KEY: Optional[str] = os.getenv("GEMINI_API_KEY")
    
    # CORS
    CORS_ORIGINS: list = ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"]
    
    # Application
    DEBUG: bool = os.getenv("DEBUG", "True").lower() == "true"
    
    # Configuration Pydantic
    model_config = ConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",  # ⭐⭐ CRITIQUE: Ignore les variables supplémentaires
        case_sensitive=True
    )
    
    # Propriété pour les autres variables (facultatif)
    @property
    def other_vars(self) -> dict:
        """Retourne les autres variables d'environnement"""
        all_vars = os.environ.copy()
        # Retirer les variables déjà définies
        defined_vars = {
            "MONGODB_URL", "DATABASE_NAME", "SECRET_KEY", 
            "GEMINI_API_KEY", "DEBUG", "CORS_ORIGINS"
        }
        for var in defined_vars:
            all_vars.pop(var, None)
        return all_vars

# Instance globale
try:
    settings = Settings()
    print("✅ Configuration chargée avec succès")
    print(f"📦 Base de données: {settings.DATABASE_NAME}")
    print(f"🔐 JWT activé: {'Oui' if settings.SECRET_KEY else 'Non'}")
    print(f"🤖 Gemini AI: {'Activé' if settings.GEMINI_API_KEY else 'Désactivé'}")
    print(f"🔧 Variables supplémentaires détectées: {len(settings.other_vars)}")
except Exception as e:
    print(f"❌ Erreur de configuration: {e}")
    # Créer une configuration par défaut
    settings = type('obj', (object,), {
        'MONGODB_URL': 'mongodb://localhost:27017',
        'DATABASE_NAME': 'therapysynth2',
        'SECRET_KEY': 'default-secret-key',
        'ALGORITHM': 'HS256',
        'ACCESS_TOKEN_EXPIRE_MINUTES': 10080,
        'GEMINI_API_KEY': None,
        'DEBUG': True,
        'CORS_ORIGINS': ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"]
    })()
    print("⚠️  Configuration par défaut utilisée")