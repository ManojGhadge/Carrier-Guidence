import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { listRecommendations, downloadReport } from "../api/index";
import {
  Briefcase, Target, Map, TrendingUp, FileText, Download,
  ArrowRight, Zap, Users, MessageCircle, BarChart2, IndianRupee,
} from "lucide-react";
import toast from "react-hot-toast";

const QUICK_LINKS = [
  { to: "/resume",        label: "Parse Resume",            icon: FileText,      color: "bg-blue-50 text-blue-600" },
  { to: "/career",        label: "Get Recommendations",     icon: Briefcase,     color: "bg-purple-50 text-purple-600" },
  { to: "/skill-gap",     label: "Skill Gap Analyzer",      icon: Target,        color: "bg-green-50 text-green-600" },
  { to: "/learning-path", label: "Learning Path",           icon: Map,           color: "bg-orange-50 text-orange-600" },
  { to: "/market-trends", label: "Market Trends",           icon: TrendingUp,    color: "bg-pink-50 text-pink-600" },
  { to: "/collaborative", label: "Peer Insights",           icon: Users,         color: "bg-indigo-50 text-indigo-600" },
  { to: "/chat",          label: "AI Career Mentor",        icon: MessageCircle, color: "bg-teal-50 text-teal-600" },
];

function ScoreBar({ value, color = "bg-primary-500" }) {
  const pct = Math.round((value || 0) * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-500 w-8 text-right">{pct}%</span>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ["recommendations"],
    queryFn: () => listRecommendations().then((r) => r.data.data),
  });

  const recs = data || [];
  const skills = user?.profile?.skills || [];
  const avgMatch = recs.length
    ? (recs.reduce((s, r) => s + (r.matchPercentage || 0), 0) / recs.length).toFixed(1)
    : null;

  const handleDownload = async () => {
    try {
      const res = await downloadReport();
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "talentforge_report.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to generate report");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">

      {/* Welcome */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.fullName?.split(" ")[0]} 👋
          </h1>
          <p className="text-gray-500 mt-1">Your AI-powered career guidance overview</p>
        </div>
        <button onClick={handleDownload} className="btn-secondary flex items-center gap-2">
          <Download className="w-4 h-4" /> Download PDF Report
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Recommendations",   value: recs.length,                                                    color: "text-primary-600" },
          { label: "Avg Match Score",   value: avgMatch ? `${avgMatch}%` : "—",                               color: "text-green-600" },
          { label: "Skills on Profile", value: skills.length,                                                  color: "text-blue-600" },
          { label: "Top Career",        value: recs[0]?.careerTitle?.split(" ").slice(0, 2).join(" ") || "—", color: "text-purple-600" },
        ].map(({ label, value, color }) => (
          <div key={label} className="card text-center">
            <p className={`text-3xl font-bold ${color}`}>{value}</p>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {QUICK_LINKS.map(({ to, label, icon: Icon, color }) => (
            <Link
              key={to} to={to}
              className="card hover:shadow-md transition-shadow flex items-center gap-3 group p-4"
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-gray-700 group-hover:text-primary-600 transition-colors leading-tight">
                {label}
              </span>
              <ArrowRight className="w-3 h-3 text-gray-300 group-hover:text-primary-400 ml-auto flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Recommendations */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Recommendations</h2>
          <Link to="/career" className="text-sm text-primary-600 hover:underline flex items-center gap-1">
            Regenerate <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card animate-pulse h-24 bg-gray-100" />
            ))}
          </div>
        ) : recs.length === 0 ? (
          <div className="card text-center py-12">
            <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-2">No recommendations yet</p>
            <p className="text-sm text-gray-400 mb-4">
              Upload your resume or add skills to get started
            </p>
            <div className="flex justify-center gap-3">
              <Link to="/resume" className="btn-secondary text-sm">Upload Resume</Link>
              <Link to="/career" className="btn-primary text-sm">Get Recommendations</Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {recs.slice(0, 5).map((rec) => (
              <div key={rec.id} className="card">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <Briefcase className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">{rec.careerTitle}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{rec.aiModelUsed}</p>
                    {/* Score bars if hybrid scores present */}
                    {rec.contentScore != null && (
                      <div className="mt-2 space-y-1">
                        <ScoreBar value={rec.contentScore} color="bg-blue-400" />
                        <ScoreBar value={rec.cfScore} color="bg-purple-400" />
                      </div>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-xl font-bold text-green-600">
                      {rec.matchPercentage?.toFixed(1)}%
                    </p>
                    <p className="text-xs text-gray-400">match</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Skills snapshot */}
      {skills.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-900">Your Skills ({skills.length})</h2>
            <Link to="/profile" className="text-xs text-primary-600 hover:underline">Edit</Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.slice(0, 20).map((s) => (
              <span key={s} className="badge-purple text-xs">{s}</span>
            ))}
            {skills.length > 20 && (
              <span className="badge-gray text-xs">+{skills.length - 20} more</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
