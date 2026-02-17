from pydantic import BaseModel, EmailStr

class DoctorCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    specialty: str
    experience_years: int


class DoctorLogin(BaseModel):
    email: EmailStr
    password: str


class DoctorResponse(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    specialty: str
