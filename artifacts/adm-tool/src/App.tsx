import { useState } from "react";
import {
  AlertTriangle, CheckCircle, Plane, Wind, Shield, Activity,
  ClipboardList, AlertOctagon, ChevronRight, ChevronLeft, FileText,
  Radio, Zap, Target, Eye, RotateCcw, PlayCircle
} from "lucide-react";

type Severity = "Low" | "Medium" | "High" | null;
type Phase = "preflight" | "inflight";
type Step = 1 | 2;

interface IMSAFEData {
  Illness: Severity;
  Medication: Severity;
  Stress: Severity;
  Alcohol: Severity;
  Fatigue: Severity;
  Emotion: Severity;
}

interface PAVEData {
  pilot: boolean;
  aircraft: boolean;
  environment: boolean;
  external: boolean;
}

interface HazardEvent {
  id: string;
  timestamp: string;
  detect: string;
  severity: string;
  likelihood: string;
  alt1: string;
  alt2: string;
  alt3: string;
  integrate: string;
  decision: string;
  action: string;
}

interface DECIDEState {
  detect: string;
  severity: string;
  likelihood: string;
  alt1: string;
  alt2: string;
  alt3: string;
  integrate: string;
  decision: string;
  action: string;
  step: number;
}

const IMSAFE_FACTORS: (keyof IMSAFEData)[] = ["Illness", "Medication", "Stress", "Alcohol", "Fatigue", "Emotion"];
const IMSAFE_DESC: Record<keyof IMSAFEData, string> = {
  Illness: "Physical symptoms or active illness affecting performance",
  Medication: "Prescription or over-the-counter medications taken",
  Stress: "Psychological stress, anxiety, or mental load",
  Alcohol: "Alcohol consumption in the past 8 hours",
  Fatigue: "Rest quality, sleep, and current alertness level",
  Emotion: "Emotional state, personal distractions, or grief",
};

const PAVE_ITEMS = [
  { key: "pilot" as keyof PAVEData, label: "Pilot Readiness", icon: Shield, desc: "Currency, recency of experience, qualifications, and personal minimums met" },
  { key: "aircraft" as keyof PAVEData, label: "Aircraft Airworthiness", icon: Plane, desc: "Maintenance current, all systems operable, weight & balance within limits" },
  { key: "environment" as keyof PAVEData, label: "enVironment", icon: Wind, desc: "Weather within personal limits, TFRs clear, NOTAMs reviewed" },
  { key: "external" as keyof PAVEData, label: "External Pressures", icon: Activity, desc: "No schedule, peer, or client pressure influencing the go/no-go decision" },
];

const DECIDE_STEPS = [
  { label: "Detect", icon: Eye, desc: "Recognize a change or deviation from the expected situation" },
  { label: "Evaluate", icon: Activity, desc: "Rate the severity and likelihood of the detected hazard" },
  { label: "Consider", icon: ClipboardList, desc: "Generate at least three workable alternative courses of action" },
  { label: "Integrate", icon: Target, desc: "Align mitigations with aircraft limits and external constraints" },
  { label: "Decide", icon: Zap, desc: "Commit clearly and deliberately to one course of action" },
  { label: "Execute & Reassess", icon: PlayCircle, desc: "Execute the decision and log the event for continuous feedback" },
];

function EmergencyBanner() {
  return (
    <div style={{ background: "#1a0505", borderBottom: "1px solid #7f1d1d" }}
      className="px-6 py-2 flex items-center justify-between flex-shrink-0">
      <div className="flex items-center gap-2">
        <Radio className="w-4 h-4 text-red-400 animate-pulse" />
        <span className="text-red-300 text-xs font-mono font-bold tracking-widest">
          EMERGENCY: DECLARE &amp; SQUAWK 7700 · ATC 121.5 MHz
        </span>
      </div>
      <span style={{ background: "#7f1d1d", border: "1px solid #991b1b" }}
        className="text-red-100 text-xs font-mono font-bold px-3 py-1 rounded tracking-wider">
        PRIORITY EMERGENCY
      </span>
    </div>
  );
}

