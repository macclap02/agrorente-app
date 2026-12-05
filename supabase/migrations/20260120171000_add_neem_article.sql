-- Migration to add the Neem article to the Knowledge Hub
-- If the articles table does not exist, this migration provides a basic structure
-- based on the articleService interface.

CREATE TABLE IF NOT EXISTS public.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    excerpt TEXT,
    content TEXT,
    image_url TEXT,
    categories TEXT[],
    read_time TEXT,
    author TEXT,
    date TEXT,
    access_level TEXT DEFAULT 'free' CHECK (access_level IN ('free', 'standard', 'premium')),
    is_experimental BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS if not already enabled
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- Policy for public read access
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'articles' AND policyname = 'Articles are viewable by everyone'
    ) THEN
        CREATE POLICY "Articles are viewable by everyone" ON public.articles FOR SELECT TO public USING (true);
    END IF;
END $$;

-- Insert the Neem article
-- We use a fixed UUID to avoid duplicates if migration is re-run
INSERT INTO public.articles (id, title, excerpt, content, image_url, categories, read_time, author, date, access_level, is_experimental)
VALUES (
    'e7c8d9a0-b1c2-4d3e-8f9a-0b1c2d3e4f5a',
    'Neem : l’arbre miracle ou le nouveau mirage vert de l’agriculture africaine ?',
    'Entre symbole d''autonomie et réalités toxicologiques, analyse d''un pesticide naturel qui bouscule les certitudes agronomiques.',
    '<p>Dans les plaines sahéliennes comme dans les vergers subsahariens, le neem (Azadirachta indica) s’est imposé au fil des décennies comme un symbole. Celui d’une agriculture africaine plus autonome, plus écologique, affranchie des intrants chimiques importés. Longtemps surnommé « l’arbre de la vie », il est aujourd’hui présenté comme une solution presque universelle : insecticide naturel, antifongique, antiparasitaire, remède médicinal, et même pilier de la souveraineté agricole.</p><p>ONG, programmes de développement, politiques publiques : tous ou presque vantent ses vertus. Mais derrière cet engouement parfois teinté de ferveur, une question demeure largement éludée : que sait-on réellement des effets secondaires du neem, notamment lorsqu’il est utilisé massivement comme pesticide agricole ?</p><h2>Un pesticide naturel devenu référence mondiale</h2><p>L’efficacité du neem n’est pas une légende. Son principal composé actif, l’azadirachtine, agit en perturbant le cycle de développement des insectes ravageurs. Elle interfère avec leur croissance, leur mue et leur reproduction, réduisant progressivement les populations sans provoquer nécessairement une mortalité immédiate.</p><p>Depuis les travaux pionniers de Schmutterer (1990), plus de 200 espèces d’insectes ont été identifiées comme sensibles aux extraits de neem. De l’Inde à l’Afrique de l’Est, son usage s’est diffusé rapidement, inspirant de nombreux programmes soutenus par la FAO, le CIRAD ou le Centre mondial de l’agroforesterie (ICRAF).</p><p>Dans les champs de mil, de coton ou de maraîchage, de Dakar à Kampala, le neem s’est imposé comme un pesticide « accessible », peu coûteux, souvent fabriqué localement. Le discours est séduisant : un produit naturel, efficace, sans danger pour l’homme et l’environnement.</p><p><em>C’est précisément cette dernière affirmation qui mérite d’être interrogée.</em></p><h2>Le mythe du “naturel sans risque”</h2><p>Dans l’imaginaire collectif, le mot <strong>naturel</strong> agit comme un label de sécurité. Pourtant, l’histoire de l’agronomie et de la toxicologie rappelle une évidence trop souvent oubliée : de nombreuses substances naturelles sont puissamment toxiques.</p><p>Le neem n’échappe pas à cette règle. Les extraits artisanaux utilisés en agriculture présentent une grande variabilité de concentration. Des analyses publiées dans le Journal of Agricultural and Food Chemistry (2003) montrent que les teneurs en azadirachtine peuvent varier de 300 à 2 500 ppm, selon la partie de l’arbre utilisée, la méthode d’extraction et la durée de macération.</p><p>Autrement dit, deux pulvérisations de “neem” peuvent n’avoir chimiquement rien à voir.</p><h2>L’angle mort des perturbations endocriniennes</h2><p>C’est ici que le débat devient plus sensible. Plusieurs études récentes suggèrent que certains extraits bruts de neem pourraient présenter des effets perturbateurs endocriniens, du moins chez certains vertébrés non humains.</p><p>Les travaux de Roy et al. (2016), publiés dans Environmental Toxicology and Pharmacology, ont mis en évidence des interactions possibles entre certains composés du neem et les récepteurs hormonaux liés aux androgènes et aux œstrogènes. Des expérimentations sur poissons et amphibiens ont montré des effets sur la fertilité, le développement embryonnaire et la différenciation sexuelle.</p><p>Ces résultats ne permettent pas de conclure à un danger direct pour l’humain. Mais ils soulignent un point crucial : le neem est un cocktail biochimique complexe, dont la toxicologie environnementale reste encore largement inexplorée, comme le rappelle l’Université d’Addis-Abeba dans une synthèse publiée en 2021.</p><h2>L’illusion du dosage “maison”</h2><p>Sur le terrain, le problème n’est pas tant l’existence de ces risques potentiels que l’absence quasi totale de cadre d’usage.</p><p>Selon une enquête du Bureau de normalisation du Nigéria (SON, 2020), 78 % des agriculteurs utilisant des extraits de neem ignorent la concentration réelle du produit appliqué. Ni normes de dilution, ni recommandations claires sur la fréquence ou les délais avant récolte.</p><p>Cette imprécision entraîne un double risque :</p><ul><li>une sous-dose inefficace, favorisant la résistance des ravageurs,</li><li>ou une surdose phytotoxique, pouvant affecter la croissance des cultures, la vie du sol et, potentiellement, la chaîne alimentaire.</li></ul><p>Les données sur l’absorption systémique de certains composés du neem par les plantes comestibles restent encore limitées, comme le souligne une revue de l’Indian Journal of Experimental Biology (2019).</p><h2>Quand l’idéologie verte remplace la prudence scientifique</h2><p>Le succès du neem dépasse aujourd’hui le cadre agronomique. Il est devenu un symbole politique et idéologique : celui d’une alternative africaine face aux multinationales de l’agrochimie. Dans ce récit, toute critique du neem est parfois perçue comme une trahison écologique.</p><p>Cette polarisation est dangereuse.</p><blockquote><p>« Nous avons remplacé la dépendance aux produits chimiques importés par une dépendance idéologique au ‘tout naturel’. Le neem doit être encadré comme tout pesticide, pas sacralisé. »<br>— <strong>Mamadou Ndiaye</strong>, Toxicologue (Université Cheikh Anta Diop, 2023)</p></blockquote><h2>Réhabiliter la nuance scientifique</h2><p>Reconnaître les limites du neem ne revient ni à le diaboliser, ni à le disqualifier. Cela revient à lui redonner sa juste place : celle d’un outil parmi d’autres, à intégrer dans des stratégies agroécologiques raisonnées, encadrées et scientifiquement évaluées.</p><p>L’Afrique ne gagnera pas la bataille de l’agroécologie par la foi, mais par la connaissance. Le neem n’est peut-être pas le coupable que l’on tait. Mais il pourrait devenir le symbole d’une écologie mal comprise, si l’on continue à confondre science verte et mirage vert.</p><h3>Sources principales</h3><ul><li>Schmutterer, H. (1990). Annual Review of Entomology.</li><li>ICRAF (2018). Agroforestry Solutions for Sustainable Pest Management in Africa.</li><li>Roy et al. (2016). Environmental Toxicology and Pharmacology.</li><li>University of Addis Ababa (2021). Toxicological Assessment of Neem-Based Biopesticides.</li><li>SON (2020). Survey on the Use and Safety of Neem Extracts in Nigeria.</li></ul>',
    'https://images.unsplash.com/photo-1589150912306-3c97aa7abc9a?auto=format&fit=crop&q=80&w=1000',
    ARRAY['Agroécologie', 'Sensibilisation', 'Sécurité Sanitaire'],
    '15 min',
    'Comité Scientifique Agrorente',
    '20 Jan 2026',
    'free',
    false
)
ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title,
    excerpt = EXCLUDED.excerpt,
    content = EXCLUDED.content,
    image_url = EXCLUDED.image_url,
    categories = EXCLUDED.categories,
    read_time = EXCLUDED.read_time,
    author = EXCLUDED.author,
    date = EXCLUDED.date,
    access_level = EXCLUDED.access_level,
    is_experimental = EXCLUDED.is_experimental;
