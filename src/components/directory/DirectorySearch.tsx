import React from 'react';
import { Search } from 'lucide-react';

interface DirectorySearchProps {
  value: string;
  onChange: (value: string) => void;
}

const DirectorySearch: React.FC<DirectorySearchProps> = ({ value, onChange }) => {
  return (
    <div className="relative group">
      <div className="absolute left-6 top-1/2 -translate-y-1/2">
        <Search className="h-5 w-5 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Nom d'entreprise, service ou spécialisation..."
        className="w-full pl-16 pr-8 py-5 bg-transparent text-slate-900 placeholder:text-slate-400 font-bold text-sm focus:outline-none"
      />
      <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden md:block">
        <kbd className="px-2 py-1 bg-slate-50 border border-slate-100 rounded text-xs font-black text-slate-300 uppercase tracking-widest">
          Entrée
        </kbd>
      </div>
    </div>
  );
};

export default DirectorySearch;