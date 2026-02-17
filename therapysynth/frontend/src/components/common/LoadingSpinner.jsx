import React from 'react';
import { Loader } from 'lucide-react';

const LoadingSpinner = ({ size = 'medium', text = 'Chargement...' }) => {
  const sizeClasses = {
    small: 'w-6 h-6',
    medium: 'w-8 h-8',
    large: 'w-12 h-12'
  };

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="relative">
        <Loader className={`${sizeClasses[size]} text-therapy-blue animate-spin`} />
        <div className="absolute inset-0 border-2 border-therapy-blue border-t-transparent rounded-full animate-spin"></div>
      </div>
      {text && (
        <p className="mt-4 text-therapy-gray text-center max-w-xs">{text}</p>
      )}
    </div>
  );
};

export default LoadingSpinner;