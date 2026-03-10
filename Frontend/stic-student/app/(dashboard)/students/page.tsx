"use client";

import { useState } from "react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Users,
  ChevronRight,
  Upload,
  X,
  Loader2,
  FileText,
  CheckCircle,
  FileCheck,
} from "lucide-react";
import UploadSignedOfferModal from "@/components/UploadSignedOfferModal";

export default function StudentsPage() {
  const { state, dispatch, loadStudents } = useApp();
  const { students } = state;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedInternship, setSelectedInternship] = useState<{ id: number; name: string } | null>(null);
  const [activating, setActivating] = useState<string | null>(null);
  const [regeneratingOffer, setRegeneratingOffer] = useState<string | null>(null);

  const filtered = students.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.enrollmentId.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All" || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleDelete = async (id: string) => {
    try {
      await api.deleteStudent(id);
      dispatch({ type: "DELETE_STUDENT", payload: id });
      setDeleteConfirm(null);
    } catch (error) {
      console.error("Failed to delete student:", error);
      alert(error instanceof Error ? error.message : "Failed to delete student");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.csv')) {
        setUploadError("Please select a CSV file");
        return;
      }
      setSelectedFile(file);
      setUploadError("");
    }
  };

  const handleBulkUpload = async () => {
    if (!selectedFile) {
      setUploadError("Please select a file");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");
    setUploadWarnings([]);

    try {
      const result = await api.bulkUploadCSV(selectedFile);
      setUploadSuccess(`Successfully uploaded ${result.count} students`);
      
      if (result.warnings && result.warnings.length > 0) {
        setUploadWarnings(result.warnings);
      }
      
      setSelectedFile(null);
      await loadStudents();
      
      setTimeout(() => {
        if (!result.warnings || result.warnings.length === 0) {
          setShowBulkUpload(false);
          setUploadSuccess("");
        }
      }, 3000);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload students");
    } finally {
      setUploading(false);
    }
  };

  const handleOpenUploadModal = (internshipId: number, studentName: string) => {
    setSelectedInternship({ id: internshipId, name: studentName });
    setUploadModalOpen(true);
  };

  const handleCloseUploadModal = () => {
    setUploadModalOpen(false);
    setSelectedInternship(null);
  };

  const handleUploadSuccess = async () => {
    await loadStudents();
  };

  const handleActivateInternship = async (internshipId: number) => {
    if (!confirm("Are you sure you want to activate this internship? This will mark the student as Active.")) {
      return;
    }

    setActivating(String(internshipId));
    try {
      await api.activateInternship(internshipId);
      await loadStudents();
      alert("Internship activated successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to activate internship");
    } finally {
      setActivating(null);
    }
  };

  const handleCompleteInternship = async (internshipId: number) => {
    // Find the student to check end date
    const student = students.find((s) => s.internshipId === internshipId);
    if (student && student.endDate) {
      const endDate = new Date(student.endDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      endDate.setHours(0, 0, 0, 0);
      if (today < endDate) {
        alert(
          `Cannot mark as completed yet. The internship period ends on ${endDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}. You can only mark it as completed on or after the end date.`
        );
        return;
      }
    }

    if (!confirm("Are you sure you want to mark this internship as completed?")) {
      return;
    }

    try {
      await api.completeInternship(internshipId);
      await loadStudents();
      alert("Internship marked as completed!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to complete internship");
    }
  };

  const handleRegenerateOffer = async (internshipId: number) => {
    if (!confirm("Regenerate offer letter? This will replace any existing offer letter.")) {
      return;
    }

    setRegeneratingOffer(String(internshipId));
    try {
      const offerResponse = await api.generateOfferLetter(internshipId);
      
      // Download via direct link navigation (avoids CORS issues with S3 presigned URLs)
      const link = document.createElement('a');
      link.href = offerResponse.offer_letter_url;
      link.download = `offer-letter-${internshipId}.pdf`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      await loadStudents();
      alert("Offer letter generated and downloaded successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to generate offer letter.");
    } finally {
      setRegeneratingOffer(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 animate-fade-in">
        <div>
          <h1
            className="text-xl lg:text-2xl font-bold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Students
          </h1>
          <p className="text-text-secondary text-[13px] mt-0.5">
            Manage all intern records
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowBulkUpload(true)}
            className="btn-secondary flex items-center gap-2"
          >
            <Upload size={16} /> Bulk Upload
          </button>
          <Link href="/students/add" className="btn-primary no-underline">
            <Plus size={16} /> Add Intern
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-3 lg:p-4 mb-4 animate-fade-in stagger-1" style={{ opacity: 0 }}>
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="text"
              placeholder="    Search name, email, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 text-[13px]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {["All", "Active", "Pending", "Completed"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`
                  px-3 py-2 rounded-lg text-[12px] font-semibold border-0 cursor-pointer transition-all whitespace-nowrap
                  ${
                    statusFilter === s
                      ? "bg-gradient-to-r from-primary to-primary-vivid text-white shadow-sm"
                      : "bg-background text-text-secondary hover:bg-border-light"
                  }
                `}
                style={{ fontFamily: "Sora, sans-serif" }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="card animate-fade-in stagger-2" style={{ opacity: 0 }}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 lg:py-16 text-text-muted">
            <Users size={36} strokeWidth={1.2} className="mb-3 opacity-40" />
            <p className="text-[14px] font-medium" style={{ fontFamily: "Sora, sans-serif" }}>
              No students found
            </p>
            <p className="text-[12px] mt-1">
              {search || statusFilter !== "All"
                ? "Try adjusting your filters"
                : "Add your first student to get started"}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="lg:hidden p-3 space-y-2">
              {filtered.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-lg border border-border-light hover:border-primary/20 transition-all"
                >
                  <Link
                    href={`/students/${s.id}`}
                    className="flex items-center gap-3 no-underline mb-2"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary-light flex items-center justify-center flex-shrink-0">
                      <span className="text-[12px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                        {s.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-text-primary truncate">{s.fullName}</p>
                      <p className="text-[11px] text-text-muted truncate">{s.enrollmentId} · {s.college}</p>
                    </div>
                    <ChevronRight size={16} className="text-text-muted" />
                  </Link>
                  <div className="flex items-center justify-between pt-2 border-t border-border-light">
                    <div className="flex items-center gap-2">
                      <span className={`badge badge-${s.status.toLowerCase()}`}>
                        {s.status}
                      </span>
                      <span className="text-[11px] text-text-muted">
                        {s.internship}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/students/${s.id}`}
                        className="p-1.5 rounded text-text-muted hover:text-primary hover:bg-primary-50 transition-all no-underline"
                        title="View"
                      >
                        <Eye size={14} />
                      </Link>
                      
                      {/* Pending: Generate offer if none exists */}
                      {s.internshipState === 'pending' && !s.offerLetterUrl && s.internshipId && (
                        <button
                          onClick={() => handleRegenerateOffer(s.internshipId!)}
                          disabled={regeneratingOffer === String(s.internshipId)}
                          className="p-1.5 rounded text-text-muted hover:text-warning hover:bg-warning/10 transition-all border-0 bg-transparent cursor-pointer disabled:opacity-50"
                          title="Generate Offer Letter"
                        >
                          {regeneratingOffer === String(s.internshipId) ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <FileText size={14} />
                          )}
                        </button>
                      )}
                      
                      {/* Pending: Upload signed offer */}
                      {s.internshipState === 'pending' && s.offerLetterUrl && !s.signedOfferUrl && s.internshipId && (
                        <button
                          onClick={() => handleOpenUploadModal(s.internshipId!, s.fullName)}
                          className="p-1.5 rounded text-text-muted hover:text-accent hover:bg-accent-light transition-all border-0 bg-transparent cursor-pointer"
                          title="Upload Signed Offer"
                        >
                          <Upload size={14} />
                        </button>
                      )}
                      
                      {/* Pending: Activate after signed offer uploaded */}
                      {s.internshipState === 'pending' && s.signedOfferUrl && s.internshipId && (
                        <button
                          onClick={() => handleActivateInternship(s.internshipId!)}
                          disabled={activating === String(s.internshipId)}
                          className="p-1.5 rounded text-text-muted hover:text-success hover:bg-success-light transition-all border-0 bg-transparent cursor-pointer disabled:opacity-50"
                          title="Activate Internship"
                        >
                          {activating === String(s.internshipId) ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <CheckCircle size={14} />
                          )}
                        </button>
                      )}
                      
                      {/* Active: Complete */}
                      {s.internshipState === 'active' && s.internshipId && (
                        <button
                          onClick={() => handleCompleteInternship(s.internshipId!)}
                          className="p-1.5 rounded text-text-muted hover:text-primary hover:bg-primary-light transition-all border-0 bg-transparent cursor-pointer"
                          title="Mark as Completed"
                        >
                          <FileCheck size={14} />
                        </button>
                      )}
                      
                      {deleteConfirm === s.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDelete(s.id)}
                            className="text-[10px] font-bold text-white bg-danger px-2 py-1 rounded border-0 cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="text-[10px] font-bold text-text-secondary bg-border-light px-2 py-1 rounded border-0 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(s.id)}
                          className="p-1.5 rounded text-text-muted hover:text-danger hover:bg-danger-light transition-all border-0 bg-transparent cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {["Student", "College", "Internship", "Status", "Actions"].map((h) => (
                      <th
                        key={h}
                        className="text-left text-[10px] font-bold text-text-muted uppercase tracking-wider px-4 py-3"
                        style={{ fontFamily: "Sora, sans-serif" }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr
                      key={s.id}
                      className="table-row border-b border-border-light last:border-0"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center flex-shrink-0">
                            <span className="text-[11px] font-bold text-primary" style={{ fontFamily: "Sora, sans-serif" }}>
                              {s.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <p className="text-[12px] font-medium text-text-primary">{s.fullName}</p>
                            <p className="text-[10px] text-text-muted">{s.enrollmentId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-text-secondary max-w-[180px] truncate">
                        {s.college}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-text-secondary">
                        {s.internship}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge badge-${s.status.toLowerCase()}`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-0.5">
                          <Link
                            href={`/students/${s.id}`}
                            className="p-1.5 rounded text-text-muted hover:text-primary hover:bg-primary-50 transition-all no-underline"
                            title="View"
                          >
                            <Eye size={15} />
                          </Link>
                          
                          {/* Conditional Actions based on Internship State */}
                          {s.internshipState === 'pending' && !s.offerLetterUrl && s.internshipId && (
                            <button
                              onClick={() => handleRegenerateOffer(s.internshipId!)}
                              disabled={regeneratingOffer === String(s.internshipId)}
                              className="p-1.5 rounded text-text-muted hover:text-warning hover:bg-warning/10 transition-all border-0 bg-transparent cursor-pointer disabled:opacity-50"
                              title="Generate Offer Letter"
                            >
                              {regeneratingOffer === String(s.internshipId) ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <FileText size={15} />
                              )}
                            </button>
                          )}
                          
                          {s.internshipState === 'pending' && s.offerLetterUrl && !s.signedOfferUrl && s.internshipId && (
                            <button
                              onClick={() => handleOpenUploadModal(s.internshipId!, s.fullName)}
                              className="p-1.5 rounded text-text-muted hover:text-accent hover:bg-accent-light transition-all border-0 bg-transparent cursor-pointer"
                              title="Upload Signed Offer"
                            >
                              <Upload size={15} />
                            </button>
                          )}
                          
                          {s.internshipState === 'pending' && s.signedOfferUrl && s.internshipId && (
                            <button
                              onClick={() => handleActivateInternship(s.internshipId!)}
                              disabled={activating === String(s.internshipId)}
                              className="p-1.5 rounded text-text-muted hover:text-success hover:bg-success-light transition-all border-0 bg-transparent cursor-pointer disabled:opacity-50"
                              title="Activate Internship"
                            >
                              {activating === String(s.internshipId) ? (
                                <Loader2 size={15} className="animate-spin" />
                              ) : (
                                <CheckCircle size={15} />
                              )}
                            </button>
                          )}
                          
                          {s.internshipState === 'active' && s.internshipId && (
                            <button
                              onClick={() => handleCompleteInternship(s.internshipId!)}
                              className="p-1.5 rounded text-text-muted hover:text-primary hover:bg-primary-light transition-all border-0 bg-transparent cursor-pointer"
                              title="Mark as Completed"
                            >
                              <FileCheck size={15} />
                            </button>
                          )}
                          
                          {(s.internshipState === 'completed' || s.internshipState === null || !s.internshipId) && (
                            <Link
                              href={`/students/${s.id}?edit=true`}
                              className="p-1.5 rounded text-text-muted hover:text-accent hover:bg-accent-light transition-all no-underline"
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </Link>
                          )}
                          
                          {deleteConfirm === s.id ? (
                            <div className="flex items-center gap-1 ml-1">
                              <button
                                onClick={() => handleDelete(s.id)}
                                className="text-[10px] font-bold text-white bg-danger px-2 py-1 rounded border-0 cursor-pointer"
                                style={{ fontFamily: "Sora, sans-serif" }}
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(null)}
                                className="text-[10px] font-bold text-text-secondary bg-border-light px-2 py-1 rounded border-0 cursor-pointer"
                                style={{ fontFamily: "Sora, sans-serif" }}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirm(s.id)}
                              className="p-1.5 rounded text-text-muted hover:text-danger hover:bg-danger-light transition-all border-0 bg-transparent cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border-light">
            <p className="text-[11px] text-text-muted">
              Showing {filtered.length} of {students.length} students
            </p>
          </div>
        )}
      </div>

      {/* Bulk Upload Modal */}
      {showBulkUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-xl shadow-2xl w-full max-w-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-surface z-10">
              <div>
                <h2
                  className="text-[16px] font-bold text-text-primary"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Bulk Upload Students
                </h2>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Upload multiple students using CSV format
                </p>
              </div>
              <button
                onClick={() => {
                  setShowBulkUpload(false);
                  setSelectedFile(null);
                  setUploadError("");
                  setUploadSuccess("");
                  setUploadWarnings([]);
                  const input = document.getElementById('csv-file-upload') as HTMLInputElement;
                  if (input) input.value = '';
                }}
                className="p-1 rounded-lg hover:bg-border-light transition-all border-0 bg-transparent cursor-pointer"
                disabled={uploading}
              >
                <X size={18} className="text-text-muted" />
              </button>
            </div>

            <div className="p-5">
              {uploadError && (
                <div className="mb-4 p-3 bg-danger-light rounded-lg text-danger text-[13px] font-medium">
                  {uploadError}
                </div>
              )}

              {uploadSuccess && (
                <div className="mb-4 p-3 bg-success-light rounded-lg text-success text-[13px] font-medium">
                  {uploadSuccess}
                </div>
              )}

              {uploadWarnings.length > 0 && (
                <div className="mb-4 p-3 bg-warning-light rounded-lg border border-warning/30">
                  <h4 className="text-[12px] font-semibold text-warning mb-2" style={{ fontFamily: "Sora, sans-serif" }}>
                    Upload Warnings ({uploadWarnings.length})
                  </h4>
                  <div className="max-h-32 overflow-y-auto">
                    {uploadWarnings.map((warning, idx) => (
                      <p key={idx} className="text-[10px] text-text-secondary mb-1">
                        • {warning}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-4 p-4 bg-primary-light/20 rounded-lg border border-primary/20">
                <div className="flex items-start gap-2 mb-2">
                  <FileText size={16} className="text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <h4
                      className="text-[13px] font-semibold text-text-primary mb-1"
                      style={{ fontFamily: "Sora, sans-serif" }}
                    >
                      CSV Format Instructions
                    </h4>
                    <p className="text-[11px] text-text-secondary mb-2">
                      Upload a CSV file with the following columns (other details will be auto-filled):
                    </p>
                    <code className="block text-[10px] bg-background p-2 rounded font-mono text-text-primary overflow-x-auto">
                      regno,name,idno
                    </code>
                    <p className="text-[10px] text-text-muted mt-2">
                      Example:<br />
                      <code className="text-[9px] bg-background px-1 py-0.5 rounded font-mono">
                        SEC24SC030,John Doe,72782024TUCSC030
                      </code>
                    </p>
                    <p className="text-[10px] text-text-muted mt-1.5">
                      <strong>Note:</strong> The system will automatically fill email, passout year, department, and organization based on the enrollment ID format.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mb-5">
                <label className="label">CSV File *</label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="csv-file-upload"
                  disabled={uploading}
                />
                <label
                  htmlFor="csv-file-upload"
                  className="flex items-center justify-center gap-2 w-full p-6 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary hover:bg-primary-light/10 transition-all"
                >
                  {selectedFile ? (
                    <div className="flex items-center gap-2">
                      <FileText size={20} className="text-primary" />
                      <div className="text-left">
                        <p className="text-[13px] font-medium text-text-primary">{selectedFile.name}</p>
                        <p className="text-[10px] text-text-muted">
                          {(selectedFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload size={24} className="text-text-muted" />
                      <p className="text-[13px] font-medium text-text-secondary">
                        Click to select CSV file
                      </p>
                      <p className="text-[10px] text-text-muted">
                        or drag and drop
                      </p>
                    </div>
                  )}
                </label>
                {selectedFile && (
                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      const input = document.getElementById('csv-file-upload') as HTMLInputElement;
                      if (input) input.value = '';
                    }}
                    className="mt-2 text-[11px] text-danger hover:underline bg-transparent border-0 cursor-pointer"
                    disabled={uploading}
                  >
                    Remove file
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setShowBulkUpload(false);
                    setSelectedFile(null);
                    setUploadError("");
                    setUploadSuccess("");
                    setUploadWarnings([]);
                    const input = document.getElementById('csv-file-upload') as HTMLInputElement;
                    if (input) input.value = '';
                  }}
                  className="btn-secondary flex-1"
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkUpload}
                  className="btn-primary flex-1"
                  disabled={uploading || !selectedFile}
                >
                  {uploading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      Upload Students
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Signed Offer Modal */}
      {selectedInternship && (
        <UploadSignedOfferModal
          isOpen={uploadModalOpen}
          onClose={handleCloseUploadModal}
          internshipId={selectedInternship.id}
          studentName={selectedInternship.name}
          onSuccess={handleUploadSuccess}
        />
      )}
    </div>
  );
}
