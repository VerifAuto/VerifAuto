import React, { useState, useEffect } from "react";
import { ShieldCheck, ChevronDown, Check, Trophy, AlertCircle, Fuel, Shield, FileText, Wrench } from "lucide-react";
import { DEMO } from "./demo.js";

const e = React.createElement;
const eur = (n) => `${n < 0 ? "-" : ""}${Math.abs(Math.round(Number(n) || 0)).toLocaleString("fr-FR")} €`;

function Confetti() {
  const [show, setShow] = useState(true);
  useEffect(() => { const t = setTimeout(() => setShow(false), 3200); return () => clearTimeout(t); }, []);
  if (!show) return null;
  const pieces = Array.from({ length: 24 }, (_, i) => ({ id: i, left: `${(i * 4.2) % 100}%`, color: ["#0071E3", "#34C759", "#FF9500", "#FF3B30", "#AF52DE", "#FFD60A"][i % 6], delay: `${(i % 6) * 0.12}s`, duration: `${1.8 + (i % 4) * 0.25}s` }));
  return e("div", { className: "pointer-events-none fixed inset-0 overflow-hidden z-50" }, e("style", null, `@keyframes fallC{0%{transform:translateY(-20px) rotate(0deg);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}`), pieces.map((p) => e("span", { key: p.id, style: { position: "absolute", top: "-10px", left: p.left, width: "8px", height: "8px", backgroundColor: p.color, borderRadius: "2px", animation: `fallC ${p.duration} ease-out ${p.delay} forwards` } })));
}

function Ring({ v }) {
  const val = Math.max(0, Math.min(100, Number(v) || 0));
  const r = 42, c = 2 * Math.PI * r, col = val >= 75 ? "#34C759" : val >= 60 ? "#FF9500" : "#FF3B30";
  return e("div", { className: "relative h-24 w-24 shrink-0" }, e("svg", { viewBox: "0 0 100 100", className: "-rotate-90" }, e("circle", { cx: "50", cy: "50", r, fill: "none", stroke: "#E5E5EA", strokeWidth: "9" }), e("circle", { cx: "50", cy: "50", r, fill: "none", stroke: col, strokeWidth: "9", strokeLinecap: "round", strokeDasharray: c, strokeDashoffset: c * (1 - val / 100) })), e("div", { className: "absolute inset-0 flex flex-col items-center justify-center" }, e("span", { className: "text-2xl font-semibold" }, val), e("span", { className: "text-[11px] text-[#86868B]" }, "/ 100")));
}

