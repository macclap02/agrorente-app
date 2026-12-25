import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-28 lg:pb-12 mt-12 border-t border-slate-800">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Sprout className="h-6 w-6 text-emerald-500" />
            <h3 className="text-xl font-black text-white">AgroRente Africa</h3>
          </div>
          <p className="text-sm text-slate-400">
            Outils d'aide à la décision agro-économique et Desk Courtage pour les exploitants et investisseurs africains.
          </p>
        </div>
        <div>
          <h4 className="font-bold text-white mb-4 uppercase tracking-wider text-sm">Outils</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/parcellage" className="hover:text-emerald-400 transition-colors">Studio de Parcellage</Link></li>
            <li><Link to="/simulator" className="hover:text-emerald-400 transition-colors">Simulateur de rentabilité</Link></li>
            <li><Link to="/cultures" className="hover:text-emerald-400 transition-colors">Fiches cultures & élevages</Link></li>
            <li><Link to="/equipment-investment" className="hover:text-emerald-400 transition-colors">Équipements & chaîne du froid</Link></li>
            <li><Link to="/directory" className="hover:text-emerald-400 transition-colors">Annuaire des prestataires</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-white mb-4 uppercase tracking-wider text-sm">Ressources</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/articles" className="hover:text-emerald-400 transition-colors">Hub Knowledge (Guides)</Link></li>
            <li><Link to="/simulations" className="hover:text-emerald-400 transition-colors">Historique des audits</Link></li>
            <li><Link to="/profiles" className="hover:text-emerald-400 transition-colors">Mes parcelles</Link></li>
            <li><Link to="/premium" className="hover:text-emerald-400 transition-colors">Tarifs & abonnements</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold text-white mb-4 uppercase tracking-wider text-sm">Contact & Support</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <a href="mailto:contact@agrorente.africa" className="hover:text-emerald-400 transition-colors">
                contact@agrorente.africa
              </a>
            </li>
            <li>
              <Link to="/verify" className="text-amber-400 hover:text-amber-300 font-semibold transition-colors">
                🛡️ Vérifier une référence / Anti-Arnaque
              </Link>
            </li>
            <li>
              <Link to="/directory/register" className="hover:text-emerald-400 transition-colors">
                Référencer votre organisation
              </Link>
            </li>
            <li className="text-xs text-slate-500 pt-2">
              Les simulations fournissent des ordres de grandeur indicatifs et ne remplacent pas un audit agronomique sur site.
            </li>
          </ul>
        </div>
      </div>
      <div className="container mx-auto px-4 mt-10 pt-8 border-t border-slate-800 text-center text-sm text-slate-500">
        &copy; {new Date().getFullYear()} AgroRente Africa. Tous droits réservés.
      </div>
    </footer>
  );
};

export default Footer;
