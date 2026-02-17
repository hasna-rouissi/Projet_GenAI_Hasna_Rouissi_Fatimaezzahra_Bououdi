# app/db/database.py - VERSION SIMPLIFIÉE
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

# Connexion MongoDB
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URI)
db = client["therapysynth2"]

# Collections
doctor_collection = db["doctors"]
patient_collection = db["patients"]
protocol_collection = db["protocols"]
questionnaire_collection = db["questionnaires"]

activity_collection = db["activities"]
feedback_collection = db["feedbacks"]

# Nouvelles collections pour le rejet
notification_collection = db["notifications"]
rejection_collection = db["protocol_rejections"]

# Fonction pour tester la connexion
async def connect_db():
    """Teste la connexion MongoDB"""
    try:
        await client.admin.command("ping")
        print("✅ MongoDB connecté")
        return True
    except Exception as e:
        print(f"❌ MongoDB erreur: {e}")
        return False

# Fonction pour obtenir la base (dépendance FastAPI)
async def get_database():
    """Retourne la base de données"""
    return db

# Fonction pour fermer la connexion
async def close_db():
    """Ferme la connexion MongoDB"""
    client.close()
    print("✅ MongoDB fermé")

# Fonction pour obtenir une collection (AJOUTÉE)
async def get_collection(collection_name: str):
    """Retourne une collection par son nom"""
    return db[collection_name]

# Fonction pour tester la connexion (AJOUTÉE)
async def test_connection():
    """Teste la connexion MongoDB"""
    try:
        await client.admin.command("ping")
        return True
    except:
        return False

# Fonction pour obtenir les stats (AJOUTÉE)
async def get_db_stats():
    """Retourne les statistiques de la base"""
    try:
        stats = {}
        collections = ["doctors", "patients", "protocols", "questionnaires", "notifications"]
        
        for coll_name in collections:
            collection = db[coll_name]
            count = await collection.count_documents({})
            stats[coll_name] = count
        
        return stats
    except Exception as e:
        return {"error": str(e)}

# Alias pour init_db (AJOUTÉ - même fonction que connect_db)
init_db = connect_db

# Variables d'export
__all__ = [
    'client', 'db',
    'doctor_collection', 'patient_collection', 'protocol_collection',
    'questionnaire_collection', 'notification_collection',
    'activity_collection', 'feedback_collection','protocol_rejections',
    'connect_db', 'get_database', 'close_db',
    'get_collection', 'test_connection', 'get_db_stats', 'init_db'
]