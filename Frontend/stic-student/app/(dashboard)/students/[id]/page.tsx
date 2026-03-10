"use client";

import { useState, useEffect, use, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { InternshipRecord, AttendanceLog } from "@/lib/types";
import {
  ArrowLeft,
  Mail,
  GraduationCap,
  Calendar,
  Clock,
  FileText,
  Download,
  Edit3,
  Save,
  X,
  ClipboardCheck,
  Award,
  Building2,
  Trash2,
  Briefcase,
  CheckCircle,
  DollarSign,
  ExternalLink,
} from "lucide-react";
import { jsPDF } from "jspdf";

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  internshipId: number;
}

function DocumentsModal({ isOpen, onClose, internshipId }: DocumentModalProps) {
  const [documents, setDocuments] = useState<{
    offer_letter_url: string | null;
    signed_offer_url: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && internshipId) {
      const loadDocuments = async () => {
        try {
          setLoading(true);
          const docs = await api.getInternshipDocuments(internshipId);
          setDocuments(docs);
        } catch (err) {
          console.error("Failed to load documents:", err);
        } finally {
          setLoading(false);
        }
      };
      loadDocuments();
    }
  }, [isOpen, internshipId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div className="bg-surface rounded-xl shadow-2xl max-w-md w-full border border-border overflow-hidden animate-scale-in">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-[15px] font-bold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
            Internship Documents
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-border-light transition-all border-0 bg-transparent cursor-pointer"
          >
            <X size={18} className="text-text-muted" />
          </button>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Offer Letter */}
              <div className="p-4 rounded-lg border border-border bg-background/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[12px] font-semibold text-text-primary mb-0.5">
                      Offer Letter (Generated)
                    </p>
                    <p className="text-[10px] text-text-muted">
                      Original generated offer letter
                    </p>
                  </div>
                  {documents?.offer_letter_url ? (
                    <a
                      href={documents.offer_letter_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary py-1.5 px-3 text-[11px] no-underline"
                    >
                      <ExternalLink size={12} /> View
                    </a>
                  ) : (
                    <span className="text-[11px] text-text-muted italic">Not available</span>
                  )}
                </div>
              </div>

              {/* Signed Offer */}
              <div className="p-4 rounded-lg border border-border bg-background/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[12px] font-semibold text-text-primary mb-0.5">
                      Signed Offer Letter
                    </p>
                    <p className="text-[10px] text-text-muted">
                      Admin uploaded signed copy
                    </p>
                  </div>
                  {documents?.signed_offer_url ? (
                    <a
                      href={documents.signed_offer_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary py-1.5 px-3 text-[11px] no-underline"
                    >
                      <ExternalLink size={12} /> View
                    </a>
                  ) : (
                    <span className="text-[11px] text-text-muted italic">Not uploaded yet</span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border bg-background/30">
          <button onClick={onClose} className="btn-secondary w-full">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, dispatch, loadStudents } = useApp();

  const student = state.students.find((s) => s.id === id);

  const [studentAttendance, setStudentAttendance] = useState<AttendanceLog[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [internships, setInternships] = useState<InternshipRecord[]>([]);
  const [loadingInternships, setLoadingInternships] = useState(true);
  const [departments, setDepartments] = useState<{ id: number; deptname: string }[]>([]);
  const [organizations, setOrganizations] = useState<{ id: number; collegename: string }[]>([]);
  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [selectedInternshipId, setSelectedInternshipId] = useState<number | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    enrollmentId: "",
    internship: "",
    startDate: "",
    endDate: "",
    deptid: "",
    collegeid: "",
    stipend: "no" as "yes" | "no",
    status: "Active" as "Pending" | "Active" | "Completed",
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [depts, orgs] = await Promise.all([
          api.getDepartments(),
          api.getOrganizations(),
        ]);
        setDepartments(depts);
        setOrganizations(orgs);
      } catch (err) {
        console.error("Failed to load form data:", err);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const loadInternships = async () => {
      try {
        setLoadingInternships(true);
        const data = await api.getInternshipsByStudent(id);
        setInternships(data);
      } catch (err) {
        console.error("Failed to load internships:", err);
      } finally {
        setLoadingInternships(false);
      }
    };

    const loadAttendance = async () => {
      try {
        const logs = await api.getAttendanceByStudent(id);
        setStudentAttendance(logs);
      } catch (err) {
        console.error("Failed to load attendance:", err);
      }
    };

    if (id) {
      loadInternships();
      loadAttendance();
    }
  }, [id]);

  useEffect(() => {
    if (student && departments.length > 0 && organizations.length > 0) {
      const deptMatch = departments.find((d) => d.deptname === student.department);
      const orgMatch = organizations.find((o) => o.collegename === student.college);
      setForm({
        fullName: student.fullName,
        email: student.email,
        enrollmentId: student.enrollmentId,
        internship: student.internship || "",
        startDate: student.startDate,
        endDate: student.endDate,
        deptid: deptMatch?.id.toString() ?? "",
        collegeid: orgMatch?.id.toString() ?? "",
        stipend: student.stipend ? "yes" : "no",
        status: student.status,
      });
    }
    if (searchParams.get("edit") === "true") {
      setEditing(true);
    }
  }, [student, searchParams, departments, organizations]);

  // Build full attendance: all weekdays from startDate → min(endDate, today)
  // Unmarked weekdays count as absent
  // NOTE: Must be before early returns to maintain hook order
  const fullAttendance = useMemo(() => {
    if (!student) return [];
    const start = student.startDate ? new Date(student.startDate + "T00:00:00") : null;
    const end = student.endDate ? new Date(student.endDate + "T00:00:00") : null;
    if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) {
      return studentAttendance;
    }

    const markedMap = new Map<string, AttendanceLog>();
    studentAttendance.forEach((a) => markedMap.set(a.date, a));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoff = end < today ? end : today;

    const result: AttendanceLog[] = [];
    let virtualId = -1;
    const cur = new Date(start);
    cur.setHours(0, 0, 0, 0);

    while (cur <= cutoff) {
      const day = cur.getDay();
      const yyyy = cur.getFullYear();
      const mm = String(cur.getMonth() + 1).padStart(2, "0");
      const dd = String(cur.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;
      const existing = markedMap.get(dateStr);

      if (day !== 0 && day !== 6) {
        if (existing) {
          result.push(existing);
          markedMap.delete(dateStr);
        } else {
          result.push({ id: virtualId--, studentId: id, date: dateStr, isPresent: false });
        }
      } else if (existing) {
        result.push(existing);
        markedMap.delete(dateStr);
      }
      cur.setDate(cur.getDate() + 1);
    }
    return result;
  }, [student, studentAttendance, id]);

  const presentDays = fullAttendance.filter((a) => a.isPresent).length;
  const totalDays = fullAttendance.length;
  const attendanceRate = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-text-muted">
        <p className="text-[14px] font-medium" style={{ fontFamily: "Sora, sans-serif" }}>
          Student not found
        </p>
        <Link href="/students" className="btn-primary mt-4 no-underline">
          Back to Students
        </Link>
      </div>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const updatedStudent = await api.updateStudentWithInternship(id, {
        name: form.fullName,
        regno: form.enrollmentId,
        idno: student.enrollmentId,
        email: form.email,
        passoutyear: new Date().getFullYear() + 4,
        deptid: parseInt(form.deptid) || 1,
        collegename: parseInt(form.collegeid) || 1,
        project_id: student.projectId || undefined,
        stipend: form.stipend === "yes",
        internship_status: form.status !== "Completed",
        start_date: form.startDate,
        end_date: form.endDate,
      });

      dispatch({ type: "UPDATE_STUDENT", payload: updatedStudent });
      await loadStudents();
      setEditing(false);
      router.replace(`/students/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update student");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this student?")) return;
    setDeleting(true);
    try {
      await api.deleteStudent(id);
      dispatch({ type: "DELETE_STUDENT", payload: id });
      router.push("/students");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete student");
      setDeleting(false);
    }
  };

  const generateLetter = (type: "offer" | "completion") => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = 25;
    let y = 30;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(21, 101, 192);
    doc.text("SRI SAIRAM TECHNO INCUBATOR FOUNDATION", pageWidth / 2, y, { align: "center" });
    y += 8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("Chennai, Tamil Nadu, India", pageWidth / 2, y, { align: "center" });
    y += 5;
    doc.text("www.sairamtechnoincubator.com", pageWidth / 2, y, { align: "center" });
    y += 10;

    doc.setDrawColor(21, 101, 192);
    doc.setLineWidth(0.5);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 15;

    doc.setTextColor(30, 30, 30);

    const dateStr = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
    doc.setFontSize(10);
    doc.text(`Date: ${dateStr}`, marginX, y);
    y += 5;
    doc.text(`Ref: STIC/${new Date().getFullYear()}/${student.id.toUpperCase()}`, marginX, y);
    y += 15;

    if (type === "offer") {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(21, 101, 192);
      doc.text("INTERNSHIP OFFER LETTER", pageWidth / 2, y, { align: "center" });
      y += 15;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text(`Dear ${student.fullName},`, marginX, y);
      y += 10;

      const offerBody = `We are pleased to offer you an internship position at Sri Sairam Techno Incubator Foundation as a ${student.internship || "Intern"} intern.`;
      const splitOffer = doc.splitTextToSize(offerBody, pageWidth - 2 * marginX);
      doc.text(splitOffer, marginX, y);
      y += splitOffer.length * 6 + 8;

      doc.setFont("helvetica", "bold");
      doc.text("Internship Details:", marginX, y);
      y += 8;
      doc.setFont("helvetica", "normal");

      const details: [string, string][] = [
        ["Position", student.internship || "Intern"],
        ["Start Date", new Date(student.startDate).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })],
        ["End Date", new Date(student.endDate).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })],
        ["Status", student.status],
      ];

      details.forEach(([key, val]) => {
        doc.setFont("helvetica", "bold");
        doc.text(`${key}:`, marginX + 5, y);
        doc.setFont("helvetica", "normal");
        doc.text(val, marginX + 45, y);
        y += 7;
      });
      y += 8;

      const terms = `This internship is subject to the terms and conditions of Sri Sairam Techno Incubator Foundation. You are expected to maintain professional conduct throughout.`;
      const splitTerms = doc.splitTextToSize(terms, pageWidth - 2 * marginX);
      doc.text(splitTerms, marginX, y);
      y += splitTerms.length * 6 + 8;

      doc.text("We look forward to having you on our team.", marginX, y);
    } else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(21, 101, 192);
      doc.text("INTERNSHIP COMPLETION CERTIFICATE", pageWidth / 2, y, { align: "center" });
      y += 15;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);

      const body1 = `This is to certify that ${student.fullName} (${student.enrollmentId}) from ${student.college} has successfully completed their internship at Sri Sairam Techno Incubator Foundation.`;
      const split1 = doc.splitTextToSize(body1, pageWidth - 2 * marginX);
      doc.text(split1, marginX, y);
      y += split1.length * 6 + 8;

      doc.setFont("helvetica", "bold");
      doc.text("Internship Details:", marginX, y);
      y += 8;
      doc.setFont("helvetica", "normal");

      const details: [string, string][] = [
        ["Position", student.internship || "Intern"],
        ["Duration", `${new Date(student.startDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} to ${new Date(student.endDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`],
        ["Attendance", `${presentDays} of ${totalDays} days (${attendanceRate}%)`],
      ];

      details.forEach(([key, val]) => {
        doc.setFont("helvetica", "bold");
        doc.text(`${key}:`, marginX + 5, y);
        doc.setFont("helvetica", "normal");
        doc.text(val, marginX + 45, y);
        y += 7;
      });
      y += 8;

      const body2 = `During the internship, ${student.fullName} demonstrated dedication and professional conduct. We wish them the very best in their future endeavors.`;
      const split2 = doc.splitTextToSize(body2, pageWidth - 2 * marginX);
      doc.text(split2, marginX, y);
    }

    y += 30;
    doc.text("Warm regards,", marginX, y);
    y += 12;
    doc.setFont("helvetica", "bold");
    doc.text("Administrator", marginX, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Sri Sairam Techno Incubator Foundation", marginX, y);

    const filename = `${type}_letter_${student.fullName.replace(/\s+/g, "_")}.pdf`;
    doc.save(filename);

    const urlKey = type === "offer" ? "offerLetterUrl" : "completionLetterUrl";
    dispatch({
      type: "UPDATE_STUDENT",
      payload: { ...student, [urlKey]: `generated://${filename}` },
    });
  };

  const initials = student.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2);

  return (
    <div className="max-w-[800px] mx-auto">
      {error && (
        <div className="mb-4 p-3 bg-danger-light rounded-lg text-danger text-[13px] font-medium animate-fade-in">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-5 animate-fade-in">
        <Link
          href="/students"
          className="p-2 rounded-lg border border-border hover:bg-surface transition-all no-underline text-text-secondary"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1">
          <h1
            className="text-xl font-bold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Student Profile
          </h1>
        </div>
        {!editing ? (
          <div className="flex gap-2">
            <button onClick={() => setEditing(true)} className="btn-secondary py-2 px-3 text-[12px]">
              <Edit3 size={14} /> Edit
            </button>
            <button onClick={handleDelete} disabled={deleting} className="btn-secondary py-2 px-3 text-[12px] text-danger hover:bg-danger-light">
              {deleting ? <div className="w-3 h-3 border-2 border-danger/30 border-t-danger rounded-full animate-spin" /> : <Trash2 size={14} />}
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary py-2 px-3 text-[12px]">
              {saving ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={14} />}
              {saving ? "Saving..." : "Save"}
            </button>
            <button onClick={() => { setEditing(false); setError(""); router.replace(`/students/${id}`); }} className="btn-secondary py-2 px-3 text-[12px]">
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Profile Card */}
      <div className="card p-4 lg:p-5 mb-4 animate-fade-in stagger-1" style={{ opacity: 0 }}>
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-light to-primary-50 flex items-center justify-center flex-shrink-0 border border-primary/10">
            <span
              className="text-lg font-bold text-primary"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              {initials}
            </span>
          </div>
          <div className="flex-1 w-full">
            {editing ? (
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-field text-lg font-bold mb-2"
                style={{ fontFamily: "Sora, sans-serif" }}
              />
            ) : (
              <h2
                className="text-lg lg:text-xl font-bold text-text-primary mb-1"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {student.fullName}
              </h2>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px]">
              <span className="flex items-center gap-1.5 text-text-secondary">
                <Mail size={12} className="text-text-muted" />
                {editing ? (
                  <input
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-field py-1 px-2 text-[12px] w-48"
                  />
                ) : student.email}
              </span>
              <span className="flex items-center gap-1.5 text-text-secondary">
                <GraduationCap size={12} className="text-text-muted" />
                {editing ? (
                  <select
                    value={form.collegeid}
                    onChange={(e) => setForm({ ...form, collegeid: e.target.value })}
                    className="input-field py-1 px-2 text-[12px] w-48"
                  >
                    <option value="">Select college</option>
                    {organizations.map((o) => (
                      <option key={o.id} value={o.id}>{o.collegename}</option>
                    ))}
                  </select>
                ) : student.college}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              {editing ? (
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as "Pending" | "Active" | "Completed" })}
                  className="input-field py-1 px-2 text-[12px] w-28"
                >
                  <option value="Pending">Pending</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                </select>
              ) : (
                <span className={`badge badge-${student.status.toLowerCase()}`}>
                  {student.status}
                </span>
              )}
              <span className="text-[11px] text-text-muted">ID: {student.enrollmentId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="card p-4 animate-fade-in stagger-2" style={{ opacity: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <Building2 size={14} className="text-primary" />
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
              Internship
            </span>
          </div>
          {editing ? (
            <div className="space-y-2">
              <input
                value={form.internship}
                onChange={(e) => setForm({ ...form, internship: e.target.value })}
                className="input-field text-[12px] py-1.5"
                placeholder="e.g. In-Plant Training"
              />
              <select
                value={form.deptid}
                onChange={(e) => setForm({ ...form, deptid: e.target.value })}
                className="input-field text-[12px] py-1.5"
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.deptname}</option>
                ))}
              </select>
              <div className="flex gap-3 mt-1">
                <label className="flex items-center gap-1.5 cursor-pointer text-[12px] text-text-primary">
                  <input
                    type="radio"
                    name="edit-stipend"
                    value="yes"
                    checked={form.stipend === "yes"}
                    onChange={() => setForm({ ...form, stipend: "yes" })}
                    className="accent-primary"
                  />
                  Stipend: Yes
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-[12px] text-text-primary">
                  <input
                    type="radio"
                    name="edit-stipend"
                    value="no"
                    checked={form.stipend === "no"}
                    onChange={() => setForm({ ...form, stipend: "no" })}
                    className="accent-primary"
                  />
                  No
                </label>
              </div>
            </div>
          ) : (
            <>
              <p className="text-[13px] font-semibold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                {student.internship || "—"}
              </p>
              {student.department && (
                <p className="text-[11px] text-text-muted mt-0.5">{student.department}</p>
              )}
              <p className="text-[11px] text-text-muted mt-0.5">
                Stipend: {student.stipend ? "Yes" : "No"}
              </p>
            </>
          )}
        </div>

        <div className="card p-4 animate-fade-in stagger-3" style={{ opacity: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={14} className="text-primary" />
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
              Duration
            </span>
          </div>
          {editing ? (
            <div className="space-y-1.5">
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input-field text-[11px] py-1"
              />
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="input-field text-[11px] py-1"
              />
            </div>
          ) : (
            <>
              <p className="text-[12px] text-text-secondary">
                {new Date(student.startDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                {" → "}
                {new Date(student.endDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
              </p>
              <p className="text-[10px] text-text-muted mt-1 flex items-center gap-1">
                <Clock size={9} />
                {Math.ceil((new Date(student.endDate).getTime() - new Date(student.startDate).getTime()) / (1000 * 60 * 60 * 24))} days
              </p>
            </>
          )}
        </div>

        <div className="card p-4 animate-fade-in stagger-4" style={{ opacity: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <ClipboardCheck size={14} className="text-primary" />
            <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider" style={{ fontFamily: "Sora, sans-serif" }}>
              Attendance
            </span>
          </div>
          <p className="text-xl font-bold text-text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
            {attendanceRate}%
          </p>
          <p className="text-[10px] text-text-muted">
            {presentDays}/{totalDays} days
          </p>
          <Link
            href={`/attendance/${student.id}`}
            className="text-[11px] text-primary font-semibold mt-1 inline-block no-underline hover:underline"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            View History →
          </Link>
        </div>
      </div>

      {/* Internship History */}
      <div className="card p-4 lg:p-5 mb-4 animate-fade-in stagger-5" style={{ opacity: 0 }}>
        <div className="flex items-center gap-2 mb-4">
          <Briefcase size={16} className="text-primary" />
          <h2
            className="text-[14px] font-semibold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Internship History
          </h2>
          {internships.length > 0 && (
            <span className="ml-auto text-[11px] text-text-muted">
              {internships.length} {internships.length === 1 ? "internship" : "internships"}
            </span>
          )}
        </div>

        {loadingInternships ? (
          <div className="text-center py-8">
            <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
          </div>
        ) : internships.length === 0 ? (
          <div className="text-center py-8 text-text-muted">
            <Briefcase size={32} strokeWidth={1.2} className="mx-auto mb-2 opacity-40" />
            <p className="text-[12px]" style={{ fontFamily: "Sora, sans-serif" }}>
              No internship history yet
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {internships.map((internship, idx) => (
              <div
                key={internship.id}
                className="p-4 rounded-lg border border-border-light hover:border-primary/20 transition-all bg-background/50"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3
                        className="text-[13px] font-semibold text-text-primary"
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        Internship #{internships.length - idx} — {internship.project_name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          internship.state === "active"
                            ? "bg-success-light text-success"
                            : internship.state === "pending"
                            ? "bg-warning-light text-warning"
                            : "bg-border-light text-text-muted"
                        }`}
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        {internship.state === "active"
                          ? "Active"
                          : internship.state === "pending"
                          ? "Pending"
                          : "Completed"}
                      </span>
                      {internship.project_status && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-primary-light text-primary"
                          style={{ fontFamily: "Sora, sans-serif" }}
                        >
                          Project Active
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] text-text-secondary">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={11} className="text-text-muted flex-shrink-0" />
                        <span>
                          {new Date(internship.start_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                          {" - "}
                          {new Date(internship.end_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={11} className="text-text-muted flex-shrink-0" />
                        <span>
                          {Math.ceil(
                            (new Date(internship.end_date).getTime() -
                              new Date(internship.start_date).getTime()) /
                              (1000 * 60 * 60 * 24)
                          )}{" "}
                          days
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <DollarSign size={11} className="text-text-muted flex-shrink-0" />
                        <span>{internship.stipend ? "Stipend" : "No Stipend"}</span>
                      </div>
                    </div>
                    {/* View Documents Button */}
                    {(internship.offer_letter_url || internship.signed_offer_url) && (
                      <button
                        onClick={() => {
                          setSelectedInternshipId(internship.id);
                          setDocumentModalOpen(true);
                        }}
                        className="mt-2 btn-secondary py-1.5 px-3 text-[11px] w-full"
                      >
                        <FileText size={12} /> View Documents
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Document Generation */}
      <div className="card p-4 lg:p-5 animate-fade-in stagger-6" style={{ opacity: 0 }}>
        <div className="flex items-center gap-2 mb-4">
          <Award size={16} className="text-primary" />
          <h2
            className="text-[14px] font-semibold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Document Generation
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Offer Letter */}
          <div className="p-4 rounded-xl border border-primary/20 bg-primary-50/30">
            <div className="flex items-center gap-2 mb-2">
              <FileText size={16} className="text-primary" />
              <h3
                className="text-[13px] font-semibold text-text-primary"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Offer Letter
              </h3>
            </div>
            <p className="text-[11px] text-text-secondary mb-3">
              Official internship offer with details.
            </p>
            {student.offerLetterUrl ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-success font-semibold">✓ Generated</span>
                <a
                  href={student.offerLetterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary py-1.5 px-2.5 text-[11px] no-underline inline-flex items-center gap-1"
                >
                  <Download size={12} /> Download
                </a>
              </div>
            ) : (
              <p className="text-[11px] text-text-muted italic">
                Generate from the Students page workflow.
              </p>
            )}
          </div>

          {/* Signed Offer */}
          <div className="p-4 rounded-xl border border-success/20 bg-success-light/30">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle size={16} className="text-success" />
              <h3
                className="text-[13px] font-semibold text-text-primary"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Signed Offer
              </h3>
            </div>
            <p className="text-[11px] text-text-secondary mb-3">
              Admin-uploaded signed copy.
            </p>
            {student.signedOfferUrl ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-success font-semibold">✓ Uploaded</span>
                <a
                  href={student.signedOfferUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary py-1.5 px-2.5 text-[11px] no-underline inline-flex items-center gap-1"
                >
                  <Download size={12} /> Download
                </a>
              </div>
            ) : (
              <p className="text-[11px] text-text-muted italic">
                Not uploaded yet.
              </p>
            )}
          </div>

          {/* Completion Letter */}
          <div className="p-4 rounded-xl border border-accent/20 bg-accent-light/30">
            <div className="flex items-center gap-2 mb-2">
              <Award size={16} className="text-accent" />
              <h3
                className="text-[13px] font-semibold text-text-primary"
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                Completion Certificate
              </h3>
            </div>
            <p className="text-[11px] text-text-secondary mb-3">
              Certificate with attendance details.
            </p>
            {student.status !== "Active" && student.status !== "Completed" ? (
              <p className="text-[11px] text-text-muted italic">
                For Active/Completed interns only.
              </p>
            ) : student.completionLetterUrl ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-success font-semibold">✓ Generated</span>
                <button
                  onClick={() => generateLetter("completion")}
                  className="btn-secondary py-1.5 px-2.5 text-[11px]"
                >
                  <Download size={12} /> Regenerate
                </button>
              </div>
            ) : (
              <button
                onClick={() => generateLetter("completion")}
                className="btn-accent py-2 px-3 text-[12px]"
              >
                <Award size={14} /> Generate
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Documents Modal */}
      {selectedInternshipId && (
        <DocumentsModal
          isOpen={documentModalOpen}
          onClose={() => {
            setDocumentModalOpen(false);
            setSelectedInternshipId(null);
          }}
          internshipId={selectedInternshipId}
        />
      )}
    </div>
  );
}
