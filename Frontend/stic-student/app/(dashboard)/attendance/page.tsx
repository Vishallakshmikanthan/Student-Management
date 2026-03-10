"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { Project } from "@/lib/types";
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Save,
  Users,
  Eye,
  UserCheck,
  UserX,
  Search,
  Filter,
} from "lucide-react";

export default function AttendancePage() {
  const { state, getAttendanceForDate, loadAttendanceForDate, saveAttendance } = useApp();
  const { students } = state;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [selectedDate, setSelectedDate] = useState(today);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState<string>("all");
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await api.getProjects();
        setProjects(data);
      } catch (err) {
        console.error("Failed to load projects:", err);
      }
    };
    loadProjects();
  }, []);

  const activeStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.status !== "Active") return false;
        const start = new Date(s.startDate);
        const selected = new Date(selectedDate);
        if (selected < start) return false;

        // Search filter
        if (searchQuery) {
          const query = searchQuery.toLowerCase();
          const matchesName = s.fullName.toLowerCase().includes(query);
          const matchesId = s.enrollmentId.toLowerCase().includes(query);
          if (!matchesName && !matchesId) return false;
        }

        // Project filter
        if (selectedProject !== "all") {
          const projectId = parseInt(selectedProject);
          if (s.projectId !== projectId) return false;
        }

        return true;
      }),
    [students, selectedDate, searchQuery, selectedProject]
  );

  const existingLogs = getAttendanceForDate(selectedDate);

  const [attendance, setAttendance] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    activeStudents.forEach((s) => {
      const log = existingLogs.find((l) => l.studentId === s.id);
      map[s.id] = log ? log.isPresent : false;
    });
    return map;
  });

  useEffect(() => {
    loadAttendanceForDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    const logs = getAttendanceForDate(selectedDate);
    const map: Record<string, boolean> = {};
    activeStudents.forEach((s) => {
      const log = logs.find((l) => l.studentId === s.id);
      map[s.id] = log ? log.isPresent : false;
    });
    setAttendance(map);
  }, [state.attendanceLogs, selectedDate, activeStudents]);

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSaved(false);
  };

  const toggleAttendance = (studentId: string) => {
    setSaved(false);
    setAttendance((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const markAll = (present: boolean) => {
    setSaved(false);
    const map: Record<string, boolean> = {};
    activeStudents.forEach((s) => { map[s.id] = present; });
    setAttendance(map);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const attendanceData = Object.entries(attendance).map(([studentId, isPresent]) => ({
        studentId,
        date: selectedDate,
        isPresent,
      }));
      await saveAttendance(attendanceData);
      setSaved(true);
    } catch (err) {
      console.error("Failed to save attendance:", err);
    } finally {
      setSaving(false);
    }
  };

  const presentCount = Object.values(attendance).filter(Boolean).length;
  const totalCount = activeStudents.length;

  const isWeekend = () => {
    const day = new Date(selectedDate).getDay();
    return day === 0 || day === 6;
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-5 animate-fade-in">
        <h1
          className="text-xl lg:text-2xl font-bold text-text-primary"
          style={{ fontFamily: "Sora, sans-serif" }}
        >
          Attendance
        </h1>
        <p className="text-text-secondary text-[13px] mt-0.5">
          Mark daily attendance for interns
        </p>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 mb-5">
        <div className="card p-4 animate-fade-in stagger-1" style={{ opacity: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={14} className="text-primary" />
            <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
              Date
            </label>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            max={today}
            className="input-field text-[13px]"
          />
          {isWeekend() && (
            <p className="text-[10px] text-warning mt-1.5 font-semibold">⚠ Weekend</p>
          )}
        </div>

        <div className="card p-4 animate-fade-in stagger-2" style={{ opacity: 0 }}>
          <div className="flex items-center gap-1.5 mb-1">
            <UserCheck size={14} className="text-success" />
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>Present</span>
          </div>
          <p className="text-2xl font-bold text-success" style={{ fontFamily: "Sora, sans-serif" }}>
            {presentCount}
            <span className="text-[12px] text-text-muted font-normal">/{totalCount}</span>
          </p>
        </div>

        <div className="card p-4 animate-fade-in stagger-3" style={{ opacity: 0 }}>
          <div className="flex items-center gap-1.5 mb-1">
            <UserX size={14} className="text-danger" />
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>Absent</span>
          </div>
          <p className="text-2xl font-bold text-danger" style={{ fontFamily: "Sora, sans-serif" }}>
            {totalCount - presentCount}
            <span className="text-[12px] text-text-muted font-normal">/{totalCount}</span>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-3 lg:p-4 mb-4 animate-fade-in stagger-4" style={{ opacity: 0 }}>
        <div className="flex items-center gap-2 mb-3">
          <Filter size={14} className="text-primary" />
          <h3 className="text-[12px] font-semibold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
            Filters
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="text"
              placeholder="    Search by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-9 text-[13px]"
            />
          </div>
          <div>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="input-field text-[13px]"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {(searchQuery || selectedProject !== "all") && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border-light">
            <p className="text-[11px] text-text-muted">
              Showing {activeStudents.length} of {students.filter((s) => s.status === "Active").length} active interns
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedProject("all");
              }}
              className="ml-auto text-[11px] text-primary font-semibold hover:underline bg-transparent border-0 cursor-pointer"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Attendance List */}
      <div className="card animate-fade-in stagger-5" style={{ opacity: 0 }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-b border-border-light">
          <h2
            className="text-[13px] font-semibold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            {new Date(selectedDate).toLocaleDateString("en-IN", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => markAll(true)}
              className="text-[11px] font-semibold text-success bg-success-light px-2.5 py-1.5 rounded-lg border-0 cursor-pointer hover:bg-success/15 transition-colors flex items-center gap-1"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              <CheckCircle2 size={12} /> All Present
            </button>
            <button
              onClick={() => markAll(false)}
              className="text-[11px] font-semibold text-danger bg-danger-light px-2.5 py-1.5 rounded-lg border-0 cursor-pointer hover:bg-danger/15 transition-colors flex items-center gap-1"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              <XCircle size={12} /> All Absent
            </button>
          </div>
        </div>

        {activeStudents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-text-muted">
            <Users size={32} strokeWidth={1.2} className="mb-2 opacity-40" />
            <p className="text-[13px] font-medium" style={{ fontFamily: "Sora, sans-serif" }}>
              No active interns for this date
            </p>
          </div>
        ) : (
          <div className="p-3 lg:p-4">
            {/* Mobile Card List */}
            <div className="lg:hidden space-y-2">
              {activeStudents.map((s) => {
                const isPresent = attendance[s.id] ?? false;
                return (
                  <div
                    key={s.id}
                    className={`p-3 rounded-lg border transition-all ${
                      isPresent ? "border-success/30 bg-success-light/30" : "border-danger/30 bg-danger-light/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center">
                          <span className="text-[10px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                            {s.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                          </span>
                        </div>
                        <div>
                          <p className="text-[12px] font-semibold text-text-primary">{s.fullName}</p>
                          <p className="text-[10px] text-text-muted">{s.internship}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleAttendance(s.id)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border-0 cursor-pointer transition-all flex items-center gap-1 ${
                          isPresent
                            ? "bg-success text-white"
                            : "bg-danger text-white"
                        }`}
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        {isPresent ? <><CheckCircle2 size={12} /> Present</> : <><XCircle size={12} /> Absent</>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <table className="w-full hidden lg:table">
              <thead>
                <tr className="border-b border-border-light">
                  {["Student", "Internship", "Status", "Actions"].map((h) => (
                    <th
                      key={h}
                      className="text-left text-[10px] font-bold text-text-muted uppercase tracking-wider pb-2.5 pr-4"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeStudents.map((s) => {
                  const isPresent = attendance[s.id] ?? false;
                  return (
                    <tr key={s.id} className="table-row border-b border-border-light last:border-0">
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-primary-light flex items-center justify-center">
                            <span className="text-[10px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                              {s.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <p className="text-[12px] font-medium text-text-primary">{s.fullName}</p>
                            <p className="text-[10px] text-text-muted">{s.enrollmentId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-[12px] text-text-secondary">
                        {s.internship}
                      </td>
                      <td className="py-2.5 pr-4">
                        <button
                          onClick={() => toggleAttendance(s.id)}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border-0 cursor-pointer transition-all ${
                            isPresent
                              ? "bg-success-light text-success hover:bg-success/15"
                              : "bg-danger-light text-danger hover:bg-danger/15"
                          }`}
                          style={{ fontFamily: "Sora, sans-serif" }}
                        >
                          {isPresent ? <><CheckCircle2 size={12} /> Present</> : <><XCircle size={12} /> Absent</>}
                        </button>
                      </td>
                      <td className="py-2.5">
                        <Link
                          href={`/attendance/${s.id}`}
                          className="p-1.5 rounded text-text-muted hover:text-primary hover:bg-primary-50 transition-all no-underline inline-flex"
                          title="View history"
                        >
                          <Eye size={15} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeStudents.length > 0 && (
          <div className="px-4 py-3 border-t border-border-light flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] text-text-muted">
              {presentCount} of {totalCount} marked present
            </p>
            <button onClick={handleSave} disabled={saving} className="btn-primary w-full sm:w-auto py-2">
              {saving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : saved ? (
                <><CheckCircle2 size={15} /> Saved</>
              ) : (
                <><Save size={15} /> Save Attendance</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
