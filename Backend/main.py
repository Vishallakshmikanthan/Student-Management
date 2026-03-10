from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import JSONResponse, StreamingResponse
from database import Database
from schemas import (
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentWithInternshipResponse,
    StudentWithInternshipCreate,
    StudentWithInternshipUpdate,
    StudentSearchResponse,
    AttendanceCreate,
    AttendanceResponse,
    BulkAttendanceCreate,
    BulkStudentCreate,
    UserLogin,
    InternshipCreate,
    InternshipResponse,
    InternshipHistoryResponse,
    DepartmentCreate,
    DepartmentResponse,
    OrganizationCreate,
    OrganizationResponse,
    UserCreate,
    UserResponse,
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectWithCountsResponse,
    ProjectStudentResponse,
    OfferLetterResponse,
    SignedOfferUploadResponse,
    BatchBarcodeAttendance,
    InternshipExtensionRequest,
    InternshipActivateResponse,
    InternshipDocumentsResponse,
    StateUpdateRequest,
)
from datetime import date, datetime
from fastapi.middleware.cors import CORSMiddleware
from auth import verify_token, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
from services import autofill_student, S3Service, PDFGenerationService
import csv
import io


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db(token: str = Depends(verify_token)):
    db = Database()
    try:
        yield db
    finally:
        pass


# ─────────────────────────────────────────────────────────────
# PROJECTS
# ─────────────────────────────────────────────────────────────

@app.post("/projects", response_model=ProjectResponse)
def create_project(project: ProjectCreate, db: Database = Depends(get_db)):
    return db.create_project(project.project_name, project.project_status)


@app.get("/projects", response_model=list[ProjectWithCountsResponse])
def get_all_projects(db: Database = Depends(get_db)):
    return db.get_all_projects()


