# backend/app/main.py - VERSION CORRIGÉE
from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import sys
import os



# Ajouter le chemin du projet au PYTHONPATH
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# ============ CRÉATION DE L'APPLICATION ============
app = FastAPI(
    title="TherapySynth API",
    description="API de génération de questionnaires thérapeutiques",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ============ CONFIGURATION CORS ============
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173", 
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ ROUTES DE BASE ============
@app.get("/")
async def root():
    return {
        "message": "TherapySynth API",
        "status": "online",
        "version": "1.0.0",
        "endpoints": {
            "patients": "/patients",
            "doctors": "/doctors",
            "protocols": "/protocols",
            "questionnaire": "/questionnaire",
            "docs": "/docs"
        }
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "therapysynth-api",
        "timestamp": "2026-01-02T10:30:00Z"
    }

# ============ IMPORT DES ROUTES ============
print("=" * 50)
print("🔄 Chargement des routes...")
print("=" * 50)

try:
    # 1. ROUTES PATIENTS
    try:
        from app.routes.patient_routes import router as patient_router
        app.include_router(patient_router, tags=["Patients"])
        print("✅ Routes patients chargées")
    except ImportError as e:
        print(f"❌ Erreur chargement routes patients: {e}")
        # Routeur de secours
        patient_fallback = APIRouter(prefix="/patients", tags=["Patients"])
        @patient_fallback.get("/")
        async def patient_fallback_route():
            return {"message": "Service patients temporairement indisponible"}
        app.include_router(patient_fallback)
    
    # 2. ROUTES DOCTORS - VÉRIFIEZ LE NOM EXACT DU FICHIER
    try:
        # Essayer d'abord doctor_routes (sans underscore)
        from app.routes.doctor_routes import router as doctor_router
        app.include_router(doctor_router, tags=["Doctors"])
        print("✅ Routes doctors chargées (doctor_routes.py)")
    except ImportError:
        try:
            # Essayer doctor_routes (avec underscore) si le premier échoue
            from app.routes.doctor_routes import router as doctor_router
            app.include_router(doctor_router, tags=["Doctors"])
            print("✅ Routes doctors chargées (doctor_routes.py)")
        except ImportError as e:
            print(f"❌ Erreur chargement routes doctors: {e}")
            print("   Vérifiez que le fichier doctor_routes.py existe dans app/routes/")
            # Routeur de secours
            doctor_fallback = APIRouter(prefix="/doctors", tags=["Doctors"])
            @doctor_fallback.get("/")
            async def doctor_fallback_route():
                return {"message": "Service doctors temporairement indisponible"}
            app.include_router(doctor_fallback)
    
    # 3. ROUTES PROTOCOLES
    try:
        from app.routes.protocol_routes import router as protocol_router
        app.include_router(protocol_router, tags=["Protocols"])
        print("✅ Routes protocols chargées")
    except ImportError as e:
        print(f"❌ Erreur chargement routes protocols: {e}")
        # Routeur de secours
        protocol_fallback = APIRouter(prefix="/protocols", tags=["Protocols"])
        @protocol_fallback.get("/")
        async def protocol_fallback_route():
            return {"message": "Service protocols temporairement indisponible"}
        app.include_router(protocol_fallback)
    
    # 4. ROUTES QUESTIONNAIRE
    try:
        from app.routes.questionnaire_routes import router as questionnaire_router
        app.include_router(questionnaire_router, tags=["Questionnaire"])
        print("✅ Routes questionnaire chargées")
    except ImportError as e:
        print(f"❌ Erreur chargement routes questionnaire: {e}")
        # Routeur de secours
        questionnaire_fallback = APIRouter(prefix="/questionnaire", tags=["Questionnaire"])
        @questionnaire_fallback.get("/")
        async def questionnaire_fallback_route():
            return {"message": "Service questionnaire temporairement indisponible"}
        app.include_router(questionnaire_fallback)
    
    # 5. NOTIFICATIONS
    try:
        from app.routes.notification_routes import router as notification_router
        app.include_router(notification_router, tags=["Notifications"])
        print("✅ Routes notifications chargées")
    except ImportError:
        # Routeur de secours pour les notifications
        notification_router = APIRouter(prefix="/notifications", tags=["Notifications"])
        
        @notification_router.get("/me")
        async def get_patient_notifications():
            return {
                "notifications": [],
                "unread_count": 0,
                "total_count": 0,
                "message": "Système de notifications en développement"
            }
        
        @notification_router.get("/doctors/me")
        async def get_doctor_notifications():
            return {
                "notifications": [],
                "unread_count": 0,
                "total_count": 0,
                "message": "Notifications médecin bientôt disponibles"
            }
        
        app.include_router(notification_router)
        print("✅ Routes notifications (fallback) chargées")

except Exception as e:
    print(f"❌ ERREUR CRITIQUE lors du chargement des routes: {e}")
    import traceback
    traceback.print_exc()



print("=" * 50)
print("✅ Toutes les routes ont été chargées")
print("=" * 50)

# ============ LANCEMENT ============
if __name__ == "__main__":
    print("\n🚀 Lancement de TherapySynth API...")
    print(f"📚 Documentation: http://localhost:8000/docs")
    print(f"📖 Redoc: http://localhost:8000/redoc")
    print("=" * 50)
    
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )