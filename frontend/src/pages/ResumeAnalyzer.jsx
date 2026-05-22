import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { analyzeResume, updateProfile } from "../api/index";
import { useAuthStore } from "../store/authStore";
import toast from "react-hot-toast";
import {
  FileText, Upload, Loader2, CheckCircle, X, Sparkles,
  Brain, GraduationCap, Target, Plus, ArrowRight, Save,
  Edit3, RefreshCw, Lightbulb,
} from "lucide-react";
import clsx from "clsx";

// Editable skill tag list
function SkillEditor({ skills, onChange }) {
  const [input, setInput] = useState("");

  const add = () => {
    const s = input.trim();
    if (s && !skills.includes(s)) {
      onChange([...skills, s]);
    }
    setInput("");
  };

  const remove = (skill) => onChange(skills.filter((s) => s !== skill));

  return (
    <div className="space-y-3">
      {/* Input row */}
      <div className="flex gap-2">
        <input
          type="text"
          className="input flex-1 text-sm"
          placeholder="Add a missing skill…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
        />
        <button onClick={add} className="btn-secondary px-3" type="button">
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {/* Tags */}
      <div className="flex flex-wrap gap-2 min-h-[2rem]">
        {skills.length === 0 && (
          <p className="text-sm text-gray-400 italic">No skills extracted — add them manually above</p>
        )}
        {skills.map((s) => (
          <span
            key={s}
            className="inline-flex items-center gap-1.5 bg-primary-100 text-primary-700 text-sm font-medium px-3 py-1 rounded-full"
          >
            {s}
            <button
              type="button"
              onClick={() => remove(s)}
              className="hover:text-red-500 transition-colors"
              title={`Remove ${s}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <p className="text-xs text-gray-400">
        <Edit3 className="w-3 h-3 inline mr-1" />
        Click × to remove incorrect skills · Type to add missing ones · Press Enter or +
      </p>
    </div>
  );
}

export default function ResumeAnalyzer() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [editedSkills, setEditedSkills] = useState([]);
  const [skillsSaved, setSkillsSaved] = useState(false);
  const { updateUser, user } = useAuthStore();
  const navigate = useNavigate();

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) { setFile(accepted[0]); setResult(null); setSkillsSaved(false); }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    setSkillsSaved(false);
    const formData = new FormData();
    formData.append("resume", file);
    try {
      const res = await analyzeResume(formData);
      const data = res.data.data;
      setResult(data);
      // Pre-populate editable skills from parsed result
      setEditedSkills(data.parsed_data?.skills || []);
      // Sync into auth store immediately
      if (data.updated_profile) {
        updateUser({
          ...user,
          profile: {
            ...user?.profile,
            skills: data.updated_profile.skills,
            education: data.updated_profile.education || user?.profile?.education,
          },
        });
      }
      toast.success("Resume parsed successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  // Save edited skills back to profile
  const saveMutation = useMutation({
    mutationFn: () => updateProfile({ skills: editedSkills }),
    onSuccess: (res) => {
      updateUser(res.data.data);
      setSkillsSaved(true);
      toast.success("Skills saved to your profile!");
    },
    onError: () => toast.error("Failed to save skills"),
  });

  const parsed = result?.parsed_data;
  const updated = result?.updated_profile;
  const skillsChanged =
    JSON.stringify(editedSkills.slice().sort()) !==
    JSON.stringify((parsed?.skills || []).slice().sort());

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-6 h-6 text-primary-600" /> AI Resume Parser
        </h1>
        <p className="text-gray-500 mt-1">
          Upload your PDF — AI extracts skills, experience, and goals. Review and correct before saving.
        </p>
      </div>

      {/* Upload Zone */}
      <div className="card">
        <div
          {...getRootProps()}
          className={clsx(
            "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors",
            isDragActive
              ? "border-primary-400 bg-primary-50"
              : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
          )}
        >
          <input {...getInputProps()} />
          <Upload className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          {file ? (
            <div className="flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="font-medium text-gray-700">{file.name}</span>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
                className="text-gray-400 hover:text-red-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <p className="text-gray-600 font-medium">Drop your PDF resume here</p>
              <p className="text-sm text-gray-400 mt-1">or click to browse — max 10 MB</p>
            </>
          )}
        </div>

        {file && (
          <div className="flex gap-3 mt-4">
            <button onClick={handleAnalyze} disabled={loading} className="btn-primary flex-1">
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Parsing…</>
                : result
                ? <><RefreshCw className="w-4 h-4" /> Re-parse</>
                : <><Brain className="w-4 h-4" /> Parse Resume</>}
            </button>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="card text-center py-12">
          <Loader2 className="w-10 h-10 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">pdfplumber → spaCy → Groq LLM pipeline running…</p>
          <p className="text-sm text-gray-400 mt-1">Extracting and normalizing skills against taxonomy</p>
        </div>
      )}

      {/* Results */}
      {parsed && !loading && (
        <div className="space-y-5">

          {/* Status banner */}
          <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-5 py-4">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-green-800">Resume parsed — review your skills below</p>
              <p className="text-xs text-green-600 mt-0.5">
                {updated?.skills?.length || 0} skills extracted · {updated?.experience_years || 0} yrs experience detected
              </p>
            </div>
            <button
              onClick={() => navigate("/career")}
              className="btn-primary text-xs px-3 py-1.5 whitespace-nowrap"
            >
              Get Recommendations <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* ── EDITABLE SKILLS SECTION ── */}
          <div className="card border-2 border-primary-100">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary-500" />
                  Extracted Skills
                  <span className="badge-purple">{editedSkills.length}</span>
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  AI may miss or misidentify skills — correct them here before saving
                </p>
              </div>
              {skillsSaved && (
                <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                  <CheckCircle className="w-3.5 h-3.5" /> Saved to profile
                </span>
              )}
            </div>

            <SkillEditor skills={editedSkills} onChange={(s) => { setEditedSkills(s); setSkillsSaved(false); }} />

            {/* Save button — shown when skills differ from original or not yet saved */}
            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3">
              <button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || skillsSaved}
                className={clsx(
                  "btn-primary flex-1",
                  skillsSaved && "opacity-60 cursor-not-allowed"
                )}
              >
                {saveMutation.isPending
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                  : skillsSaved
                  ? <><CheckCircle className="w-4 h-4" /> Saved to Profile</>
                  : <><Save className="w-4 h-4" /> Save Skills to Profile</>}
              </button>
              {skillsChanged && !skillsSaved && (
                <button
                  onClick={() => setEditedSkills(parsed.skills || [])}
                  className="btn-secondary text-xs px-3"
                  title="Reset to AI-extracted skills"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Info row */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="card text-center">
              <p className="text-3xl font-bold text-primary-600">{parsed.experience_years ?? 0}</p>
              <p className="text-sm text-gray-500 mt-1">Years Experience</p>
            </div>
            <div className="card col-span-2">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-5 h-5 text-primary-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Education</p>
                  <p className="text-sm text-gray-800">{parsed.education || "Not detected"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Goals */}
          {parsed.goals && (
            <div className="card">
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Career Goal (inferred by AI)</p>
                  <p className="text-sm text-gray-800">{parsed.goals}</p>
                </div>
              </div>
            </div>
          )}

          {/* Inferred Interests */}
          {parsed.inferred_interests?.length > 0 && (
            <div className="card">
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Inferred Interests</p>
                  <div className="flex flex-wrap gap-2">
                    {parsed.inferred_interests.map((i) => (
                      <span key={i} className="badge bg-blue-50 text-blue-700 text-sm px-3 py-1">{i}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CTA */}
          <div className="flex gap-3">
            <button onClick={() => navigate("/career")} className="btn-primary flex-1">
              <Sparkles className="w-4 h-4" /> Get Career Recommendations
            </button>
            <button onClick={() => navigate("/skill-gap")} className="btn-secondary flex-1">
              <Target className="w-4 h-4" /> Check Skill Gap
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
