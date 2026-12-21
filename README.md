# VerifAuto

Analyse et comparaison d'annonces de voitures d'occasion par IA (Google Gemini).
La clé API reste côté serveur : le navigateur appelle `/api/analyze` (fonction Vercel), qui appelle Gemini.

## Tester en local
1. `npm install`
2. Copie `.env.example` en `.env` et colle ta clé dans `GEMINI_API_KEY`
3. `npx vercel dev` (la fonction `/api` ne tourne pas avec `npm run dev`; le bouton « Tester avec un exemple » marche partout)

## Déployer sur Vercel
1. Envoie le projet sur GitHub, puis importe le dépôt sur vercel.com.
2. Settings > Environment Variables : ajoute `GEMINI_API_KEY` (sans préfixe VITE_), puis redéploie.
