'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  Activity, Building2, CheckCircle2, Layers,
  ShieldCheck, LogOut, Network, Database, Lock, ShieldAlert, FileText, ArrowRight, Server, KeyRound, Cpu, Users
} from 'lucide-react';

const CREDENTIALS: Record<string, { pass: string; role: 'operator' | 'institution'; domain: string; name: string; id: string; code: string; region: string }> = {
  'admin': { pass: 'admin123', role: 'operator', domain: 'global', name: 'Global Control', id: 'admin', code: 'CTRL', region: 'Global' },
  'hdfc': { pass: 'bank123', role: 'institution', domain: 'banking', name: 'HDFC Bank', id: 'hdfc', code: 'HDFC-MUM', region: 'West' },
  'sbi': { pass: 'bank123', role: 'institution', domain: 'banking', name: 'State Bank of India', id: 'sbi', code: 'SBI-DEL', region: 'North' },
  'icici': { pass: 'bank123', role: 'institution', domain: 'banking', name: 'ICICI Bank', id: 'icici', code: 'ICICI-MUM', region: 'West' },
  'axis': { pass: 'bank123', role: 'institution', domain: 'banking', name: 'Axis Bank', id: 'axis', code: 'AXIS-MUM', region: 'West' },
};

type Session = typeof CREDENTIALS[keyof typeof CREDENTIALS];
type ViewState = 'landing' | 'login' | 'dashboard' | 'partner';
type AdminTab = 'banking' | 'healthcare' | 'partnerships';

const pct = (v: number, digits = 1): string => `${(v * 100).toFixed(digits)}%`;

