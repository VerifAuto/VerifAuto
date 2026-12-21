import { useState, useEffect, useRef } from "react";
import { Upload, ShieldCheck, ChevronDown, Check, X, Trophy, AlertCircle } from "lucide-react";
import { analyzeWithGemini } from "./gemini.js";
import { DEMO } from "./demo.js";

const num = (n) => Number(n) || 0;
const eur = (n) => (num(n) < 0 ? "−" : "") + Math.abs(num(n)).toLocaleString("fr-FR") + " €";
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function Ring({ v }) {
  const r = 52, C = 2 * Math.PI * r, col = v >= 80 ? "#34C759" : v >= 60 ? "#FF9500" : "#FF3B30";
  return (
    <div className="relative w-32 h-32 shrink-0">
      <svg viewBox="0 0 120 120" className="-rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#F5F5F7" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={col} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - num(v) / 100)} style={{ transition: "stroke-dashoffset 1.2s ease" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold">{num(v)}</span><span className="text-xs t2">/ 100</span></div>
    </div>
  );
}

function Drop({ items, onAdd, onRemove, label }) {
  const ref = useRef();
  const full = items.length >= 4;
  return (
    <div className="card p-4">
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { onAdd([...e.target.files]); e.target.value = ""; }} />
      <div className="flex items-center justify-between mb-3"><div className="font-medium text-[15px]">{label}</div><span className="text-xs t2">{items.length}/4</span></div>
      {items.length > 0 && (
        <div className="grid grid-cols-4 gap-2.5 mb-3">
          {items.map((it, i) => (
            <div key={it.url} className="relative aspect-square">
              <img src={it.url} alt="" className="w-full h-full object-cover rounded-xl border ln" />
              <button aria-label="Supprimer" onClick={() => onRemove(i)} className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white shadow" style={{ background: "#1D1D1F", border: "1.5px solid #fff" }}><X size={11} strokeWidth={3} /></button>
            </div>
          ))}
        </div>
      )}
      {!full && (
        <button onClick={() => ref.current.click()} className="w-full rounded-2xl text-center active:scale-[.99] transition" style={{ border: "2px dashed #e5e5ea", padding: items.length ? "14px" : "28px 14px" }}>
          <div className="mx-auto w-10 h-10 rounded-full flex items-center justify-center mb-2" style={{ background: "rgba(0,113,227,.1)" }}><Upload size={18} color="#0071E3" /></div>
          <div className="text-sm font-medium">{items.length ? "Ajouter une capture" : "Importer des captures d'écran"}</div>
          <div className="text-xs t2 mt-0.5">Jusqu'à 4 images</div>
        </button>
      )}
    </div>
  );
}