export function FullReport({ cars, photos, onBack }) {
  const safeCars = Array.isArray(cars) && cars.length ? cars : DEMO.cars;
  const duel = safeCars.length > 1;
  const winIdx = safeCars.reduce((b, c, i, a) => ((Number(c.score) || 0) > (Number(a[b].score) || 0) ? i : b), 0);
  const win = safeCars[winIdx];
  const other = safeCars.find((_, i) => i !== winIdx);
  const winPhoto = Array.isArray(photos) && photos[winIdx] ? photos[winIdx] : "";
  const gap = (c) => (Number(c.price) || 0) - (Number(c.cote) || 0);
  const tot = (c) => (Array.isArray(c.options) ? c.options : []).reduce((s, o) => s + (Number(o.value) || 0), 0);
  const gain = duel && other ? Math.max(0, Math.round(gap(other) - gap(win) + (tot(win) - tot(other)))) : 0;

  const priceNum = Number(win.price) || 0;
  const coteNum = Number(win.cote) || 0;
  const targetPrice = priceNum > 0 ? Math.round((priceNum * 0.94) / 100) * 100 : 0;
  const isUnderCote = coteNum > 0 && priceNum > 0 && priceNum <= coteNum;

  const [tab, setTab] = useState(1);
  const [open, setOpen] = useState(0);
  const [copied, setCopied] = useState(false);
  const [chk, setChk] = useState({});

  const msg = isUnderCote
    ? `Bonjour,\nVotre ${win.name} (${win.meta}) m'intéresse beaucoup. Je suis un acheteur sérieux et disponible rapidement pour une visite et un achat sans délai. Seriez-vous ouvert à une offre à ${eur(targetPrice)} ?\nCordialement`
    : `Bonjour,\nVotre ${win.name} (${win.meta}) m'intéresse beaucoup. Au vu des prix du marché actuel (cote estimée à ${eur(coteNum)}) et des vérifications d'entretien à prévoir, je vous propose une offre sérieuse à ${eur(targetPrice)}.\nCordialement`;

  const todo = ["Vérifier le numéro VIN et le comparer à la carte grise", "Demander le carnet d'entretien et les factures", "Démarrage à froid : bruits, fumée, voyants", "Contrôler l'usure régulière des 4 pneus et freins", "Essai routier : passage de vitesses et tenue de cap"];
  const letter = ["A", "B"][winIdx] || "A";

  const statsArr = (Array.isArray(win.stats) ? win.stats : []).filter(([k]) => !String(k || "").toLowerCase().includes("carte grise"));
  const optsArr = Array.isArray(win.options) ? win.options : [];
  const goodArr = Array.isArray(win.good) ? win.good : ["Véhicule polyvalent"];
  const watchArr = Array.isArray(win.watch) && win.watch.length ? win.watch : ["Vérifier l'historique et les factures d'entretien"];
  const recallsArr = Array.isArray(win.recalls) ? win.recalls : ["Vérifier le numéro VIN"];
  const topRisks = watchArr.slice(0, 3);

  const budgetRows = [
    [Shield, "#0071E3", "bg-[#0071E3]/10", "Assurance estimée", win.budget?.insurance || "~60 € / mois (estimation selon bonus)"],
    [FileText, "#AF52DE", "bg-[#AF52DE]/15", "Prix carte grise", win.budget?.carteGrise || "~250 € selon département"],
    [Fuel, "#34C759", "bg-[#34C759]/15", "Reprog / Boîtier Éthanol E85", win.budget?.ethanol || "À vérifier selon motorisation"],
    [Wrench, "#FF9500", "bg-[#FF9500]/15", "Frais repérés dans l'annonce", win.budget?.repairs || "Aucun gros frais immédiat signalé"],
  ];

  return e("div", { className: "space-y-3 pb-10" },
    (duel || (Number(win.score) || 0) >= 70) && e(Confetti),
    e("div", { className: "py-3 flex items-center justify-between" }, e("button", { onClick: onBack, className: "text-sm font-medium text-[#0071E3]" }, "← Nouvelle analyse"), e("span", { className: "text-xs text-[#86868B]" }, "VerifAuto IA")),

    e("div", { className: "card p-5" },
      duel && e("div", { className: "mb-4 rounded-2xl p-3.5 text-xs flex items-center gap-2.5 bg-[#34C759]/15 text-[#1F7A34]" }, e(Trophy, { size: 16, className: "shrink-0" }), e("span", null, e("span", { className: "font-semibold" }, `Meilleur choix : Annonce ${letter}`), gain > 0 ? ` — gain estimé de + ${eur(gain)} à équipement équivalent` : " — meilleur rapport agrément / prix")),
      e("div", { className: "text-[19px] font-semibold leading-snug" }, win.name),
      e("div", { className: "text-xs text-[#86868B] mt-1 mb-4" }, win.meta),
      e("div", { className: "flex items-center justify-around gap-4 py-2" }, winPhoto ? e("img", { src: winPhoto, alt: "", className: "h-24 w-28 object-cover rounded-2xl border border-black/10 shadow-sm shrink-0" }) : e("div", { className: "h-24 w-28 rounded-2xl soft flex items-center justify-center text-xs text-[#86868B]" }, `Annonce ${letter}`), e(Ring, { v: win.score })),
      e("div", { className: "soft rounded-2xl p-4 mt-4" }, e("div", { className: "text-xs font-semibold text-[#0071E3] mb-1.5" }, duel ? `Pourquoi l'annonce ${letter} l'emporte :` : "L'avis détaillé de l'expert :"), e("p", { className: "text-[13px] text-[#3A3A3C] leading-relaxed whitespace-pre-line" }, win.detailedSummary || win.verdict))
    ),

    e("div", { className: "card p-5 border border-[#FF9500]/30 bg-[#FFFBF5]" },
      e("div", { className: "flex items-center justify-between mb-3" },
        e("div", { className: "flex items-center gap-2 font-semibold text-[15px] text-[#B26A00]" }, e(AlertCircle, { size: 17, color: "#FF9500" }), "Fiabilité & points à vérifier"),
        e("span", { className: "text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FF9500]/15 text-[#B26A00]" }, `${watchArr.length} point${watchArr.length > 1 ? "s" : ""}`)
      ),
      e("div", { className: "space-y-2 text-[13px] text-[#3A3A3C]" },
        topRisks.map((w, i) => e("div", { key: i, className: "flex gap-2 items-start" }, e("span", { className: "text-[#FF9500] font-bold leading-5" }, "•"), e("span", { className: "leading-snug" }, w)))
      ),
      e("div", { className: "text-[11px] text-[#86868B] mt-3 pt-2.5 border-t border-[#FF9500]/15" }, "Contrôles basés sur le modèle et l'annonce fournie — factures et essai routier à vérifier.")
    ),

    e("div", { className: "card p-5" },
      e("div", { className: "font-semibold mb-3 text-[16px]" }, "Prix & performances"),
      e("div", { className: "grid gap-2.5", style: { gridTemplateColumns: duel ? "1fr 1fr" : "1fr" } }, safeCars.map((c, i) => e("div", { key: i, className: "soft rounded-2xl p-3.5" }, e("div", { className: "text-xs text-[#86868B]" }, `${duel ? `Annonce ${["A", "B"][i]} • ` : ""}Affiché`), e("div", { className: "text-xl font-semibold mt-0.5" }, eur(c.price)), e("div", { className: "text-xs text-[#86868B] mt-1" }, `Cote : ${eur(c.cote)}`), e("div", { className: "text-xs font-medium mt-1", style: { color: gap(c) <= 0 ? "#34C759" : "#FF9500" } }, gap(c) <= 0 ? `${eur(gap(c))} sous la cote` : `+ ${eur(gap(c))} au-dessus`)))),
      !duel && priceNum > 0 && e("div", { className: "mt-2.5 rounded-2xl p-3 bg-[#0071E3]/10 flex items-center justify-between text-xs" },
        e("span", { className: "font-medium text-[#0071E3]" }, "Offre de négo conseillée"),
        e("span", { className: "font-semibold text-[#0071E3] text-sm" }, eur(targetPrice))
      ),
      statsArr.length > 0 && e("div", { className: "grid grid-cols-2 gap-2 mt-3" }, statsArr.map(([k, v], idx) => e("div", { key: idx, className: "soft rounded-xl p-3" }, e("div", { className: "text-[11px] text-[#86868B]" }, k), e("div", { className: "text-xs font-medium mt-0.5" }, v))))
    ),

    e("div", { className: "card p-5 space-y-3" },
      e("div", { className: "font-semibold text-[16px]" }, "Budget réel, Éthanol & Frais repérés"),
      budgetRows.map(([Icon, col, bg, title, desc], idx) => e("div", { key: idx, className: "soft rounded-2xl p-3.5 flex gap-3 items-start" }, e("div", { className: `w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${bg}` }, e(Icon, { size: 16, color: col })), e("div", { className: "text-xs" }, e("div", { className: "font-semibold mb-0.5" }, title), e("div", { className: "text-[#86868B] leading-relaxed" }, desc))))
    ),

    e("div", { className: "card p-5" },
      e("div", { className: "font-semibold mb-3 text-[16px]" }, "Équipements & options"),
      e("div", { className: "space-y-2 text-xs" },
        optsArr.length === 0 ? e("div", { className: "text-[#86868B]" }, "Équipements de série inclus") : optsArr.map((o, j) => e("div", { key: j, className: "flex items-center justify-between py-2 border-b border-black/5" }, e("span", { className: "pr-2" }, o.label), e("div", { className: "flex items-center gap-3 shrink-0" }, safeCars.map((c, i) => (i === winIdx || (Array.isArray(c.options) && c.options.some((x) => x.label === o.label)) ? e(Check, { key: i, size: 14, color: "#34C759" }) : e("span", { key: i, className: "text-[#86868B]" }, "—"))), e("span", { className: "text-[#86868B] w-16 text-right" }, Number(o.value) > 0 ? `+${eur(o.value)}` : "Inclus")))),
        tot(win) > 0 && e("div", { className: "flex items-center justify-between pt-2 font-semibold" }, e("span", null, "Valeur ajoutée estimée"), e("span", null, `+${eur(tot(win))}`))
      )
    ),

    e("div", { className: "card p-5" },
      e("div", { className: "font-semibold mb-3 text-[16px]" }, "Fiabilité & rappels"),
      e("div", { className: "soft rounded-xl p-1 flex mb-3" }, ["Points forts", "À surveiller", "Rappels"].map((l, i) => e("button", { key: l, onClick: () => setTab(i), className: "flex-1 py-1.5 text-xs rounded-lg font-medium", style: { background: tab === i ? "#FFF" : "transparent" } }, l))),
      e("div", { className: "space-y-2.5 text-[13px]" },
        tab === 0 && goodArr.map((g, i) => e("div", { key: i, className: "flex gap-2 items-start" }, e(Check, { size: 15, className: "shrink-0 mt-0.5", color: "#34C759" }), e("span", null, g))),
        tab === 1 && watchArr.map((w, i) => e("div", { key: i, className: "flex gap-2 items-start" }, e(AlertCircle, { size: 15, className: "shrink-0 mt-0.5", color: "#FF9500" }), e("span", null, w))),
        tab === 2 && recallsArr.map((r, i) => e("div", { key: i, className: "flex gap-2 items-start" }, e(ShieldCheck, { size: 15, className: "shrink-0 mt-0.5", color: "#0071E3" }), e("span", null, r)))
      )
    ),

    e("div", { className: "card p-5" },
      e("div", { className: "font-semibold mb-2 text-[16px]" }, "Boîte à outils acheteur"),
      ["Générer un message de négociation", "Check-list le jour de la visite"].map((t, i) => e("div", { key: t, className: "border-t border-black/5" },
        e("button", { onClick: () => setOpen(open === i + 1 ? 0 : i + 1), className: "w-full py-3.5 flex items-center justify-between text-left text-sm font-medium" }, e("span", null, t), e(ChevronDown, { size: 16, color: "#86868B", style: { transform: open === i + 1 ? "rotate(180deg)" : "none" } })),
        open === 1 && i === 0 && e("div", { className: "pb-4 space-y-2.5" }, e("div", { className: "soft rounded-2xl p-3.5 text-xs whitespace-pre-line leading-relaxed" }, msg), e("button", { onClick: () => { navigator.clipboard?.writeText(msg).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2000); }, className: "w-full py-2.5 rounded-xl text-white text-xs font-medium bg-[#0071E3]" }, copied ? "Copié ✓" : "Copier le message")),
        open === 2 && i === 1 && e("div", { className: "pb-3 space-y-2.5" }, todo.map((item, k) => e("div", { key: k, onClick: () => setChk((p) => ({ ...p, [k]: !p[k] })), className: "flex items-start gap-2.5 text-[13px] cursor-pointer" }, e("input", { type: "checkbox", readOnly: true, checked: !!chk[k], className: "mt-0.5 w-4 h-4 accent-[#0071E3]" }), e("span", { style: { textDecoration: chk[k] ? "line-through" : "none", opacity: chk[k] ? 0.5 : 1 } }, item))))
      ))
    ),

    e("button", { onClick: onBack, className: "w-full py-3.5 rounded-2xl bg-[#0071E3] text-white text-sm font-semibold shadow-sm" }, "Analyser une autre annonce"),
    e("p", { className: "text-[11px] text-[#86868B] text-center px-4 leading-relaxed pt-1" }, "Estimation IA à titre indicatif basée sur l'annonce fournie — ne remplace pas un essai routier, un historique officiel ni l'avis d'un professionnel.")
  );
}
