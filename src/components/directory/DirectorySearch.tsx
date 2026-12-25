import React from 'react';
import { Search, X } from 'lucide-react';

interface DirectorySearchProps {
  value: string;
  onChange: (value: string) => void;
}

const DirectorySearch: React.FC<DirectorySearchProps> = ({ value, onChange }) => {
  return (
    <div className="relative group">
      <div className="absolute left-5 top-1/2 -translate-y-1/2">
        <Search className="h-5 w-5 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Rechercher un partenaire, une culture ou une ville"
        placeholder="Rechercher un partenaire, une filière (anacarde, ananas, irrigation...), une ville..."
        className="w-full pl-14 pr-12 py-4 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 font-bold text-sm focus:outline-none"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Effacer la recherche"
          className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      ) : (
        <div className="absolute right-5 top-1/2 -translate-y-1/2 hidden md:block">
          <kbd className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Filtre live
          </kbd>
        </div>
      )}
    </div>
  );
};

export default DirectorySearch;
