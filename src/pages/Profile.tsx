import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useFavorites } from '../hooks/useFavorites';
import { pb } from '../lib/pocketbase';
import { LandProfile } from '../types/database';
import { crops } from '../data/crops';
import {
    User,
    Settings,
    Moon,
    Sun,
    MapPin,
    Heart,
    LogOut,
    ChevronRight,
    Loader2,
    Edit2,
    ShieldCheck,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { verificationService } from '../services/verificationService';

const Profile = () => {
    const { user, signOut } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { favorites, toggleFavorite } = useFavorites();
    const navigate = useNavigate();

    const [lands, setLands] = useState<LandProfile[]>([]);
    const [loadingLands, setLoadingLands] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [tempName, setTempName] = useState('');
    const [verification, setVerification] = useState<any | null>(null);
    const [loadingVerification, setLoadingVerification] = useState(true);

    const startEditing = (land: LandProfile) => {
        setEditingId(land.id);
        setTempName(land.name);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setTempName('');
    };

    const saveLandName = async (id: string) => {
        if (!tempName.trim()) return;
        try {
            await pb.collection('land_profiles').update(id, { name: tempName });
            setLands(prev => prev.map(l => l.id === id ? { ...l, name: tempName } : l));
            setEditingId(null);
        } catch (err) {
            console.error('Error updating land name:', err);
        }
    };

    useEffect(() => {
        if (user) {
            fetchLands();
            fetchVerification();
        }
    }, [user]);

    const fetchVerification = async () => {
        try {
            const data = await verificationService.getUserVerification(user!.id);
            setVerification(data);
        } catch (err) {
            console.error('Error fetching verification:', err);
        } finally {
            setLoadingVerification(false);
        }
    };

    const fetchLands = async () => {
        try {
            const records = await pb.collection('land_profiles').getFullList({
                filter: `user_id = "${user?.id}"`,
                sort: '-created'
            });

            setLands(records.map(r => ({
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
                created_at: r.created
            })) as unknown as LandProfile[]);
        } catch (err) {
            console.error('Error fetching lands:', err);
        } finally {
            setLoadingLands(false);
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut();
            navigate('/');
        } catch (error) {
            console.error('Sign out error', error);
        }
    };

    const favoriteCrops = crops.filter(c => favorites.includes(c.id));

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            <header className="flex items-center space-x-4 mb-8">
                <div className="h-20 w-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-3xl font-black text-emerald-600 dark:text-emerald-400">
                    {user?.email?.[0].toUpperCase() || 'U'}
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Mon Profil</h1>
                    <p className="text-slate-500 dark:text-slate-400">{user?.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                        <span className={`text-xs px-2 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 ${verification?.status === 'verified'
                                ? verification.is_investor
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}>
                            {verification?.status === 'verified'
                                ? verification.is_investor ? <><ShieldCheck className="h-3 w-3" /> Investisseur Certifié</> : <><CheckCircle2 className="h-3 w-3" /> Producteur Vérifié</>
                                : 'Membre Standard'}
                        </span>
                        {verification?.status === 'pending' && (
                            <span className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 text-xs px-2 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" /> Vérification en cours
                            </span>
                        )}
                    </div>
                </div>
            </header>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Settings Card */}
                <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 space-y-6">
                    <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <Settings className="h-5 w-5 text-emerald-600" /> Préférences
                    </h2>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                            <div className="flex items-center gap-3">
                                {theme === 'dark' ? <Moon className="h-5 w-5 text-slate-400" /> : <Sun className="h-5 w-5 text-amber-500" />}
                                <span className="font-medium text-slate-700 dark:text-slate-200">Mode Sombre</span>
                            </div>
                            <button
                                onClick={toggleTheme}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${theme === 'dark' ? 'bg-emerald-600' : 'bg-slate-200'
                                    }`}
                            >
                                <span
                                    className={`${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'
                                        } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                                />
                            </button>
                        </div>
                    </div>

                    <button
                        onClick={handleSignOut}
                        className="w-full py-3 rounded-xl border border-red-100 text-red-600 hover:bg-red-50 dark:border-red-900/30 dark:hover:bg-red-900/20 transition-colors flex items-center justify-center gap-2 font-bold"
                    >
                        <LogOut className="h-4 w-4" /> Se déconnecter
                    </button>
                </div>

                {/* Quick Stats or Actions */}
                <div className="bg-emerald-900 rounded-3xl p-6 shadow-lg text-white space-y-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl -mr-10 -mt-10"></div>
                    <h2 className="text-xl font-bold flex items-center gap-2 relative z-10">
                        <User className="h-5 w-5 text-emerald-400" /> Mon Activité
                    </h2>
                    <div className="grid grid-cols-2 gap-4 relative z-10">
                        <div className="bg-emerald-800/50 p-4 rounded-xl">
                            <p className="text-3xl font-black text-emerald-400">{lands.length}</p>
                            <p className="text-xs text-emerald-200 uppercase font-bold tracking-wider">Terrains</p>
                        </div>
                        <div className="bg-emerald-800/50 p-4 rounded-xl">
                            <p className="text-3xl font-black text-emerald-400">{favorites.length}</p>
                            <p className="text-xs text-emerald-200 uppercase font-bold tracking-wider">Favoris</p>
                        </div>
                    </div>
                    <Link to="/simulator" className="block text-center bg-emerald-500 hover:bg-emerald-400 text-white py-3 rounded-xl font-bold transition-colors relative z-10">
                        Lancer une simulation
                    </Link>
                </div>
            </div>

            {/* Lands Section */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <MapPin className="h-5 w-5 text-emerald-600" /> Mes Terrains
                    </h2>
                    <Link to="/profiles" className="text-sm font-bold text-emerald-600 hover:underline">Gérer mes terrains</Link>
                </div>

                {loadingLands ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin text-emerald-600" /></div>
                ) : lands.length === 0 ? (
                    <div className="bg-slate-50 dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-400">
                        <p>Aucun terrain enregistré.</p>
                        <Link to="/profiles" className="text-emerald-600 font-bold hover:underline mt-2 inline-block">Ajouter un terrain</Link>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 gap-4">
                        {lands.map(land => (
                            <div key={land.id} className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 flex justify-between items-center group hover:border-emerald-500 transition-colors">
                                <div className="flex-1 mr-4">
                                    {editingId === land.id ? (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={tempName}
                                                onChange={(e) => setTempName(e.target.value)}
                                                className="w-full px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:text-white"
                                                autoFocus
                                            />
                                            <button onClick={() => saveLandName(land.id)} className="text-emerald-600 font-bold text-xs hover:underline">OK</button>
                                            <button onClick={cancelEditing} className="text-slate-400 text-xs hover:underline">X</button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h3 onClick={() => startEditing(land)} className="font-bold text-slate-900 dark:text-white cursor-pointer hover:text-emerald-600 flex items-center gap-2">
                                                    {land.name} <Edit2 className="h-3 w-3 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                </h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400">{land.region}, {land.country} • {land.size} ha</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-col gap-2">
                                    <Link to={`/simulator?land_id=${land.id}`} className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-600 hover:text-white transition-colors text-center">
                                        Simuler
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Favorites Section */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <Heart className="h-5 w-5 text-red-500" /> Cultures Favorites
                    </h2>
                    <Link to="/cultures" className="text-sm font-bold text-emerald-600 hover:underline">Voir le catalogue</Link>
                </div>

                {favoriteCrops.length === 0 ? (
                    <div className="bg-slate-50 dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-400">
                        <p>Aucune culture favorite.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {favoriteCrops.map(crop => (
                            <div key={crop.id} className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden group">
                                <div className="h-32 bg-slate-200 relative">
                                    <img src={crop.image} alt={crop.name} className="w-full h-full object-cover" />
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            toggleFavorite(crop.id);
                                        }}
                                        className="absolute top-2 right-2 p-1.5 bg-white/80 rounded-full text-red-500 hover:scale-110 transition-transform"
                                    >
                                        <Heart className="h-4 w-4 fill-current" />
                                    </button>
                                </div>
                                <Link to={`/cultures/${crop.id}`} className="block p-3">
                                    <h3 className="font-bold text-slate-900 dark:text-white truncate">{crop.name}</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{crop.category}</p>
                                </Link>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Profile;
