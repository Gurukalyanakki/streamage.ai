from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.schemas.schemas import UserCreate, LoginRequest, Token, RefreshTokenRequest, UserRead, UserUpdate
from app.services.auth_service import AuthService
from app.repositories.user_repository import UserRepository
from app.models.models import User

router = APIRouter()

@router.post("/auth/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    auth_service = AuthService(db)
    return auth_service.register_user(user_in)

@router.post("/auth/login", response_model=Token)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    auth_service = AuthService(db)
    return auth_service.authenticate_user(login_data)

@router.post("/auth/refresh", response_model=Token)
def refresh_token(refresh_in: RefreshTokenRequest, db: Session = Depends(get_db)):
    auth_service = AuthService(db)
    return auth_service.refresh_session(refresh_in.refresh_token)

@router.post("/auth/logout")
def logout(current_user: User = Depends(get_current_user)):
    return {"message": "Successfully logged out session", "user_id": current_user.id}

@router.get("/auth/me", response_model=UserRead)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# --- Users & Employee Directory ---
@router.get("/users", response_model=List[UserRead])
def list_users(
    department_id: int = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = UserRepository(db)
    return repo.get_all(department_id=department_id)

@router.put("/users/{user_id}", response_model=UserRead)
def update_user_role_or_profile(
    user_id: int,
    user_in: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = UserRepository(db)
    target_user = repo.get_by_id(user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    # Role updates require Admin role!
    if user_in.role and user_in.role != target_user.role:
        if current_user.role != "Admin / COE":
            raise HTTPException(status_code=403, detail="Only Admin / COE can update user authorization roles")

    update_data = user_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(target_user, field, val)

    return repo.update(target_user)
