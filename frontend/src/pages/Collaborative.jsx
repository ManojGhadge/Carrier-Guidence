import { useQuery } from "@tanstack/react-query";
import { getCollaborativeRecs } from "../api/index";
import ReactFlow, { Background, Controls, MiniMap } from "reactflow";
import "reactflow/dist/style.css";
import { Users, Loader2, TrendingUp, GitBranch } from "lucide-react";
import { useMemo } from "react";

// Career trajectory levels for the node graph
const TRAJECTORY = {
  "Data Scientist":       ["Junior Data Analyst", "Data Scientist", "Senior Data Scientist", "Lead ML Engineer", "Head of Data"],
  "ML Engineer":          ["Junior ML Engineer", "ML Engineer", "Senior ML Engineer", "ML Architect", "VP of AI"],
  "Full Stack Developer": ["Junior Developer", "Full Stack Developer", "Senior Engineer", "Tech Lead", "Engineering Manager"],
  "DevOps Engineer":      ["Junior DevOps", "DevOps Engineer", "Senior DevOps", "Platform Lead", "VP Engineering"],
  "Cybersecurity Analyst":["Security Analyst", "Cybersecurity Analyst", "Senior Security Engineer", "Security Architect", "CISO"],
};

function buildTrajectoryGraph(careerTitle) {
  const path = TRAJECTORY[careerTitle] ||
    ["Entry Level", careerTitle, `Senior ${careerTitle}`, `Lead ${careerTitle}`, "Director"];

  const nodes = path.map((label, i) => ({
    id: `node-${i}`,
    data: { label },
    position: { x: 160 * i, y: 100 },
    style: {
      background: i === 0 ? "#e0e7ff" : i === path.length - 1 ? "#6366f1" : "#fff",
      color: i === path.length - 1 ? "#fff" : "#1e1b4b",
      border: `2px solid ${i === path.length - 1 ? "#4f46e5" : "#a5b4fc"}`,
      borderRadius: 10,
      padding: "8px 14px",
      fontSize: 12,
      fontWeight: i === 1 ? 700 : 500,
      minWidth: 130,
      textAlign: "center",
    },
  }));

  const edges = path.slice(0, -1).map((_, i) => ({
    id: `e-${i}`,
    source: `node-${i}`,
    target: `node-${i + 1}`,
    animated: true,
    style: { stroke: "#a78bfa", strokeWidth: 2 },
  }));

  return { nodes, edges };
}

function buildPeerGraph(recs) {
  const nodes = [
    {
      id: "you",
      type: "input",
      data: { label: "You" },
      position: { x: 300, y: 20 },
      style: {
        background: "#6366f1", color: "#fff", border: "none",
        borderRadius: 12, padding: "10px 20px", fontWeight: 700,
        fontSize: 13,
      },
    },
    ...recs.map((r, i) => ({
      id: `career-${i}`,
      data: {
        label: (
          <div className="text-center">
            <div className="font-semibold text-xs leading-tight">{r.careerTitle}</div>
            <div className="text-xs text-gray-500 mt-0.5">{(r.similarityScore * 100).toFixed(0)}% match</div>
          </div>
        ),
      },
      position: { x: 80 + (i % 3) * 220, y: 160 + Math.floor(i / 3) * 110 },
      style: {
        background: "#ede9fe", border: "1px solid #a78bfa",
        borderRadius: 10, padding: "8px 14px", fontSize: 12,
        minWidth: 140,
      },
    })),
  ];

  const edges = recs.map((r, i) => ({
    id: `e-you-${i}`,
    source: "you",
    target: `career-${i}`,
    label: `${r.similarUsersCount} peers`,
    style: { stroke: "#a78bfa" },
    labelStyle: { fontSize: 10, fill: "#7c3aed" },
    animated: true,
  }));

  return { nodes, edges };
}

export default function Collaborative() {
  const { data, isLoading } = useQuery({
    queryKey: ["collaborative"],
    queryFn: () => getCollaborativeRecs().then((r) => r.data.data),
  });

  const recs = data?.recommendations || [];
  const userSkills = data?.userSkills || [];
  const topCareer = recs[0]?.careerTitle;

  const peerGraph = useMemo(() => buildPeerGraph(recs), [recs]);
  const trajectoryGraph = useMemo(
    () => topCareer ? buildTrajectoryGraph(topCareer) : null,
    [topCareer]
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-primary-600" /> Peer Insights & Career Trajectory
        </h1>
        <p className="text-gray-500 mt-1">
          Cosine similarity collaborative filtering + interactive career milestone map
        </p>
      </div>

      {isLoading ? (
        <div className="card text-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-3" />
          <p className="text-gray-500">Computing cosine similarity across all users…</p>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="card text-center">
              <p className="text-2xl font-bold text-primary-600">{data?.peerCount || 0}</p>
              <p className="text-sm text-gray-500">Similar Peers</p>
            </div>
            <div className="card text-center">
              <p className="text-2xl font-bold text-purple-600">{recs.length}</p>
              <p className="text-sm text-gray-500">Career Suggestions</p>
            </div>
            <div className="card text-center">
              <p className="text-2xl font-bold text-blue-600">{userSkills.length}</p>
              <p className="text-sm text-gray-500">Your Skills</p>
            </div>
          </div>

          {/* Career Trajectory Map */}
          {trajectoryGraph && (
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-primary-500" />
                <div>
                  <p className="text-sm font-semibold text-gray-700">
                    Career Trajectory Map — {topCareer}
                  </p>
                  <p className="text-xs text-gray-400">
                    Step-by-step milestones from entry level to executive
                  </p>
                </div>
              </div>
              <div style={{ height: 220 }}>
                <ReactFlow
                  nodes={trajectoryGraph.nodes}
                  edges={trajectoryGraph.edges}
                  fitView
                  nodesDraggable={false}
                  zoomOnScroll={false}
                  panOnDrag={false}
                >
                  <Background color="#f5f3ff" gap={20} />
                  <Controls showInteractive={false} />
                </ReactFlow>
              </div>
            </div>
          )}

          {/* Peer Similarity Graph */}
          {recs.length > 0 && (
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-700">Peer Similarity Graph</p>
                <p className="text-xs text-gray-400">Edges show number of peers who chose each career</p>
              </div>
              <div style={{ height: 380 }}>
                <ReactFlow nodes={peerGraph.nodes} edges={peerGraph.edges} fitView>
                  <Background color="#f0f0f0" gap={16} />
                  <Controls />
                  <MiniMap nodeColor="#a78bfa" />
                </ReactFlow>
              </div>
            </div>
          )}

          {/* Recommendation Cards */}
          <div className="space-y-3">
            {recs.map((r, i) => (
              <div key={i} className="card flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900">{r.careerTitle}</p>
                  <p className="text-sm text-gray-500">
                    Common skills: {r.commonSkills?.join(", ") || "—"}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-lg font-bold text-purple-600">
                    {(r.similarityScore * 100).toFixed(0)}%
                  </p>
                  <p className="text-xs text-gray-400">{r.similarUsersCount} peers</p>
                </div>
              </div>
            ))}
            {recs.length === 0 && (
              <div className="card text-center py-10 text-gray-400">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No peer data yet. Add skills to your profile to find similar users.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