function SeverityBtn({ level, selected, onClick }: {
  level: "Low" | "Medium" | "High"; selected: boolean; onClick: () => void;
}) {
  const bg = selected
    ? level === "Low" ? "#16a34a" : level === "Medium" ? "#d97706" : "#dc2626"
    : "#334155";
  const color = selected ? "#fff"
    : level === "Low" ? "#4ade80" : level === "Medium" ? "#fbbf24" : "#f87171";
  const border = selected
    ? level === "Low" ? "#15803d" : level === "Medium" ? "#b45309" : "#b91c1c"
    : "#475569";
  return (
    <button onClick={onClick}
      style={{ background: bg, color, border: `1px solid ${border}`, cursor: "pointer" }}
      className="px-4 py-2.5 rounded-lg font-semibold text-sm transition-all">
      {level}
    </button>
  );
}

function StepDots({ current }: { current: Step }) {
  return (
    <div className="flex items-center gap-3 mb-8">
      {([1, 2] as const).map((s) => (
        <div key={s} className="flex items-center gap-2">
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 700, fontSize: 14, border: "2px solid",
            borderColor: s === current ? "#38bdf8" : s < current ? "#22c55e" : "#475569",
            background: s === current ? "#0ea5e9" : s < current ? "#16a34a" : "#1e293b",
            color: s <= current ? "#fff" : "#94a3b8",
          }}>
            {s < current ? "✓" : s}
          </div>
          <span style={{ color: s === current ? "#7dd3fc" : s < current ? "#4ade80" : "#64748b", fontSize: 13, fontWeight: 600 }}>
            {s === 1 ? "IMSAFE" : "PAVE"}
          </span>
          {s < 2 && <ChevronRight className="w-4 h-4" style={{ color: "#475569" }} />}
        </div>
      ))}
    </div>
  );
}