export default function Page() {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<ViewState>('landing');
  const [session, setSession] = useState<Session | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [partnerSubmitted, setPartnerSubmitted] = useState(false);
  const [partnerInquiries, setPartnerInquiries] = useState<any[]>([]);

  const [adminTab, setAdminTab] = useState<AdminTab>('banking');
  const [training, setTraining] = useState<boolean>(false);
  const [hospitalResult, setHospitalResult] = useState<any>(null);
  const [auditReport, setAuditReport] = useState<any>(null);
  const [forensics, setForensics] = useState<any>(null);

  const [localCsvString, setLocalCsvString] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [bankStatus, setBankStatus] = useState<any>(null);
  const [bankTrainSuccess, setBankTrainSuccess] = useState(false);

  const [alpha, setAlpha] = useState(1.0);
  const [rounds, setRounds] = useState(5);
  const [aggregation, setAggregation] = useState('fedavg');
  const [poisonEnabled, setPoisonEnabled] = useState(false);
  const [dpEnabled, setDpEnabled] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = CREDENTIALS[username.toLowerCase().trim()];
    if (user && user.pass === password) {
      setSession(user);
      setView('dashboard');
      setLoginError('');
    } else {
      setLoginError('Invalid node credentials or unauthorized security token.');
    }
  };

  const handleLogout = () => {
    setSession(null);
    setView('landing');
    setUsername('');
    setPassword('');
    setBankTrainSuccess(false);
    setFileName(null);
    setLocalCsvString(null);
    setHospitalResult(null);
    setAuditReport(null);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => setLocalCsvString(e.target?.result as string);
    reader.readAsText(file);
  };

  // Poll Bank Status
  useEffect(() => {
    if (session?.role !== 'operator' || adminTab !== 'banking') return;
    const fetchStatus = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/v1/bank/status');
        if (res.ok) setBankStatus(await res.json());
      } catch (e) {
        console.error('Backend connection failed.');
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, [session, adminTab]);

  // Fetch Partner Inquiries when tab is selected
  useEffect(() => {
    if (session?.role !== 'operator' || adminTab !== 'partnerships') return;
    const fetchInquiries = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/v1/partners/inquiries');
        if (res.ok) {
          const data = await res.json();
          setPartnerInquiries(data.inquiries || []);
        }
      } catch (e) {
        console.error('Failed to fetch partner inquiries.');
      }
    };
    fetchInquiries();
  }, [session, adminTab]);

  // Fetch Forensics for Healthcare Tab
  useEffect(() => {
    if (session?.role !== 'operator' || adminTab !== 'healthcare') return;
    const fetchForensics = async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/v1/forensics?alpha=${alpha}`);
        if (res.ok) setForensics(await res.json());
      } catch (e) {
        setForensics(null);
      }
    };
    fetchForensics();
  }, [session, adminTab, alpha]);

  const runBankTraining = async () => {
    setTraining(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/bank/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bank_id: session?.id, bank_name: session?.name, csv_data: localCsvString }),
      });
      if (res.ok) setBankTrainSuccess(true);
    } catch (err) {}
    setTraining(false);
  };

  const runHealthcareSimulation = async () => {
    setTraining(true);
    setAuditReport(null);
    try {
      const res = await fetch('http://localhost:8000/api/v1/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alpha,
          rounds,
          aggregation,
          dp_enabled: dpEnabled,
          poisoning_enabled: poisonEnabled,
          poisoned_client: 2,
          poison_ratio: 0.8,
        }),
      });
      if (res.ok) setHospitalResult(await res.json());
    } catch (err) {}
    setTraining(false);
  };

  const fetchComplianceAudit = async () => {
    try {
      const currentSector = adminTab === 'partnerships' ? 'banking' : adminTab;
      const appliedNoise = 2.5; 

      const res = await fetch(`http://localhost:8000/api/v1/compliance/audit-report?rounds=${rounds}&noise_scale=${appliedNoise}&sector=${currentSector}`);
      
      const data = await res.json();

      if (!res.ok || data.error) {
        alert(`SECURITY LOCK: ${data.detail || data.error || "No data available."}`);
        setAuditReport(null);
        return;
      }
      
      setAuditReport(data);
    } catch (e) {
      console.error("Audit report failed:", e);
    }
  };

  const handlePartnerSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const institution_name = (form.elements.namedItem('institution_name') as HTMLInputElement).value;
    const email = (form.elements.namedItem('email') as HTMLInputElement).value;
    const phone = (form.elements.namedItem('phone') as HTMLInputElement).value;

    try {
      const res = await fetch('http://localhost:8000/api/v1/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ institution_name, email, phone }),
      });
      if (res.ok) {
        setPartnerSubmitted(true);
      } else {
        alert("Failed to submit inquiry. Please check backend connection.");
      }
    } catch (err) {
      console.error("Partner submission error:", err);
    }
  };

  const AnimatedNodeLogo = ({ size = "sm" }: { size?: "sm" | "lg" }) => {
    const dim = size === "lg" ? "w-14 h-14 md:w-16 md:h-16 p-3" : "w-7 h-7 p-1.5";
    return (
      <div className={`relative flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 shadow-inner group overflow-hidden ${dim}`}>
        <div className="absolute inset-0 bg-cyan-500/10 animate-pulse rounded-xl" />
        <div className="relative grid grid-cols-2 gap-1 w-full h-full transform transition-transform duration-700 group-hover:rotate-45">
          <div className="bg-zinc-300 rounded-sm animate-[ping_3s_ease-in-out_infinite]" />
          <div className="bg-zinc-600 rounded-sm" />
          <div className="bg-cyan-400 rounded-sm shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
          <div className="bg-zinc-500 rounded-sm" />
        </div>
      </div>
    );
  };

  const renderNavbar = () => (
    <nav className="flex items-center justify-between border-b border-zinc-900 px-8 py-4 bg-[#0a0a0a]/90 backdrop-blur-md sticky top-0 z-50 transition-all duration-300">
      <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView('landing')}>
        <AnimatedNodeLogo size="sm" />
        <span className="text-base font-bold tracking-widest text-zinc-100 font-mono group-hover:text-cyan-400 transition-colors">ANVAYA</span>
      </div>
      <div className="flex items-center gap-4">
        {session ? (
          <div className="flex items-center gap-4">
            <span className="text-xs text-zinc-400 font-mono hidden md:inline-block">Logged in as: <strong className="text-cyan-500 font-semibold">{session.name}</strong></span>
            <button onClick={() => setView('dashboard')} className="rounded-md bg-zinc-900 border border-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 hover:border-zinc-600 transition-all duration-300">Launch Workspace</button>
          </div>
        ) : (
          <div className="flex items-center gap-2 md:gap-5">
             <button onClick={() => setView('landing')} className="text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors duration-300">Home</button>
             <button onClick={() => { setView('partner'); setPartnerSubmitted(false); }} className="text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors duration-300">Partner With Us</button>
             <button onClick={() => setView('login')} className="rounded-md bg-transparent border border-zinc-700 px-5 py-2 text-xs font-semibold text-zinc-300 hover:border-cyan-500/50 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all duration-300 ml-2">
               Platform Login
             </button>
          </div>
        )}
      </div>
    </nav>
  );

  const renderPrivacyLedger = () => (
    <div className="bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl shadow-xl space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
          <FileText className="h-4 w-4 text-cyan-400" /> Regulatory Compliance &amp; Privacy Ledger
        </h3>
        <button 
          onClick={fetchComplianceAudit} 
          disabled={(adminTab === 'banking' && (!bankStatus || bankStatus.trained_banks?.length === 0)) || (adminTab === 'healthcare' && !hospitalResult) || adminTab === 'partnerships'}
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-mono font-semibold text-cyan-400 hover:bg-cyan-500/20 transition disabled:opacity-50 disabled:cursor-not-allowed disabled:border-zinc-800 disabled:bg-zinc-900 disabled:text-zinc-500"
        >
          Generate Cryptographic Audit Report
        </button>
      </div>

      {auditReport && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-5 space-y-4 mt-4">
          <div className="flex justify-between items-center text-xs font-mono border-b border-zinc-800/80 pb-3">
            <span className="text-zinc-400">Standard: <strong className="text-zinc-200">{auditReport.compliance_standard}</strong></span>
            <span className="text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/30 text-[11px] font-semibold">{auditReport.status}</span>
          </div>

          <div className="flex justify-center bg-zinc-900/40 p-3 rounded-lg border border-zinc-800/80">
            <img src={auditReport.audit_chart_base64} alt="Privacy Ledger" className="rounded-md max-h-56 w-auto object-contain" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-center text-xs font-mono">
            <div className="bg-zinc-900/80 p-3 rounded-lg border border-zinc-800">
              <p className="text-zinc-500 mb-1">Final Epsilon (ε)</p>
              <p className="text-lg text-cyan-400 font-bold">{auditReport.final_epsilon}</p>
            </div>
            <div className="bg-zinc-900/80 p-3 rounded-lg border border-zinc-800">
              <p className="text-zinc-500 mb-1">Target Delta (δ)</p>
              <p className="text-lg text-zinc-200 font-bold">{auditReport.delta}</p>
            </div>
            <div className="bg-zinc-900/80 p-3 rounded-lg border border-zinc-800">
              <p className="text-zinc-500 mb-1">Data Residency Status</p>
              <p className="text-sm text-emerald-400 font-semibold mt-1">Zero-Disk Volatile RAM</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // PARTNER VIEW
  if (view === 'partner') {
    return (
      <div className="flex flex-col min-h-screen bg-[#0a0a0a] font-sans text-zinc-100">
        {renderNavbar()}
        <div className="flex-1 flex items-center justify-center p-6 relative">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0f0f11] p-8 shadow-2xl relative z-10">
            <div className="flex justify-center mb-6">
              <AnimatedNodeLogo size="lg" />
            </div>
            <h1 className="text-2xl font-bold text-center text-zinc-100 tracking-tight">Join the Consortium</h1>
            <p className="text-sm text-zinc-500 text-center mt-2 mb-8 leading-relaxed font-medium">
              Expand the ANVAYA network. Partner your institution to securely collaborate on high-accuracy federated models.
            </p>

            {partnerSubmitted ? (
              <div className="p-6 border border-emerald-500/30 bg-emerald-500/10 rounded-xl text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                <h3 className="text-sm font-bold font-mono text-emerald-400">Inquiry Received</h3>
                <p className="text-xs text-emerald-500/80 mt-2">Our integration team will contact you shortly to discuss edge node onboarding.</p>
                <button onClick={() => setView('landing')} className="mt-6 text-xs font-semibold text-zinc-400 hover:text-zinc-200 underline transition">
                  Return to Home
                </button>
              </div>
            ) : (
              <form onSubmit={handlePartnerSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Institution Name</label>
                  <input type="text" name="institution_name" required className="w-full rounded-lg bg-[#0a0a0a] border border-zinc-800 px-4 py-3 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none transition-colors" placeholder="e.g. Global Finance Corp" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Official Email Address</label>
                  <input type="email" name="email" required className="w-full rounded-lg bg-[#0a0a0a] border border-zinc-800 px-4 py-3 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none transition-colors" placeholder="admin@institution.com" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Contact Number</label>
                  <input type="tel" name="phone" required className="w-full rounded-lg bg-[#0a0a0a] border border-zinc-800 px-4 py-3 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none transition-colors" placeholder="+91 98765 43210" />
                </div>

                <button type="submit" className="w-full rounded-lg bg-zinc-100 py-3.5 text-xs font-bold tracking-wider text-zinc-950 hover:bg-zinc-300 transition-colors mt-6 shadow-md">
                  SUBMIT INQUIRY
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // LANDING VIEW
  if (view === 'landing') {
    return (
      <div className="flex flex-col min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-cyan-500/30">
        {renderNavbar()}

        <section className="relative overflow-hidden pt-20 pb-16 px-6 flex flex-col items-center text-center cursor-default">
          <div className={`mb-6 flex justify-center transition-all duration-1000 ease-out ${mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}>
             <AnimatedNodeLogo size="lg" />
          </div>

          <div className={`transition-all duration-1000 delay-150 ease-out ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <p className="text-[11px] md:text-sm font-mono text-zinc-400 mb-8 border border-zinc-800/80 bg-zinc-900/40 px-5 py-2 rounded-full inline-block shadow-sm">
              <strong className="text-zinc-200 tracking-wide">अन्वय</strong> (anvaya): separate knowledge, collective intelligence
            </p>
          </div>

          <div className={`transition-all duration-1000 delay-250 ease-out ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <h1 className="text-6xl md:text-8xl lg:text-[130px] font-black tracking-tighter text-zinc-100 mb-4 drop-shadow-sm leading-none">
              ANVAYA
            </h1>
          </div>

          <div className={`transition-all duration-1000 delay-400 ease-out ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <h2 className="text-2xl md:text-4xl lg:text-5xl font-extrabold tracking-tight max-w-4xl text-zinc-200 mb-6 leading-tight">
              Train shared AI models.<br/>
              <span className="text-cyan-500">Keep your data local.</span>
            </h2>
            <p className="max-w-2xl mx-auto text-sm md:text-base text-zinc-400 leading-relaxed font-medium">
              ANVAYA is an institutional federated learning framework designed for banking and healthcare consortia. Train high-accuracy risk models without moving raw datasets outside sovereign network firewalls.
            </p>
          </div>

          <div className={`mt-10 flex flex-wrap gap-4 justify-center transition-all duration-1000 delay-600 ease-out ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <button onClick={() => { setView('partner'); setPartnerSubmitted(false); }} className="rounded-lg border border-zinc-700 bg-[#0f0f11] px-8 py-3.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white hover:-translate-y-0.5 hover:shadow-lg transition-all duration-300">
              Partner With Us
            </button>
            <button onClick={() => setView('login')} className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-8 py-3.5 text-sm font-semibold text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-500/60 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(6,182,212,0.15)] transition-all duration-300">
              Platform Login
            </button>
          </div>
        </section>

        <section className={`max-w-7xl mx-auto px-6 py-16 w-full transition-all duration-1000 delay-700 ease-out ${mounted ? 'opacity-100' : 'opacity-0'}`}>
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-8 font-mono">Illustrative application domains. They do not describe current deployments.</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-6 rounded-2xl transition-all duration-500 ease-out hover:-translate-y-2 hover:border-zinc-700 hover:shadow-2xl hover:shadow-cyan-500/5 overflow-hidden cursor-default">
              <div className="relative h-36 w-full mb-5 bg-zinc-900 overflow-hidden rounded-lg">
                <Image src="/images/banking-image.jpeg" alt="Finance" fill className="object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700 ease-out" />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] text-cyan-500 font-mono font-bold uppercase mb-2 tracking-wider">Potential Domain</p>
                <h3 className="text-lg font-bold text-zinc-100 mb-2 group-hover:text-cyan-50 transition-colors">Finance & Banking</h3>
                <p className="text-xs text-zinc-400 leading-relaxed group-hover:text-zinc-300 transition-colors">Financial institutions could explore collaborative fraud modelling without centralising their raw training records.</p>
              </div>
            </div>

            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-6 rounded-2xl transition-all duration-500 ease-out hover:-translate-y-2 hover:border-zinc-700 hover:shadow-2xl hover:shadow-cyan-500/5 overflow-hidden cursor-default">
              <div className="relative h-36 w-full mb-5 bg-zinc-900 overflow-hidden rounded-lg">
                <Image src="/images/healthcare-research.jpeg" alt="Healthcare" fill className="object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700 ease-out" />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] text-cyan-500 font-mono font-bold uppercase mb-2 tracking-wider">Potential Domain</p>
                <h3 className="text-lg font-bold text-zinc-100 mb-2 group-hover:text-cyan-50 transition-colors">Healthcare & Research</h3>
                <p className="text-xs text-zinc-400 leading-relaxed group-hover:text-zinc-300 transition-colors">Research organisations could collaborate on models while retaining control of sensitive local datasets.</p>
              </div>
            </div>

            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-6 rounded-2xl transition-all duration-500 ease-out hover:-translate-y-2 hover:border-zinc-700 hover:shadow-2xl hover:shadow-cyan-500/5 overflow-hidden cursor-default">
              <div className="relative h-36 w-full mb-5 bg-zinc-900 overflow-hidden rounded-lg">
                <Image src="/images/education.jpeg" alt="Education" fill className="object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700 ease-out" />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] text-cyan-500 font-mono font-bold uppercase mb-2 tracking-wider">Potential Domain</p>
                <h3 className="text-lg font-bold text-zinc-100 mb-2 group-hover:text-cyan-50 transition-colors">Research & Education</h3>
                <p className="text-xs text-zinc-400 leading-relaxed group-hover:text-zinc-300 transition-colors">Universities could explore shared models through reproducible, auditable experiments.</p>
              </div>
            </div>

            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-6 rounded-2xl transition-all duration-500 ease-out hover:-translate-y-2 hover:border-zinc-700 hover:shadow-2xl hover:shadow-cyan-500/5 overflow-hidden cursor-default">
              <div className="relative h-36 w-full mb-5 bg-zinc-900 overflow-hidden rounded-lg">
                <Image src="/images/industry.jpeg" alt="Industry" fill className="object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700 ease-out" />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] text-cyan-500 font-mono font-bold uppercase mb-2 tracking-wider">Potential Domain</p>
                <h3 className="text-lg font-bold text-zinc-100 mb-2 group-hover:text-cyan-50 transition-colors">Industry Infrastructure</h3>
                <p className="text-xs text-zinc-400 leading-relaxed group-hover:text-zinc-300 transition-colors">Industrial operators could evaluate learning across distributed sites without pooling raw operational datasets.</p>
              </div>
            </div>
          </div>
        </section>

        <section className={`max-w-7xl mx-auto px-6 py-12 w-full transition-all duration-1000 delay-1000 ease-out ${mounted ? 'opacity-100' : 'opacity-0'}`}>
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-8 font-mono">Core Capabilities</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-8 rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 overflow-hidden shadow-sm hover:shadow-lg">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <h4 className="text-xs font-mono font-bold text-cyan-500 uppercase tracking-wider mb-4 flex items-center gap-2 group-hover:translate-x-1 transition-transform duration-300">
                <Database className="h-4 w-4" /> Storage and Ingestion
              </h4>
              <h3 className="text-xl font-bold text-zinc-100 mb-3">Zero-Disk Hybrid Architecture</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-8 font-medium">
                ANVAYA separates server storage from edge computation. The main server hosts its datasets in a central MongoDB database, so no static CSV files sit on the server disk. Edge devices, such as bank and hospital nodes on separate laptops, can still upload local .csv files through the browser. These uploads travel over API requests and are processed only in volatile RAM using Python's io.StringIO. The memory buffer is wiped right after gradient extraction, which leaves a zero-disk footprint.
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-mono text-zinc-500">
                <span className="border border-zinc-700 px-3 py-1 rounded-md">MongoDB</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">io.StringIO</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">Volatile RAM</span>
              </div>
            </div>

            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-8 rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 overflow-hidden shadow-sm hover:shadow-lg">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <h4 className="text-xs font-mono font-bold text-rose-500 uppercase tracking-wider mb-4 flex items-center gap-2 group-hover:translate-x-1 transition-transform duration-300">
                <ShieldAlert className="h-4 w-4" /> Threat Radar
              </h4>
              <h3 className="text-xl font-bold text-zinc-100 mb-3">Adversarial Robustness & Node Isolation</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-8 font-medium">
                The Healthcare Security Lab lets operators test a federated network under attack. You can inject rogue nodes and adjust the data skew (α) and poisoning ratio. When an adversarial node tries to corrupt the global model weights, the inspection layer (via Coordinate Median aggregation) isolates its signature, raises a crimson warning and neutralizes the attack before convergence.
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-mono text-zinc-500">
                <span className="border border-zinc-700 px-3 py-1 rounded-md">FedAvg</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">Coordinate Median</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">Data Skew α</span>
              </div>
            </div>

            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-8 rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 overflow-hidden shadow-sm hover:shadow-lg">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <h4 className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wider mb-4 flex items-center gap-2 group-hover:translate-x-1 transition-transform duration-300">
                <FileText className="h-4 w-4" /> Compliance Ledger
              </h4>
              <h3 className="text-xl font-bold text-zinc-100 mb-3">Automated Privacy Budget (ε, δ) Auditing</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-8 font-medium">
                Frameworks such as the DPDP Act, HIPAA and GDPR call for verifiable evidence of data protection. ANVAYA includes an automated compliance ledger driven by a backend Matplotlib audit engine. During training it tracks cumulative privacy loss (Rényi differential privacy, ε) against a regulatory threshold, producing a visual ledger to support institutional compliance review.
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-mono text-zinc-500">
                <span className="border border-zinc-700 px-3 py-1 rounded-md">ε ≤ 5.0</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">δ = 1e-5</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">DPDP • HIPAA</span>
              </div>
            </div>

            <div className="group relative border border-zinc-800 bg-[#0f0f11] p-8 rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-zinc-700 overflow-hidden shadow-sm hover:shadow-lg">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-teal-400/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <h4 className="text-xs font-mono font-bold text-teal-400 uppercase tracking-wider mb-4 flex items-center gap-2 group-hover:translate-x-1 transition-transform duration-300">
                <Activity className="h-4 w-4" /> Command Center
              </h4>
              <h3 className="text-xl font-bold text-zinc-100 mb-3">Real-Time Operational Telemetry</h3>
              <p className="text-sm text-zinc-400 leading-relaxed mb-8 font-medium">
                The interface follows a strict, cybersecurity-style design: deep obsidian backgrounds, matte graphite cards, electric cyan data streams and maroon alerts. Built on the Next.js App Router with Recharts, the dashboard shows global model accuracy, F1 score, precision and recall, plus live node connectivity, and keeps them current without page reloads.
              </p>
              <div className="flex flex-wrap gap-2 text-xs font-mono text-zinc-500">
                <span className="border border-zinc-700 px-3 py-1 rounded-md">Obsidian Interface</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">React Recharts</span>
                <span className="border border-zinc-700 px-3 py-1 rounded-md">Live Telemetry</span>
              </div>
            </div>

          </div>
        </section>

        <footer className="mt-auto border-t border-zinc-900 py-8 px-6 text-center text-xs text-zinc-600 font-mono">
          ANVAYA Core v4.1.0 • Cryptographic Federated Learning Framework
        </footer>
      </div>
    );
  }

  // LOGIN VIEW
  if (view === 'login') {
    return (
      <div className="flex flex-col min-h-screen bg-[#0a0a0a] font-sans text-zinc-100">
        {renderNavbar()}
        <div className="flex-1 flex items-center justify-center p-6 relative">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0f0f11] p-8 shadow-2xl relative z-10">
            <div className="flex justify-center mb-6">
              <AnimatedNodeLogo size="lg" />
            </div>
            <h1 className="text-2xl font-bold text-center text-zinc-100 tracking-tight">Secure Node Access</h1>
            <p className="text-sm text-zinc-500 text-center mt-2 mb-8 font-medium">Authenticate as Global Controller or Institutional Edge Gateway</p>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Entity Identifier</label>
                <div className="relative">
                  <Server className="h-4 w-4 text-zinc-600 absolute left-4 top-3.5" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-lg bg-[#0a0a0a] border border-zinc-800 pl-11 pr-4 py-3 text-sm text-zinc-100 focus:border-cyan-500 focus:outline-none font-mono transition-colors"
                    placeholder="admin, hdfc, sbi, icici, axis"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 block mb-1.5">Node Token / Secret</label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-zinc-600 absolute left-4 top-3.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg bg-[#0a0a0a] border border-zinc-800 pl-11 pr-4 py-3 text-sm text-zinc-100 focus:border-cyan-500 focus:outline-none font-mono transition-colors"
                    placeholder="••••••••••••"
                    required
                  />
                </div>
              </div>

              {loginError && <p className="text-xs text-rose-500 text-center font-mono mt-2">{loginError}</p>}

              <button type="submit" className="w-full rounded-lg bg-zinc-100 py-3.5 text-xs font-bold tracking-wider text-zinc-900 hover:bg-zinc-300 transition-colors mt-6 shadow-md">
                AUTHORIZE FEDERATION SESSION
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // DASHBOARD VIEW
  if (view === 'dashboard' && session) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans">
        <header className="flex items-center justify-between border-b border-zinc-900 bg-[#0a0a0a]/90 backdrop-blur-md px-8 py-4 sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <AnimatedNodeLogo size="sm" />
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-zinc-100 font-mono tracking-wider">ANVAYA</span>
              <span className="text-zinc-600">/</span>
              <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">
                {session.name} ({session.code})
              </span>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-rose-400 transition">
            <LogOut className="h-4 w-4" /> Disconnect Node
          </button>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-8">
          {session.role === 'operator' && (
            <>
             {/* Domain Switcher */}
              <div className="flex gap-4 mb-8 border-b border-zinc-900 pb-4">
                <button
                  onClick={() => { setAdminTab('banking'); setAuditReport(null); }}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-mono text-xs font-semibold transition ${
                    adminTab === 'banking'
                      ? 'bg-[#0f0f11] border border-zinc-700 text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Building2 className="h-4 w-4" /> Live Banking Federation
                </button>
                <button
                  onClick={() => { setAdminTab('healthcare'); setAuditReport(null); }}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-mono text-xs font-semibold transition ${
                    adminTab === 'healthcare'
                      ? 'bg-[#0f0f11] border border-zinc-700 text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <ShieldAlert className="h-4 w-4" /> Healthcare Security Lab
                </button>
                <button
                  onClick={() => { setAdminTab('partnerships'); setAuditReport(null); }}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-mono text-xs font-semibold transition ${
                    adminTab === 'partnerships'
                      ? 'bg-[#0f0f11] border border-zinc-700 text-cyan-400'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <Users className="h-4 w-4" /> Partner Inquiries ({partnerInquiries.length})
                </button>
              </div>

              {/* PARTNER INQUIRIES VIEW (Admin Only) */}
              {adminTab === 'partnerships' && (
                <div className="space-y-6">
                  <div className="bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl shadow-sm">
                    <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400 mb-6 flex items-center gap-2">
                      <Users className="h-4 w-4 text-cyan-400" /> Incoming Consortium Inquiries
                    </h2>
                    {partnerInquiries.length === 0 ? (
                      <div className="text-xs font-mono text-zinc-600 p-8 border border-dashed border-zinc-800 rounded-xl text-center">
                        No partner requests recorded yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs font-mono">
                          <thead>
                            <tr className="border-b border-zinc-800 text-zinc-500 uppercase">
                              <th className="py-3 px-4">Institution Name</th>
                              <th className="py-3 px-4">Email Address</th>
                              <th className="py-3 px-4">Contact Number</th>
                              <th className="py-3 px-4">Timestamp</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                            {partnerInquiries.map((item, idx) => (
                              <tr key={idx} className="hover:bg-zinc-900/50 transition">
                                <td className="py-3.5 px-4 font-bold text-cyan-400">{item.institution_name}</td>
                                <td className="py-3.5 px-4">{item.email}</td>
                                <td className="py-3.5 px-4">{item.phone}</td>
                                <td className="py-3.5 px-4 text-zinc-500">{new Date(item.timestamp).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* LIVE BANKING VIEW */}
              {adminTab === 'banking' && (
                <div className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl shadow-sm">
                      <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400 mb-6 flex items-center gap-2">
                        <Activity className="h-4 w-4 text-cyan-400" /> Active Network Metrics
                      </h2>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-[#0a0a0a] p-4 rounded-xl border border-zinc-800/80">
                          <p className="text-[11px] font-mono text-zinc-500">Global Accuracy</p>
                          <p className="mt-2 text-2xl font-bold font-mono text-cyan-400">
                            {bankStatus?.global_accuracy ? pct(bankStatus.global_accuracy) : 'Waiting'}
                          </p>
                        </div>
                        <div className="bg-[#0a0a0a] p-4 rounded-xl border border-zinc-800/80">
                          <p className="text-[11px] font-mono text-zinc-500">F1 Score</p>
                          <p className="mt-2 text-2xl font-bold font-mono text-zinc-200">
                            {bankStatus?.global_f1 ? bankStatus.global_f1.toFixed(3) : '-'}
                          </p>
                        </div>
                        <div className="bg-[#0a0a0a] p-4 rounded-xl border border-zinc-800/80">
                          <p className="text-[11px] font-mono text-zinc-500">Precision</p>
                          <p className="mt-2 text-2xl font-bold font-mono text-zinc-200">
                            {bankStatus?.global_precision ? bankStatus.global_precision.toFixed(3) : '-'}
                          </p>
                        </div>
                        <div className="bg-[#0a0a0a] p-4 rounded-xl border border-zinc-800/80">
                          <p className="text-[11px] font-mono text-zinc-500">Total Records Ingested</p>
                          <p className="mt-2 text-2xl font-bold font-mono text-cyan-400">
                            {bankStatus?.total_samples || '0'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl shadow-sm">
                      <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400 mb-6 flex items-center gap-2">
                        <Database className="h-4 w-4 text-cyan-400" /> Sovereign Node Registry
                      </h2>

                      {!bankStatus ? (
                        <div className="flex flex-col items-center justify-center p-8 border border-rose-500/30 bg-rose-500/5 rounded-xl text-rose-400">
                          <ShieldAlert className="h-8 w-8 mb-2" />
                          <p className="text-xs font-mono font-bold">ORCHESTRATOR OFFLINE</p>
                          <p className="text-[11px] text-zinc-500 mt-1">Verify backend execution at 0.0.0.0:8000</p>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div>
                            <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold tracking-wider">Synchronized Nodes</span>
                            <div className="space-y-2 mt-3">
                              {bankStatus.trained_banks?.map((bank: string) => (
                                <div key={bank} className="flex justify-between items-center bg-emerald-500/5 border border-emerald-500/20 p-3 rounded-lg text-xs font-mono text-emerald-400">
                                  <span className="font-semibold">{bank}</span>
                                  <CheckCircle2 className="h-4 w-4" />
                                </div>
                              ))}
                              {bankStatus.trained_banks?.length === 0 && (
                                <div className="text-xs font-mono text-zinc-600 p-4 border border-dashed border-zinc-800 rounded-lg text-center">
                                  Awaiting incoming edge tensor uploads...
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold tracking-wider">Pending Participants</span>
                            <div className="space-y-2 mt-3">
                              {bankStatus.pending_banks?.map((bank: string) => (
                                <div key={bank} className="flex justify-between items-center bg-[#0a0a0a] border border-zinc-800/80 p-3 rounded-lg text-xs font-mono text-zinc-400">
                                  <span>{bank}</span>
                                  <span className="text-[10px] border border-zinc-800 px-2 py-0.5 rounded text-zinc-500">Awaiting Upload</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {renderPrivacyLedger()}
                </div>
              )}

              {/* HEALTHCARE LAB VIEW */}
              {adminTab === 'healthcare' && (
                <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
                  <aside className="rounded-2xl border border-zinc-800 bg-[#0f0f11] p-6 h-fit space-y-5 shadow-sm">
                    <h2 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider">Adversarial Lab Controls</h2>

                    <div>
                      <div className="flex justify-between text-xs font-mono text-zinc-400 mb-2">
                        <span>Data Skew (Dirichlet α)</span>
                        <span className="text-cyan-400 font-bold">{alpha.toFixed(1)}</span>
                      </div>
                      <input type="range" min={0.1} max={5} step={0.1} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full accent-cyan-500" />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-mono text-zinc-400 mb-2">
                        <span>Federation Rounds</span>
                        <span className="text-cyan-400 font-bold">{rounds}</span>
                      </div>
                      <input type="range" min={1} max={20} value={rounds} onChange={(e) => setRounds(Number(e.target.value))} className="w-full accent-cyan-500" />
                    </div>

                    <div>
                      <label className="text-xs font-mono text-zinc-400 block mb-2">Aggregation Algorithm</label>
                      <select value={aggregation} onChange={(e) => setAggregation(e.target.value)} className="w-full p-2.5 bg-[#0a0a0a] text-xs font-mono rounded-lg border border-zinc-800 text-zinc-300 focus:border-cyan-500 focus:outline-none">
                        <option value="fedavg">Federated Averaging (FedAvg)</option>
                        <option value="median">Coordinate Median (Byzantine Robust)</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#0a0a0a] border border-zinc-800">
                      <span className="text-xs font-mono text-zinc-400">Rogue Node Injection</span>
                      <input type="checkbox" checked={poisonEnabled} onChange={(e) => setPoisonEnabled(e.target.checked)} className="accent-rose-500 h-4 w-4" />
                    </div>

                    <div className="flex items-center justify-between p-3.5 rounded-lg bg-[#0a0a0a] border border-zinc-800">
                      <span className="text-xs font-mono text-zinc-400">Differential Privacy (DP)</span>
                      <input type="checkbox" checked={dpEnabled} onChange={(e) => setDpEnabled(e.target.checked)} className="accent-cyan-500 h-4 w-4" />
                    </div>

                    <button
                      onClick={runHealthcareSimulation}
                      disabled={training || !forensics}
                      className="w-full rounded-lg bg-zinc-200 py-3.5 text-xs font-bold font-mono tracking-wider text-zinc-900 hover:bg-zinc-300 transition-colors disabled:opacity-50 mt-4"
                    >
                      {training ? 'EXECUTING SIMULATION...' : 'START ADVERSARIAL LAB'}
                    </button>
                  </aside>

                  <div className="space-y-6">
                    {!forensics && !hospitalResult && (
                      <div className="bg-[#0f0f11] border border-rose-500/30 p-12 rounded-2xl flex flex-col items-center justify-center text-rose-400 shadow-sm">
                        <ShieldAlert className="h-10 w-10 mb-4" />
                        <p className="font-mono text-sm font-bold">CONNECTION TO ANVAYA CORE LOST</p>
                        <p className="text-xs font-mono text-zinc-500 mt-2">Ensure FastAPI backend is running on port 8000</p>
                      </div>
                    )}

                    {forensics && !hospitalResult && (
                      <div className="bg-[#0f0f11] border border-zinc-800 p-6 rounded-2xl shadow-sm">
                        <h3 className="text-xs font-mono font-bold tracking-wider mb-2 flex items-center gap-2 text-zinc-400">
                          <Database className="h-4 w-4 text-cyan-400" /> CLINICAL NODE FORENSICS (PRE-LOADED ZERO-DISK DATA)
                        </h3>
                        <p className="text-xs text-zinc-500 mb-6 font-mono">Sample volume and data skew loaded in volatile memory per clinical node.</p>
                        <div className="space-y-3">
                          {forensics.clients.map((c: any) => (
                            <div key={c.client_id} className="flex justify-between items-center p-4 bg-[#0a0a0a] rounded-xl border border-zinc-800/80 text-xs font-mono">
                              <span className="font-semibold text-zinc-300">{c.hospital_name}</span>
                              <div className="flex gap-5 items-center">
                                <span className="text-zinc-500">{c.total_samples} samples</span>
                                <span className={`px-3 py-1 rounded-md font-bold text-[10px] ${c.health_status === 'HEALTHY' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                                  {c.health_status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {hospitalResult && (
                      <>
                        <div className={`rounded-2xl border p-6 ${
                          hospitalResult.trust_evaluation.verdict === 'TRUST EVALUATION PASSED'
                            ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-400'
                            : hospitalResult.trust_evaluation.verdict === 'THREAT NEUTRALIZED'
                            ? 'border-amber-500/40 bg-amber-500/5 text-amber-400'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                        }`}>
                          <div className="flex items-center gap-2 font-mono font-bold text-sm">
                            <ShieldCheck className="h-5 w-5" />
                            {hospitalResult.trust_evaluation.verdict}
                          </div>
                          <p className="mt-2 text-xs opacity-90 font-mono leading-relaxed">{hospitalResult.trust_evaluation.reasons[0]}</p>
                          {hospitalResult.trust_evaluation.flagged_nodes?.length > 0 && (
                            <div className="mt-4 text-xs font-mono bg-[#0a0a0a] p-3 rounded-lg border border-current opacity-90">
                              [!] FORENSIC LOG: Adversarial Byzantine gradient isolated at Node {hospitalResult.trust_evaluation.flagged_nodes[0]}.
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="bg-[#0f0f11] p-5 rounded-2xl border border-zinc-800 shadow-sm">
                            <p className="text-[11px] font-mono text-zinc-500">Final Accuracy</p>
                            <p className="text-xl font-mono text-cyan-400 font-bold mt-2">{(hospitalResult.global_evaluation.accuracy * 100).toFixed(1)}%</p>
                          </div>
                          <div className="bg-[#0f0f11] p-5 rounded-2xl border border-zinc-800 shadow-sm">
                            <p className="text-[11px] font-mono text-zinc-500">F1 Score</p>
                            <p className="text-xl font-mono text-zinc-200 font-bold mt-2">{hospitalResult.global_evaluation.f1.toFixed(3)}</p>
                          </div>
                          <div className="bg-[#0f0f11] p-5 rounded-2xl border border-zinc-800 shadow-sm">
                            <p className="text-[11px] font-mono text-zinc-500">Precision</p>
                            <p className="text-xl font-mono text-zinc-200 font-bold mt-2">{hospitalResult.global_evaluation.precision.toFixed(3)}</p>
                          </div>
                          <div className="bg-[#0f0f11] p-5 rounded-2xl border border-zinc-800 shadow-sm">
                            <p className="text-[11px] font-mono text-zinc-500">Recall</p>
                            <p className="text-xl font-mono text-zinc-200 font-bold mt-2">{hospitalResult.global_evaluation.recall.toFixed(3)}</p>
                          </div>
                        </div>

                        <div className="bg-[#0f0f11] p-6 rounded-2xl border border-zinc-800 shadow-sm">
                          <h3 className="text-xs font-mono font-bold tracking-wider mb-5 flex items-center gap-2 text-zinc-400">
                            <Layers className="h-4 w-4 text-cyan-400" /> ACCURACY CONVERGENCE TRAJECTORY
                          </h3>
                          <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={hospitalResult.round_history}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                <XAxis dataKey="round" stroke="#71717a" fontSize={11} fontFamily="monospace" />
                                <YAxis domain={[0, 1]} stroke="#71717a" fontSize={11} fontFamily="monospace" />
                                <Tooltip contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' }} />
                                <Line type="monotone" dataKey="accuracy" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4, fill: '#09090b', strokeWidth: 2 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        {renderPrivacyLedger()}
                      </>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* INSTITUTION CLIENT NODE VIEW (Edge Laptop UI) */}
          {session.role === 'institution' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="p-8 bg-[#0f0f11] border border-zinc-800 rounded-2xl text-center shadow-sm">
                <div className="h-16 w-16 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center mx-auto mb-5 shadow-inner">
                  <Building2 className="h-7 w-7 text-zinc-300" />
                </div>
                <h2 className="text-2xl font-bold font-mono text-zinc-100">{session.name} Edge Gateway</h2>
                <p className="text-xs text-zinc-500 font-mono mt-2">Autonomous Sovereign Edge Node • Region: {session.region}</p>
              </div>

              {bankTrainSuccess ? (
                <div className="p-10 border border-emerald-500/30 bg-emerald-500/5 rounded-2xl text-center shadow-sm">
                  <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
                  <h2 className="text-xl font-bold font-mono text-emerald-400 mb-2">EDGE TRAINING COMPLETE</h2>
                  <p className="text-xs text-emerald-500/80 font-mono">Model weights aggregated &amp; transmitted. Local RAM buffer incinerated.</p>
                </div>
              ) : (
                <div className="bg-[#0f0f11] p-8 rounded-2xl border border-zinc-800 space-y-6 shadow-sm">
                  <h2 className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <Database className="h-4 w-4 text-cyan-400" /> Local Data Partition Ingestion
                  </h2>
                  <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-zinc-800/80 rounded-xl bg-[#0a0a0a] text-center">
                    <label className="cursor-pointer bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono font-semibold px-6 py-3 rounded-lg border border-zinc-700 transition-colors">
                      {fileName ? `Attached: ${fileName}` : '+ Select Local Bank Partition CSV'}
                      <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
                    </label>
                    <p className="text-[11px] text-zinc-500 font-mono mt-5">Raw data is read in-memory only and never written to orchestrator disk.</p>
                  </div>
                  <button
                    onClick={runBankTraining}
                    disabled={training || !localCsvString}
                    className="w-full rounded-lg bg-zinc-200 py-3.5 font-bold font-mono text-xs tracking-wider text-zinc-900 hover:bg-zinc-300 transition-colors disabled:opacity-50 mt-2 shadow-md"
                  >
                    {training ? 'COMPUTING LOCAL GRADIENTS...' : 'EXECUTE EDGE TRAINING'}
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    );
  }

  return null;
}