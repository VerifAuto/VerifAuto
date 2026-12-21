// Fonction serveur Vercel : la clé GEMINI_API_KEY reste ici, jamais envoyée au navigateur.
const MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen", "gemini-3.6-flash"];
const MAX_B64 = 1_800_000;

const PROMPT = `Tu es un expert de l'automobile d'occasion en France. Les images ci-dessous sont des captures d'écran d'annonces (Leboncoin, La Centrale...). Lis tout ce qui est visible (modèle, motorisation, année, kilométrage, prix, options, description) et analyse chaque annonce.
Réponds UNIQUEMENT avec du JSON, en français, sans texte autour, au format :
{"cars":[{"name":"Marque Modèle motorisation puissance","meta":"année • km","price":nombre en euros,"cote":nombre estimé en euros,"score":entier 0-100,"verdict":"une phrase","stats":{"Puissance":"...","Boîte":"...","Transmission":"...","Conso réelle":"...","Carte grise":"..."},"options":[{"label":"...","value":"+... €"}],"pros":["..."],"watch":["..."],"recalls":["..."],"negoMessage":"message poli prêt à copier pour négocier avec le vendeur","checklist":["point 1 à vérifier sur place","point 2","point 3","point 4","point 5"]}]}
Règles : une entrée dans "cars" par annonce, dans l'ordre. La liste "options" contient les équipements notables et leur valeur ajoutée estimée. Dans "recalls", rappelle de vérifier le numéro VIN.`;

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
    parts.push({ text: `\n--- Annonce ${["A", "B"][i]} ---` });
    g.forEach((data) => parts.push({ inline_data: { mime_type: "image/jpeg", data } }));
  });

  try {
    const endpoint = ["https://", "generativelanguage.", "googleapis.com", "/v1beta/models/", MODEL, ":generateContent"].join("");
    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: "application/json" } }),
    });
    if (!r.ok) {
      const errText = await r.text();
      console.error("Gemini error", r.status, errText);
      return res.status(502).json({ error: `Erreur Google (${r.status}) : ${errText.slice(0, 150)}` });
    }
    const json = await r.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    const data = JSON.parse(text.replace(/```json|```/g, "").trim());
    if (!Array.isArray(data?.cars) || !data.cars.length) throw new Error("empty");
    return res.status(200).json(data);
  } catch (e) {
    console.error("Analyze failed", e?.message);
    return res.status(500).json({ error: `Erreur interne : ${e?.message || "inconnue"}` });
  }
}
