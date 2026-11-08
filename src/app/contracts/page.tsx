"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { FileText, ShieldCheck, LoaderCircle, AlertCircle, CheckCircle2 } from "lucide-react";

type Finding = {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  explanation: string;
  recommendation: string;
  evidence: string | null;
};

type ContractAnalysis = {
  analysisMode: string;
  extractionWarning: string;
  riskScore: number;
  riskLevel: "high" | "medium" | "low";
  terms: {
    clientName: string | null;
    currency: string | null;
    totalAmount: string | null;
    paymentTerms: string | null;
    deadline: string | null;
    revisionLimit: string | null;
    cancellationTerms: string | null;
    intellectualPropertyTerms: string | null;
    disputeTerms: string | null;
    governingLaw: string | null;
    deliverables: string[];
    milestones: Array<{ description: string; amount: string | null; due: string | null }>;
  };
  findings: Finding[];
  disclaimer: string;
};

export default function ContractsPage() {
  const [activeTab, setActiveTab] = useState<"analysis" | "simulator">("analysis");
  const [contractText, setContractText] = useState(
    `Software Development Agreement:\nFreelancer will build the Cross-Border Payment Engine for Client Nexus Labs Inc.\nTotal Fee: $3,200 USD payable upon completion of entire project.\nClient may request unlimited design revisions until completely satisfied.\nFreelancer will provide 12 months free maintenance.`
  );
  const [analysisResult, setAnalysisResult] = useState<ContractAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);
    try {
      const response = await fetch("/api/intelligence/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractText, projectType: "Digital freelance project" }),
      });
      const payload = (await response.json()) as ContractAnalysis & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Contract analysis could not be completed.");
      setAnalysisResult(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Contract analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const riskStyles = analysisResult?.riskLevel === "high"
    ? "bg-rose-50 text-rose-800 border-rose-200"
    : analysisResult?.riskLevel === "medium"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-emerald-50 text-emerald-800 border-emerald-200";

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950">Contracts &amp; Agreements</h1>
          <p className="mt-1 text-sm text-slate-600">Review contract terms, structure milestones, and compare payment scenarios.</p>
        </div>
        <span className="w-fit rounded-full border border-sky-100 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">Modules A &amp; D</span>
      </header>

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 text-sm">
        <button onClick={() => setActiveTab("analysis")} className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition ${activeTab === "analysis" ? "border-sky-700 text-sky-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
          <FileText className="h-4 w-4" /> Contract analysis
        </button>
        <button onClick={() => setActiveTab("simulator")} className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 font-semibold transition ${activeTab === "simulator" ? "border-sky-700 text-sky-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
          <ShieldCheck className="h-4 w-4" /> Payment structure simulator
        </button>
      </div>

      {activeTab === "analysis" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.5fr)]">
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Client proposal or contract</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">Paste the agreement to identify missing terms, unclear acceptance criteria and payment exposure.</p>
            </div>
            <form onSubmit={handleAnalyze} className="space-y-3">
              <textarea
                rows={13}
                value={contractText}
                onChange={(event) => setContractText(event.target.value)}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                placeholder="Paste contract text here…"
              />
              <button type="submit" disabled={isAnalyzing || contractText.trim().length < 80} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50">
                {isAnalyzing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                {isAnalyzing ? "Analyzing contract…" : "Analyze agreement"}
              </button>
              <p className="text-[11px] text-slate-400">At least 80 characters. Review the extracted details against the original contract.</p>
            </form>
            {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
          </section>

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            {!analysisResult ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700"><FileText className="h-5 w-5" /></div>
                <h2 className="text-base font-semibold text-slate-900">Your contract review will appear here</h2>
                <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">PayMind will extract available terms and show evidence-backed issues after you submit the agreement.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Contract risk review</p>
                    <h2 className="mt-1 text-lg font-bold capitalize text-slate-950">{analysisResult.riskLevel} risk · {analysisResult.riskScore}/100</h2>
                    <p className="mt-1 text-xs text-slate-500">{analysisResult.analysisMode}</p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${riskStyles}`}>{analysisResult.riskLevel} risk</span>
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">Extracted terms</h3>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {[
                      ["Client", analysisResult.terms.clientName || "Not identified"],
                      ["Amount", analysisResult.terms.totalAmount ? `${analysisResult.terms.currency || "Currency not identified"} ${analysisResult.terms.totalAmount}` : "Not identified"],
                      ["Deadline", analysisResult.terms.deadline || "Not identified"],
                      ["Payment terms", analysisResult.terms.paymentTerms || "Not identified"],
                      ["Revision limit", analysisResult.terms.revisionLimit || "Not identified"],
                      ["Governing law", analysisResult.terms.governingLaw || "Not identified"],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-medium text-slate-500">{label}</p>
                        <p className="mt-1 line-clamp-3 text-xs font-semibold leading-5 text-slate-800">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">Findings and suggested actions</h3>
                    <span className="text-xs text-slate-500">{analysisResult.findings.length} found</span>
                  </div>
                  {analysisResult.findings.length ? (
                    <div className="space-y-3">
                      {analysisResult.findings.map((finding) => (
                        <article key={finding.id} className="rounded-xl border border-slate-200 p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${finding.severity === "high" ? "bg-rose-50 text-rose-800" : finding.severity === "medium" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{finding.severity}</span>
                            <h4 className="text-sm font-semibold text-slate-900">{finding.title}</h4>
                          </div>
                          <p className="mt-2 text-xs leading-5 text-slate-600">{finding.explanation}</p>
                          {finding.evidence && <blockquote className="mt-2 rounded-lg bg-slate-50 p-2 text-xs italic text-slate-600">“{finding.evidence}”</blockquote>}
                          <p className="mt-2 text-xs leading-5 text-sky-800"><strong>Suggested action:</strong> {finding.recommendation}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" /> No issues were identified by the current checks. This is not a legal approval.</div>
                  )}
                </div>

                <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">{analysisResult.extractionWarning} {analysisResult.disclaimer}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "simulator" && (
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-semibold text-slate-900">What-if payment structure simulator</h2>
            <p className="mt-1 text-sm text-slate-500">Compare common payment schedules and understand the share of project value left unpaid at each stage.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
              <span className="text-[11px] font-bold uppercase tracking-wide text-rose-700">High exposure</span>
              <h3 className="mt-2 text-base font-semibold text-slate-900">100% at final delivery</h3>
              <p className="mt-2 text-sm text-slate-600">Maximum unpaid exposure</p>
              <p className="mt-1 text-2xl font-bold text-rose-800">$3,200 <span className="text-sm font-medium">(100%)</span></p>
              <p className="mt-3 text-xs leading-5 text-slate-500">All project work is completed before any payment is received.</p>
            </article>
            <article className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <span className="text-[11px] font-bold uppercase tracking-wide text-amber-800">Moderate exposure</span>
              <h3 className="mt-2 text-base font-semibold text-slate-900">50% deposit / 50% final</h3>
              <p className="mt-2 text-sm text-slate-600">Maximum unpaid exposure</p>
              <p className="mt-1 text-2xl font-bold text-amber-800">$1,600 <span className="text-sm font-medium">(50%)</span></p>
              <p className="mt-3 text-xs leading-5 text-slate-500">The deposit covers part of kickoff work, with the remaining balance due at final handover.</p>
            </article>
            <article className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">Lower exposure example</span>
              <h3 className="mt-2 text-base font-semibold text-slate-900">30% / 40% / 30% milestones</h3>
              <p className="mt-2 text-sm text-slate-600">Initial unpaid exposure</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">$960 <span className="text-sm font-medium">(30%)</span></p>
              <p className="mt-3 text-xs leading-5 text-slate-500">Payments are split across kickoff, a core delivery checkpoint and final handover.</p>
            </article>
          </div>
          <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-500">Illustrative comparison based on a $3,200 project. Actual unpaid exposure depends on work completed, invoice timing and verified payments. This comparison does not hold or escrow funds.</p>
        </section>
      )}
    </div>
  );
}
