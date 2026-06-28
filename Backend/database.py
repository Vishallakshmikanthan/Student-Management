import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv
from contextlib import contextmanager
import os

load_dotenv()
class Database:
    def __init__(self):
        self.config = {
            "database": os.getenv("DB_NAME"),
            "user": os.getenv("DB_USER"),
            "password": os.getenv("DB_PASSWORD"),
            "host": os.getenv("DB_HOST"),
            "port": os.getenv("DB_PORT"),
        }

    @contextmanager
    def get_cursor(self):
        conn = psycopg2.connect(**self.config, cursor_factory=RealDictCursor)
        cursor = conn.cursor()
        try:
            yield cursor
            conn.commit()
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    def is_user_exists(self, email: str, password: str):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Users WHERE email = %s AND password = %s;", (email, password))
            user = cursor.fetchone()
            if user:
                return True
            else:
                return False

    def init_tables(self):
        with self.get_cursor() as cursor:
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Users (
                    id SERIAL PRIMARY KEY,
                    email VARCHAR(150) UNIQUE NOT NULL,
                    password VARCHAR(255) NOT NULL
                );
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Departments (
                    id SERIAL PRIMARY KEY,
                    Deptname TEXT NOT NULL UNIQUE,
                    Deptcode TEXT NOT NULL UNIQUE
                );
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Organization (
                    id SERIAL PRIMARY KEY,
                    collegename TEXT NOT NULL
                );
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Student (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    regno TEXT UNIQUE NOT NULL,
                    idno TEXT UNIQUE NOT NULL,
                    email TEXT NOT NULL,
                    passoutyear INTEGER NOT NULL,
                    deptid INTEGER NOT NULL REFERENCES Departments(id) ON DELETE CASCADE,
                    collegename INTEGER NOT NULL REFERENCES Organization(id) ON DELETE CASCADE
                );
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Attendance (
                    id SERIAL PRIMARY KEY,
                    student INTEGER NOT NULL REFERENCES Student(id) ON DELETE CASCADE,
                    date DATE NOT NULL,
                    status BOOLEAN NOT NULL
                );
            """)
            cursor.execute(""" DO $$ BEGIN IF NOT EXISTS ( 
                        SELECT 1
                        FROM pg_constraint
                        WHERE conname = 'unique_attendance_per_day'
                        ) THEN 
                        ALTER TABLE Attendance
                        ADD CONSTRAINT unique_attendance_per_day
                        UNIQUE (student, date);
                        END IF;
                        END $$;
                        """)
            
            # Projects must be created before Internships (FK dependency)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Projects (
                    id SERIAL PRIMARY KEY,
                    project_name TEXT NOT NULL,
                    project_status BOOLEAN NOT NULL DEFAULT TRUE
                );
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS Internships (
                    id SERIAL PRIMARY KEY,
                    project_id INTEGER NOT NULL REFERENCES Projects(id) ON DELETE CASCADE,
                    stipend BOOLEAN NOT NULL DEFAULT FALSE,
                    status BOOLEAN NOT NULL DEFAULT TRUE,
                    start_date DATE NOT NULL,
                    end_date DATE NOT NULL,
                    student INTEGER NOT NULL REFERENCES Student(id) ON DELETE CASCADE,
                    state VARCHAR(20) NOT NULL DEFAULT 'pending'
                        CHECK (state IN ('pending', 'active', 'completed')),
                    offer_letter_url VARCHAR(500),
                    signed_offer_url VARCHAR(500),
                    offer_generated_at TIMESTAMP,
                    signed_uploaded_at TIMESTAMP,
                    activated_at TIMESTAMP
                );
            """)
            cursor.execute(""" CREATE TABLE IF NOT EXISTS InternshipExtensions (
                    id SERIAL PRIMARY KEY,
                    internship_id INTEGER NOT NULL REFERENCES Internships(id) ON DELETE CASCADE,
                    previous_end_date DATE NOT NULL,
                    new_end_date DATE NOT NULL,
                    reason TEXT,
                    extended_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)
            

    def migrate_internships_add_offer_letter_columns(self):
        """Migration to add offer letter state management columns to existing Internships table"""
        with self.get_cursor() as cursor:
            # Add state column if not exists
            cursor.execute("""
                DO $$ 
                BEGIN 
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'internships' AND column_name = 'state'
                    ) THEN
                        ALTER TABLE Internships ADD COLUMN state VARCHAR(20) NOT NULL DEFAULT 'pending';
                    END IF;
                END $$;
            """)
            
            # Add CHECK constraint for state enum values
            cursor.execute("""
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.constraint_column_usage
                        WHERE table_name = 'internships' AND constraint_name = 'internships_state_check'
                    ) THEN
                        ALTER TABLE Internships ADD CONSTRAINT internships_state_check
                            CHECK (state IN ('pending', 'active', 'completed'));
                    END IF;
                END $$;
            """)
            
            # Add offer_letter_url column if not exists
            cursor.execute("""
                DO $$ 
                BEGIN 
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'internships' AND column_name = 'offer_letter_url'
                    ) THEN
                        ALTER TABLE Internships ADD COLUMN offer_letter_url VARCHAR(500);
                    END IF;
                END $$;
            """)
            
            # Add signed_offer_url column if not exists
            cursor.execute("""
                DO $$ 
                BEGIN 
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'internships' AND column_name = 'signed_offer_url'
                    ) THEN
                        ALTER TABLE Internships ADD COLUMN signed_offer_url VARCHAR(500);
                    END IF;
                END $$;
            """)
            
            # Add offer_generated_at column if not exists
            cursor.execute("""
                DO $$ 
                BEGIN 
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'internships' AND column_name = 'offer_generated_at'
                    ) THEN
                        ALTER TABLE Internships ADD COLUMN offer_generated_at TIMESTAMP;
                    END IF;
                END $$;
            """)
            
            # Add signed_uploaded_at column if not exists
            cursor.execute("""
                DO $$ 
                BEGIN 
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'internships' AND column_name = 'signed_uploaded_at'
                    ) THEN
                        ALTER TABLE Internships ADD COLUMN signed_uploaded_at TIMESTAMP;
                    END IF;
                END $$;
            """)
            
            # Add activated_at column if not exists
            cursor.execute("""
                DO $$ 
                BEGIN 
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'internships' AND column_name = 'activated_at'
                    ) THEN
                        ALTER TABLE Internships ADD COLUMN activated_at TIMESTAMP;
                    END IF;
                END $$;
            """)

    # ─────────────────────────────────────────────────────────────
    # USERS
    # ─────────────────────────────────────────────────────────────
    def create_user(self, email: str, password: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "INSERT INTO Users (email, password) VALUES (%s, %s) RETURNING id, email;",
                (email, password)
            )
            return cursor.fetchone()

    def get_user_by_email(self, email: str):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Users WHERE email = %s;", (email,))
            return cursor.fetchone()

    def get_user_by_id(self, user_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Users WHERE id = %s;", (user_id,))
            return cursor.fetchone()

    def update_user(self, user_id: int, email: str, password: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "UPDATE Users SET email = %s, password = %s WHERE id = %s RETURNING *;",
                (email, password, user_id)
            )
            return cursor.fetchone()

    def delete_user(self, user_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Users WHERE id = %s RETURNING id;", (user_id,))
            return cursor.fetchone()

    # ─────────────────────────────────────────────────────────────
    # PROJECTS
    # ─────────────────────────────────────────────────────────────
    def create_project(self, project_name: str, project_status: bool):
        with self.get_cursor() as cursor:
            cursor.execute(
                "INSERT INTO Projects (project_name, project_status) VALUES (%s, %s) RETURNING *;",
                (project_name, project_status)
            )
            return cursor.fetchone()

    def get_all_projects(self):
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT
                    p.*,
                    COUNT(CASE WHEN i.state = 'pending' THEN 1 END) as pending_count,
                    COUNT(CASE WHEN i.state = 'active' THEN 1 END) as active_count,
                    COUNT(CASE WHEN i.state = 'completed' THEN 1 END) as completed_count,
                    COUNT(i.id) as total_count
                FROM Projects p
                LEFT JOIN Internships i ON i.project_id = p.id
                GROUP BY p.id
                ORDER BY p.id DESC;
            """)
            return cursor.fetchall()

    def get_project_by_id(self, project_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Projects WHERE id = %s;", (project_id,))
            return cursor.fetchone()

    def update_project(self, project_id: int, project_name: str, project_status: bool):
        with self.get_cursor() as cursor:
            cursor.execute(
                "UPDATE Projects SET project_name = %s, project_status = %s WHERE id = %s RETURNING *;",
                (project_name, project_status, project_id)
            )
            return cursor.fetchone()

    def delete_project(self, project_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Projects WHERE id = %s RETURNING id;", (project_id,))
            return cursor.fetchone()

    def get_students_by_project(self, project_id: int):
        """Returns all students (active + completed) associated with a project."""
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT
                    s.id,
                    s.name,
                    s.regno,
                    s.idno,
                    s.email,
                    s.passoutyear,
                    d.deptname as department,
                    o.collegename as college,
                    i.id as internship_id,
                    i.stipend,
                    i.status as internship_status,
                    i.start_date,
                    i.end_date,
                    i.state
                FROM Internships i
                JOIN Student s ON i.student = s.id
                LEFT JOIN Departments d ON s.deptid = d.id
                LEFT JOIN Organization o ON s.collegename = o.id
                WHERE i.project_id = %s
                ORDER BY i.start_date DESC;
            """, (project_id,))
            return cursor.fetchall()

    # ─────────────────────────────────────────────────────────────
    # DEPARTMENTS
    # ─────────────────────────────────────────────────────────────
    def create_department(self, deptname: str, deptcode: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "INSERT INTO Departments (Deptname, Deptcode) VALUES (%s, %s) RETURNING *;",
                (deptname, deptcode)
            )
            return cursor.fetchone()

    def get_all_departments(self):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Departments;")
            return cursor.fetchall()

    def get_department_by_id(self, dept_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Departments WHERE id = %s;", (dept_id,))
            return cursor.fetchone()

    def update_department(self, dept_id: int, deptname: str, deptcode: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "UPDATE Departments SET Deptname = %s, Deptcode = %s WHERE id = %s RETURNING *;",
                (deptname, deptcode, dept_id)
            )
            return cursor.fetchone()

    def get_department_id(self, deptcode: str):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT id FROM Departments WHERE Deptcode = %s;", (deptcode,))
            return cursor.fetchone()["id"]

    def delete_department(self, dept_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Departments WHERE id = %s RETURNING id;", (dept_id,))
            return cursor.fetchone()

    # ─────────────────────────────────────────────────────────────
    # ORGANIZATIONS
    # ─────────────────────────────────────────────────────────────
    def create_organization(self, collegename: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "INSERT INTO Organization (collegename) VALUES (%s) RETURNING *;",
                (collegename,)
            )
            return cursor.fetchone()

    def get_all_organizations(self):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Organization;")
            return cursor.fetchall()

    def get_organization_by_id(self, org_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Organization WHERE id = %s;", (org_id,))
            return cursor.fetchone()

    def update_organization(self, org_id: int, collegename: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "UPDATE Organization SET collegename = %s WHERE id = %s RETURNING *;",
                (collegename, org_id)
            )
            return cursor.fetchone()

    def delete_organization(self, org_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Organization WHERE id = %s RETURNING id;", (org_id,))
            return cursor.fetchone()

    # ─────────────────────────────────────────────────────────────
    # STUDENTS
    # ─────────────────────────────────────────────────────────────

    def bulk_create_students(self, students: list):
        """Bulk insert students. Each item: {name, regno, idno, email, passoutyear, deptid, collegename}"""
        results = []
        with self.get_cursor() as cursor:
            for s in students:
                # Skip if regno already exists
                cursor.execute("SELECT id FROM Student WHERE regno = %s;", (s["regno"],))
                if cursor.fetchone():
                    continue
                cursor.execute("""
                    INSERT INTO Student (name, regno, idno, email, passoutyear, deptid, collegename)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    RETURNING *;
                """, (s["name"], s["regno"], s["idno"], s["email"],
                    s["passoutyear"], s["deptid"], s["collegename"]))
                results.append(cursor.fetchone())
        return results

    def search_students(self, query: str, limit: int = 10):
        """Search students by name or regno for typeahead."""
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT s.id, s.name, s.regno, s.email,
                d.deptname as department, o.collegename as college
                FROM Student s
                LEFT JOIN Departments d ON s.deptid = d.id
                LEFT JOIN Organization o ON s.collegename = o.id
                WHERE LOWER(s.name) LIKE LOWER(%s) OR LOWER(s.regno) LIKE LOWER(%s)
                LIMIT %s;
            """, (f"%{query}%", f"%{query}%", limit))
            return cursor.fetchall()

    def get_all_students(self):
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT s.*, d.Deptname as department, o.collegename as college
                FROM Student s
                LEFT JOIN Departments d ON s.deptid = d.id
                LEFT JOIN Organization o ON s.collegename = o.id;
            """)
            return cursor.fetchall()

    def get_all_students_with_internship(self):
        """Returns students that have at least one internship (pending/active/completed)."""
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT
                    s.id,
                    s.name,
                    s.regno,
                    s.idno,
                    s.email,
                    s.passoutyear,
                    d.deptname as department,
                    o.collegename as college,
                    i.id as internship_id,
                    p.project_name as intern_name,
                    p.id as project_id,
                    i.stipend,
                    i.status as internship_status,
                    i.start_date,
                    i.end_date,
                    i.state,
                    i.offer_letter_url,
                    i.signed_offer_url
                FROM Student s
                INNER JOIN Departments d ON s.deptid = d.id
                INNER JOIN Organization o ON s.collegename = o.id
                INNER JOIN LATERAL (
                    SELECT * FROM Internships
                    WHERE student = s.id
                    ORDER BY start_date DESC
                    LIMIT 1
                ) i ON true
                LEFT JOIN Projects p ON i.project_id = p.id
                WHERE i.state IN ('pending', 'active', 'completed')
                ORDER BY i.start_date DESC;
            """)
            return cursor.fetchall()

    def get_student_by_id(self, student_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT s.*, d.Deptname as department, o.collegename as college
                FROM Student s
                LEFT JOIN Departments d ON s.deptid = d.id
                LEFT JOIN Organization o ON s.collegename = o.id
                WHERE s.id = %s;
            """, (student_id,))
            return cursor.fetchone()

    def get_student_with_internship(self, student_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT
                    s.id,
                    s.name,
                    s.regno,
                    s.idno,
                    s.email,
                    s.passoutyear,
                    d.deptname as department,
                    o.collegename as college,
                    i.id as internship_id,
                    p.project_name as intern_name,
                    p.id as project_id,
                    i.stipend,
                    i.status as internship_status,
                    i.start_date,
                    i.end_date,
                    i.state,
                    i.offer_letter_url,
                    i.signed_offer_url
                FROM Student s
                LEFT JOIN Departments d ON s.deptid = d.id
                LEFT JOIN Organization o ON s.collegename = o.id
                LEFT JOIN LATERAL (
                    SELECT * FROM Internships
                    WHERE student = s.id
                    ORDER BY start_date DESC
                    LIMIT 1
                ) i ON true
                LEFT JOIN Projects p ON i.project_id = p.id
                WHERE s.id = %s;
            """, (student_id,))
            return cursor.fetchone()

    def get_student_by_regno(self, regno: int):
        with self.get_cursor() as cursor:
            cursor.execute("SELECT * FROM Student WHERE regno = %s;", (regno,))
            return cursor.fetchone()

    def update_student(self, student_id: int, name: str, regno: int, idno: str,
                    email: str, passoutyear: int, deptid: int, collegename: int):
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Student
                SET name = %s, regno = %s, idno = %s, email = %s,
                    passoutyear = %s, deptid = %s, collegename = %s
                WHERE id = %s
                RETURNING *;
            """, (name, regno, idno, email, passoutyear, deptid, collegename, student_id))
            return cursor.fetchone()

    def delete_student(self, student_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Student WHERE id = %s RETURNING id;", (student_id,))
            return cursor.fetchone()

    # ─────────────────────────────────────────────────────────────
    # ATTENDANCE
    # ─────────────────────────────────────────────────────────────
    def create_attendance(self, student_id: int, date: str, status: bool):
        with self.get_cursor() as cursor:
            cursor.execute("""
                INSERT INTO Attendance (student, date, status)
                VALUES (%s, %s, %s)
                RETURNING *;
            """, (student_id, date, status))
            return cursor.fetchone()

    def get_attendance_by_student(self, student_id: int):
        with self.get_cursor() as cursor:
            cursor.execute(
                "SELECT * FROM Attendance WHERE student = %s ORDER BY date DESC;",
                (student_id,)
            )
            return cursor.fetchall()

    def get_attendance_by_date(self, date: str):
        with self.get_cursor() as cursor:
            cursor.execute(
                "SELECT a.*, s.name as student_name FROM Attendance a JOIN Student s ON a.student = s.id WHERE a.date = %s;",
                (date,)
            )
            return cursor.fetchall()

    def update_attendance(self, attendance_id: int, status: bool):
        with self.get_cursor() as cursor:
            cursor.execute(
                "UPDATE Attendance SET status = %s WHERE id = %s RETURNING *;",
                (status, attendance_id)
            )
            return cursor.fetchone()

    def delete_attendance(self, attendance_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Attendance WHERE id = %s RETURNING id;", (attendance_id,))
            return cursor.fetchone()

    def upsert_attendance(self, student_id: int, date: str, status: bool):
        with self.get_cursor() as cursor:
            cursor.execute(
                "SELECT id FROM Attendance WHERE student = %s AND date = %s;",
                (student_id, date)
            )
            existing = cursor.fetchone()
            if existing:
                cursor.execute(
                    "UPDATE Attendance SET status = %s WHERE id = %s RETURNING *;",
                    (status, existing["id"])
                )
            else:
                cursor.execute(
                    "INSERT INTO Attendance (student, date, status) VALUES (%s, %s, %s) RETURNING *;",
                    (student_id, date, status)
                )
            return cursor.fetchone()

    def bulk_upsert_attendance(self, attendance_list: list):
        results = []
        with self.get_cursor() as cursor:
            for item in attendance_list:
                student_id = item["student_id"]
                date = item["date"]
                status = item["status"]
                cursor.execute(
                    "SELECT id FROM Attendance WHERE student = %s AND date = %s;",
                    (student_id, date)
                )
                existing = cursor.fetchone()
                if existing:
                    cursor.execute(
                        "UPDATE Attendance SET status = %s WHERE id = %s RETURNING *;",
                        (status, existing["id"])
                    )
                else:
                    cursor.execute(
                        "INSERT INTO Attendance (student, date, status) VALUES (%s, %s, %s) RETURNING *;",
                        (student_id, date, status)
                    )
                results.append(cursor.fetchone())
        return results

    # ─────────────────────────────────────────────────────────────
    # INTERNSHIPS
    # ─────────────────────────────────────────────────────────────
    def has_active_internship(self, student_id: int) -> bool:
        """Check if a student has an active or pending internship."""
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT COUNT(*) as count
                FROM Internships
                WHERE student = %s
                AND state IN ('pending', 'active');
            """, (student_id,))
            result = cursor.fetchone()
            return result['count'] > 0 if result else False

    def create_internship(self, project_id: int, stipend: bool, status: bool,
                        start_date: str, end_date: str, student_id: int, state: str = 'pending'):
        with self.get_cursor() as cursor:
            cursor.execute("""
                INSERT INTO Internships (project_id, stipend, status, start_date, end_date, student, state)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING *;
            """, (project_id, stipend, status, start_date, end_date, student_id, state))
            return cursor.fetchone()

    def get_all_internships(self):
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT i.*, s.name as student_name, p.project_name
                FROM Internships i
                JOIN Student s ON i.student = s.id
                JOIN Projects p ON i.project_id = p.id;
            """)
            return cursor.fetchall()

    def get_internship_by_id(self, internship_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT i.*, p.project_name
                FROM Internships i
                JOIN Projects p ON i.project_id = p.id
                WHERE i.id = %s;
            """, (internship_id,))
            return cursor.fetchone()

    def get_internships_by_student(self, student_id: int):
        """Returns all internships (history) for a student, including project info."""
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT i.*, p.project_name, p.project_status
                FROM Internships i
                JOIN Projects p ON i.project_id = p.id
                WHERE i.student = %s
                ORDER BY i.start_date DESC;
            """, (student_id,))
            return cursor.fetchall()

    def update_internship(self, internship_id: int, project_id: int, stipend: bool,
                        status: bool, start_date: str, end_date: str):
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Internships
                SET project_id = %s, stipend = %s, status = %s, start_date = %s, end_date = %s
                WHERE id = %s
                RETURNING *;
            """, (project_id, stipend, status, start_date, end_date, internship_id))
            return cursor.fetchone()

    def extend_internship(self, internship_id: int, new_end_date: str, reason: str):
        with self.get_cursor() as cursor:
            cursor.execute( "SELECT end_date FROM Internships WHERE id = %s;", (internship_id,))
            internship = cursor.fetchone()
            if not internship:
                raise Exception("Internship not found")
            previous_end_date = internship["end_date"]
            cursor.execute("""
                INSERT INTO InternshipExtensions
                (internship_id, previous_end_date, new_end_date, reason)
                VALUES (%s, %s, %s, %s);
            """, (internship_id, previous_end_date, new_end_date, reason))
            cursor.execute("""
                UPDATE Internships
                SET end_date = %s 
                WHERE id = %s
                RETURNING *;
            """, (new_end_date, internship_id))
            return cursor.fetchone()
        
    def get_internship_extensions(self, internship_id: int):
        """Return extension history of an internship"""
        with self.get_cursor() as cursor:
            cursor.execute("""
                SELECT *
                FROM InternshipExtensions
                WHERE internship_id = %s
                ORDER BY extended_at DESC;
            """, (internship_id,)) 
            return cursor.fetchall()
    
    def delete_internship(self, internship_id: int):
        with self.get_cursor() as cursor:
            cursor.execute("DELETE FROM Internships WHERE id = %s RETURNING id;", (internship_id,))
            return cursor.fetchone()

    # ─────────────────────────────────────────────────────────────
    # INTERNSHIP OFFER LETTER MANAGEMENT
    # ─────────────────────────────────────────────────────────────
    
    def update_internship_offer_letter(self, internship_id: int, offer_letter_url: str):
        """Update offer letter URL and generation timestamp"""
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Internships
                SET offer_letter_url = %s, offer_generated_at = CURRENT_TIMESTAMP
                WHERE id = %s
                RETURNING *;
            """, (offer_letter_url, internship_id))
            return cursor.fetchone()
    
    def update_internship_signed_offer(self, internship_id: int, signed_offer_url: str):
        """Update signed offer URL and upload timestamp"""
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Internships
                SET signed_offer_url = %s, signed_uploaded_at = CURRENT_TIMESTAMP
                WHERE id = %s
                RETURNING *;
            """, (signed_offer_url, internship_id))
            return cursor.fetchone()
    
    def activate_internship(self, internship_id: int):
        """Activate an internship (pending -> active)"""
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Internships
                SET state = 'active', activated_at = CURRENT_TIMESTAMP
                WHERE id = %s
                RETURNING *;
            """, (internship_id,))
            return cursor.fetchone()
    
    def update_internship_state(self, internship_id: int, state: str):
        """Update internship state"""
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Internships
                SET state = %s
                WHERE id = %s
                RETURNING *;
            """, (state, internship_id))
            return cursor.fetchone()
    
    def complete_internship(self, internship_id: int):
        """Mark an internship as completed"""
        with self.get_cursor() as cursor:
            cursor.execute("""
                UPDATE Internships
                SET state = 'completed', status = false
                WHERE id = %s
                RETURNING *;
            """, (internship_id,))
            return cursor.fetchone()
