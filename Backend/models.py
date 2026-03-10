from pydantic import BaseModel, Field
from typing import Optional
from datetime import date 


class StudentBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    regno: int
    idno: str = Field(..., min_length=3, max_length=50)
    phone: str = Field(..., min_length=10, max_length=15)
    passoutyear: int
    deptid: int
    collegename: str = Field(..., min_length=3, max_length=150)


class StudentUpdate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    regno: int
    idno: str = Field(..., min_length=3, max_length=50)
    phone: str = Field(..., min_length=10, max_length=15)
    passoutyear: int
    deptid: int
    collegename: str = Field(..., min_length=3, max_length=150)
    
class StudentResponse(BaseModel):
    id: int
    name: str
    regno: int
    idno: str
    phone: str
    passoutyear: int
    deptid: int
    collegename: str

    class Config:
        from_attributes = True
        
class AttendanceCreate(BaseModel):
    student_id: int
    date: date
    is_present: bool
    
class AttendanceResponse(BaseModel):
    id: int
    student_id: int
    date: date
    is_present: bool
    
    class Config:
        from_attributes = True