// Fonction serveur Vercel : la clé GEMINI_API_KEY reste ici, jamais envoyée au navigateur.
const MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-4-hydrogen"];
const MAX_B64 = 1_800_000;
const PER_MODEL_TIMEOUT_MS = 18_000;

const PROMPT = `Tu es un expert de l'automobile d'occasion en France. Les images ci-dessous sont des captures d'écran d'annonces (Leboncoin, La Centrale...). Lis tout ce qui est visible (modèle, motorisation, année, kilométrage, prix, options, description) et analyse chaque annonce.
Réponds UNIQUEMENT avec du JSON, en français, sans texte autour, au format exact :
{"cars":[{"name":"Marque Modèle motorisation puissance","meta":"année • km","price":12000,"cote":13000,"score":85,"verdict":"une phrase courte","detailedSummary":"Texte argumenté et vivant de 10 à 14 lignes maximum expliquant concrètement pourquoi cette voiture est un excellent choix ou supérieure à l'autre : agrément de conduite, moteur moins poussif avec plus de couple, plaisir de conduite, valeur ajoutée esthétique et revente (ex: toit panoramique, Pack M au look plus agressif et séduisant), fiabilité et rapport qualité/prix.","stats":[["Puissance","..."],["Boîte","..."],["Transmission","..."],["Conso réelle","..."],["Carte grise","..."]],"budget":{"insurance":"Estimation réaliste en France : ex ~55 €/mois au Tiers+ ou ~85 €/mois en Tous risques","carteGrise":"Prix réaliste de la carte grise en France selon les CV fiscaux et l'âge du véhicule (ex: ~260 € ou demi-tarif si +10 ans)","ethanol":"Compatibilité E85 réaliste : indiquer si moteur Essence compatible boîtier homologué ou reprog FlexFuel (environ 650 € à 950 €, plein à ~40 €) OU si Diesel/Hybride non compatible","repairs":"Frais à prévoir repérés dans la description de l'annonce (ex: si l'annonce dit '4 pneus à changer', chiffrer ~450 € pose comprise ; si distribution à faire, chiffrer ~650 € ; sinon indiquer 'Aucun gros frais signalé dans l'annonce')"},"options":[{"label":"Option 1","value":500}],"good":["Point fort 1","Point fort 2"],"watch":["Point de vigilance 1"],"recalls":["Rappel constructeur et vérification VIN"]}]}
Règles strictes :
- price, cote, score et value dans options doivent être des NOMBRES entiers purs (ex: 12000 et pas "12 000 €").
- Remplis TOUJOURS "options" avec 4 à 6 équipements clés présents sur la voiture (visibles sur les photos, dans le titre ou inclus dans la finition) avec leur valeur estimée en euros.
- Lis attentivement la description pour détecter tout entretien ou pièce à changer (pneus, freins, distribution, CT...) et chiffre-le précisément dans "budget.repairs" et dans "watch".`;

function extractJsonObject(raw) {
  const cleaned = String(raw || "").replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Réponse IA sans JSON valide.");
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "La clé GEMINI_API_KEY n'est pas configurée." });

  const groups = req.body?.groups;
  const valid =
    Array.isArray(groups) && groups.length >= 1 && groups.length <= 2 &&
    groups.every((g) => Array.isArray(g) && g.length >= 1 && g.length <= 4 && g.every((s) => typeof s === "string" && s.length > 100 && s.length <= MAX_B64));
  if (!valid) return res.status(400).json({ error: "Requête invalide : 1 à 2 annonces, 1 à 4 images chacune." });

  const parts = [{ text: PROMPT }];
  groups.forEach((g, i) => {
    parts.push({ text: `\n--- Annonce ${["A", "B"][i]} ---` });
    g.forEach((data) => parts.push({ inline_data: { mime_type: "image/jpeg", data } }));
  });

  const errors = [];
  for (const model of MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PER_MODEL_TIMEOUT_MS);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.3 },
        }),
      });
      if (!r.ok) {
        const errText = await r.text().catch(() => "");
        errors.push(`${model}: HTTP ${r.status} ${errText.slice(0, 120)}`);
        continue;
      }
      const json = await r.json();
      const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      const data = extractJsonObject(text);
      if (!Array.isArray(data?.cars) || !data.cars.length) {
        errors.push(`${model}: cars vide`);
        continue;
      }

      data.cars = data.cars.map((c) => {
        let statsArr = [];
        if (Array.isArray(c.stats)) {
          statsArr = c.stats.map((s) =>
            Array.isArray(s)
              ? [String(s[0] || ""), String(s[1] || "")]
              : [String(s.label || s.k || ""), String(s.value || s.v || "")]
          );
        } else if (c.stats && typeof c.stats === "object") {
          statsArr = Object.entries(c.stats).map(([k, v]) => [String(k), String(v)]);
        }
        return {
          name: String(c.name || "Véhicule analysé"),
          meta: String(c.meta || ""),
          price: Number(String(c.price || 0).replace(/[^\d]/g, "")) || 0,
          cote: Number(String(c.cote || 0).replace(/[^\d]/g, "")) || 0,
          score: Number(String(c.score || 70).replace(/[^\d]/g, "")) || 70,
          verdict: String(c.verdict || ""),
          detailedSummary: String(c.detailedSummary || c.verdict || ""),
          stats: statsArr,
          budget: {
            insurance: String(c.budget?.insurance || "~60 € / mois (estimation selon bonus)"),
            carteGrise: String(c.budget?.carteGrise || "~250 € selon département"),
            ethanol: String(c.budget?.ethanol || "À vérifier selon motorisation"),
            repairs: String(c.budget?.repairs || "Aucun frais immédiat signalé"),
          },
          options: Array.isArray(c.options)
            ? c.options.map((o) => ({
                label: String(o.label || o),
                value: Number(String(o.value || 0).replace(/[^\d]/g, "")) || 0,
              }))
            : [],
          good: Array.isArray(c.good) ? c.good : Array.isArray(c.pros) ? c.pros : ["Véhicule polyvalent"],
          watch: Array.isArray(c.watch) ? c.watch : ["Vérifier l'entretien"],
          recalls: Array.isArray(c.recalls) ? c.recalls : ["Vérifier le numéro VIN"],
        };
      });

      return res.status(200).json(data);
    } catch (e) {
      const reason = e?.name === "AbortError" ? `timeout (${PER_MODEL_TIMEOUT_MS}ms)` : e?.message || "erreur";
      errors.push(`${model}: ${reason}`);
    } finally {
      clearTimeout(timer);
    }
  }

  return res.status(502).json({
    error: "Serveurs IA occupés ou trop lents, réessaie dans 5 secondes.",
    details: errors.slice(0, 3),
  });
}