function IMSAFEStep({ data, setData, onNext }: {
  data: IMSAFEData; setData: (d: IMSAFEData) => void; onNext: () => void;
}) {
  const hasHigh = Object.values(data).some(v => v === "High");
  const allSet = Object.values(data).every(v => v !== null);
  const highList = IMSAFE_FACTORS.filter(f => data[f] === "High");
  const score = Object.values(data).reduce((a, v) => a + (v === "Low" ? 1 : v === "Medium" ? 2 : v === "High" ? 4 : 0), 0);

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-6 h-6" style={{ color: "#38bdf8" }} />
        <h2 style={{ color: "#f1f5f9", fontSize: 20, fontWeight: 700 }}>IMSAFE — Pilot Self-Assessment</h2>
      </div>
      <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 20 }}>
        Rate each factor honestly. High severity in any factor automatically triggers a No-Go assessment.
      </p>

      {hasHigh && (
        <div style={{ background: "#1a0505", border: "1px solid #7f1d1d", borderRadius: 12, padding: "12px 16px", marginBottom: 20 }}
          className="flex items-start gap-3">
          <AlertOctagon className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: "#f87171" }} />
          <div>
            <p style={{ color: "#fca5a5", fontWeight: 700, fontSize: 13 }}>NO-GO — HIGH RISK DETECTED</p>
            <p style={{ color: "#f87171", fontSize: 12, marginTop: 4 }}>
              High factors: {highList.join(", ")}. Flight not authorized.
              {highList.includes("Stress") && " High stress is a risk multiplier affecting all factors."}
            </p>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {IMSAFE_FACTORS.map(factor => {
          const val = data[factor];
          const bg = val === "High" ? "rgba(127,29,29,0.4)" : val === "Medium" ? "rgba(120,53,15,0.35)" : val === "Low" ? "rgba(20,83,45,0.35)" : "rgba(30,41,59,0.6)";
          const border = val === "High" ? "#7f1d1d" : val === "Medium" ? "#92400e" : val === "Low" ? "#166534" : "#334155";
          return (
            <div key={factor} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: "12px 16px" }}>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <p style={{ color: "#f1f5f9", fontWeight: 600, fontSize: 14 }}>{factor}</p>
                  <p style={{ color: "#94a3b8", fontSize: 12 }}>{IMSAFE_DESC[factor]}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {(["Low", "Medium", "High"] as const).map(level => (
                    <SeverityBtn key={level} level={level} selected={val === level}
                      onClick={() => setData({ ...data, [factor]: level })} />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {allSet && (
        <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: "14px 16px", marginBottom: 20 }}>
          <div className="flex items-center justify-between mb-2">
            <span style={{ color: "#94a3b8", fontSize: 13 }}>Composite Risk Score</span>
            <span style={{ color: score >= 10 ? "#f87171" : score >= 6 ? "#fbbf24" : "#4ade80", fontWeight: 700, fontSize: 16 }}>
              {score} / 24
            </span>
          </div>
          <div style={{ height: 8, background: "#334155", borderRadius: 4, overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: 4, transition: "width 0.3s",
              width: `${(score / 24) * 100}%`,
              background: score >= 10 ? "#dc2626" : score >= 6 ? "#d97706" : "#16a34a"
            }} />
          </div>
          <p style={{ color: "#64748b", fontSize: 12, marginTop: 8 }}>
            {score <= 6 ? "Low risk — cleared to proceed to PAVE" : score <= 12 ? "Moderate risk — exercise elevated caution" : "High risk — strongly reconsider this flight"}
          </p>
        </div>
      )}

      <button onClick={onNext} disabled={!allSet || hasHigh}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          padding: "12px 16px", borderRadius: 12, fontWeight: 700, fontSize: 14, border: "none",
          cursor: !allSet || hasHigh ? "not-allowed" : "pointer",
          background: !allSet || hasHigh ? "#1e293b" : "#0ea5e9",
          color: !allSet || hasHigh ? "#475569" : "#fff",
          transition: "background 0.2s"
        }}>
        Proceed to PAVE Checklist <ChevronRight className="w-4 h-4" />
      </button>
      {hasHigh && allSet && (
        <p style={{ color: "#f87171", fontSize: 12, textAlign: "center", marginTop: 10 }}>
          Flight not cleared — resolve HIGH risk factor(s) first.
        </p>
      )}
    </div>
  );
}

function PAVEStep({ data, setData, onBack, onComplete }: {
  data: PAVEData; setData: (d: PAVEData) => void; onBack: () => void; onComplete: () => void;
}) {
  const allChecked = Object.values(data).every(Boolean);
  const count = Object.values(data).filter(Boolean).length;

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Plane className="w-6 h-6" style={{ color: "#38bdf8" }} />
        <h2 style={{ color: "#f1f5f9", fontSize: 20, fontWeight: 700 }}>PAVE — Go/No-Go Assessment</h2>
      </div>
      <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 20 }}>
        All four categories must be confirmed satisfactory to obtain clearance.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {PAVE_ITEMS.map(({ key, label, icon: Icon, desc }) => {
          const on = data[key];
          return (
            <button key={key} onClick={() => setData({ ...data, [key]: !data[key] })}
              style={{
                background: on ? "rgba(20,83,45,0.5)" : "rgba(30,41,59,0.6)",
                border: `1px solid ${on ? "#166534" : "#334155"}`,
                borderRadius: 12, padding: "14px 16px", textAlign: "left",
                cursor: "pointer", display: "flex", alignItems: "center", gap: 14, transition: "all 0.15s"
              }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: on ? "#16a34a" : "#334155" }}>
                <Icon className="w-5 h-5" style={{ color: on ? "#fff" : "#94a3b8" }} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="flex items-center justify-between">
                  <p style={{ color: "#f1f5f9", fontWeight: 600, fontSize: 14 }}>{label}</p>
                  {on
                    ? <CheckCircle className="w-5 h-5" style={{ color: "#4ade80" }} />
                    : <div style={{ width: 20, height: 20, borderRadius: "50%", border: "2px solid #475569" }} />}
                </div>
                <p style={{ color: "#94a3b8", fontSize: 12, marginTop: 3 }}>{desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: "14px 16px", marginBottom: 20 }}>
        <div className="flex items-center justify-between mb-2">
          <span style={{ color: "#94a3b8", fontSize: 13 }}>PAVE Completion</span>
          <span style={{ color: allChecked ? "#4ade80" : "#fbbf24", fontWeight: 700 }}>{count} / 4</span>
        </div>
        <div style={{ height: 8, background: "#334155", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ height: "100%", borderRadius: 4, width: `${(count / 4) * 100}%`, background: allChecked ? "#16a34a" : "#d97706", transition: "width 0.3s" }} />
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack}
          style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 12, border: "1px solid #475569", background: "transparent", color: "#cbd5e1", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={onComplete} disabled={!allChecked}
          style={{
            flex: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 12, border: "none", fontWeight: 700, fontSize: 14,
            background: allChecked ? "#16a34a" : "#1e293b",
            color: allChecked ? "#fff" : "#475569",
            cursor: allChecked ? "pointer" : "not-allowed",
          }}>
          <CheckCircle className="w-4 h-4" /> Cleared for Flight
        </button>
      </div>
    </div>
  );
}

function PreflightWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState<Step>(1);
  const [imsafe, setImsafe] = useState<IMSAFEData>({ Illness: null, Medication: null, Stress: null, Alcohol: null, Fatigue: null, Emotion: null });
  const [pave, setPave] = useState<PAVEData>({ pilot: false, aircraft: false, environment: false, external: false });

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <div className="flex items-center gap-3 mb-1">
          <div style={{ width: 32, height: 32, background: "#0ea5e9", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Plane className="w-4 h-4" style={{ color: "#fff" }} />
          </div>
          <h1 style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 18, letterSpacing: "0.08em" }}>ADM FLIGHT RISK SYSTEM</h1>
        </div>
        <p style={{ color: "#475569", fontSize: 11, letterSpacing: "0.12em", marginBottom: 28, marginLeft: 44 }}>
          AERONAUTICAL DECISION MAKING · PRE-FLIGHT ASSESSMENT
        </p>

        <StepDots current={step} />

        <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 20, padding: 28, boxShadow: "0 25px 50px rgba(0,0,0,0.5)" }}>
          {step === 1
            ? <IMSAFEStep data={imsafe} setData={setImsafe} onNext={() => setStep(2)} />
            : <PAVEStep data={pave} setData={setPave} onBack={() => setStep(1)} onComplete={onComplete} />}
        </div>
      </div>
    </div>
  );
}

