import React from 'react';
import Logo from './Logo';

const LoadingScreen = () => {
  return (
    <div className="fixed inset-0 bg-white dark:bg-slate-950 flex items-center justify-center z-[9999] backdrop-blur-md">
      <div className="text-center">
        <Logo className="w-24 h-24 mb-6 mx-auto" showText={false} animated={true} />
        <p className="mt-8 text-slate-400 dark:text-slate-500 font-bold tracking-[0.2em] text-xs uppercase animate-pulse">
          Chargement de votre exploitation...
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;