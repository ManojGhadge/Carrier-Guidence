import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCareerRecommendation } from "../api/index";
import ReactMarkdown from "react-markdown";
import toast from "react-hot-toast";
import { Briefcase, Sparkles, Loader2 } from "lucide-react";

export default function CareerRecommendation() {
  const [form, setForm] = useState({ interests: "", skills: "", academicBackground: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await getCareerRecommendation(form);
      setResult(res.data.data);
      toast.success("Career recommendation generated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to get recommendation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-primary-600" /> Career Recommendation
        </h1>
        <p className="text-gray-500 mt-1">Tell us about yourself and our AI will suggest the best career paths</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Your Interests</label>
            <textarea
              required rows={2} className="input resize-none"
              placeholder="e.g. machine learning, web development, data analysis, cybersecurity"
              value={form.interests}
              onChange={(e) => setForm({ ...form, interests: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Your Current Skills <span className="text-gray-400 font-normal">(comma-separated)</span></label>
            <textarea
              required rows={2} className="input resize-none"
              placeholder="e.g. Python, React, SQL, Docker, Machine Learning"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Academic Background</label>
            <input
              type="text" className="input"
              placeholder="e.g. B.Tech Computer Science, MBA, Self-taught"
              value={form.academicBackground}
              onChange={(e) => setForm({ ...form, academicBackground: e.target.value })}
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing with AI…</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Get AI Career Recommendation</>
            )}
          </button>
        </form>
      </div>

      {loading && (
        <div className="card text-center py-12">
          <Loader2 className="w-10 h-10 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Groq AI is analyzing your profile…</p>
          <p className="text-sm text-gray-400 mt-1">This usually takes 5–10 seconds</p>
        </div>
      )}

      {result && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary-500" /> AI Recommendation
            </h2>
            <span className="badge-green">{result.matchPercentage?.toFixed(1)}% match</span>
          </div>
          <div className="prose prose-sm max-w-none text-gray-700">
            <ReactMarkdown>{result.description}</ReactMarkdown>
          </div>
          <div className="mt-6 pt-4 border-t border-gray-100 flex gap-3">
            <button onClick={() => navigate("/dashboard")} className="btn-primary">
              View Dashboard
            </button>
            <button onClick={() => navigate("/skill-gap")} className="btn-secondary">
              Check Skill Gap
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
