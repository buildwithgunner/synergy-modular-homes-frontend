import { useState, useEffect } from "react";
import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000/api";

export default function AdminUploads() {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUploads();
  }, []);

  const getFileUrl = (path) => {
    if (!path) return "#";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    const baseOrigin = API_BASE.replace(/\/api\/?$/, "");
    return `${baseOrigin}${path.startsWith("/") ? "" : "/"}${path}`;
  };

  const parseDocs = (docs) => {
    if (!docs) return [];
    if (Array.isArray(docs)) return docs;
    try {
      const parsed = JSON.parse(docs);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const fetchUploads = async () => {
    setLoading(true);
    setError(null);
    try {
      const token =
        localStorage.getItem("token") || localStorage.getItem("admin_token");
      const res = await axios.get(`${API_BASE}/pre-approvals`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
        },
      });

      const apps = Array.isArray(res.data) ? res.data : res.data.data || [];
      const flattened = [];

      apps.forEach((app) => {
        const docs = parseDocs(app.proof_documents);
        docs.forEach((docPath, index) => {
          flattened.push({
            id: `${app.id}-${index}`,
            appId: app.id,
            applicantName:
              `${app.first_name || ""} ${app.last_name || ""}`.trim() ||
              "Applicant",
            email: app.email || "N/A",
            docIndex: index + 1,
            path: docPath,
            createdAt: app.created_at,
          });
        });
      });

      setUploads(flattened);
    } catch (err) {
      console.error("Failed to load uploads:", err);
      setError(
        err.response?.data?.message || "Failed to fetch uploaded documents."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Uploaded Documents</h1>
          <p className="text-sm text-slate-500">
            All proof-of-income files submitted with pre-approval applications
          </p>
        </div>
        <button
          onClick={fetchUploads}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 mb-6 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-500">Loading uploads...</div>
      ) : uploads.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center text-slate-500 border">
          No uploaded documents found yet.
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Application #</th>
                <th className="py-3 px-4">Document</th>
                <th className="py-3 px-4">Uploaded</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {uploads.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4 font-medium text-slate-900">
                    <div>{doc.applicantName}</div>
                    <div className="text-xs text-slate-400">{doc.email}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">#{doc.appId}</td>
                  <td className="py-3.5 px-4 text-slate-600">
                    Document {doc.docIndex}
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 text-xs">
                    {doc.createdAt
                      ? new Date(doc.createdAt).toLocaleDateString()
                      : "Recent"}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <a
                      href={getFileUrl(doc.path)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition"
                    >
                      Open File
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
