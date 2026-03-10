export interface Student {
  id: string;
  fullName: string;
  email: string;
  college: string;
  department: string | null;
  enrollmentId: string;
  internship: string | null;
  projectId: number | null;
  stipend: boolean | null;
  status: "Pending" | "Active" | "Completed";
  startDate: string;
  endDate: string;
  offerLetterUrl: string | null;
  completionLetterUrl: string | null;
  profilePicture: string | null;
  createdAt: string;
  internshipState: 'pending' | 'active' | 'completed' | null;
  signedOfferUrl: string | null;
  internshipId: number | null;
}

export interface AttendanceLog {
  id: number;
  studentId: string;
  date: string;
  isPresent: boolean;
}

export interface DocTemplate {
  id: number;
  type: "offer" | "completion";
  content: string;
}

export interface Project {
  id: number;
  project_name: string;
  project_status: boolean;
  pending_count: number;
  active_count: number;
  completed_count: number;
  total_count: number;
}

export interface ProjectStudent {
  id: number;
  name: string;
  regno: string;
  idno: string;
  email: string;
  passoutyear: number;
  department: string | null;
  college: string | null;
  internship_id: number;
  stipend: boolean;
  internship_status: boolean;
  start_date: string;
  end_date: string;
  state: 'pending' | 'active' | 'completed';
}

export interface InternshipRecord {
  id: number;
  project_id: number;
  project_name: string;
  project_status: boolean;
  stipend: boolean;
  status: boolean;
  start_date: string;
  end_date: string;
  student: number;
  state: 'pending' | 'active' | 'completed';
  offer_letter_url: string | null;
  signed_offer_url: string | null;
  offer_generated_at: string | null;
  signed_uploaded_at: string | null;
  activated_at: string | null;
}

export interface StudentSearchResult {
  id: number;
  name: string;
  regno: string;
  email: string;
  department: string | null;
  college: string | null;
}
