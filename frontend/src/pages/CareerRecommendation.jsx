import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCareerRecommendation, listRecommendations, submitCareerFeedback } from "../api/index";
import { useAuthStore } from "../store/authStore";
import toast from "react-hot-toast";
import {
  Briefcase, Sparkles, Loader2, TrendingUp, Target, BookOpen,
  Star, ChevronDown, ChevronUp, ExternalLink, IndianRupee,
  BarChart2, Zap, RefreshCw,
} from "lucide-react";
import clsx from "clsx";

// Score bar component
function ScoreBar({ label, value, color = "bg-primary-500" }) {
  const pct = Math.round((value || 0) * 100);
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>{label}</span>
        <span className="font-semibold text-gray-700">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// Star rating for feedback
function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={clsx(
            "transition-colors",
            n <= value ? "text-yellow-400" : "text-gray-300 hover:text-yellow-300"
          )}
        >
          <Star className="w-5 h-5 fill-current" />
        </button>
      ))}
    </div>
  );
}

// Single career card
function CareerCard({ rec, rank }) {
  const [expanded, setExpanded] = useState(rank === 0);
  const [rating, setRating] = useState(0);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const queryClient = useQueryClient();

  const feedbackMutation = useMutation({
    mutationFn: () => submitCareerFeedback({ career_slug: rec.career_slug, rating }),
    onSuccess: () => {
      setFeedbackSent(true);
      toast.success("Feedback saved — recommendations will improve!");
      queryClient.invalidateQueries(["recommendations"]);
    },
    onError: () => toast.error("Failed to save feedback"),
  });

  const matchPct = Math.round(rec.match_percentage || 0);
  const matchColor =
    matchPct >= 70 ? "text-green-600" : matchPct >= 40 ? "text-yellow-600" : "text-red-500";

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center gap-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0 font-bold text-primary-700">
          #{rank + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900">{rec.job_title}</p>
          <p className="text-xs text-gray-400">{rec.industry} · {rec.career_slug}</p>
        </div>
        <div className="text-right flex-shrink-0 mr-2">
          <p className={`text-2xl font-extrabold ${matchColor}`}>{matchPct}%</p>
          <p className="text-xs text-gray-400">match</p>
        </div>
        {expanded
          ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
      </div>

      {expanded && (
        <div className="mt-5 space-y-5 border-t border-gray-100 pt-5">

          {/* Score breakdown */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Score Breakdown</p>
              <ScoreBar label="Final Score" value={rec.final_score} color="bg-primary-500" />
              <ScoreBar label="Skill Match (TF-IDF)" value={rec.content_score} color="bg-blue-500" />
              <ScoreBar label="Peer Match (SVD)" value={rec.cf_score} color="bg-purple-500" />
            </div>

            {/* Market stats */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Market Data</p>
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-green-600" />
                <span className="text-sm text-gray-700">
                  Avg Salary: <strong>₹{rec.avg_salary} LPA</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-gray-700">
                  Demand: <strong>{rec.demand_score}/100</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-orange-500" />
                <span className="text-sm text-gray-700">
                  Growth: <strong>{rec.growth_rate}% YoY</strong>
                </span>
              </div>
            </div>

            {/* Required skills */}
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Required Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {(rec.required_skills || []).map((s) => (
                  <span key={s} className="badge-gray text-xs">{s}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Missing skills */}
          {rec.missing_skills?.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-4 h-4 text-red-500" />
                <p className="text-sm font-semibold text-gray-700">
                  Skills to Learn ({rec.missing_skills.length})
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {rec.missing_skills.map((s) => (
                  <span key={s} className="badge bg-red-50 text-red-600 text-xs px-2.5 py-1">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Learning resources */}
          {rec.learning_resources?.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-primary-500" />
                <p className="text-sm font-semibold text-gray-700">Free Learning Resources</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {rec.learning_resources.slice(0, 6).map(({ skill, url }) => (
                  <a
                    key={skill}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 bg-primary-50 hover:bg-primary-100 rounded-lg px-3 py-2 transition-colors group"
                  >
                    <span className="text-xs font-medium text-primary-700 flex-1 truncate">{skill}</span>
                    <ExternalLink className="w-3 h-3 text-primary-400 group-hover:text-primary-600 flex-shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Feedback */}
          <div className="border-t border-gray-100 pt-4">
            {feedbackSent ? (
              <p className="text-sm text-green-600 flex items-center gap-2">
                <Zap className="w-4 h-4" /> Thanks! SVD model will retrain with your feedback.
              </p>
            ) : (
              <div className="flex items-center gap-4 flex-wrap">
                <p className="text-sm text-gray-500">Rate this recommendation:</p>
                <StarRating value={rating} onChange={setRating} />
                {rating > 0 && (
                  <button
                    onClick={() => feedbackMutation.mutate()}
                    disabled={feedbackMutation.isPending}
                    className="btn-secondary text-xs px-3 py-1.5"
                  >
                    {feedbackMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Submit"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CareerRecommendation() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [results, setResults] = useState(null);

  const { data: savedRecs } = useQuery({
    queryKey: ["recommendations"],
    queryFn: () => listRecommendations().then((r) => r.data.data),
  });

  const mutation = useMutation({
    mutationFn: () => getCareerRecommendation({}),
    onSuccess: (res) => {
      const data = res.data.data;
      setResults(data);
      queryClient.invalidateQueries(["recommendations"]);
      toast.success(`${data.length} career recommendations generated!`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to generate recommendations");
    },
  });

  const skills = user?.profile?.skills || [];
  const displayResults = results || (savedRecs?.length > 0 ? null : null);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-primary-600" /> Career Recommendations
        </h1>
        <p className="text-gray-500 mt-1">
          Hybrid ML pipeline: TF-IDF skill matching (60%) + SVD peer preferences (40%)
        </p>
      </div>

      {/* Profile snapshot */}
      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-sm font-medium text-gray-700">
              Profile Skills ({skills.length})
            </p>
            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {skills.slice(0, 10).map((s) => (
                  <span key={s} className="badge-purple text-xs">{s}</span>
                ))}
                {skills.length > 10 && (
                  <span className="badge-gray text-xs">+{skills.length - 10} more</span>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400 mt-1">
                No skills yet —{" "}
                <button onClick={() => navigate("/resume")} className="text-primary-600 hover:underline">
                  upload your resume
                </button>{" "}
                or{" "}
                <button onClick={() => navigate("/profile")} className="text-primary-600 hover:underline">
                  add skills manually
                </button>
              </p>
            )}
          </div>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="btn-primary"
          >
            {mutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing…</>
            ) : results ? (
              <><RefreshCw className="w-4 h-4" /> Regenerate</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Get Recommendations</>
            )}
          </button>
        </div>
      </div>

      {/* Loading */}
      {mutation.isPending && (
        <div className="card text-center py-12">
          <Loader2 className="w-10 h-10 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Running hybrid ML pipeline…</p>
          <div className="flex justify-center gap-6 mt-4 text-xs text-gray-400">
            <span>① TF-IDF cosine similarity</span>
            <span>② SVD collaborative filtering</span>
            <span>③ Score fusion 60/40</span>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700">
              Top {results.length} Career Matches
            </p>
            <p className="text-xs text-gray-400">Click a card to expand details</p>
          </div>
          {results.map((rec, i) => (
            <CareerCard key={rec.career_slug} rec={rec} rank={i} />
          ))}
        </div>
      )}

      {/* Saved recs (when no fresh results) */}
      {!results && savedRecs?.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Your last saved recommendations:</p>
          {savedRecs.map((rec) => (
            <div key={rec.id} className="card flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <Briefcase className="w-5 h-5 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900">{rec.careerTitle}</p>
                <p className="text-xs text-gray-400">{rec.aiModelUsed}</p>
              </div>
              <p className="text-xl font-bold text-green-600 flex-shrink-0">
                {rec.matchPercentage?.toFixed(1)}%
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
