import os
import aiohttp
import asyncio
from dotenv import load_dotenv

load_dotenv()

async def list_available_models():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        print("❌ GEMINI_API_KEY manquant dans .env")
        return
    
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
    
    async with aiohttp.ClientSession() as session:
        async with session.get(url) as response:
            if response.status == 200:
                data = await response.json()
                print("📋 Modèles Gemini disponibles:")
                print("-" * 50)
                for model in data.get("models", []):
                    name = model.get("name", "")
                    display_name = model.get("displayName", "")
                    supported_methods = model.get("supportedGenerationMethods", [])
                    
                    if "generateContent" in supported_methods:
                        print(f"✅ {name}")
                        print(f"   Nom affiché: {display_name}")
                        print(f"   Méthodes: {', '.join(supported_methods)}")
                        print("-" * 30)
            else:
                print(f"❌ Erreur: {response.status}")
                print(await response.text())

if __name__ == "__main__":
    asyncio.run(list_available_models())