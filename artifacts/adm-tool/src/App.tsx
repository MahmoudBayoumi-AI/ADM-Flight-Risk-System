import { useState } from "react";

/* ─── Types ─────────────────────────────────────────────── */
type Severity = "Low" | "Medium" | "High" | null;
type Phase = "preflight" | "inflight";
type WizardStep = "imsafe" | "pave" | "complete";

interface IMSAFEData {
  Illness: Severity; Medication: Severity; Stress: Severity;
  Alcohol: Severity; Fatigue: Severity; Emotion: Severity;
}

interface PaveItem { label: string; checked: boolean }
interface PAVEData {
  pilot: PaveItem[]; aircraft: PaveItem[];
  environment: PaveItem[]; external: PaveItem[];
}

interface HazardEvent {
  id: string; ts: string;
  hazardType: string; severity: string; likelihood: string;
  alternatives: string[]; constraints: string[];
  decision: string; action: string;
}

/* ─── DECIDE tap-only options ────────────────────────────── */
const HAZARD_TYPES = [
  { id: "weather", label: "Weather", icon: "⛈" },
  { id: "traffic", label: "Traffic / TCAS", icon: "✈" },
  { id: "mechanical", label: "Mechanical", icon: "⚙" },
  { id: "fuel", label: "Fuel / Endurance", icon: "⛽" },
  { id: "navigation", label: "Navigation", icon: "🧭" },
  { id: "atc", label: "ATC / Comms", icon: "📡" },
  { id: "medical", label: "Medical / IMSAFE", icon: "🏥" },
  { id: "terrain", label: "Terrain / CFIT", icon: "⛰" },
];

const SEVERITIES = [
  { id: "Negligible", color: "#4ade80", bg: "rgba(20,83,45,0.5)", border: "#166534" },
  { id: "Minor", color: "#fbbf24", bg: "rgba(120,53,15,0.4)", border: "#92400e" },
  { id: "Major", color: "#f97316", bg: "rgba(124,45,18,0.5)", border: "#9a3412" },
  { id: "Catastrophic", color: "#f87171", bg: "rgba(127,29,29,0.5)", border: "#7f1d1d" },
];

const LIKELIHOODS = [
  { id: "Improbable", desc: "Very unlikely to occur" },
  { id: "Remote", desc: "Unlikely but possible" },
  { id: "Occasional", desc: "Possible, occurs sometimes" },
  { id: "Probable", desc: "Will occur, likely" },
  { id: "Frequent", desc: "Likely to occur repeatedly" },
];

const STANDARD_ALTS = [
  "Divert to nearest alternate",
  "Return to departure airport",
  "Climb above weather/obstacle",
  "Descend below weather",
  "Declare emergency (7700)",
  "Request IFR clearance",
  "Enter holding pattern",
  "Land at nearest airport ASAP",
  "Continue with caution",
  "Request vectors from ATC",
];

const CONSTRAINTS = [
  "Fuel state allows this action",
  "Aircraft performance limits met",
  "ATC informed / clearance obtained",
  "Alternate airport weather acceptable",
  "Crew / passengers briefed",
  "Checklist consulted",
];

/* ─── PAVE detailed items ────────────────────────────────── */
const PAVE_PILOT: PaveItem[] = [
  { label: "Medical certificate valid & in possession", checked: false },
  { label: "Flight review (BFR) current — within 24 months", checked: false },
  { label: "Currency: 3 T/O & landings past 90 days", checked: false },
  { label: "IFR currency current (if IFR flight)", checked: false },
  { label: "Type rating / endorsements valid", checked: false },
  { label: "Personal minimums reviewed & met", checked: false },
  { label: "IMSAFE self-assessment passed", checked: false },
  { label: "Recency of experience for this route/aircraft", checked: false },
];
const PAVE_AIRCRAFT: PaveItem[] = [
  { label: "Airworthiness certificate on board", checked: false },
  { label: "Registration & insurance current", checked: false },
  { label: "Annual / 100-hr inspection current", checked: false },
  { label: "ELT inspection & battery current", checked: false },
  { label: "Altimeter & pitot-static (IFR: 24 months)", checked: false },
  { label: "Avionics: radios / transponder / GPS operable", checked: false },
  { label: "Fuel quantity verified — reserves adequate", checked: false },
  { label: "Weight & balance computed — within limits", checked: false },
  { label: "MEL / deferred maintenance reviewed", checked: false },
  { label: "Pre-flight inspection (walk-around) completed", checked: false },
];
const PAVE_ENV: PaveItem[] = [
  { label: "Departure weather above personal minimums", checked: false },
  { label: "En-route weather forecast acceptable", checked: false },
  { label: "Destination weather above minimums + alternate", checked: false },
  { label: "Alternate airport identified & weather checked", checked: false },
  { label: "TAFs / METARs / PIREPs reviewed", checked: false },
  { label: "SIGMETs / AIRMETs reviewed — none affecting route", checked: false },
  { label: "NOTAMs checked — departure, en-route, destination", checked: false },
  { label: "TFRs / restricted areas cleared", checked: false },
  { label: "Winds & turbulence within aircraft/crew limits", checked: false },
  { label: "Icing risk assessed — aircraft equipped if applicable", checked: false },
  { label: "Density altitude considered for performance", checked: false },
  { label: "Terrain clearance confirmed (MEA / MSA)", checked: false },
];
const PAVE_EXTERNAL: PaveItem[] = [
  { label: "No schedule or time pressure influencing decision", checked: false },
  { label: "No passenger or client pressure", checked: false },
  { label: "No 'get-there-itis' tendency identified", checked: false },
  { label: "Mission urgency assessed — not overriding safety", checked: false },
  { label: "Personal minimums NOT compromised for this flight", checked: false },
  { label: "Go/No-Go decision independent of external factors", checked: false },
];

