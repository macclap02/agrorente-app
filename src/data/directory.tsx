import React, { useState } from 'react';
import {
  Users,
  MessageSquare,
  MapPin,
  Star,
  Building,
  Briefcase,
  ShoppingBag,
  Award,
} from 'lucide-react';
import { ecowasCountries } from './countries';

const Directory = () => {
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const contactTypes = [
    { value: '', label: 'Tous les types' },
    { value: 'cooperative', label: 'Coopératives' },
    { value: 'supplier', label: 'Fournisseurs d\'intrants' },
    { value: 'buyer', label: 'Acheteurs & Exportateurs' },
    { value: 'institution', label: 'Institutions & Chambres de commerce' },
    { value: 'consultant', label: 'Consultants & Experts' },
  ];

  const contacts = [
    {
      id: 1,
      name: 'Coopérative Agricole du Sud',
      type: 'cooperative',
      typeLabel: 'Coopérative',
      location: 'Abidjan, Côte d\'Ivoire',
      country: 'Côte d\'Ivoire',
      specialization: ['Cacao', 'Café', 'Anacarde'],
      rating: 4.8,
      premium: false,
      description:
        'Coopérative regroupant plus de 2000 producteurs de cacao et café dans le sud de la Côte d\'Ivoire. Certifiée Rainforest Alliance et Commerce Équitable.',
      services: [
        'Collecte et commercialisation groupée',
        'Formation aux bonnes pratiques agricoles',
        'Accès aux intrants à prix négociés',
        'Certification groupée',
      ],
      contact: {
        phone: '+225 27 21 XX XX XX',
        email: 'contact@coopagrisud.ci',
        website: 'www.coopagrisud.ci',
      },
    },
    {
      id: 2,
      name: 'AgroSupply SARL',
      type: 'supplier',
      typeLabel: 'Fournisseur d\'intrants',
      location: 'Dakar, Sénégal',
      country: 'Sénégal',
      specialization: ['Semences', 'Engrais bio', 'Matériel agricole'],
      rating: 4.5,
      premium: true,
      description:
        'Fournisseur spécialisé dans les intrants agricoles biologiques et le matériel adapté aux petites exploitations. Propose des solutions de financement.',
      services: [
        'Vente d\'engrais et amendements organiques',
        'Fourniture de semences certifiées',
        'Location de matériel agricole',
        'Conseil technique personnalisé',
      ],
      contact: {
        phone: '+221 33 XX XX XX',
        email: 'info@agrosupply.sn',
        website: 'www.agrosupply.sn',
      },
    },
    {
      id: 3,
      name: 'Bio Export Bénin',
      type: 'buyer',
      typeLabel: 'Exportateur',
      location: 'Cotonou, Bénin',
      country: 'Bénin',
      specialization: ['Anacarde', 'Karité', 'Soja Bio'],
      rating: 4.7,
      premium: false,
      description:
        'Entreprise spécialisée dans l\'exportation de produits agricoles biologiques. Travaille directement avec les producteurs et coopératives pour garantir la qualité et la traçabilité.',
      services: [
        'Achat de produits agricoles bio',
        'Transformation primaire',
        'Certification et contrôle qualité',
        'Logistique d\'exportation',
      ],
      contact: {
        phone: '+229 21 XX XX XX',
        email: 'contact@bioexportbenin.bj',
        website: 'www.bioexportbenin.bj',
      },
    },
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'cooperative':
        return <Users className="h-5 w-5 text-green-600" />;
      case 'supplier':
        return <ShoppingBag className="h-5 w-5 text-blue-600" />;
      case 'buyer':
        return <Briefcase className="h-5 w-5 text-amber-600" />;
      case 'institution':
        return <Building className="h-5 w-5 text-purple-600" />;
      case 'consultant':
        return <Award className="h-5 w-5 text-teal-600" />;
      default:
        return <Users className="h-5 w-5 text-gray-600" />;
    }
  };

  const filteredContacts = contacts.filter((contact) => {
    const countryMatch = selectedCountry ? contact.country === selectedCountry : true;
    const typeMatch = selectedType ? contact.type === selectedType : true;
    return countryMatch && typeMatch;
  });

  const [expandedContact, setExpandedContact] = useState<number | null>(null);
  const toggleContactDetails = (id: number) => {
    setExpandedContact(expandedContact === id ? null : id);
  };

  return (
    <div className="space-y-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-green-800">Annuaire Professionnel</h1>
        <p className="text-gray-600 mt-2">
          Connectez-vous avec les acteurs clés du secteur agricole
        </p>
      </header>
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Filtres */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4 text-green-800">Filtres</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pays du projet
                </label>
                <select
                  className="input-field"
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                >
                  <option value="">Tous les pays</option>
                  {ecowasCountries.map((country) => (
                    <option key={country.name} value={country.name}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type d'organisation
                </label>
                <select
                  className="input-field"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  {contactTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
        {/* Liste de contacts */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4 text-green-800">
              Répertoire des organisations
            </h2>
            {filteredContacts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Aucune organisation ne correspond à vos critères de recherche.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="border rounded-lg p-4 hover:bg-green-50 transition-colors cursor-pointer"
                    onClick={() => toggleContactDetails(contact.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center">
                          <div className="mr-2">{getTypeIcon(contact.type)}</div>
                          <div>
                            <h3 className="font-semibold text-green-800">
                              {contact.name}
                            </h3>
                            <p className="text-gray-600 text-sm">
                              {contact.typeLabel}
                            </p>
                          </div>
                          {contact.premium && (
                            <span className="ml-2 px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-full">
                              Premium
                            </span>
                          )}
                        </div>
                        <div className="flex items-center mt-2 text-sm text-gray-600">
                          <MapPin className="h-4 w-4 mr-1" />
                          {contact.location}
                        </div>
                        <div className="flex items-center mt-1">
                          <Star className="h-4 w-4 text-amber-400" />
                          <span className="ml-1 text-sm">{contact.rating}/5</span>
                        </div>
                        <div className="mt-2">
                          <p className="text-sm text-gray-600">Spécialisation:</p>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {contact.specialization.map((spec, index) => (
                              <span
                                key={index}
                                className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full"
                              >
                                {spec}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <button
                        className={`btn-secondary text-sm ${
                          contact.premium ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        disabled={contact.premium}
                      >
                        <MessageSquare className="h-4 w-4 mr-1" />
                        Contacter
                      </button>
                    </div>
                    {expandedContact === contact.id && (
                      <div
                        className={`mt-4 pt-4 border-t ${
                          contact.premium ? 'blur-sm hover:blur-none transition-all' : ''
                        }`}
                      >
                        <p className="text-gray-700 mb-3">{contact.description}</p>
                        <div className="mb-3">
                          <h4 className="font-medium text-green-800 mb-2">
                            Services proposés:
                          </h4>
                          <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                            {contact.services.map((service, index) => (
                              <li key={index}>{service}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium text-green-800 mb-2">
                            Coordonnées:
                          </h4>
                          <div className="text-sm text-gray-600 space-y-1">
                            <p>Téléphone: {contact.contact.phone}</p>
                            <p>Email: {contact.contact.email}</p>
                            <p>Site web: {contact.contact.website}</p>
                          </div>
                        </div>
                      </div>
                    )}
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

export default Directory;