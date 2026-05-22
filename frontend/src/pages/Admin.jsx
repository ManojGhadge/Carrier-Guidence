import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getAdminDashboard, listAdminUsers, deleteUser, promoteUser, demoteUser } from "../api/index";
import toast from "react-hot-toast";
import { ShieldCheck, Users, Briefcase, TrendingUp, Trash2, ArrowUp, ArrowDown, Search, Loader2 } from "lucide-react";

export default function Admin() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ["adminDashboard"],
    queryFn: () => getAdminDashboard().then((r) => r.data.data),
  });

  const { data: usersData, isLoading } = useQuery({
    queryKey: ["adminUsers", page, search],
    queryFn: () => listAdminUsers({ page, perPage: 15, search }).then((r) => r.data.data),
    keepPreviousData: true,
  });

  const invalidate = () => {
    queryClient.invalidateQueries(["adminUsers"]);
    queryClient.invalidateQueries(["adminDashboard"]);
  };

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => { toast.success("User deleted"); invalidate(); },
    onError: () => toast.error("Delete failed"),
  });

  const promoteMutation = useMutation({
    mutationFn: promoteUser,
    onSuccess: () => { toast.success("User promoted to admin"); invalidate(); },
  });

  const demoteMutation = useMutation({
    mutationFn: demoteUser,
    onSuccess: () => { toast.success("User demoted"); invalidate(); },
  });

  const users = usersData?.users || [];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-primary-600" /> Admin Dashboard
        </h1>
        <p className="text-gray-500 mt-1">Manage users and monitor platform activity</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Users",       value: stats?.totalUsers || 0,          icon: Users,     color: "text-primary-600" },
          { label: "Verified Users",    value: stats?.verifiedUsers || 0,        icon: ShieldCheck, color: "text-green-600" },
          { label: "Recommendations",   value: stats?.totalRecommendations || 0, icon: Briefcase, color: "text-purple-600" },
          { label: "Avg Match Score",   value: stats?.avgMatchScore ? `${stats.avgMatchScore}%` : "—", icon: TrendingUp, color: "text-blue-600" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Top Careers */}
      {stats?.topCareers?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Top 5 Recommended Careers</h2>
          <div className="space-y-2">
            {stats.topCareers.map((c, i) => (
              <div key={c.career} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="flex-1 text-sm text-gray-700">{c.career}</span>
                <span className="badge-purple">{c.count} recs</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h2 className="font-semibold text-gray-900">Users ({usersData?.total || 0})</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              className="input pl-9 w-64"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary-400" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Name</th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Email</th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Role</th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Verified</th>
                  <th className="text-left py-3 px-2 text-gray-500 font-medium">Skills</th>
                  <th className="text-right py-3 px-2 text-gray-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-2 font-medium text-gray-900">{u.fullName}</td>
                    <td className="py-3 px-2 text-gray-500">{u.email}</td>
                    <td className="py-3 px-2">
                      <span className={u.role === "admin" ? "badge-purple" : "badge-gray"}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span className={u.isEmailVerified ? "badge-green" : "badge-yellow"}>
                        {u.isEmailVerified ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-gray-500">{u.profile?.skills?.length || 0}</td>
                    <td className="py-3 px-2">
                      <div className="flex items-center justify-end gap-1">
                        {u.role !== "admin" ? (
                          <button
                            onClick={() => promoteMutation.mutate(u.id)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Promote to admin"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => demoteMutation.mutate(u.id)}
                            className="p-1.5 text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors"
                            title="Demote to user"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Delete ${u.fullName}?`)) deleteMutation.mutate(u.id);
                          }}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-400">No users found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {usersData?.pages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Page {page} of {usersData.pages}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-secondary text-sm px-3 py-1.5">Prev</button>
              <button onClick={() => setPage(p => Math.min(usersData.pages, p + 1))} disabled={page === usersData.pages}
                className="btn-secondary text-sm px-3 py-1.5">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
