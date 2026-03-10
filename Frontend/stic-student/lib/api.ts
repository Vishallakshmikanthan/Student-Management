import { Student, AttendanceLog, Project, ProjectStudent, InternshipRecord, StudentSearchResult } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface BackendStudent {
  id: number;
  name: string;
  regno: string;
  idno: string;
  email: string;
  passoutyear: number;
  department: string | null;
  college: string | null;
  internship_id: number | null;
  intern_name: string | null;
  project_id: number | null;
  stipend: boolean | null;
  internship_status: boolean | null;
  start_date: string | null;
  end_date: string | null;
  state: 'pending' | 'active' | 'completed' | null;
  offer_letter_url: string | null;
  signed_offer_url: string | null;
}

interface BackendAttendance {
  id: number;
  student: number;
  date: string;
  status: boolean;
  student_name?: string;
}

function transformStudent(backend: BackendStudent): Student {
  // Use actual state from database - rely on backend data
  let status: "Pending" | "Active" | "Completed" = "Pending";

  if (backend.state === 'active') {
    status = "Active";
  } else if (backend.state === 'completed') {
    status = "Completed";
  } else if (backend.state === 'pending') {
    status = "Pending";
  }
  // null state means no internship - will be filtered out at list level

  return {
    id: String(backend.id),
    fullName: backend.name,
    email: backend.email,
    college: backend.college || "Unknown",
    department: backend.department || null,
    enrollmentId: backend.regno,
    internship: backend.intern_name || null,
    projectId: backend.project_id || null,
    stipend: backend.stipend ?? null,
    status,
    startDate: backend.start_date || "",
    endDate: backend.end_date || "",
    offerLetterUrl: backend.offer_letter_url || null,
    completionLetterUrl: null,
    profilePicture: null,
    createdAt: backend.start_date || new Date().toISOString(),
    internshipState: backend.state || null,
    signedOfferUrl: backend.signed_offer_url || null,
    internshipId: backend.internship_id || null,
  };
}

function transformAttendance(backend: BackendAttendance): AttendanceLog {
  return {
    id: backend.id,
    studentId: String(backend.student),
    date: backend.date,
    isPresent: backend.status,
  };
}

