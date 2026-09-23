from typing import Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from datetime import timedelta

from app.models.models import User, Department
from app.schemas.schemas import UserCreate, LoginRequest, Token, UserRead
from app.repositories.user_repository import UserRepository, DepartmentRepository
from app.core.security import get_password_hash, verify_password, create_access_token, create_refresh_token, settings
from jose import jwt, JWTError

class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)
        self.dept_repo = DepartmentRepository(db)

    def register_user(self, user_in: UserCreate) -> User:
        if self.user_repo.get_by_email(user_in.email):
            raise HTTPException(status_code=400, detail="User email already registered")

        import random
        from datetime import datetime
        code = user_in.employee_code.strip().upper() if user_in.employee_code else f"EMP-{random.randint(100, 999)}"
        while self.user_repo.get_by_employee_code(code):
            code = f"EMP-{random.randint(100, 999)}"

        if user_in.department_id:
            dept = self.dept_repo.get_by_id(user_in.department_id)
            if not dept:
                raise HTTPException(status_code=400, detail="Specified department does not exist")

        # Crucial security rule: New employees default to "Team Member". Privileged roles cannot be self-selected.
        new_user = User(
            employee_code=code,
            full_name=user_in.full_name.strip(),
            email=user_in.email.strip().lower(),
            password_hash=get_password_hash(user_in.password),
            role="Team Member",  # Enforced security default
            department_id=user_in.department_id,
            title=user_in.title or "Team Member"
        )
        return self.user_repo.create(new_user)

    def authenticate_user(self, login_data: LoginRequest) -> Token:
        target_id = (login_data.identifier or login_data.email or "").strip()
        if not target_id:
            raise HTTPException(status_code=400, detail="Email or Employee ID is required")

        # Support login via Email or Employee Code
        user = self.user_repo.get_by_email(target_id.lower())
        if not user:
            user = self.user_repo.get_by_employee_code(target_id.upper())

        if not user or not verify_password(login_data.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect credentials. Please verify your Email/Employee ID and password.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not user.is_active:
            raise HTTPException(status_code=400, detail="Account is deactivated. Contact COE Administrator.")

        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        token_data = {"sub": str(user.id), "role": user.role, "email": user.email, "employee_code": user.employee_code}
        
        access_token = create_access_token(data=token_data, expires_delta=access_token_expires)
        refresh_token = create_refresh_token(data=token_data)

        user_read = UserRead.model_validate(user)
        return Token(access_token=access_token, refresh_token=refresh_token, token_type="bearer", user=user_read)

    def refresh_session(self, refresh_token_str: str) -> Token:
        try:
            payload = jwt.decode(refresh_token_str, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            if payload.get("type") != "refresh":
                raise HTTPException(status_code=401, detail="Invalid refresh token type")
            user_id = payload.get("sub")
            if not user_id:
                raise HTTPException(status_code=401, detail="Invalid refresh token payload")
        except JWTError:
            raise HTTPException(status_code=401, detail="Expired or invalid refresh token")

        user = self.user_repo.get_by_id(int(user_id))
        if not user or not user.is_active:
            raise HTTPException(status_code=401, detail="User account inactive or not found")

        token_data = {"sub": str(user.id), "role": user.role, "email": user.email, "employee_code": user.employee_code}
        new_access_token = create_access_token(data=token_data)
        new_refresh_token = create_refresh_token(data=token_data)

        user_read = UserRead.model_validate(user)
        return Token(access_token=new_access_token, refresh_token=new_refresh_token, token_type="bearer", user=user_read)
