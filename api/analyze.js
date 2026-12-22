// Fonction serveur Vercel : la clé GEMINI_API_KEY reste ici, jamais envoyée au navigateur.
const MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen", "gemini-3.6-flash"];
const MAX_B64 = 1_800_000;

const PROMPT = `Tu es un expert de l'automobile d'occasion en France. Les images ci-dessous sont des captures d'écran d'annonces (Leboncoin, La Centrale...). Lis tout ce qui est visible (modèle, motorisation, année, kilométrage, prix, options, description) et analyse chaque annonce.
Réponds UNIQUEMENT avec du JSON, en français, sans texte autour, au format exact :
{"cars":[{"name":"Marque Modèle motorisation puissance","meta":"année • km","price":12000,"cote":13000,"score":85,"verdict":"une phrase courte","stats":[["Puissance","..."],["Boîte","..."],["Transmission","..."],["Conso réelle","..."],["Carte grise","..."]],"options":[{"label":"Option 1","value":500}],"good":["Point fort 1","Point fort 2"],"watch":["Point de vigilance 1"],"recalls":["Rappel constructeur et vérification VIN"]}]}
Règles strictes :
- price, cote, score et value dans options doivent être des NOMBRES entiers purs (ex: 12000 et pas "12 000 €").
- Une entrée dans "cars" par annonce, dans l'ordre.`;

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

  let lastError = "";
  for (const model of MODELS) {
    try {
      const endpoint = ["https://", "generativelanguage.", "googleapis.com", "/v1beta/models/", model, ":generateContent"].join("");
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
      });
      if (!r.ok) {
        lastError = `(${r.status})`;
        continue;
      }
      const json = await r.json();
      const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      const data = JSON.parse(text.replace(/```json|```/g, "").trim());
      if (!Array.isArray(data?.cars) || !data.cars.length) continue;

      data.cars = data.cars.map((c) => {
        let statsArr = [];
        if (Array.isArray(c.stats)) {
          statsArr = c.stats.map((s) => (Array.isArray(s) ? [String(s[0] || ""), String(s[1] || "")] : [String(s.label || s.k || ""), String(s.value || s.v || "")]));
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
          stats: statsArr,
          options: Array.isArray(c.options) ? c.options.map((o) => ({ label: String(o.label || o), value: Number(String(o.value || 0).replace(/[^\d]/g, "")) || 0 })) : [],
          good: Array.isArray(c.good) ? c.good : Array.isArray(c.pros) ? c.pros : ["Véhicule polyvalent"],
          watch: Array.isArray(c.watch) ? c.watch : ["Vérifier l'entretien"],
          recalls: Array.isArray(c.recalls) ? c.recalls : ["Vérifier le numéro VIN"],
        };
      });

      return res.status(200).json(data);
    } catch (e) {
      lastError = e?.message || "erreur";
    }
  }

  return res.status(502).json({ error: `Serveurs IA occupés, réessaie dans 5 secondes. ${lastError}` });
}

