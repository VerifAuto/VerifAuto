import { useEffect, useState } from "react";
import { Shield, Fuel, FileText, Wrench } from "lucide-react";

export function Confetti() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 3200);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;

  const pieces = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    left: `${(i * 4.2) % 100}%`,
    color: ["#0071E3", "#34C759", "#FF9500", "#FF3B30", "#AF52DE", "#FFD60A"][i % 6],
    delay: `${(i % 6) * 0.12}s`,
    duration: `${1.8 + (i % 4) * 0.25}s`,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-50">
      <style>{`@keyframes fallC{0%{transform:translateY(-20px) rotate(0deg);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}`}</style>
      {pieces.map((p) => (
        <span key={p.id} style={{ position: "absolute", top: "-10px", left: p.left, width: "8px", height: "8px", backgroundColor: p.color, borderRadius: "2px", animation: `fallC ${p.duration} ease-out ${p.delay} forwards` }} />
      ))}
    </div>
  );
}

export function WinnerSummary({ text, duel, letter }) {
  if (!text) return null;
  return (
    <div className="soft rounded-2xl p-4 mt-4">
      <div className="text-xs font-semibold text-[#0071E3] mb-1.5">
        {duel ? `Pourquoi l'annonce ${letter} l'emporte :` : "L'avis détaillé de l'expert :"}
      </div>
      <p className="text-[13px] text-[#3A3A3C] leading-relaxed whitespace-pre-line">{text}</p>
    </div>
  );
}

export function BudgetCard({ budget }) {
  return (
    <div className="card p-5 space-y-3">
      <div className="font-semibold text-[16px]">Budget réel, Éthanol & Frais repérés</div>
      <div className="soft rounded-2xl p-3.5 flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#0071E3]/10"><Shield size={16} color="#0071E3" /></div>
        <div className="text-xs"><div className="font-semibold mb-0.5">Assurance estimée</div><div className="text-[#86868B] leading-relaxed">{budget?.insurance || "~60 € / mois (estimation selon bonus)"}</div></div>
      </div>
      <div className="soft rounded-2xl p-3.5 flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#AF52DE]/15"><FileText size={16} color="#AF52DE" /></div>
        <div className="text-xs"><div className="font-semibold mb-0.5">Prix carte grise</div><div className="text-[#86868B] leading-relaxed">{budget?.carteGrise || "~250 € selon département"}</div></div>
      </div>
      <div className="soft rounded-2xl p-3.5 flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#34C759]/15"><Fuel size={16} color="#34C759" /></div>
        <div className="text-xs"><div className="font-semibold mb-0.5">Reprog / Boîtier Éthanol E85</div><div className="text-[#86868B] leading-relaxed">{budget?.ethanol || "À vérifier selon motorisation"}</div></div>
      </div>
      <div className="soft rounded-2xl p-3.5 flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#FF9500]/15"><Wrench size={16} color="#FF9500" /></div>
        <div className="text-xs"><div className="font-semibold mb-0.5">Frais repérés dans l'annonce</div><div className="text-[#86868B] leading-relaxed">{budget?.repairs || "Aucun gros frais immédiat signalé"}</div></div>
      </div>
    </div>
  );
}
