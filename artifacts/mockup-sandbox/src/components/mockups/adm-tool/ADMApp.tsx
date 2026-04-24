import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertTriangle, CheckCircle, XCircle, Plane, Wind, Shield, Activity,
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

interface DECIDEData {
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

const IMSAFE_DESCRIPTIONS: Record<keyof IMSAFEData, string> = {
  Illness: "Physical symptoms or active illness",
  Medication: "Prescription or OTC medications",
  Stress: "Psychological stress or anxiety",
  Alcohol: "Alcohol consumption in past 8 hrs",
  Fatigue: "Rest quality and alertness",
  Emotion: "Emotional state or distractions",
};

const PAVE_ITEMS = [
  { key: "pilot" as keyof PAVEData, label: "Pilot Readiness", icon: Shield, description: "Currency, recency, qualifications, and personal minimums met" },
  { key: "aircraft" as keyof PAVEData, label: "Aircraft Airworthiness", icon: Plane, description: "Maintenance current, systems operable, weight & balance within limits" },
  { key: "environment" as keyof PAVEData, label: "enVironment", icon: Wind, description: "Weather within limits, TFRs clear, NOTAMs reviewed" },
  { key: "external" as keyof PAVEData, label: "External Pressures", icon: Activity, description: "No schedule, peer, or client pressure influencing go/no-go" },
];

const DECIDE_STEPS = [
  { label: "Detect", icon: Eye, description: "Recognize a change or deviation from the expected" },
  { label: "Evaluate", icon: Activity, description: "Rate the severity and likelihood of the hazard" },
  { label: "Consider", icon: ClipboardList, description: "Generate at least three workable alternatives" },
  { label: "Integrate", icon: Target, description: "Align mitigations with aircraft limits and constraints" },
  { label: "Decide", icon: Zap, description: "Commit clearly to one course of action" },
  { label: "Execute & Reassess", icon: PlayCircle, description: "Confirm, execute, and log the event for feedback" },
];

function SeverityButton({ level, selected, onClick, disabled }: {
  level: "Low" | "Medium" | "High";
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  const colors = {
    Low: selected ? "bg-emerald-600 text-white border-emerald-500 shadow-emerald-900/40" : "bg-slate-800 text-emerald-400 border-slate-600 hover:bg-slate-700",
    Medium: selected ? "bg-amber-600 text-white border-amber-500 shadow-amber-900/40" : "bg-slate-800 text-amber-400 border-slate-600 hover:bg-slate-700",
    High: selected ? "bg-red-600 text-white border-red-500 shadow-red-900/40" : "bg-slate-800 text-red-400 border-slate-600 hover:bg-slate-700",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2.5 rounded-lg border font-semibold text-sm transition-all duration-150 ${colors[level]} ${selected ? "shadow-lg" : ""} disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      {level}
    </button>
  );
}

function EmergencyBanner() {
  return (
    <div className="bg-red-950 border-b border-red-700 px-6 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Radio className="w-4 h-4 text-red-400 animate-pulse" />
        <span className="text-red-300 text-xs font-mono font-bold tracking-widest">EMERGENCY: DECLARE &amp; SQUAWK 7700 · ATC 121.5 MHz</span>
      </div>
      <Badge variant="destructive" className="text-xs font-mono tracking-wider">PRIORITY EMERGENCY</Badge>
    </div>
  );
}

function StepIndicator({ step }: { step: Step }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {[1, 2].map((s) => (
        <div key={s} className="flex items-center gap-2">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm border-2 transition-all ${
            s === step
              ? "border-sky-400 bg-sky-500 text-white shadow-sky-900/50 shadow-lg"
              : s < step
              ? "border-emerald-500 bg-emerald-600 text-white"
              : "border-slate-600 bg-slate-800 text-slate-400"
          }`}>
            {s < step ? <CheckCircle className="w-4 h-4" /> : s}
          </div>
          <span className={`text-sm font-medium ${s === step ? "text-sky-300" : s < step ? "text-emerald-400" : "text-slate-500"}`}>
            {s === 1 ? "IMSAFE" : "PAVE"}
          </span>
          {s < 2 && <ChevronRight className="w-4 h-4 text-slate-600" />}
        </div>
      ))}
    </div>
  );
}

function IMSAFEStep({ data, setData, onNext }: {
  data: IMSAFEData;
  setData: (d: IMSAFEData) => void;
  onNext: () => void;
}) {
  const hasHigh = Object.values(data).some((v) => v === "High");
  const allSelected = Object.values(data).every((v) => v !== null);
  const highFactors = IMSAFE_FACTORS.filter((f) => data[f] === "High");

  const riskScore = Object.values(data).reduce((acc, v) => {
    if (v === "Low") return acc + 1;
    if (v === "Medium") return acc + 2;
    if (v === "High") return acc + 4;
    return acc;
  }, 0);

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-6 h-6 text-sky-400" />
        <h2 className="text-xl font-bold text-white">IMSAFE — Pilot Self-Assessment</h2>
      </div>
      <p className="text-slate-400 text-sm mb-6">Rate each factor honestly. High severity in any factor automatically triggers a No-Go assessment.</p>

      {hasHigh && (
        <div className="mb-6 bg-red-950 border border-red-700 rounded-xl p-4 flex items-start gap-3">
          <AlertOctagon className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-red-300 font-bold text-sm">NO-GO — HIGH RISK DETECTED</p>
            <p className="text-red-400 text-xs mt-1">
              <strong>High risk factors:</strong> {highFactors.join(", ")}. Flight is not authorized.
              {highFactors.includes("Stress") && " High stress is a risk multiplier affecting all other factors."}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-3 mb-6">
        {IMSAFE_FACTORS.map((factor) => (
          <div key={factor} className={`rounded-xl p-4 border transition-all ${
            data[factor] === "High" ? "bg-red-950/60 border-red-800" :
            data[factor] === "Medium" ? "bg-amber-950/40 border-amber-900" :
            data[factor] === "Low" ? "bg-emerald-950/40 border-emerald-900" :
            "bg-slate-800/50 border-slate-700"
          }`}>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-semibold text-white text-sm">{factor}</p>
                <p className="text-slate-400 text-xs">{IMSAFE_DESCRIPTIONS[factor]}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                {(["Low", "Medium", "High"] as const).map((level) => (
                  <SeverityButton
                    key={level}
                    level={level}
                    selected={data[factor] === level}
                    onClick={() => setData({ ...data, [factor]: level })}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {allSelected && (
        <div className="mb-6 p-4 bg-slate-800 rounded-xl border border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm font-medium">Risk Score</span>
            <span className={`font-bold ${riskScore >= 8 ? "text-red-400" : riskScore >= 5 ? "text-amber-400" : "text-emerald-400"}`}>
              {riskScore} / 24
            </span>
          </div>
          <Progress value={(riskScore / 24) * 100} className="h-2" />
          <p className="text-xs text-slate-500 mt-2">
            {riskScore <= 6 ? "Low composite risk — proceed to PAVE" : riskScore <= 12 ? "Moderate risk — exercise elevated caution" : "High composite risk — strongly reconsider flight"}
          </p>
        </div>
      )}

      <Button
        onClick={onNext}
        disabled={!allSelected || hasHigh}
        className="w-full bg-sky-600 hover:bg-sky-500 text-white font-semibold py-3 rounded-xl text-sm disabled:opacity-40"
      >
        <span>Proceed to PAVE Checklist</span>
        <ChevronRight className="w-4 h-4 ml-2" />
      </Button>
      {hasHigh && allSelected && (
        <p className="text-center text-red-400 text-xs mt-3">Flight is not cleared due to HIGH risk factor(s). Address before proceeding.</p>
      )}
    </div>
  );
}

function PAVEStep({ data, setData, onBack, onComplete }: {
  data: PAVEData;
  setData: (d: PAVEData) => void;
  onBack: () => void;
  onComplete: () => void;
}) {
  const allChecked = Object.values(data).every(Boolean);
  const checkedCount = Object.values(data).filter(Boolean).length;

  return (
    <div>
      <div className="flex items-center gap-3 mb-2">
        <Plane className="w-6 h-6 text-sky-400" />
        <h2 className="text-xl font-bold text-white">PAVE — Go/No-Go Assessment</h2>
      </div>
      <p className="text-slate-400 text-sm mb-6">All four categories must be confirmed satisfactory to obtain flight clearance.</p>

      <div className="space-y-3 mb-6">
        {PAVE_ITEMS.map(({ key, label, icon: Icon, description }) => {
          const checked = data[key];
          return (
            <button
              key={key}
              onClick={() => setData({ ...data, [key]: !data[key] })}
              className={`w-full rounded-xl p-4 border text-left transition-all duration-150 flex items-start gap-4 ${
                checked ? "bg-emerald-950/60 border-emerald-700" : "bg-slate-800/50 border-slate-700 hover:border-slate-500"
              }`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${checked ? "bg-emerald-700" : "bg-slate-700"}`}>
                <Icon className={`w-5 h-5 ${checked ? "text-white" : "text-slate-400"}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-white text-sm">{label}</p>
                  {checked ? (
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-slate-500" />
                  )}
                </div>
                <p className="text-slate-400 text-xs mt-1">{description}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mb-6 p-4 bg-slate-800 rounded-xl border border-slate-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-400 text-sm font-medium">PAVE Completion</span>
          <span className={`font-bold ${allChecked ? "text-emerald-400" : "text-amber-400"}`}>
            {checkedCount} / 4
          </span>
        </div>
        <Progress value={(checkedCount / 4) * 100} className="h-2" />
      </div>

      <div className="flex gap-3">
        <Button
          onClick={onBack}
          variant="outline"
          className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700 py-3 rounded-xl"
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to IMSAFE
        </Button>
        <Button
          onClick={onComplete}
          disabled={!allChecked}
          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl disabled:opacity-40"
        >
          <CheckCircle className="w-4 h-4 mr-2" />
          Cleared for Flight
        </Button>
      </div>
    </div>
  );
}

function PreflightWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState<Step>(1);
  const [imsafe, setImsafe] = useState<IMSAFEData>({
    Illness: null, Medication: null, Stress: null, Alcohol: null, Fatigue: null, Emotion: null,
  });
  const [pave, setPave] = useState<PAVEData>({
    pilot: false, aircraft: false, environment: false, external: false,
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <EmergencyBanner />
      <div className="flex-1 p-6 max-w-2xl mx-auto w-full">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 bg-sky-600 rounded-lg flex items-center justify-center">
              <Plane className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-bold text-white tracking-wider">ADM FLIGHT RISK SYSTEM</h1>
          </div>
          <p className="text-slate-500 text-xs tracking-widest ml-11">AERONAUTICAL DECISION MAKING · PRE-FLIGHT ASSESSMENT</p>
        </div>

        <StepIndicator step={step} />

        <Card className="bg-slate-900 border-slate-700 shadow-2xl">
          <CardContent className="p-6">
            {step === 1 ? (
              <IMSAFEStep data={imsafe} setData={setImsafe} onNext={() => setStep(2)} />
            ) : (
              <PAVEStep data={pave} setData={setPave} onBack={() => setStep(1)} onComplete={onComplete} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DECIDEModal({ open, onClose, onLog }: { open: boolean; onClose: () => void; onLog: (e: HazardEvent) => void }) {
  const [decide, setDecide] = useState<DECIDEData>({
    detect: "", severity: "", likelihood: "", alt1: "", alt2: "", alt3: "",
    integrate: "", decision: "", action: "", step: 0,
  });

  const canAdvance = () => {
    switch (decide.step) {
      case 0: return decide.detect.trim().length > 5;
      case 1: return decide.severity && decide.likelihood;
      case 2: return decide.alt1.trim() && decide.alt2.trim() && decide.alt3.trim();
      case 3: return decide.integrate.trim().length > 5;
      case 4: return decide.decision !== "";
      case 5: return decide.action.trim().length > 5;
      default: return false;
    }
  };

  const handleLog = () => {
    const event: HazardEvent = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      ...decide,
    };
    onLog(event);
    onClose();
    setDecide({ detect: "", severity: "", likelihood: "", alt1: "", alt2: "", alt3: "", integrate: "", decision: "", action: "", step: 0 });
  };

  const stepInfo = DECIDE_STEPS[decide.step];
  const StepIcon = stepInfo.icon;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            DECIDE Framework — Hazard Assessment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-1 mb-4">
            {DECIDE_STEPS.map((s, i) => (
              <div key={i} className={`flex-1 h-1.5 rounded-full transition-all ${
                i <= decide.step ? (i === decide.step ? "bg-sky-500" : "bg-emerald-500") : "bg-slate-700"
              }`} />
            ))}
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-lg border border-slate-700">
            <div className="w-9 h-9 bg-sky-700 rounded-lg flex items-center justify-center shrink-0">
              <StepIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-white text-sm">Step {decide.step + 1}: {stepInfo.label}</p>
              <p className="text-slate-400 text-xs">{stepInfo.description}</p>
            </div>
          </div>

          {decide.step === 0 && (
            <div>
              <label className="block text-sm text-slate-300 font-medium mb-2">Describe the detected hazard or deviation:</label>
              <Textarea
                value={decide.detect}
                onChange={(e) => setDecide({ ...decide, detect: e.target.value })}
                className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 min-h-[100px]"
                placeholder="e.g., Unexpected IMC encountered, controller-reported traffic conflict, aircraft system anomaly..."
              />
            </div>
          )}

          {decide.step === 1 && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-slate-300 font-medium mb-2">Severity</label>
                <Select value={decide.severity} onValueChange={(v) => setDecide({ ...decide, severity: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                    <SelectValue placeholder="Select severity..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600 text-white">
                    <SelectItem value="Low">Low — Minor inconvenience</SelectItem>
                    <SelectItem value="Medium">Medium — Significant impact</SelectItem>
                    <SelectItem value="High">High — Serious risk to safety</SelectItem>
                    <SelectItem value="Critical">Critical — Immediate threat to life</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 font-medium mb-2">Likelihood</label>
                <Select value={decide.likelihood} onValueChange={(v) => setDecide({ ...decide, likelihood: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                    <SelectValue placeholder="Select likelihood..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600 text-white">
                    <SelectItem value="Improbable">Improbable — Unlikely to occur</SelectItem>
                    <SelectItem value="Remote">Remote — Unlikely but possible</SelectItem>
                    <SelectItem value="Occasional">Occasional — Likely to occur sometime</SelectItem>
                    <SelectItem value="Probable">Probable — Will occur several times</SelectItem>
                    <SelectItem value="Frequent">Frequent — Likely to occur repeatedly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {decide.step === 2 && (
            <div className="space-y-3">
              {(["alt1", "alt2", "alt3"] as const).map((key, i) => (
                <div key={key}>
                  <label className="block text-sm text-slate-300 font-medium mb-1">Alternative {i + 1}</label>
                  <Textarea
                    value={decide[key]}
                    onChange={(e) => setDecide({ ...decide, [key]: e.target.value })}
                    className="bg-slate-800 border-slate-600 text-white placeholder-slate-500"
                    rows={2}
                    placeholder={[
                      "e.g., Divert to nearest alternate airport...",
                      "e.g., Climb to VFR on top / request IFR clearance...",
                      "e.g., Execute 180° turn, return to departure...",
                    ][i]}
                  />
                </div>
              ))}
            </div>
          )}

          {decide.step === 3 && (
            <div>
              <label className="block text-sm text-slate-300 font-medium mb-2">Align mitigations with aircraft limits and external constraints:</label>
              <Textarea
                value={decide.integrate}
                onChange={(e) => setDecide({ ...decide, integrate: e.target.value })}
                className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 min-h-[100px]"
                placeholder="e.g., Fuel state permits 45-min divert. Aircraft is IFR certified. ATC aware. Weather at alternate is VFR..."
              />
            </div>
          )}

          {decide.step === 4 && (
            <div>
              <label className="block text-sm text-slate-300 font-medium mb-3">Commit to one course of action:</label>
              <div className="space-y-2">
                {[decide.alt1, decide.alt2, decide.alt3].filter(Boolean).map((alt, i) => (
                  <button
                    key={i}
                    onClick={() => setDecide({ ...decide, decision: alt })}
                    className={`w-full text-left p-3 rounded-lg border text-sm transition-all ${
                      decide.decision === alt
                        ? "bg-sky-700 border-sky-500 text-white font-semibold"
                        : "bg-slate-800 border-slate-600 text-slate-300 hover:border-slate-400"
                    }`}
                  >
                    <span className="font-mono text-xs text-slate-400 mr-2">ALT {i + 1}</span>
                    {alt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {decide.step === 5 && (
            <div>
              <div className="p-3 bg-slate-800 rounded-lg border border-slate-700 mb-3">
                <p className="text-xs text-slate-400 font-medium mb-1">SELECTED ACTION:</p>
                <p className="text-white text-sm font-semibold">{decide.decision}</p>
              </div>
              <label className="block text-sm text-slate-300 font-medium mb-2">Execute & Reassess — Document final action and outcome:</label>
              <Textarea
                value={decide.action}
                onChange={(e) => setDecide({ ...decide, action: e.target.value })}
                className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 min-h-[90px]"
                placeholder="e.g., Diverted to KLWB. Landed safely. Crew debrief scheduled. Notified dispatch..."
              />
            </div>
          )}

          <div className="flex gap-2 pt-2">
            {decide.step > 0 && (
              <Button
                variant="outline"
                onClick={() => setDecide({ ...decide, step: decide.step - 1 })}
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
            )}
            {decide.step < 5 ? (
              <Button
                onClick={() => setDecide({ ...decide, step: decide.step + 1 })}
                disabled={!canAdvance()}
                className="flex-1 bg-sky-600 hover:bg-sky-500 disabled:opacity-40"
              >
                Next: {DECIDE_STEPS[decide.step + 1]?.label}
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleLog}
                disabled={!canAdvance()}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 font-bold disabled:opacity-40"
              >
                <PlayCircle className="w-4 h-4 mr-2" />
                Execute & Log Event
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InFlightDashboard({ onReset }: { onReset: () => void }) {
  const [showDecide, setShowDecide] = useState(false);
  const [events, setEvents] = useState<HazardEvent[]>([]);
  const [showLog, setShowLog] = useState(false);

  const getSeverityColor = (s: string) => {
    if (s === "Critical") return "text-red-400 bg-red-950 border-red-700";
    if (s === "High") return "text-orange-400 bg-orange-950 border-orange-800";
    if (s === "Medium") return "text-amber-400 bg-amber-950 border-amber-800";
    return "text-emerald-400 bg-emerald-950 border-emerald-800";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <EmergencyBanner />

      <div className="flex-1 p-6 max-w-3xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-8 h-8 bg-emerald-700 rounded-lg flex items-center justify-center">
                <Plane className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-lg font-bold tracking-wider">ADM FLIGHT RISK SYSTEM</h1>
            </div>
            <p className="text-slate-500 text-xs tracking-widest ml-11">IN-FLIGHT DASHBOARD · DECIDE MODEL</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-emerald-900/50 border border-emerald-700 rounded-lg px-3 py-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-300 text-xs font-semibold">CLEARED</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="bg-slate-900 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-400 text-xs font-medium">IMSAFE</span>
              </div>
              <p className="text-emerald-400 font-bold text-lg">PASSED</p>
              <p className="text-slate-500 text-xs">All factors assessed</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-900 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-400 text-xs font-medium">PAVE</span>
              </div>
              <p className="text-emerald-400 font-bold text-lg">CLEARED</p>
              <p className="text-slate-500 text-xs">4 / 4 categories</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-900 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-sky-400" />
                <span className="text-slate-400 text-xs font-medium">EVENTS</span>
              </div>
              <p className="text-sky-300 font-bold text-lg">{events.length}</p>
              <p className="text-slate-500 text-xs">Logged this flight</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-slate-900 border-slate-700 mb-6">
          <CardContent className="p-5">
            <p className="text-slate-400 text-xs font-semibold tracking-widest mb-3">DECIDE MODEL FRAMEWORK</p>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {DECIDE_STEPS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <div key={i} className="bg-slate-800 rounded-lg p-3 border border-slate-700">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-sky-400" />
                      <span className="text-white text-xs font-bold">{s.label}</span>
                    </div>
                    <p className="text-slate-500 text-xs leading-tight">{s.description}</p>
                  </div>
                );
              })}
            </div>
            <Button
              onClick={() => setShowDecide(true)}
              className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 text-sm rounded-xl"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Report Hazard — Open DECIDE Workflow
            </Button>
          </CardContent>
        </Card>

        {events.length > 0 && (
          <Card className="bg-slate-900 border-slate-700 mb-6">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-400" />
                  Flight Event Log
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowLog(!showLog)}
                  className="text-slate-400 hover:text-white text-xs"
                >
                  {showLog ? "Hide" : "Show All"}
                </Button>
              </div>
            </CardHeader>
            {showLog && (
              <CardContent className="pt-0">
                <ScrollArea className="max-h-64">
                  <div className="space-y-3">
                    {events.map((event) => (
                      <div key={event.id} className={`rounded-lg p-3 border text-sm ${getSeverityColor(event.severity)}`}>
                        <div className="flex items-center justify-between mb-1">
                          <Badge className={`text-xs ${getSeverityColor(event.severity)}`}>
                            {event.severity} · {event.likelihood}
                          </Badge>
                          <span className="text-xs opacity-60">{new Date(event.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="font-medium text-sm mb-1">{event.detect}</p>
                        <p className="opacity-70 text-xs">Action: {event.action}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            )}
          </Card>
        )}

        <Separator className="bg-slate-800 mb-6" />

        <div className="flex gap-3">
          <Button
            onClick={onReset}
            variant="outline"
            className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            New Pre-flight
          </Button>
          <Button
            variant="outline"
            className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-800"
          >
            <FileText className="w-4 h-4 mr-2" />
            Export Flight Report
          </Button>
        </div>
      </div>

      <DECIDEModal open={showDecide} onClose={() => setShowDecide(false)} onLog={(e) => setEvents([...events, e])} />
    </div>
  );
}

export function ADMApp() {
  const [phase, setPhase] = useState<Phase>("preflight");

  return (
    <>
      {phase === "preflight" ? (
        <PreflightWizard onComplete={() => setPhase("inflight")} />
      ) : (
        <InFlightDashboard onReset={() => setPhase("preflight")} />
      )}
    </>
  );
}
