import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Building2,
    Smartphone,
    MapPin,
    ShieldCheck,
    ArrowRight,
    CheckCircle2,
    Award,
    Image as ImageIcon,
    Globe,
    FileText
} from 'lucide-react';
import { directoryService } from '../services/directoryService';
import { verificationService } from '../services/verificationService';
import LocationPicker from '../components/ui/LocationPicker';
import { useAuth } from '../context/AuthContext';

const RegisterOrganization = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        type_id: '',
        description: '',
        location: '',
        country: '',
        contact_email: '',
        contact_phone: '',
        whatsapp_number: '',
        website: '',
        local_landmarks: '',
        registration_number: '',
        official_accreditation: '',
        position_title: '',
        latitude: null as number | null,
        longitude: null as number | null,
    });

    const [files, setFiles] = useState<{
        id_document: File | null;
        selfie: File | null;
        business_doc: File | null;
    }>({
        id_document: null,
        selfie: null,
        business_doc: null
    });

    const [types, setTypes] = useState<{ id: string, name: string }[]>([]);

    React.useEffect(() => {
        directoryService.getOrganizationTypes().then(setTypes);
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleLocationSelect = (lat: number, lng: number) => {
        setFormData(prev => ({ ...prev, latitude: lat, longitude: lng }));
    };

    const handleFileChange = (type: 'id_document' | 'selfie' | 'business_doc', file: File | null) => {
        setFiles(prev => ({ ...prev, [type]: file }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (!user) throw new Error('Utilisateur non connecté');

            // 1. Create Organization - Exclude position_title
            const { position_title, ...orgData } = formData;
            const org = await directoryService.createOrganization({
                ...orgData,
                latitude: formData.latitude ?? undefined,
                longitude: formData.longitude ?? undefined,
                verification_status: 'pending',
                is_premium: false,
                is_verified: false,
                rating: 0,
                reviews_count: 0
            });

            // 2. Upload Files & Create Verification Record
            if (files.id_document && files.selfie && files.business_doc) {
                const filesToUpload: Record<string, File> = {
                    id_document: files.id_document,
                    selfie: files.selfie,
                    business_doc: files.business_doc
                };

                await verificationService.createUserVerification(user.id, filesToUpload, {
                    organization_id: org.id,
                    position_title: formData.position_title,
                    status: 'pending',
                    is_investor: false
                });
            }

            setStep(4); // Success step
        } catch (error) {
            console.error('Error registering organization:', error);
            alert('Une erreur est survenue lors de l\'inscription.');
        } finally {
            setLoading(false);
        }
    };

    const nextStep = () => setStep(prev => prev + 1);
    const prevStep = () => setStep(prev => prev - 1);

    return (
        <div className="max-w-3xl mx-auto py-12 px-4">
            {/* Stepper */}
            <div className="flex items-center justify-between mb-12">
                {[1, 2, 3].map((s) => (
                    <div key={s} className="flex items-center flex-1 last:flex-none">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black transition-all ${step >= s ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
                            }`}>
                            {step > s ? <CheckCircle2 className="h-6 w-6" /> : s}
                        </div>
                        {s < 3 && (
                            <div className={`flex-1 h-1 mx-4 rounded-full ${step > s ? 'bg-emerald-600' : 'bg-slate-100'
                                }`} />
                        )}
                    </div>
                ))}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 md:p-12 shadow-2xl border border-slate-100 dark:border-slate-800">
                {step === 1 && (
                    <div className="space-y-8 animate-fadeIn">
                        <header>
                            <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Identité de l'Acteur</h1>
                            <p className="text-slate-500 mt-2 font-medium">Présentez votre organisation aux agriculteurs de la plateforme.</p>
                        </header>

                        <div className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Nom de l'Organisation</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                        placeholder="Ex: Coopérative du Nord"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Type d'Acteur</label>
                                    <select
                                        name="type_id"
                                        value={formData.type_id}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                    >
                                        <option value="">Sélectionner...</option>
                                        {types.map(t => (
                                            <option key={t.id} value={t.id}>{t.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">E-mail de contact</label>
                                <input
                                    type="email"
                                    name="contact_email"
                                    value={formData.contact_email}
                                    onChange={handleChange}
                                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                    placeholder="Ex: contact@organisation.com"
                                />
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Téléphone Appel</label>
                                    <input
                                        type="tel"
                                        name="contact_phone"
                                        value={formData.contact_phone}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                        placeholder="+225 00 00 00 00"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Numéro WhatsApp</label>
                                    <div className="relative">
                                        <input
                                            type="tel"
                                            name="whatsapp_number"
                                            value={formData.whatsapp_number}
                                            onChange={handleChange}
                                            className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                                            placeholder="Ex: 22500000000"
                                        />
                                        <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 h-5 w-5" />
                                    </div>
                                    <p className="text-xs text-slate-400 italic">Format international sans le + (ex: 22177...)</p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Description courte</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none min-h-[120px]"
                                    placeholder="Décrivez vos services et votre accompagnement..."
                                />
                            </div>

                            <button onClick={nextStep} className="btn-primary w-full py-5 flex items-center justify-center gap-3 text-lg">
                                Continuer <ArrowRight className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-8 animate-fadeIn">
                        <header>
                            <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Ancrage Terrain</h1>
                            <p className="text-slate-500 mt-2 font-medium">Pour que les agriculteurs vous trouvent facilement à proximité.</p>
                        </header>

                        <div className="space-y-6">
                            <div className="space-y-4">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Localisation précise (GPS)</label>
                                <div className="rounded-3xl overflow-hidden border border-slate-100 dark:border-slate-800 h-64 bg-slate-50">
                                    <LocationPicker onLocationSelect={handleLocationSelect} />
                                </div>
                                {formData.latitude ? (
                                    <p className="text-xs text-emerald-600 font-bold flex items-center gap-1 justify-end">
                                        <CheckCircle2 className="h-3 w-3" /> Position enregistrée
                                    </p>
                                ) : (
                                    <p className="text-xs text-slate-400 italic text-right">Cliquez sur la carte pour définir votre siège/boutique</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Ville / Village & Pays</label>
                                <input
                                    type="text"
                                    name="location"
                                    value={formData.location}
                                    onChange={handleChange}
                                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                    placeholder="Ex: Korhogo, Côte d'Ivoire"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Repères Locaux (Terrain)</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        name="local_landmarks"
                                        value={formData.local_landmarks}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                                        placeholder="Ex: Près de la mosquée, face à la gendarmerie"
                                    />
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-orange-500 h-5 w-5" />
                                </div>
                                <p className="text-xs text-slate-400">Crucial pour le guidage physique direct sans adresse postale.</p>
                            </div>

                            <div className="flex gap-4">
                                <button onClick={prevStep} className="flex-1 py-5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-colors">Retour</button>
                                <button onClick={nextStep} className="flex-[2] btn-primary py-5 flex items-center justify-center gap-3 text-lg">
                                    Continuer <ArrowRight className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-8 animate-fadeIn">
                        <header>
                            <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Crédibilité Administrative</h1>
                            <p className="text-slate-500 mt-2 font-medium">Documents certifiant votre existence légale pour obtenir le badge de confiance.</p>
                        </header>

                        <div className="space-y-6">
                            <div className="p-6 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 rounded-2xl">
                                <div className="flex gap-3">
                                    <ShieldCheck className="h-6 w-6 text-blue-600 shrink-0" />
                                    <p className="text-xs text-blue-800 dark:text-blue-300 font-medium leading-relaxed">
                                        Les informations saisies ici seront vérifiées manuellement par notre équipe modératrice avant l'attribution du badge "Vérifié Agrorente".
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Numéro RCCM / IFU / NIF</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        name="registration_number"
                                        value={formData.registration_number}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                                        placeholder="Ex: CI-ABJ-2023-B-0000"
                                    />
                                    <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-5 w-5" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Numéro d'Agrément Pro (Optionnel)</label>
                                <input
                                    type="text"
                                    name="official_accreditation"
                                    value={formData.official_accreditation}
                                    onChange={handleChange}
                                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                    placeholder="Ex: Agrément phytosanitaire n°..."
                                />
                                <p className="text-xs text-slate-400">Important pour les distributeurs de semences et d'engrais.</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Site Web / Réseaux Sociaux</label>
                                <div className="relative">
                                    <input
                                        type="url"
                                        name="website"
                                        value={formData.website}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none pl-12"
                                        placeholder="www.votresite.com"
                                    />
                                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-5 w-5" />
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">Vérification d'Identité</h3>

                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Position dans la société</label>
                                    <input
                                        type="text"
                                        name="position_title"
                                        value={formData.position_title}
                                        onChange={handleChange}
                                        className="w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500 border-none"
                                        placeholder="Ex: Gérant, Directeur Commercial, Président..."
                                    />
                                </div>

                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">CNI / Passeport (Recto-Verso)</label>
                                        <div className="relative group cursor-pointer">
                                            <input
                                                type="file"
                                                accept="image/*,.pdf"
                                                onChange={(e) => handleFileChange('id_document', e.target.files?.[0] || null)}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            />
                                            <div className={`p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed ${files.id_document ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'border-slate-200 dark:border-slate-700'} flex flex-col items-center justify-center text-center transition-colors`}>
                                                {files.id_document ? (
                                                    <>
                                                        <CheckCircle2 className="h-6 w-6 text-emerald-600 mb-2" />
                                                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate w-full">{files.id_document.name}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <ImageIcon className="h-6 w-6 text-slate-400 mb-2" />
                                                        <span className="text-xs font-bold text-slate-500">Ajouter CNI / Passeport</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Photo Selfie (Avec pièce)</label>
                                        <div className="relative group cursor-pointer">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => handleFileChange('selfie', e.target.files?.[0] || null)}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            />
                                            <div className={`p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed ${files.selfie ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'border-slate-200 dark:border-slate-700'} flex flex-col items-center justify-center text-center transition-colors`}>
                                                {files.selfie ? (
                                                    <>
                                                        <CheckCircle2 className="h-6 w-6 text-emerald-600 mb-2" />
                                                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate w-full">{files.selfie.name}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Smartphone className="h-6 w-6 text-slate-400 mb-2" />
                                                        <span className="text-xs font-bold text-slate-500">Ajouter Selfie</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 md:col-span-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Registre de Commerce (RC) / Statuts</label>
                                        <div className="relative group cursor-pointer">
                                            <input
                                                type="file"
                                                accept="image/*,.pdf"
                                                onChange={(e) => handleFileChange('business_doc', e.target.files?.[0] || null)}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            />
                                            <div className={`p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-dashed ${files.business_doc ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'border-slate-200 dark:border-slate-700'} flex flex-col items-center justify-center text-center transition-colors`}>
                                                {files.business_doc ? (
                                                    <>
                                                        <CheckCircle2 className="h-6 w-6 text-emerald-600 mb-2" />
                                                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate w-full">{files.business_doc.name}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <FileText className="h-6 w-6 text-slate-400 mb-2" />
                                                        <span className="text-xs font-bold text-slate-500">Ajouter Document Officiel (RCCM/IFU)</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <button onClick={prevStep} className="flex-1 py-5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-200 transition-colors">Retour</button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={loading || !formData.name || !files.id_document || !files.selfie || !files.business_doc || !formData.position_title}
                                    className="flex-[2] btn-primary py-5 flex items-center justify-center gap-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? 'Finalisation...' : 'Soumettre pour validation'}
                                    {!loading && <CheckCircle2 className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {step === 4 && (
                    <div className="text-center space-y-8 animate-slideUp">
                        <div className="w-24 h-24 bg-emerald-100 dark:bg-emerald-900/40 rounded-full flex items-center justify-center mx-auto scale-110">
                            <CheckCircle2 className="h-12 w-12 text-emerald-600" />
                        </div>
                        <header>
                            <h1 className="text-4xl font-black text-slate-900 dark:text-white">Inscription Réussie !</h1>
                            <p className="text-slate-600 dark:text-slate-400 mt-4 max-w-sm mx-auto font-medium">
                                Votre fiche est maintenant créée et en attente de validation administrative. Elle apparaîtra dans l'annuaire dès que possible.
                            </p>
                        </header>

                        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                            <button onClick={() => navigate('/directory')} className="btn-primary py-4">Voir l'annuaire</button>
                            <button onClick={() => navigate('/')} className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-4 rounded-xl font-bold hover:bg-slate-200 transition-colors">Accueil</button>
                        </div>
                    </div>
                )}
            </div>

            <p className="text-center text-slate-400 text-xs mt-12 font-bold uppercase tracking-widest">Agrorente Africa Professional Network</p>
        </div>
    );
};

export default RegisterOrganization;
