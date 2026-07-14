import React from 'react';
import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ fullScreen = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-4 text-slate-400">
      <Loader2 className="h-10 w-10 animate-spin text-primary-500" />
      <span className="text-sm font-medium animate-pulse">Loading data...</span>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-950">
        {content}
      </div>
    );
  }

  return <div className="py-12">{content}</div>;
};

export default LoadingSpinner;