export const api = {
  async verifyToken(): Promise<boolean> {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return false;
    try {
      const res = await fetch(`${API_BASE}/auth/verify`, {
        headers: getAuthHeaders(),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async login(email: string, password: string): Promise<{ access_token: string; token_type: string }> {
    const res = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Login failed" }));
      throw new Error(error.detail || "Invalid credentials");
    }
    return res.json();
  },

  // ── PROJECTS ──────────────────────────────────────────────

  async getProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE}/projects`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch projects");
    return res.json();
  },

  async createProject(data: { project_name: string; project_status: boolean }): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to create project" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async updateProject(projectId: number, data: { project_name: string; project_status: boolean }): Promise<Project> {
    const res = await fetch(`${API_BASE}/projects/${projectId}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to update project" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async deleteProject(projectId: number): Promise<void> {
    const res = await fetch(`${API_BASE}/projects/${projectId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to delete project" }));
      throw new Error(error.detail);
    }
  },

  async getProjectStudents(projectId: number): Promise<ProjectStudent[]> {
    const res = await fetch(`${API_BASE}/projects/${projectId}/students`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch project students");
    return res.json();
  },

  // ── STUDENTS ──────────────────────────────────────────────

  async getStudents(): Promise<Student[]> {
    const res = await fetch(`${API_BASE}/students/active/internships`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch students");
    const data: BackendStudent[] = await res.json();
    // Backend already filters to only students with internships (state != null)
    // Additional safety filter on frontend
    return data
      .filter((s) => s.state !== null && s.state !== undefined)
      .map(transformStudent);
  },

  async getStudent(id: string): Promise<Student | null> {
    const res = await fetch(`${API_BASE}/students/${id}/with-internship`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    const data: BackendStudent = await res.json();
    return transformStudent(data);
  },

  async searchStudents(query: string): Promise<StudentSearchResult[]> {
    if (query.length < 2) return [];
    const res = await fetch(`${API_BASE}/students/search?q=${encodeURIComponent(query)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async createStudent(student: {
    name: string;
    regno: string;
    idno: string;
    email: string;
    passoutyear: number;
    deptid: number;
    collegename: number;
  }): Promise<Student> {
    const res = await fetch(`${API_BASE}/students`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(student),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to create student" }));
      throw new Error(error.detail);
    }
    const data = await res.json();
    const fullStudent = await this.getStudent(String(data.id));
    return fullStudent || transformStudent({ ...data, department: null, college: null, internship_id: null, intern_name: null, project_id: null, stipend: null, internship_status: null, start_date: null, end_date: null });
  },

  async createStudentWithInternship(data: {
    name: string;
    regno: string;
    idno: string;
    email: string;
    passoutyear: number;
    deptid: number;
    collegename: number;
    intern_name?: string;
    project_id?: number;
    stipend: boolean;
    internship_status: boolean;
    start_date: string;
    end_date: string;
  }): Promise<Student> {
    const res = await fetch(`${API_BASE}/students/with-internship`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to create student with internship" }));
      throw new Error(error.detail);
    }
    const backendData: BackendStudent = await res.json();
    return transformStudent(backendData);
  },

  async bulkCreateStudents(students: {
    name: string;
    regno: string;
    idno: string;
    email: string;
    passoutyear: number;
    deptid: number;
    collegename: number;
  }[]): Promise<{ count: number; message: string }> {
    const res = await fetch(`${API_BASE}/students/bulk`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ students }),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to bulk create students" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async bulkUploadCSV(file: File): Promise<{ count: number; warnings: string[] }> {
    const formData = new FormData();
    formData.append('file', file);

    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const headers: HeadersInit = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const res = await fetch(`${API_BASE}/students/bulk-upload-csv`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to upload CSV" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async deleteStudent(studentId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/students/${studentId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to delete student" }));
      throw new Error(error.detail);
    }
  },

  async updateStudentWithInternship(
    studentId: string,
    data: {
      name: string;
      regno: string;
      idno: string;
      email: string;
      passoutyear: number;
      deptid: number;
      collegename: number;
      project_id?: number;
      stipend?: boolean;
      internship_status?: boolean;
      start_date?: string;
      end_date?: string;
    }
  ): Promise<Student> {
    const res = await fetch(`${API_BASE}/students/${studentId}/with-internship`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to update student" }));
      throw new Error(error.detail);
    }
    const backendData: BackendStudent = await res.json();
    return transformStudent(backendData);
  },

  // ── INTERNSHIPS ───────────────────────────────────────────

  async createInternship(internship: {
    project_id: number;
    stipend: boolean;
    status: boolean;
    start_date: string;
    end_date: string;
    student: number;
    state?: 'pending' | 'active' | 'completed';
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/internships`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ ...internship, state: internship.state || 'pending' }),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to create internship" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async getInternshipsByStudent(studentId: string): Promise<InternshipRecord[]> {
    const res = await fetch(`${API_BASE}/students/${studentId}/internships`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) return [];
    return res.json();
  },

  async generateOfferLetter(internshipId: number): Promise<{ message: string; offer_letter_url: string; internship_id: number }> {
    const res = await fetch(`${API_BASE}/internships/${internshipId}/offer-letter`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to generate offer letter" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async downloadOfferLetter(url: string): Promise<Blob> {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to download offer letter");
    return res.blob();
  },

  async uploadSignedOffer(internshipId: number, file: File): Promise<{ message: string; signed_offer_url: string; internship_id: number }> {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/internships/${internshipId}/signed-offer`, {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to upload signed offer" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async activateInternship(internshipId: number): Promise<{ message: string; internship_id: number; state: string; activated_at: string }> {
    const res = await fetch(`${API_BASE}/internships/${internshipId}/activate`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to activate internship" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async completeInternship(internshipId: number): Promise<{ message: string; internship_id: number; state: string }> {
    const res = await fetch(`${API_BASE}/internships/${internshipId}/complete`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to complete internship" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async updateInternshipState(internshipId: number, state: 'pending' | 'active' | 'completed'): Promise<any> {
    const res = await fetch(`${API_BASE}/internships/${internshipId}/state`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ state }),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to update internship state" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  async getInternshipDocuments(internshipId: number): Promise<{
    internship_id: number;
    offer_letter_url: string | null;
    signed_offer_url: string | null;
    offer_generated_at: string | null;
    signed_uploaded_at: string | null;
  }> {
    const res = await fetch(`${API_BASE}/internships/${internshipId}/documents`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to get internship documents" }));
      throw new Error(error.detail);
    }
    return res.json();
  },

  // ── ATTENDANCE ─────────────────────────────────────────────

  async getAttendanceByDate(date: string): Promise<AttendanceLog[]> {
    const res = await fetch(`${API_BASE}/attendance/date/${date}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch attendance");
    const data = await res.json();
    const records: BackendAttendance[] = data.attendance || data;
    return records.map(transformAttendance);
  },

  async getAttendanceByStudent(studentId: string): Promise<AttendanceLog[]> {
    const res = await fetch(`${API_BASE}/students/${studentId}/attendance`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch attendance");
    const data = await res.json();
    const records: BackendAttendance[] = data.attendance || data;
    return records.map(transformAttendance);
  },

  async saveAttendance(
    attendance: { studentId: string; date: string; isPresent: boolean }[]
  ): Promise<void> {
    const payload = {
      attendance: attendance.map((a) => ({
        student_id: parseInt(a.studentId, 10),
        date: a.date,
        status: a.isPresent,
      })),
    };
    const res = await fetch(`${API_BASE}/attendance/bulk`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Failed to save attendance");
  },

  // ── DEPARTMENTS & ORGANIZATIONS ───────────────────────────

  async getDepartments(): Promise<{ id: number; deptname: string }[]> {
    const res = await fetch(`${API_BASE}/departments`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch departments");
    return res.json();
  },

  async getOrganizations(): Promise<{ id: number; collegename: string }[]> {
    const res = await fetch(`${API_BASE}/organizations`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error("Failed to fetch organizations");
    return res.json();
  },

  async getAutofillData(enrollmentId: string): Promise<{
    email: string | null;
    passoutyear: number | null;
    organization: string | null;
    organization_id: number | null;
    department: string | null;
    department_id: number | null;
    idno: string | null;
  }> {
    const res = await fetch(`${API_BASE}/students/autofill/${encodeURIComponent(enrollmentId)}`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Failed to get autofill data" }));
      throw new Error(error.detail);
    }
    return res.json();
  },
};

export default api;
