import React, { useState, useEffect, useRef } from "react";
import { Upload, ShieldCheck, Check, X, AlertCircle } from "lucide-react";
import { analyzeWithGemini } from "./gemini.js";
import { DEMO } from "./demo.js";
import { FullReport } from "./ExtraCards.jsx";

const e = React.createElement;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function Drop({ items, onAdd, onRemove, label }) {
  const ref = useRef();
  return e("div", { className: "card p-4" },
    e("input", { ref, type: "file", accept: "image/*", multiple: true, className: "hidden", onChange: (ev) => { onAdd([...ev.target.files]); ev.target.value = ""; } }),
    e("div", { className: "flex items-center justify-between mb-3" }, e("span", { className: "text-sm font-medium" }, label), e("span", { className: "text-xs text-[#86868B]" }, `${items.length} / 4`)),
    items.length > 0 && e("div", { className: "grid grid-cols-4 gap-2.5 mb-3" }, items.map((it, i) => e("div", { key: it.url, className: "relative aspect-square" }, e("img", { src: it.url, alt: "", className: "w-full h-full object-cover rounded-xl border border-black/5" }), e("button", { onClick: () => onRemove(i), className: "absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full flex items-center justify-center text-white shadow bg-[#1D1D1F]" }, e(X, { size: 11 }))))),
    items.length < 4 && e("button", { onClick: () => ref.current.click(), className: "w-full rounded-2xl text-center active:scale-[.99] transition", style: { border: "2px dashed #D2D2D7", padding: items.length ? "14px" : "24px 16px" } }, e("div", { className: "mx-auto w-10 h-10 rounded-full flex items-center justify-center mb-2 bg-[#0071E3]/10" }, e(Upload, { size: 18, color: "#0071E3" })), e("div", { className: "text-sm font-medium" }, items.length ? "Ajouter une capture" : "Importer des captures d'écran"), e("div", { className: "text-xs text-[#86868B] mt-0.5" }, "Jusqu'à 4 images (Leboncoin, La Centrale…)"))
  );
}

function Home({ go, error }) {
  const [mode, setMode] = useState("single");
  const [im, setIm] = useState([[], []]);
  const n = mode === "single" ? 1 : 2;
  const ready = im.slice(0, n).every((a) => a.length > 0);
  const add = (i, fs) => setIm((p) => p.map((a, j) => (j === i ? [...a, ...fs.map((f) => ({ f, url: URL.createObjectURL(f) }))].slice(0, 4) : a)));
  const rm = (i, k) => setIm((p) => p.map((a, j) => { if (j !== i) return a; URL.revokeObjectURL(a[k].url); return a.filter((_, x) => x !== k); }));
  return e("div", { className: "space-y-4" },
    e("div", { className: "flex items-center justify-between py-4" }, e("div", { className: "flex items-center gap-2 text-lg font-semibold" }, e(ShieldCheck, { size: 22, color: "#0071E3" }), e("span", null, "VerifAuto")), e("span", { className: "text-xs px-3 py-1.5 rounded-full card text-[#86868B]" }, "100 % Gratuit")),
    e("h1", { className: "text-[28px] leading-[1.15] font-semibold tracking-tight pt-2 pb-1" }, "Achetez votre voiture sans mauvaise surprise."),
    e("div", { className: "soft rounded-2xl p-1 flex mb-4" }, [["single", "Analyser 1 annonce"], ["duel", "Mode Duel (2)"]].map(([k, l]) => e("button", { key: k, onClick: () => setMode(k), className: "flex-1 py-2 text-sm rounded-xl font-medium transition", style: { background: mode === k ? "#FFF" : "transparent" } }, l))),
    error && e("div", { className: "mb-3 rounded-2xl p-3 text-xs flex gap-2 bg-[#FF3B30]/10 text-[#FF3B30]" }, e(AlertCircle, { size: 16, className: "shrink-0" }), e("span", null, error)),
    e("div", { className: "space-y-3" }, [0, 1].slice(0, n).map((i) => e(Drop, { key: i, items: im[i], onAdd: (fs) => add(i, fs), onRemove: (k) => rm(i, k), label: n === 1 ? "Captures de l'annonce" : `Annonce ${["A", "B"][i]}` }))),
    e("button", { disabled: !ready, onClick: () => go(mode, im.slice(0, n).map((a) => a.map((x) => x.f)), false, im.slice(0, n).map((a) => a[0]?.url || "")), className: "w-full mt-4 py-3.5 rounded-2xl text-white font-medium text-[15px] bg-[#0071E3]", style: { opacity: ready ? 1 : 0.4 } }, "Lancer l'analyse"),
    e("button", { onClick: () => go("duel", null, true, []), className: "w-full mt-2 py-2.5 text-xs text-[#86868B]" }, "Tester avec un exemple (BMW X3 vs X3)")
  );
}

function Loading({ ready }) {
  const [s, setS] = useState(0);
  const L = ["Lecture des caractéristiques et du moteur...", "Comparaison avec la cote réelle du marché...", "Vérification des pannes connues, options et rappels..."];
  useEffect(() => { const t = [setTimeout(() => setS(1), 1300), setTimeout(() => setS(2), 2700)]; return () => t.forEach(clearTimeout); }, []);
  const st = ready ? 3 : s;
  return e("div", { className: "min-h-[85vh] flex flex-col justify-center" }, e("div", { className: "card p-6 space-y-6" }, e("div", { className: "text-xl font-semibold" }, "Analyse en cours"), e("div", { className: "space-y-4" }, L.map((l, i) => e("div", { key: l, className: "flex items-center gap-3", style: { opacity: st >= i ? 1 : 0.3 } }, st > i ? e("div", { className: "w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-[#34C759]" }, e(Check, { size: 14, color: "#FFF" })) : e("div", { className: "w-6 h-6 rounded-full border-2 shrink-0 animate-pulse", style: { borderColor: st === i ? "#0071E3" : "#D2D2D7" } }), e("span", { className: "text-[14px]" }, l))))));
}

export default function App() {
  const [scr, setScr] = useState("home");
  const [cars, setCars] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const go = async (mode, groups, demo, urls) => {
    setError(""); setReady(false); setScr("load"); setPhotos(urls || []);
    try {
      const [data] = await Promise.all([demo ? Promise.resolve(DEMO) : analyzeWithGemini(groups), delay(3200)]);
      setCars(demo ? data.cars.slice(0, mode === "duel" ? 2 : 1) : data.cars);
      setReady(true); await delay(500); setScr("report");
    } catch (err) { setError(err.message || "Une erreur est survenue."); setScr("home"); }
  };
  return e("div", { className: "min-h-screen md:max-w-xl mx-auto px-4 pb-8" }, scr === "home" && e(Home, { go, error }), scr === "load" && e(Loading, { ready }), scr === "report" && e(FullReport, { cars, photos, onBack: () => setScr("home") }));
}