function DECIDEModal({ open, onClose, onLog }: { open: boolean; onClose: () => void; onLog: (e: HazardEvent) => void }) {
  const [d, setD] = useState<DECIDEState>({ detect: "", severity: "", likelihood: "", alt1: "", alt2: "", alt3: "", integrate: "", decision: "", action: "", step: 0 });

  const canNext = () => {
    switch (d.step) {
      case 0: return d.detect.trim().length > 5;
      case 1: return !!d.severity && !!d.likelihood;
      case 2: return d.alt1.trim() && d.alt2.trim() && d.alt3.trim();
      case 3: return d.integrate.trim().length > 5;
      case 4: return !!d.decision;
      case 5: return d.action.trim().length > 5;
      default: return false;
    }
  };

  const save = () => {
    onLog({ id: Date.now().toString(), timestamp: new Date().toISOString(), ...d });
    onClose();
    setD({ detect: "", severity: "", likelihood: "", alt1: "", alt2: "", alt3: "", integrate: "", decision: "", action: "", step: 0 });
  };

  if (!open) return null;
  const info = DECIDE_STEPS[d.step];
  const Icon = info.icon;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)" }} onClick={onClose} />
      <div style={{ position: "relative", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 20, boxShadow: "0 25px 60px rgba(0,0,0,0.7)", width: "100%", maxWidth: 520, margin: "0 16px", maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ padding: 24 }}>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5" style={{ color: "#fbbf24" }} />
            <h2 style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 18 }}>DECIDE — Hazard Assessment</h2>
          </div>

          <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
            {DECIDE_STEPS.map((_, i) => (
              <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i < d.step ? "#22c55e" : i === d.step ? "#38bdf8" : "#1e293b" }} />
            ))}
          </div>

          <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: "12px 14px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, background: "#075985", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon className="w-5 h-5" style={{ color: "#fff" }} />
            </div>
            <div>
              <p style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 13 }}>Step {d.step + 1}: {info.label}</p>
              <p style={{ color: "#94a3b8", fontSize: 12 }}>{info.desc}</p>
            </div>
          </div>

          {d.step === 0 && (
            <textarea value={d.detect} onChange={e => setD({ ...d, detect: e.target.value })}
              style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "10px 12px", color: "#f1f5f9", fontSize: 13, resize: "none", outline: "none", minHeight: 90, boxSizing: "border-box" }}
              placeholder="Describe the detected hazard or deviation (e.g., unexpected IMC, traffic conflict, system anomaly)..." />
          )}

          {d.step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <p style={{ color: "#cbd5e1", fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Severity</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {["Low", "Medium", "High", "Critical"].map(s => (
                    <button key={s} onClick={() => setD({ ...d, severity: s })}
                      style={{ padding: "10px", borderRadius: 10, border: `1px solid ${d.severity === s ? "#0ea5e9" : "#334155"}`, background: d.severity === s ? "#0c4a6e" : "#1e293b", color: d.severity === s ? "#fff" : "#94a3b8", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p style={{ color: "#cbd5e1", fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Likelihood</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {["Improbable", "Remote", "Occasional", "Probable", "Frequent"].map(l => (
                    <button key={l} onClick={() => setD({ ...d, likelihood: l })}
                      style={{ padding: "9px 12px", borderRadius: 10, border: `1px solid ${d.likelihood === l ? "#0ea5e9" : "#334155"}`, background: d.likelihood === l ? "#0c4a6e" : "#1e293b", color: d.likelihood === l ? "#fff" : "#94a3b8", fontWeight: 600, fontSize: 13, cursor: "pointer", textAlign: "left" }}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {d.step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(["alt1", "alt2", "alt3"] as const).map((k, i) => (
                <div key={k}>
                  <p style={{ color: "#cbd5e1", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Alternative {i + 1}</p>
                  <textarea value={d[k]} onChange={e => setD({ ...d, [k]: e.target.value })} rows={2}
                    style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "10px 12px", color: "#f1f5f9", fontSize: 13, resize: "none", outline: "none", boxSizing: "border-box" }}
                    placeholder={["Divert to nearest alternate airport...", "Climb to VFR on top / request IFR clearance...", "Execute 180° turn and return to departure..."][i]} />
                </div>
              ))}
            </div>
          )}

          {d.step === 3 && (
            <textarea value={d.integrate} onChange={e => setD({ ...d, integrate: e.target.value })}
              style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "10px 12px", color: "#f1f5f9", fontSize: 13, resize: "none", outline: "none", minHeight: 90, boxSizing: "border-box" }}
              placeholder="e.g., Fuel allows 45-min divert. Aircraft IFR certified. ATC aware. Alternate weather VFR..." />
          )}

          {d.step === 4 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[d.alt1, d.alt2, d.alt3].filter(Boolean).map((alt, i) => (
                <button key={i} onClick={() => setD({ ...d, decision: alt })}
                  style={{ padding: "12px", borderRadius: 12, border: `1px solid ${d.decision === alt ? "#0ea5e9" : "#334155"}`, background: d.decision === alt ? "#0c4a6e" : "#1e293b", color: d.decision === alt ? "#fff" : "#94a3b8", textAlign: "left", fontSize: 13, fontWeight: d.decision === alt ? 700 : 400, cursor: "pointer" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 11, color: "#64748b", marginRight: 8 }}>ALT {i + 1}</span>
                  {alt}
                </button>
              ))}
            </div>
          )}

          {d.step === 5 && (
            <div>
              <div style={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>
                <p style={{ color: "#64748b", fontSize: 11, fontWeight: 600, marginBottom: 4 }}>SELECTED ACTION:</p>
                <p style={{ color: "#f1f5f9", fontSize: 13, fontWeight: 700 }}>{d.decision}</p>
              </div>
              <textarea value={d.action} onChange={e => setD({ ...d, action: e.target.value })}
                style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "10px 12px", color: "#f1f5f9", fontSize: 13, resize: "none", outline: "none", minHeight: 80, boxSizing: "border-box" }}
                placeholder="Document the final action taken and outcome (e.g., Diverted to KLWB. Landed safely. Debrief scheduled)..." />
            </div>
          )}

          <div className="flex gap-2 mt-5">
            {d.step > 0 && (
              <button onClick={() => setD({ ...d, step: d.step - 1 })}
                style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #334155", background: "transparent", color: "#94a3b8", cursor: "pointer" }}>
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {d.step < 5 ? (
              <button onClick={() => setD({ ...d, step: d.step + 1 })} disabled={!canNext()}
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 13, background: canNext() ? "#0ea5e9" : "#1e293b", color: canNext() ? "#fff" : "#475569", cursor: canNext() ? "pointer" : "not-allowed" }}>
                Next: {DECIDE_STEPS[d.step + 1]?.label} <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={save} disabled={!canNext()}
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 13, background: canNext() ? "#16a34a" : "#1e293b", color: canNext() ? "#fff" : "#475569", cursor: canNext() ? "pointer" : "not-allowed" }}>
                <PlayCircle className="w-4 h-4" /> Execute &amp; Log Event
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InFlightDashboard({ onReset }: { onReset: () => void }) {
  const [showDecide, setShowDecide] = useState(false);
  const [events, setEvents] = useState<HazardEvent[]>([]);
  const [showLog, setShowLog] = useState(false);

  const sStyle = (s: string) => s === "Critical" ? { color: "#fca5a5", bg: "rgba(127,29,29,0.4)", border: "#7f1d1d" }
    : s === "High" ? { color: "#fdba74", bg: "rgba(124,45,18,0.4)", border: "#9a3412" }
    : s === "Medium" ? { color: "#fcd34d", bg: "rgba(120,53,15,0.35)", border: "#92400e" }
    : { color: "#86efac", bg: "rgba(20,83,45,0.35)", border: "#166534" };

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
      <div style={{ maxWidth: 780, margin: "0 auto" }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div style={{ width: 32, height: 32, background: "#16a34a", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Plane className="w-4 h-4" style={{ color: "#fff" }} />
              </div>
              <h1 style={{ color: "#f1f5f9", fontWeight: 800, fontSize: 18, letterSpacing: "0.08em" }}>ADM FLIGHT RISK SYSTEM</h1>
            </div>
            <p style={{ color: "#475569", fontSize: 11, letterSpacing: "0.12em", marginLeft: 44 }}>IN-FLIGHT DASHBOARD · DECIDE MODEL</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(20,83,45,0.4)", border: "1px solid #166534", borderRadius: 10, padding: "6px 14px" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ade80", animation: "pulse 2s infinite" }} />
            <span style={{ color: "#86efac", fontSize: 12, fontWeight: 700 }}>CLEARED FOR FLIGHT</span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 20 }}>
          {[
            { icon: CheckCircle, color: "#4ade80", label: "IMSAFE", value: "PASSED", sub: "All 6 factors assessed" },
            { icon: Shield, color: "#4ade80", label: "PAVE", value: "CLEARED", sub: "4 / 4 categories confirmed" },
            { icon: FileText, color: "#38bdf8", label: "EVENTS", value: String(events.length), sub: "Logged this flight", vc: "#7dd3fc" },
          ].map(({ icon: Icon, color, label, value, sub, vc }) => (
            <div key={label} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 16, padding: "16px" }}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className="w-4 h-4" style={{ color }} />
                <span style={{ color: "#64748b", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em" }}>{label}</span>
              </div>
              <p style={{ color: vc ?? "#4ade80", fontWeight: 800, fontSize: 22 }}>{value}</p>
              <p style={{ color: "#475569", fontSize: 12 }}>{sub}</p>
            </div>
          ))}
        </div>

        <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 20, padding: 24, marginBottom: 20 }}>
          <p style={{ color: "#64748b", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 16 }}>DECIDE MODEL FRAMEWORK</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 18 }}>
            {DECIDE_STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} style={{ background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 12, padding: 12 }}>
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-4 h-4" style={{ color: "#38bdf8" }} />
                    <span style={{ color: "#f1f5f9", fontSize: 12, fontWeight: 700 }}>{s.label}</span>
                  </div>
                  <p style={{ color: "#475569", fontSize: 11, lineHeight: 1.4 }}>{s.desc}</p>
                </div>
              );
            })}
          </div>
          <button onClick={() => setShowDecide(true)}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "13px", borderRadius: 12, border: "none", background: "#b45309", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
            <AlertTriangle className="w-4 h-4" />
            Report Hazard — Open DECIDE Workflow
          </button>
        </div>

        {events.length > 0 && (
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 20, padding: 24, marginBottom: 20 }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" style={{ color: "#38bdf8" }} />
                <span style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 14 }}>Flight Event Log</span>
              </div>
              <button onClick={() => setShowLog(!showLog)}
                style={{ background: "none", border: "none", color: "#64748b", fontSize: 12, cursor: "pointer" }}>
                {showLog ? "Hide" : "Show All"}
              </button>
            </div>
            {showLog && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 280, overflowY: "auto" }}>
                {events.map(ev => {
                  const s = sStyle(ev.severity);
                  return (
                    <div key={ev.id} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, padding: "10px 14px" }}>
                      <div className="flex items-center justify-between mb-1">
                        <span style={{ color: s.color, fontSize: 11, fontWeight: 700 }}>{ev.severity} · {ev.likelihood}</span>
                        <span style={{ color: "#64748b", fontSize: 11 }}>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p style={{ color: "#f1f5f9", fontSize: 13, fontWeight: 600, marginBottom: 3 }}>{ev.detect}</p>
                      <p style={{ color: "#94a3b8", fontSize: 12 }}>Action: {ev.action}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div style={{ height: 1, background: "#1e293b", margin: "4px 0 20px" }} />

        <div className="flex gap-3">
          <button onClick={onReset}
            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 12, border: "1px solid #334155", background: "transparent", color: "#94a3b8", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
            <RotateCcw className="w-4 h-4" /> New Pre-flight
          </button>
          <button style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px", borderRadius: 12, border: "1px solid #334155", background: "transparent", color: "#94a3b8", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>
            <FileText className="w-4 h-4" /> Export Flight Report
          </button>
        </div>
      </div>

      <DECIDEModal open={showDecide} onClose={() => setShowDecide(false)} onLog={ev => setEvents([...events, ev])} />
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState<Phase>("preflight");

  return (
    <div style={{ minHeight: "100vh", background: "#020617", color: "#f1f5f9", display: "flex", flexDirection: "column", fontFamily: "'Inter', system-ui, sans-serif" }}>
      <EmergencyBanner />
      {phase === "preflight"
        ? <PreflightWizard onComplete={() => setPhase("inflight")} />
        : <InFlightDashboard onReset={() => setPhase("preflight")} />}
    </div>
  );
}