function Home({ go, error }) {
  const [mode, setMode] = useState("single");
  const [im, setIm] = useState([[], []]);
  const n = mode === "single" ? 1 : 2;
  const ready = im.slice(0, n).every((a) => a.length > 0);
  const add = (i, fs) => setIm((p) => p.map((a, j) => (j === i ? [...a, ...fs.map((f) => ({ f, url: URL.createObjectURL(f) }))].slice(0, 4) : a)));
  const rm = (i, k) => setIm((p) => p.map((a, j) => { if (j === i) URL.revokeObjectURL(a[k].url); return j === i ? a.filter((_, x) => x !== k) : a; }));
  return (
    <div className="up">
      <div className="flex items-center justify-between py-4">
        <div className="flex items-center gap-2 text-lg font-semibold"><ShieldCheck size={22} color="#0071E3" />VerifAuto</div>
        <span className="text-xs px-3 py-1.5 rounded-full card t2">1 analyse gratuite</span>
      </div>
      <h1 className="text-[34px] leading-[1.1] font-semibold tracking-tight mt-8 mb-8">Achetez votre voiture sans mauvaise surprise.</h1>
      <div className="soft rounded-2xl p-1 flex mb-5" style={{ background: "#E8E8ED" }}>
        {[["single", "Analyser 1 annonce"], ["duel", "Mode Duel"]].map(([k, l]) => (
          <button key={k} onClick={() => setMode(k)} className="flex-1 py-2 text-sm rounded-xl font-medium transition" style={mode === k ? { background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,.12)" } : { color: "#86868B" }}>{l}</button>
        ))}
      </div>
      {error && <div className="mb-4 rounded-2xl p-3 text-sm flex gap-2" style={{ background: "rgba(255,59,48,.1)", color: "#D70015" }}><AlertCircle size={18} className="shrink-0" />{error}</div>}
      <div className="space-y-3">
        {[0, 1].slice(0, n).map((i) => (
          <Drop key={i} items={im[i]} onAdd={(fs) => add(i, fs)} onRemove={(k) => rm(i, k)} label={n === 1 ? "Captures de l'annonce" : "Annonce " + (i ? "B" : "A")} />
        ))}
      </div>
      <button disabled={!ready} onClick={() => go(mode, im.slice(0, n).map((a) => a.map((x) => x.f)), false)} className="w-full mt-5 py-4 rounded-2xl text-white font-medium text-[17px] transition active:scale-[.98]" style={{ background: "#0071E3", opacity: ready ? 1 : 0.35 }}>Lancer l'analyse</button>
      <button onClick={() => go("duel", null, true)} className="w-full mt-4 py-3 text-sm font-medium" style={{ color: "#0071E3" }}>Tester avec un exemple (BMW X3 vs X3)</button>
    </div>
  );
}

function Loading({ ready }) {
  const [s, setS] = useState(0);
  const L = ["Lecture des caractéristiques et du moteur…", "Comparaison avec la cote réelle du marché…", "Vérification des pannes connues, options et rappels…"];
  useEffect(() => { const t = [setTimeout(() => setS(1), 1300), setTimeout(() => setS(2), 2600)]; return () => t.forEach(clearTimeout); }, []);
  const st = ready ? 3 : s;
  return (
    <div className="min-h-[80vh] flex flex-col justify-center up">
      <div className="card p-6 space-y-6">
        <div className="text-xl font-semibold">Analyse en cours</div>
        {L.map((l, i) => (
          <div key={i} className="flex items-center gap-3 transition-opacity duration-500" style={{ opacity: st >= i ? 1 : 0.3 }}>
            {st > i ? <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "#34C759" }}><Check size={16} color="#fff" strokeWidth={3} /></div>
              : <div className={"w-7 h-7 rounded-full border-2 " + (st === i ? "spin" : "")} style={{ borderColor: st === i ? "#0071E3 #0071E3 transparent transparent" : "#f1f1f3" }} />}
            <span className="text-[15px]">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Report({ cars, onBack }) {
  const duel = cars.length > 1;
  const win = cars.reduce((a, b) => (num(b.score) > num(a.score) ? b : a));
  const other = cars.find((c) => c !== win);
  const gap = (c) => num(c.price) - num(c.cote);
  const tot = (c) => (c.eq || []).reduce((s, e) => s + (e[1] ? num(e[2]) : 0), 0);
  const gain = duel ? Math.round(-gap(win) + gap(other)) : 0;
  const [tab, setTab] = useState(0), [open, setOpen] = useState(0), [copied, setCopied] = useState(false), [chk, setChk] = useState([]);
  const msg = `Bonjour,\n\nVotre ${win.name} (${win.meta}) m'intéresse beaucoup. Après comparaison avec la cote du marché (≈ ${eur(win.cote)}) et au vu de l'entretien à prévoir, je vous propose ${eur(num(win.price) - 600)}. Je peux me déplacer rapidement et régler sans délai si l'état correspond à l'annonce.\n\nPourriez-vous me confirmer l'historique d'entretien ?\n\nCordialement`;
  const todo = ["Vérifier le numéro VIN et le comparer à la carte grise", "Demander le carnet d'entretien et les factures", "Démarrage à froid : bruits, fumée, voyants", "Essai routier : boîte, direction, freinage, transmission", "Contrôler pneus, bas de caisse et traces de peinture"];
  const cols = { gridTemplateColumns: `repeat(${cars.length},1fr)` };
  const letter = (c) => "AB"[cars.indexOf(c)];
  return (
    <div className="space-y-4 pb-10 up">
      <button onClick={onBack} className="text-sm font-medium py-3" style={{ color: "#0071E3" }}>‹ Nouvelle analyse</button>
      <div className="card p-5">
        {duel && <div className="mb-4 rounded-2xl p-3 text-sm flex items-center gap-2" style={{ background: "rgba(52,199,89,.12)", color: "#248A3D" }}><Trophy size={16} />Voiture gagnante : annonce {letter(win)} • gain estimé <b>{eur(gain)}</b></div>}
        <div className="flex items-center gap-4">
          <Ring v={win.score} />
          <div><div className="font-semibold leading-tight">{win.name}</div><div className="text-sm t2 mb-2">{win.meta}</div><div className="text-sm">{win.verdict}</div></div>
        </div>
        {duel && <div className="text-xs t2 mt-4">Annonce {letter(other)} : {num(other.score)}/100 • {other.verdict}</div>}
      </div>
      <div className="card p-5">
        <div className="font-semibold mb-4">Prix & performances</div>
        <div className="grid gap-3" style={cols}>
          {cars.map((c, i) => (
            <div key={i} className="soft rounded-2xl p-3">
              <div className="text-xs t2">{duel ? "Annonce " + "AB"[i] + " • " : ""}Affiché</div>
              <div className="text-xl font-semibold">{eur(c.price)}</div>
              <div className="text-xs t2 mt-1">Cote {eur(c.cote)}</div>
              <div className="text-sm font-semibold mt-1" style={{ color: gap(c) <= 0 ? "#34C759" : "#FF3B30" }}>{gap(c) <= 0 ? "−" : "+"}{eur(Math.abs(gap(c)))} vs cote</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {(win.stats || []).map(([k, v]) => <div key={k} className="soft rounded-2xl p-3"><div className="text-xs t2">{k}</div><div className="font-medium text-[15px]">{v}</div></div>)}
        </div>
      </div>
      <div className="card p-5">
        <div className="font-semibold mb-3">Équipements & options</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="t2 text-xs"><th className="text-left font-normal pb-2">Équipement</th>{cars.map((_, i) => <th key={i} className="font-normal pb-2">{duel ? "AB"[i] : "Présent"}</th>)}<th className="font-normal pb-2 text-right">Cote</th></tr></thead>
            <tbody>
              {(win.eq || []).map((e, j) => (
                <tr key={j} className="border-t ln">
                  <td className="py-2.5 pr-2">{e[0]}</td>
                  {cars.map((c, i) => <td key={i} className="text-center">{c.eq?.[j]?.[1] ? <span style={{ color: "#34C759" }}>✓</span> : <span className="t2">—</span>}</td>)}
                  <td className="text-right t2">{num(e[2]) ? "+" + eur(Math.max(...cars.map((c) => (c.eq?.[j]?.[1] ? num(c.eq[j][2]) : 0)))) : "inclus"}</td>
                </tr>
              ))}
              <tr className="border-t ln font-semibold"><td className="py-3">Valeur ajoutée</td>{cars.map((c, i) => <td key={i} className="text-center">{eur(tot(c))}</td>)}<td /></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="card p-5">
        <div className="font-semibold mb-3">Fiabilité & rappels</div>
        <div className="rounded-xl p-1 flex mb-4" style={{ background: "#E8E8ED" }}>
          {["Points forts", "À surveiller", "Rappels"].map((l, i) => <button key={i} onClick={() => setTab(i)} className="flex-1 py-1.5 text-[13px] rounded-lg font-medium" style={tab === i ? { background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.12)" } : { color: "#86868B" }}>{l}</button>)}
        </div>
        <ul className="space-y-2.5 text-[15px]">
          {tab === 0 && (win.good || []).map((g) => <li key={g} className="flex gap-2"><span style={{ color: "#34C759" }}>✓</span>{g}</li>)}
          {tab === 1 && (win.watch || []).map(([g, p]) => <li key={g} className="flex justify-between gap-3"><span className="flex gap-2"><span style={{ color: "#FF9500" }}>●</span>{g}</span><span className="font-medium whitespace-nowrap">~{eur(p)}</span></li>)}
          {tab === 2 && (win.recalls || []).map((g) => <li key={g} className="flex gap-2"><span style={{ color: "#FF3B30" }}>●</span>{g}</li>)}
        </ul>
      </div>
      <div className="card p-5">
        <div className="font-semibold mb-2">Boîte à outils acheteur</div>
        {["Générer un message de négociation", "Check-list le jour de la visite"].map((t, i) => (
          <div key={i} className="border-t ln">
            <button onClick={() => setOpen(open === i + 1 ? 0 : i + 1)} className="w-full flex items-center justify-between py-4 text-left font-medium"><span>{t}</span><ChevronDown size={18} className={"transition " + (open === i + 1 ? "rotate-180" : "")} /></button>
            {open === 1 && i === 0 && (
              <div className="pb-4">
                <div className="soft rounded-2xl p-4 text-sm whitespace-pre-line">{msg}</div>
                <button onClick={() => { navigator.clipboard?.writeText(msg).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="mt-3 w-full py-3 rounded-2xl text-white font-medium" style={{ background: copied ? "#34C759" : "#0071E3" }}>{copied ? "Copié ✓" : "Copier le message"}</button>
              </div>
            )}
            {open === 2 && i === 1 && (
              <div className="pb-3 space-y-1">
                {todo.map((t, k) => (
                  <label key={k} className="flex items-start gap-3 py-2 text-[15px]">
                    <input type="checkbox" className="mt-1 w-5 h-5 accent-[#0071E3]" checked={chk.includes(k)} onChange={() => setChk((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))} />
                    <span style={chk.includes(k) ? { opacity: 0.45, textDecoration: "line-through" } : {}}>{t}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [scr, setScr] = useState("home");
  const [cars, setCars] = useState([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const go = async (mode, groups, demo) => {
    setError(""); setReady(false); setScr("load");
    try {
      const [data] = await Promise.all([demo ? Promise.resolve(DEMO) : analyzeWithGemini(groups), delay(4000)]);
      setCars(demo ? data.cars : data.cars.slice(0, mode === "duel" ? 2 : 1));
      setReady(true); await delay(600); setScr("report");
    } catch (e) {
      setError(e.message || "Une erreur est survenue."); setScr("home");
    }
  };
  return (
    <div className="max-w-md md:max-w-xl mx-auto px-5 min-h-screen">
      {scr === "home" && <Home go={go} error={error} />}
      {scr === "load" && <Loading ready={ready} />}
      {scr === "report" && <Report cars={cars} onBack={() => setScr("home")} />}
    </div>
  );
}
