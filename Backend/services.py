def autofill_student(enrollment_id: str) -> dict:
    """
    Parse enrollment ID to extract student details.
    Format: ORG + YY + DEPT + NUM (e.g., SEC24SC030)
    - ORG: SIT/SEC (3 chars)
    - YY: Year of admission (2 chars)
    - DEPT: Department code (2 chars)
    - NUM: Student number (3+ chars)
    """
    if len(enrollment_id) < 7:
        return {"error": "Invalid enrollment ID format"}
    
    org_code = enrollment_id[0:3].upper()
    year_code = enrollment_id[3:5]
    dept_code = enrollment_id[5:7].upper()
    
    try:
        passoutyear = int(year_code) + 4 + 2000
    except ValueError:
        passoutyear = None
    
    organization = None
    if org_code == "SIT":
        organization = "SIT"
    elif org_code == "SEC":
        organization = "SEC"
    
    department = None
    dept_mapping = {
 	"CE": "Civil Engineering",
	"CS": "Computer Science and Engineering",
	"EC": "Electronics and Communication Engineering",
	"EE": "Electrical and Electronics Engineering",
	"EI": "Electronics and Instrumentation Engineering",
	"IC": "Instrumentation and Control Engineering",
	"ME": "Mechanical Engineering",
	"PR": "Production Engineering",
	"IT": "Information Technology",
	"AI": "Artificial Intelligence and Data Science",
	"CB": "Computer Science and Business Systems",
	"MU": "Mechanical and Automation",
	"CJ": "Integrated CSE",
	"AM": "Artificial Intelligence and Machine Learning",
	"CL": "Computer Science And Engineering (Internet Of Things)",
    "SC": "Computer Science and Engineering (Cyber Security)"
    }
    department = dept_mapping.get(dept_code, dept_code)
    email = f"{enrollment_id.lower()}@sairamtap.edu.in"
    
    return {
        "email": email,
        "passoutyear": passoutyear,
        "organization": organization,
        "organization_code": org_code,
        "department": department,
        "department_code": dept_code,
    }


if __name__ == "__main__":
    print(autofill_student("SEC24SC030"))


import boto3
from botocore.exceptions import ClientError
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from io import BytesIO
from datetime import datetime
import os
from typing import Optional


class S3Service:
    """Service for handling file uploads and downloads to AWS S3"""
    
    def __init__(self):
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
            region_name=os.getenv('AWS_REGION', 'us-east-1')
        )
        self.bucket_name = os.getenv('AWS_BUCKET_NAME')
        
        if not self.bucket_name:
            raise ValueError("AWS_BUCKET_NAME environment variable is required")
    
    def upload_file(self, file_content: bytes, folder: str, filename: str, content_type: str = 'application/pdf') -> str:
        """
        Upload file to S3 and return the URL
        
        Args:
            file_content: File content as bytes
            folder: S3 folder path (e.g., 'offers/student_123/internship_456')
            filename: Name of the file
            content_type: MIME type of the file
            
        Returns:
            S3 URL of the uploaded file
        """
        try:
            key = f"{folder}/{filename}"
            
            self.s3_client.put_object(
                Bucket=self.bucket_name,
                Key=key,
                Body=file_content,
                ContentType=content_type
            )
            
            # Return the S3 URL
            url = f"https://{self.bucket_name}.s3.{os.getenv('AWS_REGION', 'us-east-1')}.amazonaws.com/{key}"
            return url
            
        except ClientError as e:
            raise Exception(f"Error uploading file to S3: {str(e)}")
    
    def _extract_key_from_url(self, s3_url: str) -> str:
        """
        Extract S3 object key from a full S3 URL.
        Handles formats:
          - https://bucket.s3.region.amazonaws.com/key
          - https://bucket.s3.amazonaws.com/key
        """
        try:
            # Remove the protocol and domain prefix
            prefix = f"https://{self.bucket_name}.s3."
            if s3_url.startswith(prefix):
                remainder = s3_url[len(prefix):]
                # remainder: region.amazonaws.com/key  OR  amazonaws.com/key
                idx = remainder.find('.amazonaws.com/')
                if idx != -1:
                    return remainder[idx + len('.amazonaws.com/'):]
            # Fallback: try splitting on bucket name
            parts = s3_url.split(f"{self.bucket_name}/", 1)
            if len(parts) == 2:
                return parts[1]
            raise ValueError(f"Cannot extract key from URL: {s3_url}")
        except Exception as e:
            raise ValueError(f"Invalid S3 URL format: {s3_url}. Error: {str(e)}")

    def generate_presigned_url(self, s3_url: str, expiration: int = 3600) -> str:
        """
        Generate a presigned URL for temporary access to a file
        
        Args:
            s3_url: Full S3 URL
            expiration: URL expiration time in seconds (default: 1 hour)
            
        Returns:
            Presigned URL
        """
        try:
            key = self._extract_key_from_url(s3_url)
            
            presigned_url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.bucket_name, 'Key': key},
                ExpiresIn=expiration
            )
            
            return presigned_url
            
        except ClientError as e:
            raise Exception(f"Error generating presigned URL: {str(e)}")
    
    def delete_file(self, s3_url: str) -> bool:
        """
        Delete a file from S3
        
        Args:
            s3_url: Full S3 URL
            
        Returns:
            True if successful
        """
        try:
            key = self._extract_key_from_url(s3_url)
            
            self.s3_client.delete_object(
                Bucket=self.bucket_name,
                Key=key
            )
            
            return True
            
        except ClientError as e:
            raise Exception(f"Error deleting file from S3: {str(e)}")


