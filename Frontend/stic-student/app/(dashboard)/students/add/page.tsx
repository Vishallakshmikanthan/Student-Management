"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { ArrowLeft, Save, UserPlus, Briefcase, Loader2, Search as SearchIcon } from "lucide-react";
import Link from "next/link";
import { Project, StudentSearchResult } from "@/lib/types";

export default function AddInternPage() {
  const router = useRouter();
  const { loadStudents } = useApp();

  const [form, setForm] = useState({
    studentId: "",
    studentName: "",
    projectId: "",
    startDate: "",
    endDate: "",
    stipend: false,
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<StudentSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await api.getProjects();
        setProjects(data.filter((p) => p.project_status)); // Only active projects
      } catch (err) {
        console.error("Failed to load projects:", err);
      }
    };
    loadProjects();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const performSearch = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const results = await api.searchStudents(query);
      setSearchResults(results);
      setShowResults(true);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setForm((prev) => ({ ...prev, studentId: "", studentName: "" }));

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  const handleSelectStudent = (student: StudentSearchResult) => {
    setForm((prev) => ({
      ...prev,
      studentId: String(student.id),
      studentName: student.name,
    }));
    setSearchQuery(student.name);
    setShowResults(false);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setForm((prev) => ({ ...prev, [name]: checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    if (!form.studentId) {
      setError("Please select a student from the search results");
      setSaving(false);
      return;
    }

    if (!form.projectId) {
      setError("Please select a project");
      setSaving(false);
      return;
    }

    try {
      // Create internship in pending state
      const internship = await api.createInternship({
        project_id: parseInt(form.projectId),
        stipend: form.stipend,
        status: true,
        start_date: form.startDate,
        end_date: form.endDate,
        student: parseInt(form.studentId),
        state: 'pending',
      });

      try {
        // Generate offer letter — backend uploads to S3 and returns presigned URL
        const offerResponse = await api.generateOfferLetter(internship.id);
        
        // Download via direct link navigation (avoids CORS issues with S3 presigned URLs)
        const link = document.createElement('a');
        link.href = offerResponse.offer_letter_url;
        link.download = `offer-letter-${internship.id}.pdf`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        await loadStudents();
        
        // Show success message and redirect
        alert("Offer letter generated and downloaded! Student moved to Pending. Upload the signed copy to activate the internship.");
        router.push("/students");
      } catch (offerError) {
        // Offer generation failed but internship was created
        await loadStudents();
        setError(
          `Internship created but offer letter generation failed: ${
            offerError instanceof Error ? offerError.message : "Unknown error"
          }. The student is in Pending state. You can try generating the offer letter again from the Students page.`
        );
        setSaving(false);
        // Don't redirect - let admin see the error
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create internship");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[600px] mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 animate-fade-in">
        <Link
          href="/students"
          className="p-2 rounded-lg border border-border hover:bg-surface transition-all no-underline text-text-secondary"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1
            className="text-xl font-bold text-text-primary"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Add New Intern
          </h1>
          <p className="text-text-secondary text-[12px] mt-0.5">
            Assign a student to a project
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-danger-light rounded-lg text-danger text-[13px] font-medium animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Student Selection */}
        <div className="card p-4 lg:p-5 mb-4 animate-fade-in stagger-1 relative z-20" style={{ opacity: 0 }}>
          <h2
            className="text-[13px] font-semibold text-text-primary mb-4 flex items-center gap-2"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            <UserPlus size={15} className="text-primary" />
            Student Information
          </h2>
          
          <div ref={searchRef} className="relative mb-4 z-30">
            <label className="label">Search Student *</label>
            <div className="flex items-center border border-border rounded-lg bg-background overflow-hidden focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary">
              <span className="flex items-center justify-center pl-3 pr-1 text-text-muted">
                <SearchIcon size={15} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="flex-1 py-2 pr-3 pl-2 bg-transparent border-0 outline-none text-[13px] text-text-primary placeholder:text-text-muted"
                placeholder="Type student name or registration number..."
                autoComplete="off"
              />
              {searching && (
                <span className="flex items-center justify-center pr-3">
                  <Loader2 size={16} className="animate-spin text-primary" />
                </span>
              )}
            </div>

            {/* Search Results Dropdown */}
            {showResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-border rounded-lg shadow-lg max-h-64 overflow-y-auto z-50">
                {searchResults.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => handleSelectStudent(student)}
                    className="w-full text-left px-4 py-3 hover:bg-background transition-all border-0 bg-transparent cursor-pointer"
                  >
                    <p className="text-[13px] font-medium text-text-primary">
                      {student.name}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      {student.regno} · {student.department || "N/A"} · {student.college || "N/A"}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {showResults && searchQuery.length >= 2 && searchResults.length === 0 && !searching && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-surface border border-border rounded-lg shadow-lg p-4 z-50">
                <p className="text-[12px] text-text-muted text-center">
                  No students found. Try a different search term.
                </p>
              </div>
            )}
          </div>

          {form.studentId && (
            <div className="p-3 bg-success-light/20 border border-success/20 rounded-lg">
              <p className="text-[11px] text-text-muted mb-0.5">Selected Student:</p>
              <p className="text-[13px] font-semibold text-text-primary">
                {form.studentName}
              </p>
            </div>
          )}
        </div>

        {/* Internship Details */}
        <div className="card p-4 lg:p-5 mb-5 animate-fade-in stagger-2 relative z-10" style={{ opacity: 0 }}>
          <h2
            className="text-[13px] font-semibold text-text-primary mb-4 flex items-center gap-2"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            <Briefcase size={15} className="text-primary" />
            Internship Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Project *</label>
              <select
                name="projectId"
                value={form.projectId}
                onChange={handleChange}
                className="input-field"
                required
              >
                <option value="">Select project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.project_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Start Date *</label>
              <input
                name="startDate"
                type="date"
                value={form.startDate}
                onChange={handleChange}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label">End Date *</label>
              <input
                name="endDate"
                type="date"
                value={form.endDate}
                onChange={handleChange}
                className="input-field"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="stipend"
                  checked={form.stipend}
                  onChange={handleChange}
                  className="accent-primary cursor-pointer"
                />
                <span className="text-[13px] text-text-primary font-medium">
                  Stipend Provided
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-center gap-3 animate-fade-in stagger-3" style={{ opacity: 0 }}>
          <Link href="/students" className="btn-secondary no-underline w-full sm:w-auto justify-center">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn-primary w-full sm:w-auto">
            {saving ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Generating Offer Letter...
              </>
            ) : (
              <>
                <Save size={15} />
                Generate & Send Offer Letter
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
