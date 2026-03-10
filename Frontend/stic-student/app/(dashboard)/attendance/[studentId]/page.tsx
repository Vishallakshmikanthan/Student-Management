"use client";

import { use, useMemo, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { AttendanceLog } from "@/lib/types";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Calendar,
  TrendingUp,
  BarChart3,
  Download,
  Filter,
} from "lucide-react";

export default function StudentAttendancePage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = use(params);
  const { state } = useApp();
  const [attendance, setAttendance] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "present" | "absent">("all");

  const student = state.students.find((s) => s.id === studentId);

  useEffect(() => {
    const loadAttendance = async () => {
      try {
        const logs = await api.getAttendanceByStudent(studentId);
        setAttendance(logs);
      } catch (err) {
        console.error("Failed to load attendance:", err);
      } finally {
        setLoading(false);
      }
    };
    loadAttendance();
  }, [studentId]);

  // Build a complete attendance map: all weekdays in internship period,
  // treating unmarked days as absent
  const fullAttendance = useMemo(() => {
    if (!student) return [];

    const startDate = student.startDate ? new Date(student.startDate + "T00:00:00") : null;
    const endDate = student.endDate ? new Date(student.endDate + "T00:00:00") : null;
    if (!startDate || !endDate || isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      // Fallback: if no internship dates, just use marked records
      return attendance;
    }

    // Build lookup of marked dates
    const markedMap = new Map<string, AttendanceLog>();
    attendance.forEach((a) => markedMap.set(a.date, a));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoff = endDate < today ? endDate : today;

    const result: AttendanceLog[] = [];
    let virtualId = -1;
    const current = new Date(startDate);
    current.setHours(0, 0, 0, 0);

    while (current <= cutoff) {
      const day = current.getDay();
      const yyyy = current.getFullYear();
      const mm = String(current.getMonth() + 1).padStart(2, "0");
      const dd = String(current.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;
      const existing = markedMap.get(dateStr);

      if (day !== 0 && day !== 6) {
        // Weekday: show marked record or virtual absent
        if (existing) {
          result.push(existing);
          markedMap.delete(dateStr);
        } else {
          result.push({
            id: virtualId--,
            studentId,
            date: dateStr,
            isPresent: false,
          });
        }
      } else if (existing) {
        // Weekend: only include if explicitly marked
        result.push(existing);
        markedMap.delete(dateStr);
      }
      current.setDate(current.getDate() + 1);
    }

    return result;
  }, [attendance, student, studentId]);

  const stats = useMemo(() => {
    const total = fullAttendance.length;
    const present = fullAttendance.filter((a) => a.isPresent).length;
    const absent = total - present;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;

    const monthlyData: Record<string, { present: number; absent: number; total: number }> = {};
    fullAttendance.forEach((a) => {
      const month = a.date.substring(0, 7);
      if (!monthlyData[month]) monthlyData[month] = { present: 0, absent: 0, total: 0 };
      monthlyData[month].total++;
      if (a.isPresent) monthlyData[month].present++;
      else monthlyData[month].absent++;
    });

    return { total, present, absent, rate, monthlyData };
  }, [fullAttendance]);

  const filteredLogs = useMemo(() => {
    const sorted = [...fullAttendance].sort((a, b) => b.date.localeCompare(a.date));
    if (filter === "present") return sorted.filter((a) => a.isPresent);
    if (filter === "absent") return sorted.filter((a) => !a.isPresent);
    return sorted;
  }, [fullAttendance, filter]);

  const downloadCSV = () => {
    if (!student) return;
    const header = ["Date", "Day", "Status"];
    const rows = [...fullAttendance]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((log) => {
        const d = new Date(log.date);
        return [
          log.date,
          d.toLocaleDateString("en-IN", { weekday: "long" }),
          log.isPresent ? "Present" : "Absent",
        ];
      });

    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const d = new Date();
    a.download = `${student.fullName.replace(/\s+/g, "_")}_Attendance_${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-text-muted">
        <p className="text-[14px] font-medium" style={{ fontFamily: "Sora, sans-serif" }}>
          Student not found
        </p>
        <Link href="/attendance" className="btn-primary mt-4 no-underline">
          Back to Attendance
        </Link>
      </div>
    );
  }

  const initials = student.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2);

  return (
    <div className="max-w-[820px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 animate-fade-in">
        <div className="flex items-center gap-3">
          <Link
            href="/attendance"
            className="p-2 rounded-lg border border-border hover:bg-surface transition-all no-underline text-text-secondary"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1
              className="text-xl font-bold text-text-primary"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Attendance History
            </h1>
            <p className="text-text-secondary text-[12px] mt-0.5">{student.fullName}</p>
          </div>
        </div>
        <button
          onClick={downloadCSV}
          disabled={fullAttendance.length === 0}
          className="btn-secondary flex items-center gap-2 text-[12px] py-2 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {/* Student Info */}
      <div className="card p-4 mb-4 animate-fade-in stagger-1" style={{ opacity: 0 }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center flex-shrink-0">
            <span className="text-[13px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
              {initials}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold text-text-primary truncate" style={{ fontFamily: "Sora, sans-serif" }}>
              {student.fullName}
            </p>
            <p className="text-[11px] text-text-muted truncate">
              {student.enrollmentId}
              {student.internship ? ` · ${student.internship}` : ""}
              {student.college ? ` · ${student.college}` : ""}
            </p>
          </div>
          <Link href={`/students/${student.id}`} className="btn-secondary py-1.5 px-2.5 text-[11px] no-underline flex-shrink-0">
            Profile
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { label: "Total Days", value: stats.total, icon: Calendar, color: "text-primary", bg: "bg-primary-light" },
          { label: "Present", value: stats.present, icon: CheckCircle2, color: "text-success", bg: "bg-success-light" },
          { label: "Absent", value: stats.absent, icon: XCircle, color: "text-danger", bg: "bg-danger-light" },
          { label: "Rate", value: `${stats.rate}%`, icon: TrendingUp, color: stats.rate >= 80 ? "text-success" : stats.rate >= 60 ? "text-warning" : "text-danger", bg: stats.rate >= 80 ? "bg-success-light" : stats.rate >= 60 ? "bg-warning-light" : "bg-danger-light" },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`card p-3 lg:p-4 animate-fade-in stagger-${i + 2}`} style={{ opacity: 0 }}>
              <div className={`w-7 h-7 rounded-lg ${s.bg} flex items-center justify-center mb-2`}>
                <Icon size={14} className={s.color} />
              </div>
              <p className="text-xl font-bold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                {s.value}
              </p>
              <p className="text-[10px] text-text-muted">{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* Monthly Breakdown */}
      {Object.keys(stats.monthlyData).length > 0 && (
        <div className="card p-4 mb-4 animate-fade-in stagger-4" style={{ opacity: 0 }}>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 size={14} className="text-primary" />
            <h2 className="text-[13px] font-semibold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
              Monthly Breakdown
            </h2>
          </div>
          <div className="space-y-3">
            {Object.entries(stats.monthlyData)
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([month, data]) => {
                const rate = Math.round((data.present / data.total) * 100);
                const monthLabel = new Date(month + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
                const barColor = rate >= 80 ? "#059669" : rate >= 60 ? "#D97706" : "#DC2626";
                return (
                  <div key={month}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[12px] text-text-secondary font-medium">{monthLabel}</span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="text-success font-medium">{data.present}P</span>
                        <span className="text-danger font-medium">{data.absent}A</span>
                        <span className="text-text-muted">{rate}%</span>
                      </div>
                    </div>
                    <div className="h-2 bg-border-light rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${rate}%`, background: barColor }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Attendance Log */}
      <div className="card animate-fade-in stagger-5" style={{ opacity: 0 }}>
        <div className="p-4 border-b border-border-light flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
            Attendance Log
          </h2>
          <div className="flex items-center gap-1.5">
            <Filter size={12} className="text-text-muted" />
            {(["all", "present", "absent"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all capitalize ${
                  filter === f
                    ? f === "absent"
                      ? "bg-danger/10 text-danger"
                      : f === "present"
                      ? "bg-success/10 text-success"
                      : "bg-primary/10 text-primary"
                    : "text-text-muted hover:text-text-secondary hover:bg-surface"
                }`}
              >
                {f === "all" ? `All (${stats.total})` : f === "present" ? `Present (${stats.present})` : `Absent (${stats.absent})`}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-text-muted">
            <Calendar size={28} strokeWidth={1.2} className="mb-2 opacity-40" />
            <p className="text-[13px] font-medium" style={{ fontFamily: "Sora, sans-serif" }}>
              No records found
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border-light">
            {filteredLogs.map((log, idx) => {
              const date = new Date(log.date);
              const isFirstOfMonth =
                idx === 0 ||
                filteredLogs[idx - 1].date.substring(0, 7) !== log.date.substring(0, 7);

              return (
                <div key={log.id}>
                  {isFirstOfMonth && (
                    <div className="px-4 py-2 bg-surface/60">
                      <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
                        {date.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-4 px-4 py-3 hover:bg-surface/40 transition-colors">
                    {/* Day badge */}
                    <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center flex-shrink-0 ${
                      log.isPresent ? "bg-success-light" : "bg-danger-light"
                    }`}>
                      <span className={`text-[14px] font-bold leading-none ${log.isPresent ? "text-success" : "text-danger"}`}
                        style={{ fontFamily: "Sora, sans-serif" }}>
                        {date.getDate().toString().padStart(2, "0")}
                      </span>
                      <span className={`text-[9px] font-semibold uppercase ${log.isPresent ? "text-success/70" : "text-danger/70"}`}>
                        {date.toLocaleDateString("en-IN", { month: "short" })}
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-text-primary">
                        {date.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
                      </p>
                    </div>

                    {/* Status pill */}
                    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold flex-shrink-0 ${
                      log.isPresent
                        ? "bg-success/10 text-success"
                        : "bg-danger/10 text-danger"
                    }`}>
                      {log.isPresent ? (
                        <CheckCircle2 size={11} />
                      ) : (
                        <XCircle size={11} />
                      )}
                      {log.isPresent ? "Present" : "Absent"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