@app.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: int, db: Database = Depends(get_db)):
    project = db.get_project_by_id(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@app.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: int, project: ProjectUpdate, db: Database = Depends(get_db)):
    existing = db.get_project_by_id(project_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found")
    return db.update_project(project_id, project.project_name, project.project_status)


@app.delete("/projects/{project_id}")
def delete_project(project_id: int, db: Database = Depends(get_db)):
    existing = db.get_project_by_id(project_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete_project(project_id)
    return {"message": "Project deleted successfully"}


@app.get("/projects/{project_id}/students", response_model=list[ProjectStudentResponse])
def get_students_by_project(project_id: int, db: Database = Depends(get_db)):
    if not db.get_project_by_id(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return db.get_students_by_project(project_id)


# ─────────────────────────────────────────────────────────────
# STUDENTS
# ─────────────────────────────────────────────────────────────

@app.post("/students", response_model=StudentResponse)
def create_student(student: StudentCreate, db: Database = Depends(get_db)):
    existing = db.get_student_by_regno(student.regno)
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Student with this registration number already exists",
        )
    new_student = db.create_student(
        name=student.name,
        regno=student.regno,
        idno=student.idno,
        email=student.email,
        passoutyear=student.passoutyear,
        deptid=student.deptid,
        collegename=student.collegename,
    )
    return new_student


@app.post("/students/bulk")
def bulk_create_students(data: BulkStudentCreate, db: Database = Depends(get_db)):
    students_list = [
        {
            "name": s.name,
            "regno": s.regno,
            "idno": s.idno,
            "email": s.email,
            "passoutyear": s.passoutyear,
            "deptid": s.deptid,
            "collegename": s.collegename,
        }
        for s in data.students
    ]
    results = db.bulk_create_students(students_list)
    return {"message": f"Created {len(results)} students", "count": len(results), "students": results}


@app.post("/students/import")
async def bulk_upload_csv(file: UploadFile = File(...), db: Database = Depends(get_db)):
    """
    Upload CSV file with columns: regno,name,idno (optional)
    Other details will be auto-filled based on regno format
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be a CSV")
    
    try:
        contents = await file.read()
        decoded = contents.decode('utf-8')
        csv_reader = csv.DictReader(io.StringIO(decoded))
        
        students_list = []
        errors = []
        
        for idx, row in enumerate(csv_reader, start=2):  # Start from 2 (1 is header)
            try:
                regno = row.get('regno', '').strip()
                name = row.get('name', '').strip()
                idno = row.get('idno', '').strip()
                
                if not regno or not name:
                    errors.append(f"Row {idx}: Missing regno or name")
                    continue
                
                # Autofill details based on regno
                autofill_data = autofill_student(regno)
                
                if "error" in autofill_data:
                    errors.append(f"Row {idx}: {autofill_data['error']}")
                    continue
                
                # Get or create organization
                org_id = None
                if autofill_data.get('organization'):
                    orgs = db.get_all_organizations()
                    for org in orgs:
                        if org['collegename'].lower() == autofill_data['organization'].lower():
                            org_id = org['id']
                            break
                
                if not org_id:
                    # Default to first organization or create
                    orgs = db.get_all_organizations()
                    org_id = orgs[0]['id'] if orgs else 1
                
                # Get or create department
                dept_id = None
                if autofill_data.get('department'):
                    depts = db.get_all_departments()
                    for dept in depts:
                        if dept['deptname'].lower() == autofill_data['department'].lower():
                            dept_id = dept['id']
                            break
                
                if not dept_id:
                    # Default to first department or create
                    depts = db.get_all_departments()
                    dept_id = depts[0]['id'] if depts else 1
                
                student_data = {
                    "name": name,
                    "regno": regno,
                    "idno": idno if idno else autofill_data.get('idno', regno),
                    "email": autofill_data.get('email', f"{regno.lower()}@example.com"),
                    "passoutyear": autofill_data.get('passoutyear', 2025),
                    "deptid": dept_id,
                    "collegename": org_id,
                }
                
                students_list.append(student_data)
                
            except Exception as e:
                errors.append(f"Row {idx}: {str(e)}")
                continue
        
        if not students_list and errors:
            raise HTTPException(
                status_code=400,
                detail=f"No valid students to import. Errors: {'; '.join(errors[:5])}"
            )
        
        results = db.bulk_create_students(students_list)
        
        response = {
            "message": f"Successfully created {len(results)} students",
            "count": len(results),
            "students": results,
        }
        
        if errors:
            response["warnings"] = errors[:10]  # Limit to first 10 errors
            response["total_errors"] = len(errors)
        
        return response
        
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="Invalid CSV file encoding. Please use UTF-8")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing CSV: {str(e)}")


@app.get("/students/search", response_model=list[StudentSearchResponse])
def search_students(q: str, db: Database = Depends(get_db)):
    if len(q) < 2:
        return []
    return db.search_students(q)


@app.get("/students", response_model=list[StudentResponse])
def get_all_students(db: Database = Depends(get_db)):
    return db.get_all_students()


@app.get("/students/active/internships", response_model=list[StudentWithInternshipResponse])
def get_all_students_with_internship(db: Database = Depends(get_db)):
    """Returns only students that have an internship with state pending/active/completed."""
    students = db.get_all_students_with_internship()
    
    # Generate presigned URLs for S3 files
    try:
        s3_service = S3Service()
        for student in students:
            if student.get('offer_letter_url'):
                try:
                    student['offer_letter_url'] = s3_service.generate_presigned_url(student['offer_letter_url'])
                except Exception:
                    student['offer_letter_url'] = None  # Clear invalid URL
            if student.get('signed_offer_url'):
                try:
                    student['signed_offer_url'] = s3_service.generate_presigned_url(student['signed_offer_url'])
                except Exception:
                    student['signed_offer_url'] = None
    except Exception:
        # S3 not configured - return students without presigned URLs
        for student in students:
            student['offer_letter_url'] = None
            student['signed_offer_url'] = None
    
    return students


@app.get("/students/{student_id}/with-internship", response_model=StudentWithInternshipResponse)
def get_student_with_internship(student_id: int, db: Database = Depends(get_db)):
    student = db.get_student_with_internship(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Generate presigned URLs for S3 files
    try:
        s3_service = S3Service()
        if student.get('offer_letter_url'):
            try:
                student['offer_letter_url'] = s3_service.generate_presigned_url(student['offer_letter_url'])
            except Exception:
                student['offer_letter_url'] = None
        if student.get('signed_offer_url'):
            try:
                student['signed_offer_url'] = s3_service.generate_presigned_url(student['signed_offer_url'])
            except Exception:
                student['signed_offer_url'] = None
    except Exception:
        student['offer_letter_url'] = None
        student['signed_offer_url'] = None
    
    return student


@app.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, db: Database = Depends(get_db)):
    student = db.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@app.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int, student_update: StudentUpdate, db: Database = Depends(get_db)
):
    student = db.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    existing = db.get_student_by_regno(student_update.regno)
    if existing and existing["id"] != student_id:
        raise HTTPException(
            status_code=400,
            detail="Another student already has this registration number",
        )
    updated = db.update_student(
        student_id,
        name=student_update.name,
        regno=student_update.regno,
        idno=student_update.idno,
        email=student_update.email,
        passoutyear=student_update.passoutyear,
        deptid=student_update.deptid,
        collegename=student_update.collegename,
    )
    return updated


@app.delete("/students/{student_id}")
def delete_student(student_id: int, db: Database = Depends(get_db)):
    student = db.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    db.delete_student(student_id)
    return {"message": "Student deleted successfully"}


@app.post("/students/with-internship", response_model=StudentWithInternshipResponse)
def create_student_with_internship(data: StudentWithInternshipCreate, db: Database = Depends(get_db)):
    existing = db.get_student_by_regno(data.regno)
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Student with this registration number already exists",
        )
    new_student = db.create_student(
        name=data.name,
        regno=data.regno,
        idno=data.idno,
        email=data.email,
        passoutyear=data.passoutyear,
        deptid=data.deptid,
        collegename=data.collegename,
    )
    if data.project_id and data.start_date and data.end_date:
        if db.has_active_internship(new_student["id"]):
            raise HTTPException(
                status_code=400,
                detail="Student already has an active internship",
            )
        db.create_internship(
            project_id=data.project_id,
            stipend=data.stipend,
            status=data.internship_status,
            start_date=str(data.start_date),
            end_date=str(data.end_date),
            student_id=new_student["id"]
        )
    return db.get_student_with_internship(new_student["id"])


@app.put("/students/{student_id}/with-internship", response_model=StudentWithInternshipResponse)
def update_student_with_internship(
    student_id: int, data: StudentWithInternshipUpdate, db: Database = Depends(get_db)
):
    student = db.get_student_by_id(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    existing = db.get_student_by_regno(data.regno)
    if existing and existing["id"] != student_id:
        raise HTTPException(
            status_code=400,
            detail="Another student already has this registration number",
        )
    db.update_student(
        student_id,
        name=data.name,
        regno=data.regno,
        idno=data.idno,
        email=data.email,
        passoutyear=data.passoutyear,
        deptid=data.deptid,
        collegename=data.collegename,
    )
    if data.project_id and data.start_date and data.end_date:
        internships = db.get_internships_by_student(student_id)
        if internships:
            db.update_internship(
                internship_id=internships[0]["id"],
                project_id=data.project_id,
                stipend=data.stipend,
                status=data.internship_status,
                start_date=str(data.start_date),
                end_date=str(data.end_date),
            )
        else:
            # Creating new internship - check for conflicts
            if db.has_active_internship(student_id):
                raise HTTPException(
                    status_code=400,
                    detail="Student already has an active internship",
                )
            db.create_internship(
                project_id=data.project_id,
                stipend=data.stipend,
                status=data.internship_status,
                start_date=str(data.start_date),
                end_date=str(data.end_date),
                student_id=student_id
            )
    return db.get_student_with_internship(student_id)


# ─────────────────────────────────────────────────────────────
# ATTENDANCE
# ─────────────────────────────────────────────────────────────

@app.post("/attendance", response_model=AttendanceResponse)
def create_attendance(attendance: AttendanceCreate, db: Database = Depends(get_db)):
    if not db.get_student_by_id(attendance.student):
        raise HTTPException(status_code=404, detail="Student not found")
    existing = db.get_attendance_by_date(str(attendance.date))
    if any(r["student"] == attendance.student for r in existing):
        raise HTTPException(
            status_code=400,
            detail="Attendance already recorded for this student on this date",
        )
    new_attendance = db.create_attendance(
        attendance.student, str(attendance.date), attendance.status
    )
    return new_attendance


@app.get("/attendance/date/{attendance_date}")
def get_attendance_by_date(attendance_date: date, db: Database = Depends(get_db)):
    records = db.get_attendance_by_date(str(attendance_date))
    return {"date": str(attendance_date), "attendance": records}


@app.get("/students/{student_id}/attendance")
def get_attendance_by_student(student_id: int, db: Database = Depends(get_db)):
    if not db.get_student_by_id(student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    records = db.get_attendance_by_student(student_id)
    return {"student_id": student_id, "attendance": records}


@app.post("/attendance/bulk")
def bulk_upsert_attendance(data: BulkAttendanceCreate, db: Database = Depends(get_db)):
    attendance_list = [
        {"student_id": item.student_id, "date": str(item.date), "status": item.status}
        for item in data.attendance
    ]
    results = db.bulk_upsert_attendance(attendance_list)
    return {"message": f"Saved {len(results)} attendance records", "count": len(results)}

@app.post("/attendance/batch-scan")
def batch_scan_attendance(data: BatchBarcodeAttendance, db: Database = Depends(get_db)):

    today = date.today()

    attendance_list = []

    not_found = []

    for regno in data.students:

        student = db.get_student_by_regno(regno)

        if not student:
            not_found.append(regno)
            continue

        attendance_list.append({
            "student_id": student["id"],
            "date": str(today),
            "status": True
        })

    results = db.bulk_upsert_attendance(attendance_list)

    return {
        "message": "Attendance recorded",
        "marked": len(results),
        "not_found": not_found
    }


# ─────────────────────────────────────────────────────────────
# INTERNSHIPS
# ─────────────────────────────────────────────────────────────

@app.post("/internships", response_model=InternshipResponse)
def create_internship(internship: InternshipCreate, db: Database = Depends(get_db)):
    if not db.get_student_by_id(internship.student):
        raise HTTPException(status_code=404, detail="Student not found")
    if not db.get_project_by_id(internship.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    if db.has_active_internship(internship.student):
        raise HTTPException(
            status_code=400,
            detail="Student already has an active or pending internship. Please complete the current internship before assigning a new one.",
        )
    result = db.create_internship(
        project_id=internship.project_id,
        stipend=internship.stipend,
        status=internship.status,
        start_date=str(internship.start_date),
        end_date=str(internship.end_date),
        student_id=internship.student,
        state=internship.state
    )
    # Fetch with project name
    full = db.get_internship_by_id(result["id"])
    return full


@app.get("/students/{student_id}/internships", response_model=list[InternshipHistoryResponse])
def get_internships_by_student(student_id: int, db: Database = Depends(get_db)):
    if not db.get_student_by_id(student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return db.get_internships_by_student(student_id)


@app.post("/internships/{internship_id}/offer-letter", response_model=OfferLetterResponse)
def generate_offer_letter(internship_id: int, db: Database = Depends(get_db)):
    """Generate offer letter PDF and upload to S3"""
    # Get internship details
    internship = db.get_internship_by_id(internship_id)
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    # Validate state
    if internship['state'] != 'pending':
        raise HTTPException(
            status_code=400, 
            detail=f"Offer letter can only be generated for pending internships. Current state: {internship['state']}"
        )
    
    # Get student details
    student = db.get_student_by_id(internship['student'])
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get project details
    project = db.get_project_by_id(internship['project_id'])
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    try:
        print("starting PDF generation...")
        # Generate PDF
        pdf_buffer = PDFGenerationService.generate_offer_letter(
            student_name=student['name'],
            student_regno=student['regno'],
            student_email=student['email'],
            project_name=project['project_name'],
            start_date=str(internship['start_date']),
            end_date=str(internship['end_date']),
            stipend=internship['stipend'],
            internship_id=internship_id
        )
        print("PDF generation completed, starting upload...")
        # Upload to S3
        s3_service = S3Service()
        folder = f"offers/{student['id']}/{internship_id}"
        filename = f"offer-letter-{internship_id}.pdf"
        
        offer_letter_url = s3_service.upload_file(
            file_content=pdf_buffer.read(),
            folder=folder,
            filename=filename,
            content_type='application/pdf'
        )
        print("Upload completed, updating database...")
        
        # Update database
        db.update_internship_offer_letter(internship_id, offer_letter_url)
        
        # Generate presigned URL for frontend download (expires in 1 hour)
        presigned_url = s3_service.generate_presigned_url(offer_letter_url, expiration=3600)
        
        return OfferLetterResponse(
            message="Offer letter generated successfully",
            offer_letter_url=presigned_url,
            internship_id=internship_id
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating offer letter: {str(e)}")


@app.post("/internships/{internship_id}/signed-offer", response_model=SignedOfferUploadResponse)
async def upload_signed_offer(
    internship_id: int, 
    file: UploadFile = File(...),
    db: Database = Depends(get_db)
):
    """Upload signed offer letter"""
    # Get internship
    internship = db.get_internship_by_id(internship_id)
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    # Validate state
    if internship['state'] not in ['pending']:
        raise HTTPException(
            status_code=400,
            detail=f"Signed offer can only be uploaded for pending internships. Current state: {internship['state']}"
        )
    
    # Validate file type
    allowed_types = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed types: PDF, JPEG, PNG"
        )
    
    try:
        # Read file content
        file_content = await file.read()
        
        # Upload to S3
        s3_service = S3Service()
        folder = f"offers/{internship['student']}/{internship_id}"
        file_extension = file.filename.split('.')[-1] if '.' in file.filename else 'pdf'
        filename = f"signed-offer-{internship_id}.{file_extension}"
        
        signed_offer_url = s3_service.upload_file(
            file_content=file_content,
            folder=folder,
            filename=filename,
            content_type=file.content_type
        )
        
        # Update database
        db.update_internship_signed_offer(internship_id, signed_offer_url)
        
        return SignedOfferUploadResponse(
            message="Signed offer letter uploaded successfully. Ready for activation.",
            signed_offer_url=signed_offer_url,
            internship_id=internship_id
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error uploading signed offer: {str(e)}")


@app.patch("/internships/{internship_id}/activate", response_model=InternshipActivateResponse)
def activate_internship(internship_id: int, db: Database = Depends(get_db)):
    """Activate an internship after signed offer is uploaded"""
    # Get internship
    internship = db.get_internship_by_id(internship_id)
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    # Validate state
    if internship['state'] != 'pending':
        raise HTTPException(
            status_code=400,
            detail=f"Only pending internships can be activated. Current state: {internship['state']}"
        )
    
    # Validate signed offer exists
    if not internship.get('signed_offer_url'):
        raise HTTPException(
            status_code=400,
            detail="Signed offer letter must be uploaded before activation"
        )
    
    try:
        # Activate internship
        result = db.activate_internship(internship_id)
        
        return InternshipActivateResponse(
            message="Internship activated successfully",
            internship_id=internship_id,
            state='active',
            activated_at=result['activated_at']
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error activating internship: {str(e)}")


@app.patch("/internships/{internship_id}/complete")
def complete_internship(internship_id: int, db: Database = Depends(get_db)):
    """Mark an internship as completed"""
    # Get internship
    internship = db.get_internship_by_id(internship_id)
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    # Validate state
    if internship['state'] != 'active':
        raise HTTPException(
            status_code=400,
            detail=f"Only active internships can be completed. Current state: {internship['state']}"
        )
    
    # Validate end date has passed
    from datetime import date as date_type
    end_date = internship['end_date']
    if isinstance(end_date, str):
        end_date = date_type.fromisoformat(end_date)
    if date.today() < end_date:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot complete internship before the end date ({end_date.isoformat()}). The internship period must be over first."
        )
    
    try:
        result = db.complete_internship(internship_id)
        return {"message": "Internship marked as completed", "internship_id": internship_id, "state": "completed"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error completing internship: {str(e)}")


@app.put("/internships/{internship_id}/state", response_model=InternshipResponse)
def update_internship_state(
    internship_id: int, 
    state_update: StateUpdateRequest,
    db: Database = Depends(get_db)
):
    """Update internship state"""
    # Get internship
    internship = db.get_internship_by_id(internship_id)
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    try:
        result = db.update_internship_state(internship_id, state_update.state)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating state: {str(e)}")


@app.get("/internships/{internship_id}/documents", response_model=InternshipDocumentsResponse)
def get_internship_documents(internship_id: int, db: Database = Depends(get_db)):
    """Get internship document URLs with presigned access"""
    # Get internship
    internship = db.get_internship_by_id(internship_id)
    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    try:
        s3_service = S3Service()
        
        # Generate presigned URLs if documents exist
        offer_letter_url = None
        signed_offer_url = None
        
        if internship.get('offer_letter_url'):
            offer_letter_url = s3_service.generate_presigned_url(
                internship['offer_letter_url'], 
                expiration=3600  # 1 hour
            )
        
        if internship.get('signed_offer_url'):
            signed_offer_url = s3_service.generate_presigned_url(
                internship['signed_offer_url'],
                expiration=3600  # 1 hour
            )
        
        return InternshipDocumentsResponse(
            internship_id=internship_id,
            offer_letter_url=offer_letter_url,
            signed_offer_url=signed_offer_url,
            offer_generated_at=internship.get('offer_generated_at'),
            signed_uploaded_at=internship.get('signed_uploaded_at')
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error retrieving documents: {str(e)}")
    
@app.put("/internships/{internship_id}/extend")
def extend_internship(
    internship_id: int,
    extension: InternshipExtensionRequest,
    db: Database = Depends(get_db)
):

    internship = db.get_internship_by_id(internship_id)

    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")

    if internship["state"] != "active":
        raise HTTPException(
            status_code=400,
            detail="Only active internships can be extended"
        )

    if extension.new_end_date <= internship["end_date"]:
        raise HTTPException(
            status_code=400,
            detail="New end date must be greater than current end date"
        )

    updated = db.extend_internship(
        internship_id,
        str(extension.new_end_date),
        extension.reason
    )

    return {
        "message": "Internship extended successfully",
        "internship": updated
    }
    
@app.put("/internships/{internship_id}/extend")
def extend_internship(
    internship_id: int,
    extension: InternshipExtensionRequest,
    db: Database = Depends(get_db)
):

    internship = db.get_internship_by_id(internship_id)

    if not internship:
        raise HTTPException(status_code=404, detail="Internship not found")

    if internship["state"] != "active":
        raise HTTPException(
            status_code=400,
            detail="Only active internships can be extended"
        )

    if extension.new_end_date <= internship["end_date"]:
        raise HTTPException(
            status_code=400,
            detail="New end date must be greater than current end date"
        )

    updated = db.extend_internship(
        internship_id,
        str(extension.new_end_date),
        extension.reason
    )

    return {
        "message": "Internship extended successfully",
        "internship": updated
    }


# ─────────────────────────────────────────────────────────────
# DEPARTMENTS & ORGANIZATIONS
# ─────────────────────────────────────────────────────────────

@app.post("/departments", response_model=DepartmentResponse)
def create_department(department: DepartmentCreate, db: Database = Depends(get_db)):
    return db.create_department(department.deptname, department.deptname)


@app.get("/departments", response_model=list[DepartmentResponse])
def get_all_departments(db: Database = Depends(get_db)):
    return db.get_all_departments()


@app.post("/organizations", response_model=OrganizationResponse)
def create_organization(organization: OrganizationCreate, db: Database = Depends(get_db)):
    return db.create_organization(organization.collegename)


@app.get("/organizations", response_model=list[OrganizationResponse])
def get_all_organizations(db: Database = Depends(get_db)):
    return db.get_all_organizations()


# ─────────────────────────────────────────────────────────────
# AUTH & USERS
# ─────────────────────────────────────────────────────────────

@app.post("/users", response_model=UserResponse)
def create_user(user: UserCreate):
    db = Database()
    return db.create_user(user.email, user.password)


@app.post("/login", response_model=dict)
def login(user: UserLogin):
    db = Database()
    user_exists = db.is_user_exists(user.email, user.password)
    if not user_exists:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    secure_token = create_access_token({"email": user.email})
    return {
        "access_token": secure_token,
        "token_type": "bearer"
    }


@app.get("/students/autofill/{enrollment_id}")
def get_autofill_data(enrollment_id: str, db: Database = Depends(get_db)):
    """Parse enrollment ID and return autofill data for student form."""
    data = autofill_student(enrollment_id)
    if "error" in data:
        raise HTTPException(status_code=400, detail=data["error"])
    org_id = None
    dept_id = None

    if data.get("organization"):
        orgs = db.get_all_organizations()
        for org in orgs:
            if org["collegename"].lower() == data["organization"].lower():
                org_id = org["id"]
                break

    if data.get("department"):
        depts = db.get_all_departments()
        for dept in depts:
            if dept["deptname"].lower() == data["department"].lower():
                dept_id = dept["id"]
                break

    return {
        "email": data.get("email"),
        "passoutyear": data.get("passoutyear"),
        "organization": data.get("organization"),
        "organization_id": org_id,
        "department": data.get("department"),
        "department_id": dept_id,
        "idno": data.get("idno"),
    }


@app.get("/auth/verify")
def verify_token_endpoint(token: bool = Depends(verify_token)):
    return {"valid": True}
