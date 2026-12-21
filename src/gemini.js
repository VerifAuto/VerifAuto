// Redimensionne et compresse l'image (limite de 4,5 Mo par requête sur Vercel)
const toJpegBase64 = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 1400 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8).split(",")[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Une des images est illisible.")); };
    img.src = url;
  });

// groups : tableau (une entrée par annonce) de tableaux de File
export async function analyzeWithGemini(groups) {
  const payload = [];
  for (const g of groups) payload.push(await Promise.all(g.map(toJpegBase64)));
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ groups: payload }),
  });
  let data = null;
  try { data = await res.json(); } catch { /* réponse non JSON */ }
  if (!res.ok) throw new Error(data?.error || `Erreur serveur (${res.status}).`);
  return data;
}
