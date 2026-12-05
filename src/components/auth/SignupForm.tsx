import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Mail, Lock, UserPlus, ArrowRight, AlertCircle, Loader2, CheckCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function SignupForm() {
  const { signUpWithPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    setLoading(true);

    try {
      const { error } = await signUpWithPassword(email, password);
      if (error) {
        setError(error);
      } else {
        setOk('Compte créé avec succès ! Prêt à cultiver ?');
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (err) {
      setError("Une erreur est survenue lors de l'inscription.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800">
        
        {/* Left Side: Visual/Marketing */}
        <div className="relative hidden md:flex flex-col justify-between p-12 bg-emerald-950 text-white overflow-hidden text-center md:text-left">
          <div className="absolute inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&q=80&w=1000" 
              className="w-full h-full object-cover opacity-20"
              alt="Background"
            />
            <div className="absolute inset-0 bg-emerald-950/40" />
          </div>

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-2 text-2xl font-black tracking-tighter text-white mb-12">
              <span className="text-emerald-500 italic">Agro</span>Rente
            </Link>
            <h2 className="text-4xl font-black leading-tight tracking-tighter mb-6 uppercase">
              Rejoignez la <br />
              <span className="text-emerald-500">Nouvelle Génération</span> <br />
              Agricole.
            </h2>
            <div className="space-y-4 text-slate-300 font-medium text-sm">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-emerald-500" />
                <span>Analyses de rentabilité gratuites</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-emerald-500" />
                <span>Accès à l'annuaire des pros</span>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-emerald-500" />
                <span>Guides culturaux innovants</span>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs font-black uppercase tracking-widest text-emerald-600">
            Libérez votre potentiel agricole
          </p>
        </div>

        {/* Right Side: Form */}
        <div className="p-8 md:p-16 flex flex-col justify-center space-y-8">
          <div className="space-y-2 text-center md:text-left">
            <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Créer un compte</h1>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Rejoignez AgroRente en moins de 30 secondes.</p>
          </div>

          {ok ? (
            <div className="p-8 bg-emerald-50 dark:bg-emerald-900/20 rounded-[2rem] border-2 border-emerald-500/20 text-center space-y-4 animate-bounceIn">
              <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">{ok}</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Redirection vers la connexion...</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-4">
                <div className="relative group">
                  <input
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent rounded-2xl focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 transition-all font-bold text-sm outline-none text-slate-900 dark:text-white"
                    placeholder="votre@email.com"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                </div>

                <div className="relative group">
                  <input
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 dark:bg-slate-800/50 border-2 border-transparent rounded-2xl focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 transition-all font-bold text-sm outline-none text-slate-900 dark:text-white"
                    placeholder="Choisir un mot de passe"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-2xl text-red-700 dark:text-red-400 text-xs font-medium animate-shake">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all active:scale-95 shadow-lg shadow-emerald-200 dark:shadow-none flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    S'inscrire
                    <UserPlus className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>
          )}

          <p className="text-center text-sm font-medium text-slate-500 dark:text-slate-400 mt-4">
            Déjà un compte ?{' '}
            <Link to="/login" className="text-emerald-600 dark:text-emerald-400 font-black hover:underline">
              Se connecter
            </Link>
          </p>
          
          <p className="text-xs text-center text-slate-400 dark:text-slate-600 uppercase font-bold tracking-widest px-8">
            En vous inscrivant, vous acceptez nos CGU et la politique de confidentialité.
          </p>
        </div>
      </div>
    </div>
  );
}
