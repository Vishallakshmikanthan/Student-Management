from pydantic import BaseModel, EmailStr, Field
from datetime import date, datetime
from typing import Optional, Literal


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: EmailStr


class DepartmentCreate(BaseModel):
    deptname: str


class DepartmentResponse(BaseModel):
    id: int
    deptname: str


class OrganizationCreate(BaseModel):
    collegename: str


class OrganizationResponse(BaseModel):
    id: int
    collegename: str


class StudentCreate(BaseModel):
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    deptid: int
    collegename: int


class StudentUpdate(BaseModel):
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    deptid: int
    collegename: int


class StudentResponse(BaseModel):
    id: int
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    deptid: int
    collegename: int


class StudentSearchResponse(BaseModel):
    id: int
    name: str
    regno: str
    email: str
    department: Optional[str] = None
    college: Optional[str] = None


class StudentWithInternshipResponse(BaseModel):
    id: int
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    department: Optional[str] = None
    college: Optional[str] = None
    internship_id: Optional[int] = None
    intern_name: Optional[str] = None   # project name (alias for backward compat)
    project_id: Optional[int] = None
    stipend: Optional[bool] = None
    internship_status: Optional[bool] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    state: Optional[str] = None
    offer_letter_url: Optional[str] = None
    signed_offer_url: Optional[str] = None


class AttendanceCreate(BaseModel):
    student: int
    date: date
    status: bool


class AttendanceResponse(BaseModel):
    id: int
    student: int
    date: date
    status: bool


class BulkAttendanceItem(BaseModel):
    student_id: int
    date: date
    status: bool


class BulkAttendanceCreate(BaseModel):
    attendance: list[BulkAttendanceItem]


class BulkStudentItem(BaseModel):
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    deptid: int
    collegename: int


class BulkStudentCreate(BaseModel):
    students: list[BulkStudentItem]


class InternshipCreate(BaseModel):
    project_id: int
    stipend: bool
    status: bool = True
    start_date: date
    end_date: date
    student: int
    state: Literal['pending', 'active', 'completed'] = 'pending'


class InternshipResponse(BaseModel):
    id: int
    project_id: int
    project_name: Optional[str] = None
    stipend: bool
    status: bool
    start_date: date
    end_date: date
    student: int
    state: str
    offer_letter_url: Optional[str] = None
    signed_offer_url: Optional[str] = None
    offer_generated_at: Optional[datetime] = None
    signed_uploaded_at: Optional[datetime] = None
    activated_at: Optional[datetime] = None


class InternshipHistoryResponse(BaseModel):
    id: int
    project_id: int
    project_name: str
    project_status: bool
    stipend: bool
    status: bool
    start_date: date
    end_date: date
    student: int
    state: str
    offer_letter_url: Optional[str] = None
    signed_offer_url: Optional[str] = None
    offer_generated_at: Optional[datetime] = None
    signed_uploaded_at: Optional[datetime] = None
    activated_at: Optional[datetime] = None


# Combined student+internship create (for backward compat endpoint)
class StudentWithInternshipCreate(BaseModel):
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    deptid: int
    collegename: int
    project_id: Optional[int] = None
    stipend: bool = False
    internship_status: bool = True
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class StudentWithInternshipUpdate(BaseModel):
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    deptid: int
    collegename: int
    project_id: Optional[int] = None
    stipend: bool = False
    internship_status: bool = True
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectCreate(BaseModel):
    project_name: str
    project_status: bool = True


class ProjectUpdate(BaseModel):
    project_name: str
    project_status: bool


class ProjectResponse(BaseModel):
    id: int
    project_name: str
    project_status: bool


class ProjectWithCountsResponse(BaseModel):
    id: int
    project_name: str
    project_status: bool
    pending_count: int
    active_count: int
    completed_count: int
    total_count: int


class ProjectStudentResponse(BaseModel):
    id: int
    name: str
    regno: str
    idno: str
    email: str
    passoutyear: int
    department: Optional[str] = None
    college: Optional[str] = None
    internship_id: int
    stipend: bool
    internship_status: bool
    start_date: date
    end_date: date
    state: str  # 'pending', 'active', or 'completed'


class OfferLetterResponse(BaseModel):
    message: str
    offer_letter_url: str
    internship_id: int


class SignedOfferUploadResponse(BaseModel):
    message: str
    signed_offer_url: str
    internship_id: int


class InternshipActivateResponse(BaseModel):
    message: str
    internship_id: int
    state: str
    activated_at: datetime


class InternshipDocumentsResponse(BaseModel):
    internship_id: int
    offer_letter_url: Optional[str] = None
    signed_offer_url: Optional[str] = None
    offer_generated_at: Optional[datetime] = None
    signed_uploaded_at: Optional[datetime] = None


class StateUpdateRequest(BaseModel):
    state: Literal['pending', 'active', 'completed']


class BatchBarcodeAttendance(BaseModel):
    students: list[str]


class InternshipExtensionRequest(BaseModel):
    new_end_date: date
    reason: Optional[str] = None
