import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, LogOut, Sun, Moon, Home, Globe2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoginModal from './LoginModal';
import { useTheme } from '../context/ThemeContext';
import { useCountryPack } from '../context/CountryPackContext';
import type { CountryPackId } from '../packs';
import Logo from './Logo';
import NotificationCenter from './notifications/NotificationCenter';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requireAuth?: boolean;
  isPremium?: boolean;
}

interface NavbarProps {
  items: NavItem[];
}

const Navbar: React.FC<NavbarProps> = ({ items }) => {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { activePack, activePackId, availablePacks, isLocked, setActivePackId } = useCountryPack();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
      setMobileMenuOpen(false);
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  const filteredItems = items.filter(item => !item.requireAuth || user);

  return (
    <>
      <nav className={`transition-all duration-300 ${isScrolled ? 'py-2 shadow-lg shadow-green-900/5' : 'py-4'} ${'sticky top-0 z-50 glass-nav'
        } max-lg:relative max-lg:bg-white/80 max-lg:dark:bg-slate-900/80`}>
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-3 group" onClick={() => setMobileMenuOpen(false)}>
              <Logo className="h-10 w-auto" showText={true} />
            </Link>

            <div className="hidden lg:flex items-center space-x-2">
              {filteredItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${isActive
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 dark:shadow-emerald-900/40'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 hover:text-emerald-700 dark:hover:text-emerald-400'
                      }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center space-x-3">
              {/* Sélecteur Pays / Programme National visible sur tablette & desktop */}
              {isLocked && activePack ? (
                <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-xs font-black border border-emerald-200 dark:border-emerald-800">
                  <span>{activePack.flagEmoji}</span>
                  <span>{activePack.programShortBadge}</span>
                </span>
              ) : (
                <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50/80 dark:bg-slate-800 border border-emerald-200/80 dark:border-slate-700">
                  <Globe2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <select
                    aria-label="Mode pays ou programme national actif"
                    value={activePackId}
                    onChange={(e) => setActivePackId(e.target.value as CountryPackId | 'panafrican')}
                    className="bg-transparent text-xs font-black text-emerald-900 dark:text-emerald-300 outline-none cursor-pointer pr-1 max-w-[165px]"
                  >
                    <option value="panafrican" className="text-slate-900">🌍 Pan-Africain</option>
                    {availablePacks.map((pack) => (
                      <option key={pack.id} value={pack.id} className="text-slate-900">
                        {pack.flagEmoji} {pack.programShortBadge}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                aria-label="Changer de thème"
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>

              {user && <NotificationCenter />}

              {user ? (
                <div className="flex items-center space-x-3">
                  <Link to="/profile" className="hidden md:block text-right group">
                    <p className="text-xs font-bold text-slate-400 uppercase group-hover:text-emerald-500 transition-colors">Producteur</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white leading-none group-hover:text-emerald-600 transition-colors">
                      {user.email?.split('@')[0]}
                    </p>
                  </Link>
                  <button
                    onClick={handleSignOut}
                    aria-label="Se déconnecter"
                    title="Se déconnecter"
                    className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-red-50 hover:text-red-600 transition-colors dark:bg-slate-800 dark:text-slate-300 dark:hover:text-red-400"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <button
                  className="hidden md:block btn-secondary !py-2.5 !px-5 text-sm dark:bg-slate-800 dark:text-white dark:border-slate-700"
                  onClick={() => setLoginModalOpen(true)}
                >
                  Connexion
                </button>
              )}

              <Link to="/premium" className="hidden sm:inline-flex bg-premium-gold text-white px-4 lg:px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-amber-200 dark:shadow-none hover:scale-105 transition-transform">
                Premium
              </Link>

              {/* Bouton de menu mobile */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2.5 rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                aria-label="Menu principal"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Menu mobile déroulant */}
        {mobileMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-2xl animate-slideUp">
            <div className="container mx-auto px-4 py-6 space-y-4">
              {/* Infos utilisateur ou bouton de connexion */}
              {user ? (
                <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-slate-800/50 flex items-center justify-between border border-emerald-100/10 dark:border-slate-700/50">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase">Producteur</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {user.email?.split('@')[0]}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Voir mon profil
                  </Link>
                </div>
              ) : (
                <button
                  className="w-full text-center btn-secondary !py-3 text-sm dark:bg-slate-800 dark:text-white dark:border-slate-700"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setLoginModalOpen(true);
                  }}
                >
                  Connexion
                </button>
              )}

              {/* Sélecteur Pays / Programme dans le menu mobile */}
              {!isLocked && (
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Globe2 className="h-4 w-4 text-emerald-600" /> Mode Pays
                  </span>
                  <select
                    aria-label="Mode pays mobile"
                    value={activePackId}
                    onChange={(e) => setActivePackId(e.target.value as CountryPackId | 'panafrican')}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-black text-emerald-800 dark:text-emerald-300 outline-none"
                  >
                    <option value="panafrican">🌍 Pan-Africain</option>
                    {availablePacks.map((pack) => (
                      <option key={pack.id} value={pack.id}>
                        {pack.flagEmoji} {pack.programShortBadge}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Liens de navigation principaux */}
              <div className="grid grid-cols-1 gap-2">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    location.pathname === '/'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200 dark:shadow-none'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-400'
                  }`}
                >
                  <Home className="h-4 w-4" />
                  <span>Accueil</span>
                </Link>

                {filteredItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.path === '/'
                      ? location.pathname === '/'
                      : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${isActive
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200 dark:shadow-none'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-400'
                        }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Lien premium mobile */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <Link
                  to="/premium"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center w-full bg-premium-gold text-white py-3 rounded-xl text-sm font-bold shadow-lg shadow-amber-200 dark:shadow-none hover:scale-[1.02] transition-transform"
                >
                  Découvrir l'offre Premium
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </>
  );
};

export default Navbar;