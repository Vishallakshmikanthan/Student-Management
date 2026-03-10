"use client";

import { useApp } from "@/lib/store";
import Link from "next/link";
import {
  Users,
  UserCheck,
  ClipboardCheck,
  FileText,
  ArrowRight,
  Clock,
  AlertCircle,
  TrendingUp,
  Rocket,
} from "lucide-react";
import { useEffect } from "react";

export default function DashboardPage() {
  const { state, loadAttendanceForDate } = useApp();
  const { students, attendanceLogs, loading } = state;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    loadAttendanceForDate(today);
  }, [today]);
  const activeStudents = students.filter((s) => s.status === "Active");
  const pendingStudents = students.filter((s) => s.status === "Pending");
  const completedStudents = students.filter((s) => s.status === "Completed");

  const todayLogs = attendanceLogs.filter((l) => l.date === today);
  const todayPresent = todayLogs.filter((l) => l.isPresent).length;

  const pendingCompletions = activeStudents.filter((s) => {
    const endDate = new Date(s.endDate);
    const daysLeft = Math.ceil(
      (endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return daysLeft <= 15 && daysLeft >= 0;
  });

  const recentStudents = [...students]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const metrics = [
    {
      label: "Total Students",
      value: students.length,
      icon: Users,
      color: "#0D47A1",
      bg: "#E3F2FD",
      trend: `${activeStudents.length} active`,
    },
    {
      label: "Active Interns",
      value: activeStudents.length,
      icon: UserCheck,
      color: "#059669",
      bg: "#ECFDF5",
      trend: `${pendingStudents.length} pending`,
    },
    {
      label: "Today's Attendance",
      value: `${todayPresent}/${activeStudents.length}`,
      icon: ClipboardCheck,
      color: "#FF6D00",
      bg: "#FFF3E0",
      trend: todayLogs.length > 0 ? "Marked" : "Not yet marked",
    },
    {
      label: "Ending Soon",
      value: pendingCompletions.length,
      icon: FileText,
      color: "#D97706",
      bg: "#FFFBEB",
      trend: "Within 15 days",
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-6 animate-fade-in">
        <div className="flex items-center gap-2 mb-1">
          <Rocket size={14} className="text-accent" />
          <span className="text-[10px] font-bold text-accent uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
            Overview
          </span>
        </div>
        <h1
          className="text-xl lg:text-2xl font-bold text-text-primary"
          style={{ fontFamily: "Sora, sans-serif" }}
        >
          Dashboard
        </h1>
        <p className="text-text-secondary text-[13px] mt-0.5">
          Welcome back. Here&apos;s your overview for today.
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">
        {metrics.map((m, i) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className={`card p-4 animate-fade-in stagger-${i + 1}`}
              style={{ opacity: 0 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ background: m.bg }}
                >
                  <Icon size={18} style={{ color: m.color }} />
                </div>
                <TrendingUp size={12} className="text-text-muted" />
              </div>
              <p
                className="text-xl lg:text-2xl font-bold text-text-primary leading-none mb-1"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {m.value}
              </p>
              <p className="text-[11px] lg:text-[12px] text-text-secondary">{m.label}</p>
              <p className="text-[10px] text-text-muted mt-1.5 flex items-center gap-1">
                <Clock size={9} />
                {m.trend}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        {/* Recent Students */}
        <div className="lg:col-span-2 card animate-fade-in stagger-3" style={{ opacity: 0 }}>
          <div className="flex items-center justify-between p-4 pb-0">
            <h2
              className="text-[14px] font-semibold text-text-primary"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Recent Students
            </h2>
            <Link
              href="/students"
              className="text-[12px] text-primary font-semibold flex items-center gap-1 no-underline hover:gap-2 transition-all"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              View All <ArrowRight size={13} />
            </Link>
          </div>
          <div className="p-4">
            {/* Mobile Card View */}
            <div className="lg:hidden space-y-2">
              {recentStudents.map((s) => (
                <Link
                  key={s.id}
                  href={`/students/${s.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border-light hover:border-primary/20 hover:bg-primary-50 transition-all no-underline"
                >
                  <div className="w-9 h-9 rounded-full bg-primary-light flex items-center justify-center flex-shrink-0">
                    <span className="text-[11px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                      {s.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-text-primary truncate">{s.fullName}</p>
                    <p className="text-[11px] text-text-muted truncate">{s.internship || "—"}</p>
                  </div>
                  <span className={`badge badge-${s.status.toLowerCase()}`}>
                    {s.status}
                  </span>
                </Link>
              ))}
            </div>

            {/* Desktop Table */}
            <table className="w-full hidden lg:table">
              <thead>
                <tr className="border-b border-border-light">
                  <th className="text-left text-[10px] font-bold text-text-muted uppercase tracking-wider pb-2.5 pr-4" style={{ fontFamily: "Sora, sans-serif" }}>
                    Student
                  </th>
                  <th className="text-left text-[10px] font-bold text-text-muted uppercase tracking-wider pb-2.5 pr-4" style={{ fontFamily: "Sora, sans-serif" }}>
                    Internship
                  </th>
                  <th className="text-left text-[10px] font-bold text-text-muted uppercase tracking-wider pb-2.5" style={{ fontFamily: "Sora, sans-serif" }}>
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentStudents.map((s) => (
                  <tr key={s.id} className="table-row border-b border-border-light last:border-0">
                    <td className="py-2.5 pr-4">
                      <Link href={`/students/${s.id}`} className="no-underline">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-primary-light flex items-center justify-center flex-shrink-0">
                            <span className="text-[10px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                              {s.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <p className="text-[12px] font-medium text-text-primary">{s.fullName}</p>
                            <p className="text-[10px] text-text-muted">{s.college}</p>
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4 text-[12px] text-text-secondary">
                      {s.internship || "—"}
                    </td>
                    <td className="py-2.5">
                      <span className={`badge badge-${s.status.toLowerCase()}`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Quick Actions */}
          <div className="card p-4 animate-fade-in stagger-4" style={{ opacity: 0 }}>
            <h2
              className="text-[14px] font-semibold text-text-primary mb-3"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              <Link href="/students/add" className="btn-primary no-underline text-[12px] py-2.5">
                <Users size={15} /> Add Student
              </Link>
              <Link href="/attendance" className="btn-secondary no-underline text-[12px] py-2.5">
                <ClipboardCheck size={15} /> Mark Attendance
              </Link>
            </div>
          </div>

          {/* Pending Completions Alert */}
          {pendingCompletions.length > 0 && (
            <div className="card p-4 border-warning/30 animate-fade-in stagger-5" style={{ opacity: 0 }}>
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle size={15} className="text-warning" />
                <h3
                  className="text-[13px] font-semibold text-warning"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Ending Soon
                </h3>
              </div>
              <div className="space-y-1.5">
                {pendingCompletions.slice(0, 3).map((s) => {
                  const daysLeft = Math.ceil(
                    (new Date(s.endDate).getTime() - Date.now()) /
                      (1000 * 60 * 60 * 24)
                  );
                  return (
                    <Link
                      key={s.id}
                      href={`/students/${s.id}`}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-warning-light/50 no-underline hover:bg-warning-light transition-colors"
                    >
                      <span className="text-[12px] font-medium text-text-primary truncate pr-2">
                        {s.fullName}
                      </span>
                      <span className="text-[10px] font-bold text-warning flex-shrink-0">
                        {daysLeft}d left
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Status Breakdown */}
          <div className="card p-4 animate-fade-in stagger-5" style={{ opacity: 0 }}>
            <h2
              className="text-[14px] font-semibold text-text-primary mb-3"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Status Breakdown
            </h2>
            <div className="space-y-3">
              {[
                { label: "Active", count: activeStudents.length, color: "#059669" },
                { label: "Pending", count: pendingStudents.length, color: "#D97706" },
                { label: "Completed", count: completedStudents.length, color: "#0D47A1" },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-text-secondary font-medium">{item.label}</span>
                    <span className="font-bold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                      {item.count}
                    </span>
                  </div>
                  <div className="h-1.5 bg-border-light rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${students.length ? (item.count / students.length) * 100 : 0}%`,
                        background: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