class PDFGenerationService:
    """Service for generating offer letter PDFs"""
    
    @staticmethod
    def generate_offer_letter(
        student_name: str,
        student_regno: str,
        student_email: str,
        project_name: str,
        start_date: str,
        end_date: str,
        stipend: bool,
        internship_id: int
    ) -> BytesIO:
        """
        Generate an offer letter PDF
        
        Args:
            student_name: Full name of the student
            student_regno: Registration number
            student_email: Email address
            project_name: Name of the project
            start_date: Internship start date (YYYY-MM-DD)
            end_date: Internship end date (YYYY-MM-DD)
            stipend: Whether stipend is provided
            internship_id: ID of the internship
            
        Returns:
            BytesIO object containing the PDF
        """
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4,
                                rightMargin=72, leftMargin=72,
                                topMargin=72, bottomMargin=18)
        
        # Container for the 'Flowable' objects
        elements = []
        
        # Define styles
        styles = getSampleStyleSheet()
        styles.add(ParagraphStyle(name='Center', alignment=TA_CENTER))
        styles.add(ParagraphStyle(name='Right', alignment=TA_RIGHT))
        styles.add(ParagraphStyle(name='Justify', alignment=TA_LEFT, 
                                 fontSize=11, leading=14, spaceAfter=12))
        
        # Header - Organization Name
        header = Paragraph(
            "<b>STIC - Student Incubation Center</b><br/>"
            "Sri Sairam Institute of Technology<br/>"
            "Chennai, Tamil Nadu - 600044",
            styles['Center']
        )
        elements.append(header)
        elements.append(Spacer(1, 0.3*inch))
        
        # Title
        title = Paragraph("<b>INTERNSHIP OFFER LETTER</b>", styles['Center'])
        elements.append(title)
        elements.append(Spacer(1, 0.3*inch))
        
        # Date
        current_date = datetime.now().strftime("%B %d, %Y")
        date_para = Paragraph(f"<b>Date:</b> {current_date}", styles['Normal'])
        elements.append(date_para)
        elements.append(Spacer(1, 0.2*inch))
        
        # Offer ID
        offer_id = Paragraph(f"<b>Offer ID:</b> STIC-{internship_id:06d}", styles['Normal'])
        elements.append(offer_id)
        elements.append(Spacer(1, 0.2*inch))
        
        # Student Details
        student_para = Paragraph(
            f"<b>To,</b><br/>"
            f"{student_name}<br/>"
            f"Registration No: {student_regno}<br/>"
            f"Email: {student_email}",
            styles['Normal']
        )
        elements.append(student_para)
        elements.append(Spacer(1, 0.2*inch))
        
        # Salutation
        salutation = Paragraph("Dear Candidate,", styles['Normal'])
        elements.append(salutation)
        elements.append(Spacer(1, 0.1*inch))
        
        # Offer Content
        stipend_text = "with stipend" if stipend else "without stipend"
        offer_content = Paragraph(
            f"We are pleased to offer you an internship position at STIC - Student Incubation Center. "
            f"This internship is {stipend_text} and will allow you to work on the <b>{project_name}</b> project. "
            f"We believe this opportunity will provide you with valuable experience and skills development.",
            styles['Justify']
        )
        elements.append(offer_content)
        elements.append(Spacer(1, 0.2*inch))
        
        # Internship Details Table
        details_data = [
            ['Internship Details', ''],
            ['Project Name:', project_name],
            ['Start Date:', start_date],
            ['End Date:', end_date],
            ['Stipend:', 'Yes' if stipend else 'No'],
        ]
        
        details_table = Table(details_data, colWidths=[2.5*inch, 3.5*inch])
        details_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ]))
        elements.append(details_table)
        elements.append(Spacer(1, 0.3*inch))
        
        # Terms and Conditions
        terms_title = Paragraph("<b>Terms and Conditions:</b>", styles['Normal'])
        elements.append(terms_title)
        elements.append(Spacer(1, 0.1*inch))
        
        terms = [
            "1. You are required to maintain confidentiality of all project-related information.",
            "2. Regular attendance and active participation are mandatory.",
            "3. You must adhere to the organization's code of conduct and policies.",
            "4. The internship may be terminated by either party with prior notice.",
            "5. A completion certificate will be issued upon successful completion of the internship."
        ]
        
        for term in terms:
            term_para = Paragraph(term, styles['Normal'])
            elements.append(term_para)
            elements.append(Spacer(1, 0.05*inch))
        
        elements.append(Spacer(1, 0.3*inch))
        
        # Acceptance Instructions
        acceptance = Paragraph(
            "Please sign and return this offer letter to confirm your acceptance of this internship position.",
            styles['Justify']
        )
        elements.append(acceptance)
        elements.append(Spacer(1, 0.3*inch))
        
        # Closing
        closing = Paragraph(
            "We look forward to having you as part of our team.<br/><br/>"
            "<b>Best Regards,</b><br/><br/><br/>"
            "<b>STIC Administration</b><br/>"
            "Student Incubation Center",
            styles['Normal']
        )
        elements.append(closing)
        elements.append(Spacer(1, 0.5*inch))
        
        # Student Signature Section
        signature_data = [
            ['_________________________', '_________________________'],
            ['Student Signature', 'Date'],
        ]
        signature_table = Table(signature_data, colWidths=[3*inch, 3*inch])
        signature_table.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 1), (-1, 1), 'Helvetica-Bold'),
        ]))
        elements.append(signature_table)
        
        # Build PDF
        doc.build(elements)
        
        # Reset buffer position
        buffer.seek(0)
        return buffer
