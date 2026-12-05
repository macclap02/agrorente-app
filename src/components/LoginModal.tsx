import React, { useState } from 'react';
import { X, Apple } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { signInWithProvider } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleProviderSignIn = async (provider: 'google' | 'facebook' | 'apple') => {
    try {
      setIsLoading(true);
      setError(null);
      const { error } = await signInWithProvider(provider as any);
      if (error) throw new Error(error);
      onClose();
    } catch (error: any) {
      console.error(`Erreur de connexion ${provider}:`, error);
      setError(`Erreur lors de la connexion avec ${provider}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div className="premium-card w-full max-w-md relative z-10 overflow-hidden animate-slideUp">
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tighter">Bienvenue</h2>
              <p className="text-slate-500 text-sm">Connectez-vous pour gérer vos cultures.</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 bg-slate-100 rounded-xl text-slate-500 hover:text-slate-900 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-medium animate-shake">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={() => handleProviderSignIn('google')}
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-3 py-3.5 px-6 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                <span>Continuer avec Google</span>
              </button>

              <button
                onClick={() => handleProviderSignIn('apple')}
                disabled={isLoading}
                className="w-full flex items-center justify-center space-x-3 py-3.5 px-6 bg-slate-900 text-white rounded-2xl font-bold hover:bg-black transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
              >
                <Apple className="w-5 h-5" />
                <span>Continuer avec Apple</span>
              </button>
            </div>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-100"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                <span className="bg-white px-4 text-slate-400">Ou</span>
              </div>
            </div>

            <p className="text-center text-sm text-slate-500 max-w-[200px] mx-auto leading-relaxed">
              En continuant, vous acceptez nos{' '}
              <button className="text-emerald-600 font-bold hover:underline">conditions d'utilisation</button>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginModal;