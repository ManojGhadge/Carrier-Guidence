import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { analyzeResume } from "../api/index";
import ReactMarkdown from "react-markdown";
import toast from "react-hot-toast";
import { FileText, Upload, Loader2, CheckCircle, X, Eye } from "lucide-react";
import clsx from "clsx";

function SkillBadge({ skill }) {
  return <span className="badge-purple">{skill}</span>;
}

export default function ResumeAnalyzer() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("analysis");

  const onDrop = useCallback((accepted) => {
    if (accepted[0]) setFile(accepted[0]);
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
    const formData = new FormData();
    formData.append("resume", file);
    try {
      const res = await analyzeResume(formData);
      setResult(res.data.data);
      toast.success("Resume analyzed successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const TABS = ["analysis", "skills", "experience", "education"];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-6 h-6 text-primary-600" /> Resume Analyzer
        </h1>
        <p className="text-gray-500 mt-1">Upload your PDF resume for AI-powered analysis and skill extraction</p>
      </div>

      {/* Upload Zone */}
      <div className="card">
        <div
          {...getRootProps()}
          className={clsx(
            "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors",
            isDragActive ? "border-primary-400 bg-primary-50" : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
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
          <div className="mt-4 flex gap-3">
            <button onClick={handleAnalyze} disabled={loading} className="btn-primary flex-1">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing…</> : "Analyze Resume"}
            </button>
            {result?.fileName && (
              <a
                href={`/api/resume/preview/${result.fileName}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary flex items-center gap-2"
              >
                <Eye className="w-4 h-4" /> Preview PDF
              </a>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="card text-center py-12">
          <Loader2 className="w-10 h-10 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">spaCy + Groq AI is analyzing your resume…</p>
          <p className="text-sm text-gray-400 mt-1">Extracting skills, experience, and generating insights</p>
        </div>
      )}

      {result && (
        <div className="card">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-gray-100 mb-6 -mx-6 px-6">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={clsx(
                  "px-4 py-2.5 text-sm font-medium capitalize border-b-2 transition-colors",
                  activeTab === tab
                    ? "border-primary-500 text-primary-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                )}
              >
                {tab}
                {tab === "skills" && result.parsed?.skills?.length > 0 && (
                  <span className="ml-1.5 badge-purple">{result.parsed.skills.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === "analysis" && (
            <div className="prose prose-sm max-w-none text-gray-700">
              <ReactMarkdown>{result.analysis}</ReactMarkdown>
            </div>
          )}

          {activeTab === "skills" && (
            <div>
              {result.parsed?.summary && (
                <div className="bg-primary-50 rounded-lg p-4 mb-4">
                  <p className="text-sm font-medium text-primary-700 mb-1">Professional Summary</p>
                  <p className="text-sm text-gray-700">{result.parsed.summary}</p>
                </div>
              )}
              <p className="text-sm font-medium text-gray-700 mb-3">
                Detected Skills ({result.parsed?.skills?.length || 0})
              </p>
              <div className="flex flex-wrap gap-2">
                {(result.parsed?.skills || []).map((s) => <SkillBadge key={s} skill={s} />)}
              </div>
              {result.parsed?.certifications?.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Certifications</p>
                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                    {result.parsed.certifications.map((c, i) => <li key={i}>{c}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTab === "experience" && (
            <div className="space-y-4">
              {(result.parsed?.experience || []).length === 0 ? (
                <p className="text-gray-400 text-sm">No experience entries extracted</p>
              ) : (
                result.parsed.experience.map((exp, i) => (
                  <div key={i} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-gray-900">{exp.role}</p>
                        <p className="text-sm text-primary-600">{exp.company}</p>
                      </div>
                      <span className="text-xs text-gray-400 badge-gray">{exp.duration}</span>
                    </div>
                    {exp.description && <p className="text-sm text-gray-600 mt-2">{exp.description}</p>}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "education" && (
            <div className="space-y-4">
              {(result.parsed?.education || []).length === 0 ? (
                <p className="text-gray-400 text-sm">No education entries extracted</p>
              ) : (
                result.parsed.education.map((edu, i) => (
                  <div key={i} className="border border-gray-100 rounded-lg p-4">
                    <p className="font-semibold text-gray-900">{edu.degree}</p>
                    <p className="text-sm text-primary-600">{edu.institution}</p>
                    <div className="flex gap-3 mt-1">
                      {edu.year && <span className="text-xs text-gray-400">{edu.year}</span>}
                      {edu.score && <span className="text-xs text-gray-400">Score: {edu.score}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
