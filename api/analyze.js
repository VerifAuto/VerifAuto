// Fonction serveur Vercel : la clé GEMINI_API_KEY reste ici, jamais envoyée au navigateur.
const MODEL = "gemini-2.5-flash-lite";
const MAX_B64 = 1_800_000; // ~1,3 Mo par image après compression côté client

const PROMPT = `Tu es un expert de l'automobile d'occasion en France. Les images ci-dessous sont des captures d'écran d'annonces (Leboncoin, La Centrale...). Lis tout ce qui est visible (modèle, motorisation, année, kilométrage, prix, options, description) et analyse chaque annonce.
Réponds UNIQUEMENT avec du JSON, en français, sans texte autour, au format :
{"cars":[{"name":"Marque Modèle motorisation puissance","meta":"année • km","price":nombre en euros,"cote":nombre estimé en euros,"score":entier 0-100,"verdict":"une phrase","stats":[["Puissance","..."],["Boîte","..."],["Transmission","..."],["Conso réelle","..."],["Carte grise","≈ ... €"]],"eq":[["Nom équipement",1 ou 0 si présent,valeur ajoutée en euros]],"good":["..."],"watch":[["point de vigilance",coût de réparation estimé en euros]],"recalls":["..."]}]}
Règles : une entrée dans "cars" par annonce, dans l'ordre. La liste "eq" contient exactement les 6 mêmes équipements, dans le même ordre, pour toutes les voitures (choisis les 6 plus pertinents pour ce modèle). Si une info n'est pas visible, estime-la et reste prudent. Dans "recalls", rappelle de vérifier le numéro VIN.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "La clé GEMINI_API_KEY n'est pas configurée sur le serveur." });

  const groups = req.body?.groups;
  const valid =
    Array.isArray(groups) && groups.length >= 1 && groups.length <= 2 &&
    groups.every((g) => Array.isArray(g) && g.length >= 1 && g.length <= 4 && g.every((s) => typeof s === "string" && s.length > 100 && s.length <= MAX_B64));
  if (!valid) return res.status(400).json({ error: "Requête invalide : 1 à 2 annonces, 1 à 4 images chacune." });

  const parts = [{ text: PROMPT }];
  groups.forEach((g, i) => {
    parts.push({ text: `Annonce ${"AB"[i]} :` });
    g.forEach((data) => parts.push({ inline_data: { mime_type: "image/jpeg", data } }));
  });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
    });
    if (!r.ok) {
      console.error("Gemini error", r.status);
      return res.status(502).json({ error: "Le service d'analyse a refusé la requête. Réessaie dans un instant." });
    }
    const json = await r.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    const data = JSON.parse(text.replace(/```json|```/g, "").trim());
    if (!Array.isArray(data.cars) || !data.cars.length) throw new Error("empty");
    return res.status(200).json(data);
  } catch (e) {
    console.error("analyze failed", e?.message);
    return res.status(502).json({ error: "Analyse impossible : essaie avec des captures plus lisibles." });
  }
}