const INITIAL_PAVE: PAVEData = {
  pilot: PAVE_PILOT.map(i => ({ ...i })),
  aircraft: PAVE_AIRCRAFT.map(i => ({ ...i })),
  environment: PAVE_ENV.map(i => ({ ...i })),
  external: PAVE_EXTERNAL.map(i => ({ ...i })),
};

/* ─── Helpers ─────────────────────────────────────────────── */
function getRiskLevel(sev: string, like: string): { label: string; color: string; bg: string } {
  const sevIdx = ["Negligible", "Minor", "Major", "Catastrophic"].indexOf(sev);
  const likeIdx = ["Improbable", "Remote", "Occasional", "Probable", "Frequent"].indexOf(like);
  const score = (sevIdx + 1) * (likeIdx + 1);
  if (score >= 12) return { label: "UNACCEPTABLE", color: "#f87171", bg: "rgba(127,29,29,0.5)" };
  if (score >= 6) return { label: "HIGH RISK", color: "#f97316", bg: "rgba(124,45,18,0.4)" };
  if (score >= 3) return { label: "MEDIUM RISK", color: "#fbbf24", bg: "rgba(120,53,15,0.35)" };
  return { label: "LOW RISK", color: "#4ade80", bg: "rgba(20,83,45,0.4)" };
}

/* ─── Emergency Banner ────────────────────────────────────── */
function EmergencyBanner() {
  return (
    <div style={{ background: "#160000", borderBottom: "2px solid #7f1d1d", padding: "8px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444", display: "inline-block", animation: "blink 1s step-start infinite" }} />
        <span style={{ color: "#fca5a5", fontSize: 11, fontFamily: "monospace", fontWeight: 700, letterSpacing: "0.14em" }}>
          EMERGENCY: SQUAWK 7700 · MAYDAY MAYDAY MAYDAY · ATC 121.5 MHz
        </span>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <span style={{ background: "#7f1d1d", border: "1px solid #991b1b", color: "#fca5a5", fontSize: 10, fontFamily: "monospace", fontWeight: 800, padding: "3px 10px", borderRadius: 6, letterSpacing: "0.12em" }}>7700</span>
        <span style={{ background: "#0c4a6e", border: "1px solid #0369a1", color: "#7dd3fc", fontSize: 10, fontFamily: "monospace", fontWeight: 800, padding: "3px 10px", borderRadius: 6, letterSpacing: "0.12em" }}>121.5</span>
      </div>
    </div>
  );
}

