/**
 * Service pour interroger l'API Overpass d'OpenStreetMap
 * Permet de trouver des infrastructures agricoles, usines, pépinières, etc. en Afrique.
 */
export const externalDirectoryService = {
    async fetchAgriBusinesses(country: string, category?: string) {
        // Concurrence pour récupérer OSM et Wikidata (plus riche pour les institutions)
        const [osmResults, wdResults] = await Promise.all([
            this.fetchFromOSM(country, category),
            this.fetchFromWikidata(country, category)
        ]);

        // Fusionner et supprimer les doublons par nom (sensible à la casse)
        const all = [...wdResults, ...osmResults];
        const seen = new Set();
        return all.filter(item => {
            const name = item.name.toLowerCase().trim();
            if (seen.has(name)) return false;
            seen.add(name);
            return true;
        });
    },

    async fetchFromOSM(country: string, category?: string) {
        const countryBbox: Record<string, string> = {
            "Sénégal": "12.3,-17.6,16.7,-11.3",
            "Côte d'Ivoire": "4.3,-8.6,10.8,-2.4",
            "Mali": "10.1,-12.3,25.0,4.3",
            "Burkina Faso": "9.4,-5.5,15.1,2.4",
            "Bénin": "6.2,0.7,12.5,3.9",
            "Togo": "6.1,0.1,11.2,1.9",
            "Guinée": "7.1,-15.1,12.7,-7.6",
            "Cameroun": "1.6,8.5,13.1,16.2",
            "Gabon": "-3.9,8.5,2.4,14.5",
            "RD Congo": "-13.5,12.2,5.4,31.3",
            "Burundi": "-4.5,29.0,-2.3,30.9",
            "Rwanda": "-2.9,28.8,-1.0,30.9",
            "Madagascar": "-25.7,43.2,-11.9,50.5",
            "Maroc": "21.3,-17.2,35.9,-1.0",
            "Tunisie": "30.1,7.5,37.6,11.6",
            "Mauritanie": "14.7,-17.1,27.3,-4.8",
            "Niger": "11.7,0.1,23.5,16.1",
            "Ghana": "4.7,-3.3,11.2,1.2",
            "Nigeria": "4.2,2.6,13.9,14.7",
        };

        const bbox = countryBbox[country] || "1.6,-18.0,25.0,35.0";

        const tagMap: Record<string, string[]> = {
            "Pépinière": ["landuse=nursery", "shop=garden_centre"],
            "Coopérative": ["office=cooperative", "industrial=agriculture", "agriculture=yes"],
            "Usine de transformation": ["industrial=factory", "man_made=silo", "craft=agricultural_product_processing"],
            "Fournisseur d'intrants": ["shop=agrarian", "shop=seed", "shop=fertilizer"],
            "Expert Conseil": ["office=consulting", "agriculture=yes", "office=government"], // Filter gov by agri below
            "Transport / Logistique": ["industrial=cold_store", "storage=grain", "industrial=logistics"],
            "Matériel Agricole": ["shop=tractor", "craft=agricultural_machinery"],
            "Marché": ["amenity=marketplace", "shop=wholesale"],
            "Ferme Modèle": ["shop=farm", "landuse=farmland"],
        };

        const tags = tagMap[category || ""] || ["shop=agrarian", "industrial=agriculture", "landuse=nursery"];

        const subQueries = tags.map(t => `
            node[${t}](${bbox});
            way[${t}](${bbox});
            relation[${t}](${bbox});
        `).join('\n');

        const query = `
      [out:json][timeout:30];
      (
        ${subQueries}
      );
      out body;
      >;
      out skel qt;
    `;

        try {
            const response = await fetch("https://overpass-api.de/api/interpreter", {
                method: "POST",
                body: query,
            });

            if (!response.ok) return [];

            const data = await response.json();

            const categoryImages: Record<string, string> = {
                "Pépinière": "https://images.unsplash.com/photo-1463123081488-729f651b052d?auto=format&fit=crop&q=60",
                "Usine de transformation": "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&q=60",
                "Coopérative": "https://images.unsplash.com/photo-1557221162-ffcc9775d0f2?auto=format&fit=crop&q=60",
                "Matériel Agricole": "https://images.unsplash.com/photo-1594488654009-847fc58097d7?auto=format&fit=crop&q=60",
                "default": "https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&q=60"
            };

            const excludedKeywords = ['airline', 'railway', 'airport', 'station', 'bank', 'hotel', 'tourism', 'insurance', 'sncf', 'air france', 'royal air maroc', 'ethiopian air'];

            return (data.elements || [])
                .filter((el: any) => {
                    if (!el.tags || !el.tags.name) return false;
                    const name = el.tags.name.toLowerCase();
                    // Exclude irrelevant industries
                    if (excludedKeywords.some(key => name.includes(key))) return false;
                    
                    // If gov office, check if it's agricultural
                    if (el.tags.office === 'government' || el.tags.office === 'consulting') {
                        const isAgri = name.includes('agri') || name.includes('rural') || name.includes('ferme') || name.includes('elevage') || name.includes('pêche') || name.includes('fao');
                        if (!isAgri) return false;
                    }

                    return true;
                })
                .slice(0, 40)
                .map((el: any) => ({
                    id: `osm-${el.id}`,
                    name: el.tags.name || "Établissement Agricole",
                    description: el.tags.description || el.tags.note || `Point d'intérêt agricole répertorié sur OpenStreetMap.`,
                    country: country,
                    location: el.tags["addr:city"] || el.tags["addr:suburb"] || "Localisation vérifiée",
                    contact_phone: el.tags.phone || el.tags["contact:phone"] || "",
                    contact_email: el.tags.email || el.tags["contact:email"] || "",
                    website: el.tags.website || el.tags["contact:website"] || "",
                    type: { id: 'osm-type', name: category || "Secteur Rural" },
                    is_verified: false,
                    is_certified: false,
                    is_premium: false,
                    image_url: categoryImages[category || ""] || categoryImages["default"],
                    logo_url: null,
                    created_at: new Date().toISOString(),
                    specializations: []
                }));
        } catch (error) {
            console.error("OSM Fetch Error:", error);
            return [];
        }
    },

    async fetchFromWikidata(country: string, category?: string) {
        // IDs Wikidata pour les pays supportés
        const countryIds: Record<string, string> = {
            "Sénégal": "Q1041",
            "Côte d'Ivoire": "Q1008",
            "Mali": "Q912",
            "Burkina Faso": "Q965",
            "Bénin": "Q962",
            "Togo": "Q945",
            "Niger": "Q1032",
            "Cameroun": "Q1009",
            "Ghana": "Q117",
            "Nigeria": "Q1033",
            "Gabon": "Q1000",
            "RD Congo": "Q974",
            "Maroc": "Q1028",
            "Tunisie": "Q948",
            "Madagascar": "Q1019"
        };

        const countryId = countryIds[country];
        if (!countryId) return [];

        // SPARQL Query pour trouver des organismes liés à l'agriculture
        // P31 (nature de): Q13220391 (agro org), Q42817 (res center), Q134012 (ministry), Q15911738 (gov agency)
        // P17 (pays): countryId
        const sparqlQuery = `
            SELECT ?item ?itemLabel ?itemDescription ?website ?logo ?image WHERE {
              ?item (wdt:P31/wdt:P279*) ?type.
              VALUES ?type { 
                wd:Q13220391 wd:Q42817 wd:Q189110 wd:Q15911738 wd:Q4830453 wd:Q165335 wd:Q621008
              }
              ?item wdt:P17 wd:${countryId}.
              OPTIONAL { ?item wdt:P856 ?website. }
              OPTIONAL { ?item wdt:P154 ?logo. }
              OPTIONAL { ?item wdt:P18 ?image. }
              SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
            }
            LIMIT 20
        `;

        const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparqlQuery)}&format=json`;

        try {
            const response = await fetch(url, { headers: { 'Accept': 'application/sparql-results+json' } });
            if (!response.ok) return [];

            const data = await response.json();
            
            return (data.results.bindings || []).map((b: any) => ({
                id: `wd-${b.item.value.split('/').pop()}`,
                name: b.itemLabel.value,
                description: b.itemDescription?.value || "Institution ou organisme de référence identifié via Wikidata.",
                country: country,
                location: country,
                website: b.website?.value || "",
                type: { id: 'wd-type', name: category || "Institution Officielle" },
                is_verified: true, // Wikidata est une source fiable
                is_certified: false,
                is_premium: false,
                logo_url: b.logo?.value || null,
                image_url: b.image?.value || "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=60",
                created_at: new Date().toISOString(),
                specializations: []
            }));
        } catch (error) {
            console.error("Wikidata Fetch Error:", error);
            return [];
        }
    },
    
    async fetchById(id: string): Promise<any> {
        if (id.startsWith('osm-')) {
            const osmId = id.replace('osm-', '');
            // Simple Overpass query by ID
            const query = `[out:json];(node(${osmId});way(${osmId});relation(${osmId}););out body;`;
            try {
                const response = await fetch("https://overpass-api.de/api/interpreter", {
                    method: "POST",
                    body: query,
                });
                const data = await response.json();
                const el = data.elements?.[0];
                if (!el) return null;
                return {
                    id: id,
                    name: el.tags.name || "Établissement Agricole",
                    description: el.tags.description || el.tags.note || `Point d'intérêt agricole répertorié sur OpenStreetMap.`,
                    country: 'Afrique',
                    location: el.tags["addr:city"] || el.tags["addr:suburb"] || "Localisation vérifiée",
                    contact_phone: el.tags.phone || el.tags["contact:phone"] || "",
                    contact_email: el.tags.email || el.tags["contact:email"] || "",
                    website: el.tags.website || el.tags["contact:website"] || "",
                    type: { id: 'osm-type', name: "Secteur Rural" },
                    is_verified: false,
                    is_certified: false,
                    is_premium: false,
                    image_url: "https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&q=60",
                    created_at: new Date().toISOString(),
                    specializations: []
                };
            } catch (e) { return null; }
        }

        if (id.startsWith('wd-')) {
            const wdId = id.replace('wd-', '');
            const sparqlQuery = `
                SELECT ?itemLabel ?itemDescription ?website ?logo ?image WHERE {
                  BIND(wd:${wdId} AS ?item)
                  OPTIONAL { ?item wdt:P856 ?website. }
                  OPTIONAL { ?item wdt:P154 ?logo. }
                  OPTIONAL { ?item wdt:P18 ?image. }
                  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
                }
            `;
            const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparqlQuery)}&format=json`;
            try {
                const response = await fetch(url, { headers: { 'Accept': 'application/sparql-results+json' } });
                const data = await response.json();
                const b = data.results.bindings?.[0];
                if (!b) return null;
                return {
                    id: id,
                    name: b.itemLabel.value,
                    description: b.itemDescription?.value || "Institution ou organisme de référence.",
                    country: "Afrique",
                    location: "Afrique",
                    website: b.website?.value || "",
                    type: { id: 'wd-type', name: "Institution Officielle" },
                    is_verified: true,
                    is_certified: false,
                    is_premium: false,
                    logo_url: b.logo?.value || null,
                    image_url: b.image?.value || "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=60",
                    created_at: new Date().toISOString(),
                    specializations: []
                };
            } catch (e) { return null; }
        }
        return null;
    }
};
