// src/components/patient/RejectionNotification.jsx
import React from 'react';
import { AlertCircle, Calendar, User, RefreshCw, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const RejectionNotification = ({ notification, onRetry }) => {
  const metadata = notification.metadata || {};
  const canRetry = metadata.can_retry_date 
    ? new Date(metadata.can_retry_date) <= new Date()
    : false;
  
  const retryDate = metadata.can_retry_date 
    ? format(new Date(metadata.can_retry_date), 'dd MMMM yyyy', { locale: fr })
    : null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <AlertCircle className="w-6 h-6 text-red-600" />
        </div>
        
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-900">
              {notification.title}
            </h3>
            <span className="text-sm text-gray-500">
              {format(new Date(notification.created_at), 'dd/MM/yyyy')}
            </span>
          </div>
          
          <div className="text-gray-700 mb-4 whitespace-pre-line">
            {notification.message}
          </div>
          
          {/* Informations supplémentaires */}
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {metadata.doctor_name && (
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">
                    <span className="font-medium">Médecin:</span> {metadata.doctor_name}
                  </span>
                </div>
              )}
              
              {retryDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">
                    <span className="font-medium">Reprise possible:</span> {retryDate}
                  </span>
                </div>
              )}
              
              {metadata.rejection_reason && (
                <div className="flex items-center gap-2 md:col-span-2">
                  <MessageSquare className="w-4 h-4 text-gray-500" />
                  <span className="text-sm">
                    <span className="font-medium">Raison:</span> {metadata.rejection_reason}
                  </span>
                </div>
              )}
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            {canRetry && (
              <button
                onClick={() => onRetry(metadata.protocol_id)}
                className="btn-primary flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Refaire le questionnaire
              </button>
            )}
            
            {!canRetry && retryDate && (
              <div className="text-sm text-gray-600">
                ⏳ Vous pourrez refaire le questionnaire le {retryDate}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RejectionNotification;