/* ─── Header ──────────────────────────────────────────────── */
function Header({ phase, onSwitchPhase }: { phase: Phase; onSwitchPhase?: () => void }) {
  return (
    <div style={{ background: "#080d14", borderBottom: "1px solid #1e293b", padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 36, height: 36, background: "linear-gradient(135deg,#0ea5e9,#0284c7)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>✈</div>
        <div>
          <div style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 15, letterSpacing: "0.12em" }}>ADM FLIGHT RISK SYSTEM</div>
          <div style={{ color: "#475569", fontSize: 10, letterSpacing: "0.14em", marginTop: 1 }}>AERONAUTICAL DECISION MAKING · ICAO / FAA COMPLIANT</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, background: phase === "inflight" ? "rgba(20,83,45,0.5)" : "rgba(30,58,138,0.4)", border: `1px solid ${phase === "inflight" ? "#166534" : "#1e40af"}`, borderRadius: 8, padding: "5px 12px" }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: phase === "inflight" ? "#4ade80" : "#60a5fa", display: "inline-block" }} />
          <span style={{ color: phase === "inflight" ? "#86efac" : "#93c5fd", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}>
            {phase === "inflight" ? "IN FLIGHT" : "PRE-FLIGHT"}
          </span>
        </div>
        {phase === "inflight" && (
          <button onClick={onSwitchPhase}
            style={{ background: "#1e293b", border: "1px solid #334155", color: "#94a3b8", padding: "5px 12px", borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: "pointer", letterSpacing: "0.06em" }}>
            ↺ NEW FLIGHT
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── IMSAFE ──────────────────────────────────────────────── */
const IMSAFE_FACTORS = [
  { key: "Illness", icon: "🤒", desc: "Active illness or physical symptoms" },
  { key: "Medication", icon: "💊", desc: "Prescription or OTC medications taken" },
  { key: "Stress", icon: "🧠", desc: "Psychological stress or mental load" },
  { key: "Alcohol", icon: "🍺", desc: "Alcohol in past 8 hours (FAR 91.17)" },
  { key: "Fatigue", icon: "😴", desc: "Sleep quality and current alertness" },
  { key: "Emotion", icon: "❤️", desc: "Emotional disturbances or grief" },
] as const;

function IMSAFEStep({ data, setData }: {
  data: IMSAFEData; setData: (d: IMSAFEData) => void;
}) {
  const hasHigh = Object.values(data).some(v => v === "High");
  const allSet = Object.values(data).every(v => v !== null);
  const score = Object.values(data).reduce((a, v) => a + (v === "Low" ? 1 : v === "Medium" ? 3 : v === "High" ? 6 : 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <span style={{ fontSize: 20 }}>🛡</span>
          <span style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 16, letterSpacing: "0.06em" }}>IMSAFE — PILOT SELF-ASSESSMENT</span>
        </div>
        <p style={{ color: "#64748b", fontSize: 12, marginLeft: 30 }}>FAA AC 60-22 · Rate each factor. High = automatic No-Go.</p>
      </div>

      {hasHigh && (
        <div style={{ background: "rgba(127,29,29,0.35)", border: "2px solid #dc2626", borderRadius: 14, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 24, flexShrink: 0 }}>🚫</span>
          <div>
            <div style={{ color: "#fca5a5", fontWeight: 800, fontSize: 14, letterSpacing: "0.06em" }}>NO-GO — FLIGHT NOT AUTHORIZED</div>
            <div style={{ color: "#f87171", fontSize: 12, marginTop: 3 }}>High-risk factor detected. Ground the flight and seek guidance.</div>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {IMSAFE_FACTORS.map(({ key, icon, desc }) => {
          const val = (data as any)[key] as Severity;
          const bg = val === "High" ? "rgba(127,29,29,0.45)" : val === "Medium" ? "rgba(120,53,15,0.4)" : val === "Low" ? "rgba(20,83,45,0.4)" : "#0f172a";
          const border = val === "High" ? "#7f1d1d" : val === "Medium" ? "#92400e" : val === "Low" ? "#166534" : "#1e293b";
          return (
            <div key={key} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 14, padding: "14px 16px", transition: "all 0.15s" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 18 }}>{icon}</span>
                <div>
                  <div style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 13 }}>{key}</div>
                  <div style={{ color: "#64748b", fontSize: 11 }}>{desc}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {(["Low", "Medium", "High"] as const).map(level => {
                  const sel = val === level;
                  const c = level === "Low" ? { bg: sel ? "#16a34a" : "#1e293b", border: sel ? "#15803d" : "#334155", color: sel ? "#fff" : "#4ade80" }
                    : level === "Medium" ? { bg: sel ? "#d97706" : "#1e293b", border: sel ? "#b45309" : "#334155", color: sel ? "#fff" : "#fbbf24" }
                    : { bg: sel ? "#dc2626" : "#1e293b", border: sel ? "#b91c1c" : "#334155", color: sel ? "#fff" : "#f87171" };
                  return (
                    <button key={level} onClick={() => setData({ ...data, [key]: level })}
                      style={{ flex: 1, padding: "8px 4px", borderRadius: 8, border: `1px solid ${c.border}`, background: c.bg, color: c.color, fontWeight: 700, fontSize: 11, cursor: "pointer", letterSpacing: "0.04em" }}>
                      {level.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {allSet && (
        <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "14px 18px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ color: "#94a3b8", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em" }}>COMPOSITE RISK SCORE</span>
            <span style={{ color: score >= 16 ? "#f87171" : score >= 8 ? "#fbbf24" : "#4ade80", fontWeight: 800, fontSize: 18, fontFamily: "monospace" }}>{score} / 36</span>
          </div>
          <div style={{ height: 10, background: "#1e293b", borderRadius: 5, overflow: "hidden" }}>
            <div style={{ height: "100%", borderRadius: 5, width: `${(score / 36) * 100}%`, background: score >= 16 ? "#dc2626" : score >= 8 ? "#d97706" : "#16a34a", transition: "width 0.4s" }} />
          </div>
          <div style={{ color: "#475569", fontSize: 11, marginTop: 8, fontStyle: "italic" }}>
            {score <= 6 ? "Fit for flight — proceed to PAVE assessment" : score <= 14 ? "Elevated risk — heightened awareness required" : "High risk — strongly reconsider this flight"}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── PAVE ────────────────────────────────────────────────── */
const PAVE_SECTIONS: { key: keyof PAVEData; label: string; icon: string; sub: string }[] = [
  { key: "pilot", label: "Pilot Readiness", icon: "👨‍✈️", sub: "Certification · Currency · Self-assessment" },
  { key: "aircraft", label: "Aircraft Airworthiness", icon: "✈️", sub: "Maintenance · Equipment · Performance" },
  { key: "environment", label: "enVironment", icon: "🌩", sub: "Weather · NOTAMs · TFRs · Terrain" },
  { key: "external", label: "External Pressures", icon: "⚖️", sub: "Schedule · Passengers · Get-there-itis" },
];

function PAVEStep({ data, setData }: { data: PAVEData; setData: (d: PAVEData) => void }) {
  const [openSection, setOpenSection] = useState<keyof PAVEData>("pilot");

  const toggleItem = (section: keyof PAVEData, idx: number) => {
    const updated = { ...data, [section]: data[section].map((item, i) => i === idx ? { ...item, checked: !item.checked } : item) };
    setData(updated);
  };

  const sectionScore = (section: keyof PAVEData) => {
    const items = data[section];
    return `${items.filter(i => i.checked).length}/${items.length}`;
  };

  const sectionComplete = (section: keyof PAVEData) => data[section].every(i => i.checked);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: "14px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <span style={{ fontSize: 20 }}>✈️</span>
          <span style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 16, letterSpacing: "0.06em" }}>PAVE — GO / NO-GO ASSESSMENT</span>
        </div>
        <p style={{ color: "#64748b", fontSize: 12, marginLeft: 30 }}>FAA Risk Management Handbook · All items must be confirmed</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {PAVE_SECTIONS.map(({ key, label, icon, sub }) => {
          const done = sectionComplete(key);
          const score = sectionScore(key);
          const isOpen = openSection === key;
          return (
            <button key={key} onClick={() => setOpenSection(key)}
              style={{ background: done ? "rgba(20,83,45,0.45)" : isOpen ? "#0c1526" : "#0f172a", border: `1px solid ${done ? "#166534" : isOpen ? "#38bdf8" : "#1e293b"}`, borderRadius: 14, padding: "14px", textAlign: "left", cursor: "pointer", transition: "all 0.15s" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 20 }}>{icon}</span>
                  <span style={{ color: done ? "#86efac" : isOpen ? "#7dd3fc" : "#cbd5e1", fontWeight: 700, fontSize: 12 }}>{label}</span>
                </div>
                {done ? <span style={{ color: "#4ade80", fontSize: 16 }}>✓</span> : <span style={{ color: "#64748b", fontFamily: "monospace", fontSize: 11 }}>{score}</span>}
              </div>
              <div style={{ color: "#475569", fontSize: 11 }}>{sub}</div>
            </button>
          );
        })}
      </div>

      <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: 18 }}>
        {PAVE_SECTIONS.filter(s => s.key === openSection).map(({ label, icon }) => (
          <div key={openSection}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <span style={{ fontSize: 18 }}>{icon}</span>
              <span style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 14 }}>{label}</span>
              <span style={{ marginLeft: "auto", color: "#64748b", fontFamily: "monospace", fontSize: 12 }}>{sectionScore(openSection)} complete</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {data[openSection].map((item, idx) => (
                <button key={idx} onClick={() => toggleItem(openSection, idx)}
                  style={{ background: item.checked ? "rgba(20,83,45,0.4)" : "#0a0f1a", border: `1px solid ${item.checked ? "#166534" : "#1e293b"}`, borderRadius: 12, padding: "11px 14px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}>
                  <div style={{ width: 22, height: 22, borderRadius: 6, border: `2px solid ${item.checked ? "#22c55e" : "#334155"}`, background: item.checked ? "#16a34a" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 13 }}>
                    {item.checked && "✓"}
                  </div>
                  <span style={{ color: item.checked ? "#d1fae5" : "#94a3b8", fontSize: 12, fontWeight: item.checked ? 600 : 400 }}>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "12px 18px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ color: "#94a3b8", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em" }}>OVERALL PAVE COMPLETION</span>
          <span style={{ color: "#f1f5f9", fontFamily: "monospace", fontWeight: 700 }}>
            {Object.values(data).flat().filter(i => i.checked).length} / {Object.values(data).flat().length}
          </span>
        </div>
        <div style={{ height: 8, background: "#1e293b", borderRadius: 4, overflow: "hidden" }}>
          {(() => {
            const total = Object.values(data).flat().length;
            const done = Object.values(data).flat().filter(i => i.checked).length;
            return <div style={{ height: "100%", borderRadius: 4, width: `${(done / total) * 100}%`, background: done === total ? "#16a34a" : "#d97706", transition: "width 0.3s" }} />;
          })()}
        </div>
      </div>
    </div>
  );
}

/* ─── Preflight Wizard ─────────────────────────────────────── */
function PreflightWizard({ onComplete }: { onComplete: () => void }) {
  const [wizStep, setWizStep] = useState<WizardStep>("imsafe");
  const [imsafe, setImsafe] = useState<IMSAFEData>({ Illness: null, Medication: null, Stress: null, Alcohol: null, Fatigue: null, Emotion: null });
  const [pave, setPave] = useState<PAVEData>(INITIAL_PAVE);

  const imsafeOK = Object.values(imsafe).every(v => v !== null) && !Object.values(imsafe).some(v => v === "High");
  const imsafeAllSet = Object.values(imsafe).every(v => v !== null);
  const imsafeHasHigh = Object.values(imsafe).some(v => v === "High");
  const paveOK = Object.values(pave).flat().every(i => i.checked);

  const steps: { id: WizardStep; label: string; icon: string }[] = [
    { id: "imsafe", label: "IMSAFE", icon: "🛡" },
    { id: "pave", label: "PAVE", icon: "✈" },
    { id: "complete", label: "CLEARED", icon: "✅" },
  ];

  return (
    <div style={{ flex: 1, overflowY: "auto" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "20px 20px 40px" }}>
        {/* Steps indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 24 }}>
          {steps.map((s, i) => {
            const done = (s.id === "imsafe" && wizStep !== "imsafe") || (s.id === "pave" && wizStep === "complete");
            const active = s.id === wizStep;
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", flex: i < 2 ? "1" : "auto" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: done ? "#16a34a" : active ? "#0ea5e9" : "#0f172a", border: `2px solid ${done ? "#15803d" : active ? "#38bdf8" : "#1e293b"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: active || done ? "#fff" : "#475569", fontWeight: 700, flexShrink: 0 }}>
                    {done ? "✓" : s.icon}
                  </div>
                  <span style={{ color: done ? "#86efac" : active ? "#7dd3fc" : "#475569", fontWeight: 700, fontSize: 12, letterSpacing: "0.08em" }}>{s.label}</span>
                </div>
                {i < 2 && <div style={{ flex: 1, height: 2, background: done ? "#166534" : "#1e293b", marginLeft: 8 }} />}
              </div>
            );
          })}
        </div>

        {wizStep === "imsafe" && (
          <>
            <IMSAFEStep data={imsafe} setData={setImsafe} />
            <button onClick={() => setWizStep("pave")} disabled={!imsafeOK}
              style={{ marginTop: 16, width: "100%", padding: "14px", borderRadius: 14, border: "none", background: imsafeOK ? "linear-gradient(135deg,#0ea5e9,#0284c7)" : "#1e293b", color: imsafeOK ? "#fff" : "#334155", fontWeight: 800, fontSize: 14, cursor: imsafeOK ? "pointer" : "not-allowed", letterSpacing: "0.06em", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {!imsafeAllSet ? "Rate all 6 factors to continue" : imsafeHasHigh ? "🚫 FLIGHT NOT AUTHORIZED — HIGH RISK" : "Continue to PAVE Assessment →"}
            </button>
          </>
        )}

        {wizStep === "pave" && (
          <>
            <PAVEStep data={pave} setData={setPave} />
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button onClick={() => setWizStep("imsafe")}
                style={{ flex: 1, padding: "13px", borderRadius: 14, border: "1px solid #334155", background: "transparent", color: "#94a3b8", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                ← Back to IMSAFE
              </button>
              <button onClick={() => { setWizStep("complete"); onComplete(); }} disabled={!paveOK}
                style={{ flex: 2, padding: "13px", borderRadius: 14, border: "none", background: paveOK ? "linear-gradient(135deg,#16a34a,#15803d)" : "#1e293b", color: paveOK ? "#fff" : "#334155", fontWeight: 800, fontSize: 14, cursor: paveOK ? "pointer" : "not-allowed", letterSpacing: "0.06em" }}>
                {paveOK ? "✅ CLEARED FOR FLIGHT — Enter Dashboard" : `Confirm all ${Object.values(pave).flat().filter(i => !i.checked).length} remaining items`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── DECIDE Modal (tap-only) ─────────────────────────────── */
interface DECIDEState {
  hazardType: string; severity: string; likelihood: string;
  alternatives: string[]; constraints: string[]; decision: string; action: string;
  step: number;
}

const EMPTY_DECIDE: DECIDEState = { hazardType: "", severity: "", likelihood: "", alternatives: [], constraints: [], decision: "", action: "", step: 0 };

const DECIDE_STEP_INFO = [
  { label: "DETECT", sub: "What is the hazard?", icon: "🔍" },
  { label: "EVALUATE", sub: "Severity & Likelihood", icon: "📊" },
  { label: "CONSIDER", sub: "Select alternatives (min 2)", icon: "🔄" },
  { label: "INTEGRATE", sub: "Verify constraints", icon: "⚖️" },
  { label: "DECIDE", sub: "Commit to one action", icon: "✅" },
  { label: "EXECUTE", sub: "Confirm & log event", icon: "▶️" },
];

function DECIDEModal({ open, onClose, onLog }: { open: boolean; onClose: () => void; onLog: (e: HazardEvent) => void }) {
  const [d, setD] = useState<DECIDEState>(EMPTY_DECIDE);

  const canNext = () => {
    switch (d.step) {
      case 0: return !!d.hazardType;
      case 1: return !!d.severity && !!d.likelihood;
      case 2: return d.alternatives.length >= 2;
      case 3: return d.constraints.length >= 3;
      case 4: return !!d.decision;
      case 5: return !!d.action;
      default: return false;
    }
  };

  const save = () => {
    onLog({ id: Date.now().toString(), ts: new Date().toISOString(), hazardType: d.hazardType, severity: d.severity, likelihood: d.likelihood, alternatives: d.alternatives, constraints: d.constraints, decision: d.decision, action: d.action });
    setD(EMPTY_DECIDE);
    onClose();
  };

  const riskInfo = d.severity && d.likelihood ? getRiskLevel(d.severity, d.likelihood) : null;

  if (!open) return null;
  const stepInfo = DECIDE_STEP_INFO[d.step];

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.82)", backdropFilter: "blur(6px)" }} onClick={onClose} />
      <div style={{ position: "relative", background: "#080d14", border: "1px solid #334155", borderRadius: 22, boxShadow: "0 30px 80px rgba(0,0,0,0.8)", width: "100%", maxWidth: 540, margin: "0 16px", maxHeight: "92vh", overflowY: "auto" }}>
        <div style={{ padding: "20px 22px" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <div>
              <div style={{ color: "#fbbf24", fontWeight: 800, fontSize: 15, letterSpacing: "0.08em", display: "flex", alignItems: "center", gap: 8 }}>
                ⚠️ DECIDE HAZARD ASSESSMENT
              </div>
              <div style={{ color: "#475569", fontSize: 11, marginTop: 2 }}>Tap-only · No typing required</div>
            </div>
            <button onClick={onClose} style={{ background: "#1e293b", border: "1px solid #334155", color: "#64748b", width: 30, height: 30, borderRadius: 8, cursor: "pointer", fontSize: 14 }}>✕</button>
          </div>

          {/* Progress bar */}
          <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
            {DECIDE_STEP_INFO.map((s, i) => (
              <div key={i} title={s.label} style={{ flex: 1, height: 5, borderRadius: 3, background: i < d.step ? "#22c55e" : i === d.step ? "#38bdf8" : "#1e293b", cursor: i < d.step ? "pointer" : "default" }} onClick={() => { if (i < d.step) setD({ ...d, step: i }); }} />
            ))}
          </div>

          {/* Step indicator */}
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "12px 16px", marginBottom: 18, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, background: "#0c1f35", border: "2px solid #0ea5e9", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
              {stepInfo.icon}
            </div>
            <div>
              <div style={{ color: "#7dd3fc", fontWeight: 800, fontSize: 12, letterSpacing: "0.1em" }}>STEP {d.step + 1} OF 6 · {stepInfo.label}</div>
              <div style={{ color: "#94a3b8", fontSize: 13, fontWeight: 500 }}>{stepInfo.sub}</div>
            </div>
          </div>

          {/* ── Step 0: Detect ── */}
          {d.step === 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {HAZARD_TYPES.map(h => {
                const sel = d.hazardType === h.id;
                return (
                  <button key={h.id} onClick={() => setD({ ...d, hazardType: h.id })}
                    style={{ padding: "14px 10px", borderRadius: 14, border: `2px solid ${sel ? "#0ea5e9" : "#1e293b"}`, background: sel ? "#0c2840" : "#0f172a", color: sel ? "#fff" : "#94a3b8", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, fontWeight: sel ? 700 : 500, fontSize: 13, transition: "all 0.15s" }}>
                    <span style={{ fontSize: 28 }}>{h.icon}</span>
                    {h.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* ── Step 1: Evaluate ── */}
          {d.step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 8 }}>SEVERITY</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {SEVERITIES.map(s => {
                    const sel = d.severity === s.id;
                    return (
                      <button key={s.id} onClick={() => setD({ ...d, severity: s.id })}
                        style={{ padding: "12px", borderRadius: 12, border: `2px solid ${sel ? s.color : "#1e293b"}`, background: sel ? s.bg : "#0f172a", color: sel ? s.color : "#64748b", fontWeight: sel ? 800 : 500, fontSize: 13, cursor: "pointer", transition: "all 0.15s" }}>
                        {s.id}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 8 }}>LIKELIHOOD</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {LIKELIHOODS.map(l => {
                    const sel = d.likelihood === l.id;
                    return (
                      <button key={l.id} onClick={() => setD({ ...d, likelihood: l.id })}
                        style={{ padding: "11px 14px", borderRadius: 12, border: `1px solid ${sel ? "#38bdf8" : "#1e293b"}`, background: sel ? "#0c2840" : "#0f172a", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", transition: "all 0.15s" }}>
                        <span style={{ color: sel ? "#fff" : "#94a3b8", fontWeight: sel ? 700 : 500, fontSize: 13 }}>{l.id}</span>
                        <span style={{ color: "#475569", fontSize: 11 }}>{l.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {riskInfo && (
                <div style={{ background: riskInfo.bg, border: `2px solid ${riskInfo.color}30`, borderRadius: 12, padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ color: "#94a3b8", fontSize: 12 }}>Risk Matrix Result</span>
                  <span style={{ color: riskInfo.color, fontWeight: 800, fontSize: 14, letterSpacing: "0.06em" }}>{riskInfo.label}</span>
                </div>
              )}
            </div>
          )}

          {/* ── Step 2: Consider ── */}
          {d.step === 2 && (
            <div>
              <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 10 }}>SELECT AT LEAST 2 ALTERNATIVES</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {STANDARD_ALTS.map(alt => {
                  const sel = d.alternatives.includes(alt);
                  const idx = d.alternatives.indexOf(alt);
                  return (
                    <button key={alt} onClick={() => {
                      if (sel) setD({ ...d, alternatives: d.alternatives.filter(a => a !== alt) });
                      else setD({ ...d, alternatives: [...d.alternatives, alt] });
                    }}
                      style={{ padding: "12px 14px", borderRadius: 12, border: `1px solid ${sel ? "#0ea5e9" : "#1e293b"}`, background: sel ? "#0c2840" : "#0f172a", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}>
                      <div style={{ width: 24, height: 24, borderRadius: 7, background: sel ? "#0ea5e9" : "#1e293b", border: `2px solid ${sel ? "#38bdf8" : "#334155"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#fff", fontSize: 11, fontWeight: 800 }}>
                        {sel ? idx + 1 : ""}
                      </div>
                      <span style={{ color: sel ? "#e0f2fe" : "#94a3b8", fontSize: 13, fontWeight: sel ? 600 : 400 }}>{alt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 3: Integrate ── */}
          {d.step === 3 && (
            <div>
              <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 4 }}>VERIFY AT LEAST 3 CONSTRAINTS</div>
              <div style={{ color: "#475569", fontSize: 11, marginBottom: 12 }}>Tap each constraint you have confirmed</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {CONSTRAINTS.map(c => {
                  const sel = d.constraints.includes(c);
                  return (
                    <button key={c} onClick={() => {
                      if (sel) setD({ ...d, constraints: d.constraints.filter(x => x !== c) });
                      else setD({ ...d, constraints: [...d.constraints, c] });
                    }}
                      style={{ padding: "13px 16px", borderRadius: 12, border: `1px solid ${sel ? "#16a34a" : "#1e293b"}`, background: sel ? "rgba(20,83,45,0.45)" : "#0f172a", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}>
                      <div style={{ width: 22, height: 22, borderRadius: 6, background: sel ? "#16a34a" : "#1e293b", border: `2px solid ${sel ? "#22c55e" : "#334155"}`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, flexShrink: 0 }}>
                        {sel ? "✓" : ""}
                      </div>
                      <span style={{ color: sel ? "#d1fae5" : "#94a3b8", fontSize: 13, fontWeight: sel ? 600 : 400 }}>{c}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 4: Decide ── */}
          {d.step === 4 && (
            <div>
              <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 10 }}>SELECT YOUR DECISION</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {d.alternatives.map((alt, i) => {
                  const sel = d.decision === alt;
                  return (
                    <button key={i} onClick={() => setD({ ...d, decision: alt })}
                      style={{ padding: "14px 16px", borderRadius: 14, border: `2px solid ${sel ? "#f59e0b" : "#1e293b"}`, background: sel ? "rgba(120,53,15,0.45)" : "#0f172a", display: "flex", alignItems: "center", gap: 14, cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: sel ? "#d97706" : "#1e293b", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                        {sel ? "★" : `A${i + 1}`}
                      </div>
                      <span style={{ color: sel ? "#fef3c7" : "#94a3b8", fontSize: 13, fontWeight: sel ? 700 : 400 }}>{alt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 5: Execute ── */}
          {d.step === 5 && (
            <div>
              <div style={{ background: "rgba(120,53,15,0.3)", border: "1px solid #92400e", borderRadius: 12, padding: "12px 16px", marginBottom: 16 }}>
                <div style={{ color: "#fbbf24", fontSize: 11, fontWeight: 700, marginBottom: 4, letterSpacing: "0.08em" }}>COMMITTED ACTION:</div>
                <div style={{ color: "#fef3c7", fontSize: 14, fontWeight: 700 }}>{d.decision}</div>
              </div>
              {riskInfo && (
                <div style={{ background: riskInfo.bg, border: `1px solid ${riskInfo.color}40`, borderRadius: 12, padding: "10px 14px", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ color: "#94a3b8", fontSize: 12 }}>Risk Level: {d.hazardType} · {d.severity} / {d.likelihood}</span>
                  <span style={{ color: riskInfo.color, fontWeight: 800, fontSize: 12 }}>{riskInfo.label}</span>
                </div>
              )}
              <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 8 }}>SELECT OUTCOME / ACTION STATUS</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  "Executed successfully", "Diverted — landed safely",
                  "Returned to departure", "Emergency declared",
                  "ATC assistance obtained", "Situation resolved in-flight",
                  "Weather avoided", "Maintenance required on ground",
                ].map(a => {
                  const sel = d.action === a;
                  return (
                    <button key={a} onClick={() => setD({ ...d, action: a })}
                      style={{ padding: "11px 12px", borderRadius: 12, border: `1px solid ${sel ? "#4ade80" : "#1e293b"}`, background: sel ? "rgba(20,83,45,0.5)" : "#0f172a", color: sel ? "#d1fae5" : "#64748b", fontWeight: sel ? 700 : 400, fontSize: 12, cursor: "pointer", textAlign: "center", transition: "all 0.15s" }}>
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            {d.step > 0 && (
              <button onClick={() => setD({ ...d, step: d.step - 1 })}
                style={{ padding: "12px 16px", borderRadius: 12, border: "1px solid #334155", background: "transparent", color: "#94a3b8", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                ← Back
              </button>
            )}
            {d.step < 5 ? (
              <button onClick={() => setD({ ...d, step: d.step + 1 })} disabled={!canNext()}
                style={{ flex: 1, padding: "13px", borderRadius: 12, border: "none", background: canNext() ? "linear-gradient(135deg,#0ea5e9,#0284c7)" : "#1e293b", color: canNext() ? "#fff" : "#334155", fontWeight: 800, fontSize: 14, cursor: canNext() ? "pointer" : "not-allowed", letterSpacing: "0.04em" }}>
                Next: {DECIDE_STEP_INFO[d.step + 1].label} →
              </button>
            ) : (
              <button onClick={save} disabled={!canNext()}
                style={{ flex: 1, padding: "13px", borderRadius: 12, border: "none", background: canNext() ? "linear-gradient(135deg,#16a34a,#15803d)" : "#1e293b", color: canNext() ? "#fff" : "#334155", fontWeight: 800, fontSize: 14, cursor: canNext() ? "pointer" : "not-allowed", letterSpacing: "0.04em" }}>
                ▶ EXECUTE & LOG EVENT
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── In-Flight Dashboard ─────────────────────────────────── */
function InFlightDashboard({ onReset }: { onReset: () => void }) {
  const [showDecide, setShowDecide] = useState(false);
  const [events, setEvents] = useState<HazardEvent[]>([]);
  const [showLog, setShowLog] = useState(false);
  const now = new Date();

  const sevColor = (s: string) => s === "Catastrophic" ? "#f87171" : s === "Major" ? "#f97316" : s === "Minor" ? "#fbbf24" : "#4ade80";

  return (
    <div style={{ flex: 1, overflowY: "auto" }}>
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "20px 20px 40px" }}>
        {/* Status cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
          {[
            { icon: "🛡", label: "IMSAFE", value: "PASSED", color: "#4ade80" },
            { icon: "✈️", label: "PAVE", value: "CLEARED", color: "#4ade80" },
            { icon: "⚠️", label: "EVENTS", value: String(events.length), color: events.length > 0 ? "#fbbf24" : "#4ade80" },
            { icon: "🕐", label: "LOCAL TIME", value: now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }), color: "#7dd3fc" },
          ].map(c => (
            <div key={c.label} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "14px 12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <span style={{ fontSize: 14 }}>{c.icon}</span>
                <span style={{ color: "#475569", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em" }}>{c.label}</span>
              </div>
              <div style={{ color: c.color, fontWeight: 800, fontSize: 18, fontFamily: "monospace" }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* DECIDE Grid */}
        <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 18, padding: 20, marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <div style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 14, letterSpacing: "0.08em" }}>DECIDE MODEL FRAMEWORK</div>
              <div style={{ color: "#475569", fontSize: 11, marginTop: 2 }}>FAA AC 60-22 · Aeronautical Decision Making</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 18 }}>
            {[
              { step: "D", label: "Detect", icon: "🔍", desc: "Identify a change or hazard from expected parameters" },
              { step: "E", label: "Evaluate", icon: "📊", desc: "Assess severity and likelihood on the risk matrix" },
              { step: "C", label: "Consider", icon: "🔄", desc: "Generate minimum 2 alternative courses of action" },
              { step: "I", label: "Integrate", icon: "⚖️", desc: "Verify against aircraft limits and external constraints" },
              { step: "D", label: "Decide", icon: "✅", desc: "Commit to one course of action decisively" },
              { step: "E", label: "Execute", icon: "▶️", desc: "Execute decision and reassess continuously" },
            ].map((s, i) => (
              <div key={i} style={{ background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 12, padding: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, background: "#0c1f35", border: "1px solid #0ea5e9", borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", color: "#7dd3fc", fontWeight: 800, fontSize: 12, flexShrink: 0 }}>{s.step}</div>
                  <span style={{ color: "#f1f5f9", fontSize: 12, fontWeight: 700 }}>{s.label}</span>
                  <span style={{ fontSize: 14, marginLeft: "auto" }}>{s.icon}</span>
                </div>
                <p style={{ color: "#475569", fontSize: 11, lineHeight: 1.5 }}>{s.desc}</p>
              </div>
            ))}
          </div>

          <button onClick={() => setShowDecide(true)}
            style={{ width: "100%", padding: "16px", borderRadius: 14, border: "none", background: "linear-gradient(135deg,#b45309,#92400e)", color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, letterSpacing: "0.06em", boxShadow: "0 4px 20px rgba(180,83,9,0.4)" }}>
            <span style={{ fontSize: 20 }}>⚠️</span>
            REPORT HAZARD — OPEN DECIDE WORKFLOW
          </button>
        </div>

        {/* Risk Matrix reference */}
        <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 18, padding: 20, marginBottom: 16 }}>
          <div style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 13, letterSpacing: "0.06em", marginBottom: 14 }}>RISK MATRIX — ICAO ANNEX 19</div>
          <div style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr 1fr 1fr 1fr", gap: 4, fontSize: 11 }}>
            <div />
            {["Improbable", "Remote", "Occasional", "Probable", "Frequent"].map(l => (
              <div key={l} style={{ color: "#64748b", textAlign: "center", fontWeight: 600, padding: "4px 2px" }}>{l}</div>
            ))}
            {["Negligible", "Minor", "Major", "Catastrophic"].map((sev, si) => (
              <>
                <div key={sev} style={{ color: "#94a3b8", fontWeight: 600, display: "flex", alignItems: "center", fontSize: 10 }}>{sev}</div>
                {[0, 1, 2, 3, 4].map(li => {
                  const score = (si + 1) * (li + 1);
                  const { color, bg } = score >= 12 ? { color: "#f87171", bg: "rgba(127,29,29,0.5)" } : score >= 6 ? { color: "#f97316", bg: "rgba(124,45,18,0.4)" } : score >= 3 ? { color: "#fbbf24", bg: "rgba(120,53,15,0.35)" } : { color: "#4ade80", bg: "rgba(20,83,45,0.4)" };
                  return <div key={li} style={{ height: 32, background: bg, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color, fontWeight: 800, fontSize: 12 }}>{score}</div>;
                })}
              </>
            ))}
          </div>
        </div>

        {/* Event Log */}
        {events.length > 0 && (
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 18, padding: 20, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <div style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                📋 FLIGHT EVENT LOG
                <span style={{ background: "#334155", borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600, color: "#94a3b8" }}>{events.length}</span>
              </div>
              <button onClick={() => setShowLog(!showLog)} style={{ background: "none", border: "none", color: "#64748b", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>
                {showLog ? "Hide" : "Show All"}
              </button>
            </div>
            {showLog && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {events.map(ev => {
                  const c = sevColor(ev.severity);
                  return (
                    <div key={ev.id} style={{ background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 12, padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ color: c, fontWeight: 800, fontSize: 12 }}>{ev.severity}</span>
                          <span style={{ color: "#334155" }}>·</span>
                          <span style={{ color: "#64748b", fontSize: 12 }}>{ev.hazardType}</span>
                        </div>
                        <span style={{ color: "#475569", fontSize: 11, fontFamily: "monospace" }}>{new Date(ev.ts).toLocaleTimeString()}</span>
                      </div>
                      <div style={{ color: "#94a3b8", fontSize: 12 }}>Decision: <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{ev.decision}</span></div>
                      <div style={{ color: "#64748b", fontSize: 11, marginTop: 4 }}>Outcome: {ev.action}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onReset} style={{ flex: 1, padding: "13px", borderRadius: 14, border: "1px solid #334155", background: "transparent", color: "#94a3b8", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            ↺ New Pre-flight
          </button>
          <button style={{ flex: 1, padding: "13px", borderRadius: 14, border: "1px solid #334155", background: "transparent", color: "#94a3b8", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
            📄 Export Report
          </button>
        </div>
      </div>

      <DECIDEModal open={showDecide} onClose={() => setShowDecide(false)} onLog={ev => setEvents([...events, ev])} />
    </div>
  );
}

/* ─── Root App ─────────────────────────────────────────────── */
export default function App() {
  const [phase, setPhase] = useState<Phase>("preflight");

  return (
    <div style={{ minHeight: "100vh", height: "100dvh", background: "#020617", color: "#f1f5f9", display: "flex", flexDirection: "column", fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>
      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.2} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #020617; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
        button:active { transform: scale(0.97); }
      `}</style>
      <EmergencyBanner />
      <Header phase={phase} onSwitchPhase={() => setPhase("preflight")} />
      {phase === "preflight"
        ? <PreflightWizard onComplete={() => setPhase("inflight")} />
        : <InFlightDashboard onReset={() => setPhase("preflight")} />}
    </div>
  );
}
