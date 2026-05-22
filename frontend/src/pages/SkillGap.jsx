import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getSkillGap, analyzeSkillGap, getMarketTrends } from "../api/index";
import { Target, CheckCircle, XCircle, Loader2, ExternalLink, BookOpen } from "lucide-react";
import toast from "react-hot-toast";

function MatchMeter({ pct }) {
  const color =
    pct >= 70 ? "bg-green-500" : pct >= 40 ? "bg-yellow-500" : "bg-red-500";
  const label =
    pct >= 70 ? "Strong Match" : pct >= 40 ? "Partial Match" : "Needs Work";
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-gray-500">Match Score</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
          pct >= 70 ? "bg-green-100 text-green-700" :
          pct >= 40 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"
        }`}>{label}</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-5 overflow-hidden relative">
        <div
          className={`h-5 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
          {pct}%
        </span>
      </div>
    </div>
  );
}

export default function SkillGap() {
  const [selectedCareer, setSelectedCareer] = useState("");
  const [report, setReport] = useState(null);

  // Load default gap on mount
  const { isLoading: defaultLoading } = useQuery({
    queryKey: ["skillGapDefault"],
    queryFn: () => getSkillGap().then((r) => r.data.data),
    onSuccess: (d) => { if (!report && d?.report) setReport(d.report); },
  });

  // Pull career list from market trends (40 careers with slugs)
  const { data: trendsData } = useQuery({
    queryKey: ["marketTrends"],
    queryFn: () => getMarketTrends().then((r) => r.data.data.trends),
  });
  const careers = (trendsData || []).map((t) => t.jobTitle).sort();

  const mutation = useMutation({
    mutationFn: (career) =>
      analyzeSkillGap({ targetCareer: career }).then((r) => r.data.data.report),
    onSuccess: (data) => { setReport(data); toast.success("Skill gap analyzed!"); },
    onError: () => toast.error("Analysis failed"),
  });

  const activeReport = report;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Target className="w-6 h-6 text-primary-600" /> Skill Gap Analyzer
        </h1>
        <p className="text-gray-500 mt-1">
          Cross-reference your skills against any career's requirements — see your match score and missing competencies
        </p>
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
          {mutation.isPending
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : "Analyze"}
        </button>
      </div>

      {/* Loading */}
      {(defaultLoading && !activeReport) && (
        <div className="card text-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-3" />
          <p className="text-gray-500">Loading your skill gap…</p>
        </div>
      )}

      {/* Report */}
      {activeReport && (
        <div className="space-y-5">

          {/* Match Meter */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">Target Career</p>
                <p className="text-xl font-bold text-gray-900">{activeReport.targetCareer}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400">
                  {activeReport.matchedSkills?.length} / {activeReport.requiredSkills?.length} skills
                </p>
              </div>
            </div>
            <MatchMeter pct={activeReport.matchPercentage} />
          </div>

          {/* Skills Grid */}
          <div className="grid md:grid-cols-2 gap-5">
            {/* Have */}
            <div className="card">
              <h3 className="font-semibold text-green-700 flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4" />
                You Have ({activeReport.matchedSkills?.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeReport.matchedSkills?.map((s) => (
                  <span key={s} className="badge bg-green-50 text-green-700 text-xs px-2.5 py-1">{s}</span>
                ))}
                {activeReport.matchedSkills?.length === 0 && (
                  <p className="text-sm text-gray-400">No matching skills yet</p>
                )}
              </div>
            </div>

            {/* Missing */}
            <div className="card">
              <h3 className="font-semibold text-red-600 flex items-center gap-2 mb-3">
                <XCircle className="w-4 h-4" />
                Skills to Learn ({activeReport.missingSkills?.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeReport.missingSkills?.map((s) => (
                  <span key={s} className="badge bg-red-50 text-red-600 text-xs px-2.5 py-1">{s}</span>
                ))}
                {activeReport.missingSkills?.length === 0 && (
                  <p className="text-sm text-gray-400">You have all required skills! 🎉</p>
                )}
              </div>
            </div>
          </div>

          {/* Learning resources from career recommendations */}
          {activeReport.missingSkills?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <BookOpen className="w-4 h-4 text-primary-500" />
                Upskilling Resources
              </h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {activeReport.missingSkills.slice(0, 8).map((skill) => (
                  <a
                    key={skill}
                    href={`https://www.google.com/search?q=learn+${encodeURIComponent(skill)}+free+course`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 bg-primary-50 hover:bg-primary-100 rounded-lg px-3 py-2 transition-colors group"
                  >
                    <span className="text-xs font-medium text-primary-700 flex-1 truncate">{skill}</span>
                    <ExternalLink className="w-3 h-3 text-primary-400 group-hover:text-primary-600 flex-shrink-0" />
                  </a>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-3">
                💡 Get exact course links by running Career Recommendations — they pull from the skill taxonomy database.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
