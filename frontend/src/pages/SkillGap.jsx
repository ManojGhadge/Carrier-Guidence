import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getSkillGap, analyzeSkillGap, listSkillGapCareers } from "../api/index";
import { Target, CheckCircle, XCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

function GaugeBar({ pct }) {
  const color = pct >= 70 ? "bg-green-500" : pct >= 40 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
      <div
        className={`h-4 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function SkillGap() {
  const [selectedCareer, setSelectedCareer] = useState("");
  const [report, setReport] = useState(null);

  const { data: defaultData, isLoading: defaultLoading } = useQuery({
    queryKey: ["skillGapDefault"],
    queryFn: () => getSkillGap().then((r) => r.data.data),
    onSuccess: (d) => { if (!report) setReport(d.report); },
  });

  const { data: careersData } = useQuery({
    queryKey: ["skillGapCareers"],
    queryFn: () => listSkillGapCareers().then((r) => r.data.data.careers),
  });

  const mutation = useMutation({
    mutationFn: (career) => analyzeSkillGap({ targetCareer: career }).then((r) => r.data.data.report),
    onSuccess: (data) => { setReport(data); toast.success("Skill gap analyzed!"); },
    onError: () => toast.error("Analysis failed"),
  });

  const activeReport = report || defaultData?.report;
  const careers = careersData || [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Target className="w-6 h-6 text-primary-600" /> Skill Gap Analysis
        </h1>
        <p className="text-gray-500 mt-1">See exactly which skills you need for your target career</p>
      </div>

      {/* Career Selector */}
      <div className="card flex gap-3">
        <select
          className="input flex-1"
          value={selectedCareer}
          onChange={(e) => setSelectedCareer(e.target.value)}
        >
          <option value="">Select a target career…</option>
          {careers.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button
          onClick={() => selectedCareer && mutation.mutate(selectedCareer)}
          disabled={!selectedCareer || mutation.isPending}
          className="btn-primary whitespace-nowrap"
        >
          {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Analyze"}
        </button>
      </div>

      {/* Report */}
      {(defaultLoading && !activeReport) ? (
        <div className="card text-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-3" />
          <p className="text-gray-500">Loading your skill gap…</p>
        </div>
      ) : activeReport ? (
        <div className="space-y-5">
          {/* Score Card */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm text-gray-500">Target Career</p>
                <p className="text-xl font-bold text-gray-900">{activeReport.targetCareer}</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold text-primary-600">{activeReport.matchPercentage}%</p>
                <p className="text-sm text-gray-400">match</p>
              </div>
            </div>
            <GaugeBar pct={activeReport.matchPercentage} />
            <p className="text-xs text-gray-400 mt-2">
              {activeReport.matchedSkills?.length} of {activeReport.requiredSkills?.length} required skills matched
            </p>
          </div>

          {/* Skills Grid */}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card">
              <h3 className="font-semibold text-green-700 flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4" /> You Have ({activeReport.matchedSkills?.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeReport.matchedSkills?.map((s) => (
                  <span key={s} className="badge bg-green-50 text-green-700">{s}</span>
                ))}
                {activeReport.matchedSkills?.length === 0 && (
                  <p className="text-sm text-gray-400">No matching skills yet</p>
                )}
              </div>
            </div>

            <div className="card">
              <h3 className="font-semibold text-red-600 flex items-center gap-2 mb-3">
                <XCircle className="w-4 h-4" /> Skills to Learn ({activeReport.missingSkills?.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeReport.missingSkills?.map((s) => (
                  <span key={s} className="badge bg-red-50 text-red-600">{s}</span>
                ))}
                {activeReport.missingSkills?.length === 0 && (
                  <p className="text-sm text-gray-400">You have all required skills! 🎉</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
