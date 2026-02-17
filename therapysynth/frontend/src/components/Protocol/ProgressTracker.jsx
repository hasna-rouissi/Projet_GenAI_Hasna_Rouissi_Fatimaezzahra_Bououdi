import React from 'react';
import { TrendingUp, Calendar, Target } from 'lucide-react';

const ProgressTracker = ({ progressData }) => {
  // Données par défaut si aucune donnée n'est fournie
  const data = progressData || {
    currentWeek: 1,
    totalWeeks: 8,
    completedActivities: 0,
    totalActivities: 0,
    weeklyProgress: []
  };

  const progressPercentage = data.totalActivities > 0 
    ? Math.round((data.completedActivities / data.totalActivities) * 100)
    : 0;

  // Générer les semaines pour l'affichage
  const weeks = Array.from({ length: data.totalWeeks }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      {/* Progression globale */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-therapy-blue" />
            Progression globale
          </h3>
          <span className="font-bold text-therapy-blue">{progressPercentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div 
            className="bg-therapy-blue h-4 rounded-full transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
        <div className="flex justify-between mt-2 text-sm text-therapy-gray">
          <span>{data.completedActivities} activités terminées</span>
          <span>{data.totalActivities} activités au total</span>
        </div>
      </div>

      {/* Timeline des semaines */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-therapy-green" />
          Avancement par semaine
        </h3>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
          {weeks.map((week) => {
            const isCurrent = week === data.currentWeek;
            const isCompleted = week < data.currentWeek;
            const weekProgress = data.weeklyProgress?.find(wp => wp.week === week) || { percentage: 0 };
            
            return (
              <div 
                key={week}
                className={`text-center p-2 rounded-lg ${
                  isCurrent 
                    ? 'bg-therapy-blue text-white' 
                    : isCompleted
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-600'
                }`}
              >
                <div className="text-xs font-medium">S{week}</div>
                {isCompleted && (
                  <div className="text-xs mt-1">✓</div>
                )}
                {isCurrent && (
                  <div className="text-xs mt-1">{weekProgress.percentage || 0}%</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Objectifs atteints */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Target className="w-5 h-5 text-therapy-purple" />
          Objectifs cette semaine
        </h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm">Exercices de respiration</span>
            <span className="badge badge-success text-xs">Terminé</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Journal des pensées</span>
            <span className="badge badge-warning text-xs">En cours</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Activité plaisante</span>
            <span className="badge badge-danger text-xs">À faire</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProgressTracker;