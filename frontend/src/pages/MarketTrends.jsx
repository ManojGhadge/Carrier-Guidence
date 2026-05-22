import { useQuery } from "@tanstack/react-query";
import { getMarketTrends, getTopSkills } from "../api/index";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line, Legend,
} from "recharts";
import { TrendingUp, Loader2, Flame } from "lucide-react";

const COLORS = ["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe"];

export default function MarketTrends() {
  const { data: trendsData, isLoading } = useQuery({
    queryKey: ["marketTrends"],
    queryFn: () => getMarketTrends().then((r) => r.data.data.trends),
  });
  const { data: skillsData } = useQuery({
    queryKey: ["topSkills"],
    queryFn: () => getTopSkills(12).then((r) => r.data.data.skills),
  });

  const trends = trendsData || [];
  const skills = skillsData || [];

  // Prepare chart data
  const demandData = trends.map((t) => ({
    name: t.jobTitle.replace(" Engineer", " Eng.").replace(" Developer", " Dev."),
    demand: t.demandScore,
    salary: t.averageSalaryLPA,
    growth: t.growthRate,
  }));

  const radarData = skills.slice(0, 8).map((s) => ({
    skill: s,
    demand: Math.floor(Math.random() * 40 + 60), // illustrative
  }));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary-600" /> Market Trends 2026
        </h1>
        <p className="text-gray-500 mt-1">Real-time job market demand, salaries, and growth rates</p>
      </div>

      {/* Trending badges */}
      <div className="flex flex-wrap gap-2">
        {trends.filter((t) => t.isTrending).map((t) => (
          <span key={t.jobTitle} className="flex items-center gap-1 badge bg-orange-50 text-orange-600 text-sm px-3 py-1">
            <Flame className="w-3 h-3" /> {t.jobTitle}
          </span>
        ))}
      </div>

      {/* Demand Score Bar Chart */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Job Demand Score (0–100)</h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={demandData} margin={{ top: 5, right: 20, left: 0, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" angle={-35} textAnchor="end" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v, n) => [v, n === "demand" ? "Demand Score" : n]}
              contentStyle={{ borderRadius: 8, fontSize: 12 }}
            />
            <Bar dataKey="demand" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Salary vs Growth */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Average Salary (LPA)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={demandData} layout="vertical" margin={{ left: 80, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={80} />
              <Tooltip formatter={(v) => [`₹${v} LPA`]} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="salary" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">YoY Growth Rate (%)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={demandData} margin={{ top: 5, right: 20, left: 0, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" angle={-35} textAnchor="end" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`${v}%`]} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="growth" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Skills Radar */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Top In-Demand Skills</h2>
        <div className="grid md:grid-cols-2 gap-6 items-center">
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
              <Radar name="Demand" dataKey="demand" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-2">
            {skills.map((s, i) => (
              <span key={s} className="badge-purple text-sm px-3 py-1">{s}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Trend Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {trends.map((t) => (
          <div key={t.id} className="card hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-semibold text-gray-900 text-sm">{t.jobTitle}</p>
                <p className="text-xs text-gray-400">{t.category} · {t.industry}</p>
              </div>
              {t.isTrending && (
                <span className="badge bg-orange-50 text-orange-600 flex items-center gap-1">
                  <Flame className="w-3 h-3" /> Hot
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center mb-3">
              <div className="bg-primary-50 rounded-lg p-2">
                <p className="text-lg font-bold text-primary-600">{t.demandScore}</p>
                <p className="text-xs text-gray-400">Demand</p>
              </div>
              <div className="bg-green-50 rounded-lg p-2">
                <p className="text-lg font-bold text-green-600">₹{t.averageSalaryLPA}L</p>
                <p className="text-xs text-gray-400">Avg Salary</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-2">
                <p className="text-lg font-bold text-blue-600">{t.growthRate}%</p>
                <p className="text-xs text-gray-400">Growth</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {(t.topSkillsRequired || []).slice(0, 3).map((s) => (
                <span key={s} className="badge-gray text-xs">{s}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
