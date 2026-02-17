# Dans app/api/protocols.py - Ajoutez cette route
@router.get("/doctor/dashboard")
async def get_doctor_dashboard(
    current_doctor: dict = Depends(get_current_doctor)
):
    """Retourne les statistiques du dashboard médecin"""
    try:
        doctor_id = str(current_doctor.get("_id"))
        
        # Récupérer les protocoles en attente
        protocols = await protocol_service.get_doctor_pending_protocols(doctor_id)
        
        # Récupérer TOUS les patients du médecin
        from app.db.database import patient_collection
        total_patients = await patient_collection.count_documents({
            "doctor_id": doctor_id
        })
        
        # Calculer les statistiques
        urgent_cases = sum(1 for p in protocols if p.get("suicidal_risk", False))
        
        # Score moyen
        if protocols:
            average_score = sum(p.get("score", 0) for p in protocols) / len(protocols)
        else:
            average_score = 0
        
        return {
            "success": True,
            "data": {
                "total_patients": total_patients,
                "pending_protocols": len(protocols),
                "urgent_cases": urgent_cases,
                "average_score": round(average_score, 1),
                "recent_activity": await self._get_recent_activity(doctor_id)
            }
        }
        
    except Exception as e:
        print(f"❌ Erreur dashboard: {e}")
        return {
            "success": False,
            "error": str(e),
            "data": {
                "total_patients": 0,
                "pending_protocols": 0,
                "urgent_cases": 0,
                "average_score": 0
            }
        }

