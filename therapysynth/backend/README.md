# TherapySynth Backend

Backend API pour le système de génération de conversations thérapeutiques synthétiques.

## 📋 Fonctionnalités

- **Gestion Patients** : Inscription, authentification, profils
- **Gestion Médecins** : Inscription, authentification, validation
- **Génération IA** : Protocoles personnalisés via IA
- **Validation** : Workflow de validation des protocoles
- **Base de Connaissances** : Questions et protocoles thérapeutiques

## 🚀 Installation

### 1. Prérequis
- Python 3.11+
- MongoDB Atlas (cluster)
- Compte OpenAI (optionnel)

### 2. Configuration

```bash
# Cloner le projet
git clone <repository>
cd therapysynth/backend

# Créer environnement virtuel
python -m venv venv

# Activer (Windows)
venv\Scripts\activate

# Installer les dépendances
pip install -r requirements.txt