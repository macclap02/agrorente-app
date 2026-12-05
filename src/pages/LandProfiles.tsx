import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Droplet,
  Mountain,
  Leaf,
  Scale,
  Plus,
  Trash2,
  Edit2,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { ecowasCountries } from '../data/countries';
import { pb, isPocketBaseConfigured, pocStorage } from '../lib/pocketbase';
import { useAuth } from '../context/AuthContext';
import { isPremium } from '../utils/premium';
import { LandProfile } from '../types/database';

const LandProfiles = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    size: '',
    country: '',
    region: '',
    features: [] as string[],
    relief: 'flat' as const,
    current_practices: '',
    environmental_constraints: '',
  });
  const [selectedCountry, setSelectedCountry] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedLands, setSavedLands] = useState<LandProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    if (user) {
      fetchLands();
    }
  }, [user]);

  const fetchLands = async () => {
    try {
      if (isPocketBaseConfigured && !String(user?.id || '').startsWith('POC-')) {
        const records = await pb.collection('land_profiles').getFullList({
          filter: `user_id = "${user?.id}"`,
          sort: '-created',
        });
        setSavedLands(
          records.map((r) => ({
            id: r.id,
            user_id: r.user_id,
            name: r.name,
            region: r.region,
            country: r.country,
            size: r.size,
            ph: r.ph,
            soil_type: r.soil_type,
            water_access: r.water_access,
            topography: r.topography,
            created_at: r.created,
          })) as unknown as LandProfile[]
        );
      } else {
        const localLands = pocStorage
          .get<any[]>('land_profiles', [])
          .filter((l) => l.user_id === user?.id);
        setSavedLands(localLands as LandProfile[]);
      }
    } catch {
      const localLands = pocStorage
        .get<any[]>('land_profiles', [])
        .filter((l) => l.user_id === user?.id);
      setSavedLands(localLands as LandProfile[]);
    } finally {
      setLoading(false);
    }
  };

  const regions = selectedCountry
    ? ecowasCountries.find((c: any) => c.name === selectedCountry)?.regions || []
    : [];

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const country = e.target.value;
    setSelectedCountry(country);
    setFormData((prev) => ({ ...prev, country, region: '' }));
  };

  const handleFeatureToggle = (feature: string) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter((f) => f !== feature)
        : [...prev.features, feature],
    }));
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.name.trim()) newErrors.name = "Le nom du terrain est requis.";
    if (!formData.size || parseFloat(formData.size) <= 0) newErrors.size = "La taille doit être un nombre positif.";
    if (!formData.country) newErrors.country = "Veuillez sélectionner un pays.";
    if (!formData.region) newErrors.region = "Veuillez sélectionner une région.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Check Limits
    const limit = isPremium(user) ? 10 : 2;
    if (savedLands.length >= limit) {
      setMsg({ type: 'error', text: `Limite atteinte (${limit} terrains). Passez Premium pour plus.` });
      return;
    }

    if (validateForm()) {
      setSubmitting(true);
      setMsg(null);

      try {
        const payload = {
          id: `poc-land-${Date.now()}`,
          user_id: user.id,
          name: formData.name,
          size: parseFloat(formData.size),
          country: formData.country,
          region: formData.region,
          features: formData.features,
          relief: formData.relief,
          topography: formData.relief,
          current_practices: formData.current_practices,
          environmental_constraints: formData.environmental_constraints,
          created_at: new Date().toISOString(),
        };

        if (isPocketBaseConfigured && !String(user.id).startsWith('POC-')) {
          await pb.collection('land_profiles').create(payload);
        } else {
          const all = pocStorage.get<any[]>('land_profiles', []);
          pocStorage.set('land_profiles', [payload, ...all]);
        }

        setMsg({ type: 'success', text: 'Terrain ajouté avec succès !' });
        setFormData({
          name: '',
          size: '',
          country: '',
          region: '',
          features: [],
          relief: 'flat',
          current_practices: '',
          environmental_constraints: '',
        });
        setSelectedCountry('');
        fetchLands();
      } catch (err) {
        setMsg({ type: 'error', text: "Erreur lors de l'enregistrement du terrain." });
        console.error(err);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Voulez-vous vraiment supprimer ce terrain ?')) return;

    try {
      if (isPocketBaseConfigured && !id.startsWith('poc-land-')) {
        await pb.collection('land_profiles').delete(id);
      }
      const all = pocStorage.get<any[]>('land_profiles', []);
      pocStorage.set(
        'land_profiles',
        all.filter((l) => l.id !== id)
      );
      fetchLands();
    } catch {
      alert('Erreur lors de la suppression.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20">
      {/* ... header and JSX remain mostly the same */}
      <header className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Profils Terrains</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Gérez vos parcelles pour obtenir des recommandations de cultures géo-localisées et éco-responsables.
        </p>
      </header>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="premium-card p-8 dark:bg-slate-900 dark:border-slate-800">
          <h2 className="text-xl font-bold mb-6 flex items-center dark:text-white">
            <Plus className="h-5 w-5 mr-2 text-emerald-600" /> Ajouter une parcelle
          </h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nom de la parcelle</label>
                <input
                  type="text"
                  className="input-field dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Plantation Nord"
                />
                {errors.name && <span className="text-xs text-red-500 font-medium">{errors.name}</span>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Taille (ha)</label>
                <input
                  type="number"
                  className="input-field dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={formData.size}
                  onChange={(e) => setFormData((prev) => ({ ...prev, size: e.target.value }))}
                  placeholder="Ex: 2.5"
                  step="0.01"
                />
                {errors.size && <span className="text-xs text-red-500 font-medium">{errors.size}</span>}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Pays</label>
                <select
                  className="input-field dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={selectedCountry}
                  onChange={handleCountryChange}
                >
                  <option value="">Sélectionner</option>
                  {ecowasCountries.map((c: any) => (
                    <option key={c.name} value={c.name} className="dark:bg-slate-800">{c.name}</option>
                  ))}
                </select>
                {errors.country && <span className="text-xs text-red-500 font-medium">{errors.country}</span>}
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Région</label>
                <select
                  className="input-field dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={formData.region}
                  disabled={!selectedCountry}
                  onChange={(e) => setFormData((prev) => ({ ...prev, region: e.target.value }))}
                >
                  <option value="">Sélectionner</option>
                  {regions.map((r: string) => (
                    <option key={r} value={r} className="dark:bg-slate-800">{r}</option>
                  ))}
                </select>
                {errors.region && <span className="text-xs text-red-500 font-medium">{errors.region}</span>}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Caractéristiques & Relief</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleFeatureToggle('water')}
                  className={`flex items-center justify-center p-3 border-2 rounded-xl transition-all ${formData.features.includes('water')
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-800 text-slate-500'
                    }`}
                >
                  <Droplet className="h-4 w-4 mr-2" />
                  <span className="text-sm font-medium">Point d'eau</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFeatureToggle('rocks')}
                  className={`flex items-center justify-center p-3 border-2 rounded-xl transition-all ${formData.features.includes('rocks')
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-800 text-slate-500'
                    }`}
                >
                  <Mountain className="h-4 w-4 mr-2" />
                  <span className="text-sm font-medium">Rocailles</span>
                </button>
              </div>
              <select
                className="input-field dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                value={formData.relief}
                onChange={(e) => setFormData((prev) => ({ ...prev, relief: e.target.value as any }))}
              >
                <option value="flat" className="dark:bg-slate-800">Relief : Plat</option>
                <option value="slope" className="dark:bg-slate-800">Relief : En pente</option>
                <option value="hilly" className="dark:bg-slate-800">Relief : Accidenté</option>
              </select>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Pratiques agricoles actuelles</label>
                <textarea
                  className="input-field h-24 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={formData.current_practices}
                  onChange={(e) => setFormData((prev) => ({ ...prev, current_practices: e.target.value }))}
                  placeholder="Ex: Culture de maïs sans pesticides depuis 2 ans, friche saisonnière..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Contraintes environnementales</label>
                <input
                  type="text"
                  className="input-field dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  value={formData.environmental_constraints}
                  onChange={(e) => setFormData((prev) => ({ ...prev, environmental_constraints: e.target.value }))}
                  placeholder="Ex: Proximité d'un cours d'eau, vent fort, parcelle clôturée..."
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : "Enregistrer le terrain"}
            </button>

            {msg && (
              <div className={`p-4 rounded-xl flex items-center space-x-2 ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {msg.type === 'success' && <CheckCircle2 className="h-5 w-5" />}
                <span className="text-sm font-medium">{msg.text}</span>
              </div>
            )}
          </form>
        </div>

        <div className="space-y-8">
          <div className="premium-card p-1 overflow-hidden h-72 relative dark:bg-slate-900 dark:border-slate-800">
            <div className="absolute inset-0 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 text-center p-8">
              <div className="space-y-2">
                <MapPin className="h-8 w-8 mx-auto opacity-20" />
                <p className="text-sm">Sélectionnez une région pour activer la vue satellite interactive.</p>
              </div>
            </div>
            {formData.region && (
              <iframe
                title="Map Preview"
                className="w-full h-full relative z-10"
                frameBorder="0"
                src={`https://www.google.com/maps/embed/v1/place?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&q=${formData.region}, ${formData.country}`}
              ></iframe>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center dark:text-white">
              Vos parcelles ({savedLands.length})
            </h2>
            {loading ? (
              <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-emerald-600" /></div>
            ) : savedLands.length === 0 ? (
              <div className="premium-card p-12 text-center text-slate-400 dark:text-slate-500 border-dashed border-2 dark:border-slate-800">
                Aucune parcelle enregistrée pour le moment.
              </div>
            ) : (
              <div className="grid gap-4">
                {savedLands.map((land) => (
                  <div key={land.id} className="premium-card p-5 group flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
                    <div className="flex items-center space-x-4">
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl text-emerald-600 dark:text-emerald-400">
                        <Leaf className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white">{land.name}</h3>
                        <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          <span className="flex items-center"><Scale className="h-3 w-3 mr-1" /> {land.size} ha</span>
                          <span className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
                            <MapPin className="h-3 w-3 mr-1" /> {land.region}, {land.country}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 text-slate-400 dark:text-slate-600 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"><Edit2 className="h-4 w-4" /></button>
                      <button
                        onClick={() => handleDelete(land.id)}
                        className="p-2 text-slate-400 dark:text-slate-600 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandProfiles;