"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { ProjectStudent } from "@/lib/types";
import {
  ArrowLeft,
  Users,
  CheckCircle,
  Clock,
  Loader2,
  Calendar,
  Mail,
  GraduationCap,
  Building,
  DollarSign,
  AlertCircle,
} from "lucide-react";

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = parseInt(params.id as string);

  const [students, setStudents] = useState<ProjectStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "active" | "completed">("all");

  useEffect(() => {
    if (projectId) {
      loadProjectStudents();
    }
  }, [projectId]);

  const loadProjectStudents = async () => {
    try {
      setLoading(true);
      const data = await api.getProjectStudents(projectId);
      setStudents(data);
    } catch (err) {
      console.error("Failed to load project students:", err);
    } finally {
      setLoading(false);
    }
  };

  const projectName = students.length > 0 ? students[0].name : "Project";
  
  const pendingStudents = students.filter((s) => s.state === 'pending');
  const activeStudents = students.filter((s) => s.state === 'active');
  const completedStudents = students.filter((s) => s.state === 'completed');

  const filtered =
    statusFilter === "pending"
      ? pendingStudents
      : statusFilter === "active"
      ? activeStudents
      : statusFilter === "completed"
      ? completedStudents
      : students;

  return (
    <div>
      {/* Header */}
      <div className="flex items-start gap-3 mb-5 animate-fade-in">
        <button
          onClick={() => router.push("/projects")}
          className="p-2 rounded-lg border border-border hover:bg-surface transition-all bg-transparent cursor-pointer"
        >
          <ArrowLeft size={16} className="text-text-secondary" />
        </button>
        <div className="flex-1">
          <h1
            className="text-xl lg:text-2xl font-bold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Project Details
          </h1>
          <p className="text-text-secondary text-[13px] mt-0.5">
            View all students in this project
          </p>
        </div>
      </div>

      {/* Stats */}
      <div
        className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5 animate-fade-in stagger-1"
        style={{ opacity: 0 }}
      >
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center">
              <Users size={18} className="text-primary" />
            </div>
            <div>
              <p
                className="text-[20px] font-bold text-text-primary"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {students.length}
              </p>
              <p className="text-[11px] text-text-muted font-medium">
                Total Interns
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-warning-light flex items-center justify-center">
              <AlertCircle size={18} className="text-warning" />
            </div>
            <div>
              <p
                className="text-[20px] font-bold text-warning"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {pendingStudents.length}
              </p>
              <p className="text-[11px] text-text-muted font-medium">
                Pending
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-success-light flex items-center justify-center">
              <Clock size={18} className="text-success" />
            </div>
            <div>
              <p
                className="text-[20px] font-bold text-success"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {activeStudents.length}
              </p>
              <p className="text-[11px] text-text-muted font-medium">
                Active
              </p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent-light flex items-center justify-center">
              <CheckCircle size={18} className="text-accent" />
            </div>
            <div>
              <p
                className="text-[20px] font-bold text-accent"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {completedStudents.length}
              </p>
              <p className="text-[11px] text-text-muted font-medium">
                Completed
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div
        className="card p-3 lg:p-4 mb-4 animate-fade-in stagger-2"
        style={{ opacity: 0 }}
      >
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {[
            { value: "all", label: "All Interns" },
            { value: "pending", label: "Pending" },
            { value: "active", label: "Active" },
            { value: "completed", label: "Completed" },
          ].map((filter) => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value as any)}
              className={`
                px-3 py-2 rounded-lg text-[12px] font-semibold border-0 cursor-pointer transition-all whitespace-nowrap
                ${
                  statusFilter === filter.value
                    ? "bg-gradient-to-r from-primary to-primary-vivid text-white shadow-sm"
                    : "bg-background text-text-secondary hover:bg-border-light"
                }
              `}
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Students List */}
      <div
        className="card animate-fade-in stagger-3"
        style={{ opacity: 0 }}
      >
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 lg:py-16 text-text-muted">
            <AlertCircle
              size={36}
              strokeWidth={1.2}
              className="mb-3 opacity-40"
            />
            <p
              className="text-[14px] font-medium"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              No students found
            </p>
            <p className="text-[12px] mt-1">
              {statusFilter !== "all"
                ? `No ${statusFilter} interns in this project`
                : "No interns assigned to this project yet"}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border-light">
            {filtered.map((student) => (
              <Link
                key={student.id}
                href={`/students/${student.id}`}
                className="block p-4 hover:bg-background transition-all no-underline group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center flex-shrink-0">
                    <span
                      className="text-[14px] font-bold text-primary"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      {student.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex-1 min-w-0">
                        <h3
                          className="text-[14px] font-semibold text-text-primary group-hover:text-primary transition-colors truncate"
                          style={{ fontFamily: "Sora, sans-serif" }}
                        >
                          {student.name}
                        </h3>
                        <p className="text-[11px] text-text-muted truncate">
                          {student.regno}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${
                          student.state === 'active'
                            ? "bg-success-light text-success"
                            : student.state === 'completed'
                            ? "bg-border-light text-text-muted"
                            : "bg-warning-light text-warning"
                        }`}
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        {student.state === 'active' ? "Active" : student.state === 'completed' ? "Completed" : "Pending"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] text-text-secondary">
                      <div className="flex items-center gap-1.5">
                        <Mail size={12} className="text-text-muted flex-shrink-0" />
                        <span className="truncate">{student.email}</span>
                      </div>
                      {student.department && (
                        <div className="flex items-center gap-1.5">
                          <GraduationCap size={12} className="text-text-muted flex-shrink-0" />
                          <span className="truncate">{student.department}</span>
                        </div>
                      )}
                      {student.college && (
                        <div className="flex items-center gap-1.5">
                          <Building size={12} className="text-text-muted flex-shrink-0" />
                          <span className="truncate">{student.college}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-text-muted flex-shrink-0" />
                        <span>
                          {new Date(student.start_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                          {" - "}
                          {new Date(student.end_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <DollarSign size={12} className="text-text-muted flex-shrink-0" />
                        <span>{student.stipend ? "Stipend" : "No Stipend"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border-light">
            <p className="text-[11px] text-text-muted">
              Showing {filtered.length} of {students.length} students
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
