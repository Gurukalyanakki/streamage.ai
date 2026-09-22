from typing import Optional, List
from sqlalchemy.orm import Session, joinedload
from app.models.models import User, Department

class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, user_id: int) -> Optional[User]:
        return self.db.query(User).options(joinedload(User.department)).filter(User.id == user_id).first()

    def get_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).options(joinedload(User.department)).filter(User.email == email).first()

    def get_by_employee_code(self, code: str) -> Optional[User]:
        return self.db.query(User).filter(User.employee_code == code).first()

    def get_all(self, skip: int = 0, limit: int = 100, department_id: Optional[int] = None) -> List[User]:
        query = self.db.query(User).options(joinedload(User.department))
        if department_id:
            query = query.filter(User.department_id == department_id)
        return query.offset(skip).limit(limit).all()

    def create(self, user: User) -> User:
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update(self, user: User) -> User:
        self.db.commit()
        self.db.refresh(user)
        return user


class DepartmentRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, dept_id: int) -> Optional[Department]:
        return self.db.query(Department).filter(Department.id == dept_id).first()

    def get_by_code(self, code: str) -> Optional[Department]:
        return self.db.query(Department).filter(Department.code == code).first()

    def get_all(self) -> List[Department]:
        return self.db.query(Department).all()

    def create(self, dept: Department) -> Department:
        self.db.add(dept)
        self.db.commit()
        self.db.refresh(dept)
        return dept

    def update(self, dept: Department) -> Department:
        self.db.commit()
        self.db.refresh(dept)
        return dept
