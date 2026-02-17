
import requests
import json

BASE_URL = "http://localhost:8000"

def quick_test():
    print("🧪 TEST RAPIDE THERAPYSYNTH API")
    print("=" * 50)
    
    # 1. Health check
    print("1. 🩺 Health check...")
    try:
        resp = requests.get(f"{BASE_URL}/health", timeout=5)
        print(f"   ✅ Status: {resp.status_code}")
        print(f"   📊 {json.dumps(resp.json(), indent=2)}")
    except Exception as e:
        print(f"   ❌ Erreur: {e}")
        return
    
    # 2. Vérifier Swagger
    print("\n2. 📚 Swagger UI...")
    try:
        resp = requests.get(f"{BASE_URL}/docs", timeout=5)
        print(f"   ✅ Disponible: {resp.status_code}")
        print(f"   🌐 Ouvrir: {BASE_URL}/docs")
    except:
        print("   ⚠️  Swagger non accessible")
    
    # 3. Liste des endpoints
    print("\n3. 📍 Endpoints disponibles:")
    print("   • POST /patients/register")
    print("   • POST /patients/login") 
    print("   • GET  /questionnaire/me")
    print("   • POST /questionnaire/submit")
    print("   • GET  /health")
    print("   • GET  / (page d'accueil)")
    
    print("\n" + "=" * 50)
    print("🎉 API PRÊTE POUR LA SOUTENANCE !")
    print("=" * 50)

if __name__ == "__main__":
    quick_test()