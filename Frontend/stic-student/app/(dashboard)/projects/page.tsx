"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Project } from "@/lib/types";
import {
  Search,
  Plus,
  Briefcase,
  Users,
  CheckCircle,
  Clock,
  FolderOpen,
  Loader2,
  X,
} from "lucide-react";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newProject, setNewProject] = useState({
    project_name: "",
    project_status: true,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const data = await api.getProjects();
      setProjects(data);
    } catch (err) {
      console.error("Failed to load projects:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.project_name.trim()) {
      setError("Project name is required");
      return;
    }

    setCreating(true);
    setError("");

    try {
      await api.createProject(newProject);
      setNewProject({ project_name: "", project_status: true });
      setShowCreateModal(false);
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const filtered = projects.filter((p) =>
    p.project_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 animate-fade-in">
        <div>
          <h1
            className="text-xl lg:text-2xl font-bold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Projects
          </h1>
          <p className="text-text-secondary text-[13px] mt-0.5">
            Manage all internship projects
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          <Plus size={16} /> Create Project
        </button>
      </div>

      {/* Search */}
      <div
        className="card p-3 lg:p-4 mb-4 animate-fade-in stagger-1"
        style={{ opacity: 0 }}
      >
        <div className="relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            placeholder="    Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 text-[13px]"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card animate-fade-in stagger-2" style={{ opacity: 0 }}>
          <div className="flex flex-col items-center justify-center py-12 lg:py-16 text-text-muted">
            <FolderOpen
              size={36}
              strokeWidth={1.2}
              className="mb-3 opacity-40"
            />
            <p
              className="text-[14px] font-medium"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              No projects found
            </p>
            <p className="text-[12px] mt-1">
              {search
                ? "Try adjusting your search"
                : "Create your first project to get started"}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project, idx) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="card p-4 hover:shadow-lg transition-all no-underline group animate-fade-in"
              style={{
                opacity: 0,
                animationDelay: `${100 + idx * 50}ms`,
                animationFillMode: "forwards",
              }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
                  <Briefcase size={18} className="text-primary" />
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                    project.project_status
                      ? "bg-success-light text-success"
                      : "bg-border-light text-text-muted"
                  }`}
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  {project.project_status ? "Active" : "Inactive"}
                </span>
              </div>

              <h3
                className="text-[15px] font-semibold text-text-primary mb-3 group-hover:text-primary transition-colors"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {project.project_name}
              </h3>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                <div className="text-center p-2 rounded-lg bg-background">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Users size={12} className="text-text-muted" />
                  </div>
                  <p
                    className="text-[16px] font-bold text-text-primary"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {project.total_count}
                  </p>
                  <p className="text-[9px] text-text-muted font-medium">
                    Total
                  </p>
                </div>

                <div className="text-center p-2 rounded-lg bg-warning-light/20">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Clock size={12} className="text-warning" />
                  </div>
                  <p
                    className="text-[16px] font-bold text-warning"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {project.pending_count}
                  </p>
                  <p className="text-[9px] text-text-muted font-medium">
                    Pending
                  </p>
                </div>

                <div className="text-center p-2 rounded-lg bg-success-light/20">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Clock size={12} className="text-success" />
                  </div>
                  <p
                    className="text-[16px] font-bold text-success"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {project.active_count}
                  </p>
                  <p className="text-[9px] text-text-muted font-medium">
                    Active
                  </p>
                </div>

                <div className="text-center p-2 rounded-lg bg-primary-light/20">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <CheckCircle size={12} className="text-primary" />
                  </div>
                  <p
                    className="text-[16px] font-bold text-primary"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {project.completed_count}
                  </p>
                  <p className="text-[9px] text-text-muted font-medium">
                    Completed
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-xl shadow-2xl w-full max-w-md animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2
                className="text-[16px] font-bold text-text-primary"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Create New Project
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setError("");
                  setNewProject({ project_name: "", project_status: true });
                }}
                className="p-1 rounded-lg hover:bg-border-light transition-all border-0 bg-transparent cursor-pointer"
              >
                <X size={18} className="text-text-muted" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-5">
              {error && (
                <div className="mb-4 p-3 bg-danger-light rounded-lg text-danger text-[13px] font-medium">
                  {error}
                </div>
              )}

              <div className="mb-4">
                <label className="label">Project Name *</label>
                <input
                  type="text"
                  value={newProject.project_name}
                  onChange={(e) =>
                    setNewProject({ ...newProject, project_name: e.target.value })
                  }
                  className="input-field"
                  placeholder="Enter project name"
                  required
                  autoFocus
                />
              </div>

              <div className="mb-5">
                <label className="label">Status</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={newProject.project_status === true}
                      onChange={() =>
                        setNewProject({ ...newProject, project_status: true })
                      }
                      className="cursor-pointer"
                    />
                    <span className="text-[13px] text-text-secondary">
                      Active
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={newProject.project_status === false}
                      onChange={() =>
                        setNewProject({ ...newProject, project_status: false })
                      }
                      className="cursor-pointer"
                    />
                    <span className="text-[13px] text-text-muted">
                      Inactive
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setError("");
                    setNewProject({ project_name: "", project_status: true });
                  }}
                  className="btn-secondary flex-1"
                  disabled={creating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1"
                  disabled={creating}
                >
                  {creating ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Create
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
