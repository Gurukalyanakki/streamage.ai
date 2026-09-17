from datetime import datetime, timedelta, timezone
from typing import Optional, List
import bcrypt
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        pw_bytes = plain_password.encode('utf-8')[:72]
        hash_bytes = hashed_password.encode('utf-8')
        return bcrypt.checkpw(pw_bytes, hash_bytes)
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    pw_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pw_bytes, salt).decode('utf-8')

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=30)
    to_encode.update({"exp": expire, "type": "refresh"})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    from app.models.models import User
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user account")
    return user

class RoleChecker:
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user = Depends(get_current_user)):
        if current_user.role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied for role '{current_user.role}'. Authorized roles: {', '.join(self.allowed_roles)}"
            )
        return current_user

class PermissionChecker:
    def __init__(self, required_permission: str):
        self.required_permission = required_permission

    def __call__(self, current_user = Depends(get_current_user)):
        from app.core.rbac import has_permission
        if not has_permission(current_user.role, self.required_permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Missing required permission '{self.required_permission}' for role '{current_user.role}'."
            )
        return current_user

def require_permission(permission: str):
    return PermissionChecker(permission)

def get_scoped_department_id(current_user, requested_department_id: Optional[int] = None) -> Optional[int]:
    """
    Returns the enforced department_id filter for database queries:
    - Admin / COE & Viewer / Leadership: Can query all departments (returns requested_department_id or None).
    - Department Head & Team Member: Strictly returns current_user.department_id.
      If a non-matching requested_department_id is explicitly passed, raises 403 Forbidden.
    """
    from app.core.rbac import ADMIN_COE, VIEWER

    if current_user.role in [ADMIN_COE, VIEWER]:
        return requested_department_id

    # For Department Head & Team Member:
    if not current_user.department_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is not assigned to any active department."
        )

    if requested_department_id is not None and requested_department_id != current_user.department_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. Role '{current_user.role}' is restricted to Department ID {current_user.department_id} and cannot access Department ID {requested_department_id}."
        )

    return current_user.department_id

def verify_department_scope(current_user, target_department_id: Optional[int]) -> bool:
    """
    Validates department scope on resource creation or modification.
    """
    from app.core.rbac import ADMIN_COE

    if current_user.role == ADMIN_COE:
        return True

    if not current_user.department_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is not assigned to any active department."
        )

    if target_department_id is not None and target_department_id != current_user.department_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. Role '{current_user.role}' is scoped to Department ID {current_user.department_id} and cannot operate on Department ID {target_department_id}."
        )

    return True

def verify_task_access(current_user, task, action: str = "view") -> bool:
    """
    Enforces fine-grained task read and mutation rules:
    - Admin / COE: Full access.
    - Viewer / Leadership: Read-only. Mutation raises 403.
    - Department Head: Must match task.department_id == current_user.department_id.
    - Team Member:
      - view: must match department or assigned/reported.
      - status/blocker mutation: must match department or assigned.
      - edit/delete: must be assignee or reporter.
    """
    from app.core.rbac import ADMIN_COE, DEPARTMENT_HEAD, TEAM_MEMBER, VIEWER

    if current_user.role == ADMIN_COE:
        return True

    if current_user.role == VIEWER:
        if action != "view":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Role 'Viewer / Leadership' is read-only and cannot mutate task data."
            )
        return True

    if current_user.role == DEPARTMENT_HEAD:
        if task.department_id and current_user.department_id and task.department_id != current_user.department_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Department Head is restricted to tasks in Department ID {current_user.department_id}."
            )
        return True

    if current_user.role == TEAM_MEMBER:
        if action == "view":
            if task.department_id and current_user.department_id and task.department_id != current_user.department_id:
                # If assigned or reporter, allow view
                if task.assignee_id != current_user.id and task.reporter_id != current_user.id:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Access denied. Team Member cannot view tasks from another department."
                    )
            return True

        if action in ["status", "blocker"]:
            if task.department_id and current_user.department_id and task.department_id != current_user.department_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Team Member can only log blockers or update status on tasks within their department."
                )
            return True

        # For full edit / delete: must be assignee or reporter
        is_assignee = task.assignee_id == current_user.id
        is_reporter = task.reporter_id == current_user.id
        if not (is_assignee or is_reporter):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Team Member can only edit or delete tasks explicitly assigned to them or reported by them."
            )
        return True

    return True

def verify_task_mutation_access(current_user, task, action: str = "edit") -> bool:
    """Alias for backwards-compatibility."""
    return verify_task_access(current_user, task, action=action)

def verify_project_access(current_user, project, action: str = "view") -> bool:
    """
    Enforces project scoping:
    - Admin / COE: Full access.
    - Viewer / Leadership: Read-only.
    - Department Head & Team Member: project.department_id == current_user.department_id.
    """
    from app.core.rbac import ADMIN_COE, VIEWER

    if current_user.role == ADMIN_COE:
        return True

    if current_user.role == VIEWER:
        if action != "view":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Role 'Viewer / Leadership' is read-only and cannot mutate project data."
            )
        return True

    if project.department_id and current_user.department_id and project.department_id != current_user.department_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. You cannot access projects belonging to Department ID {project.department_id}."
        )

    return True

def verify_blocker_access(current_user, blocker, action: str = "view") -> bool:
    """
    Enforces blocker scoping through its associated task and department.
    """
    from app.core.rbac import ADMIN_COE, VIEWER

    if current_user.role == ADMIN_COE:
        return True

    if current_user.role == VIEWER:
        if action != "view":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Role 'Viewer / Leadership' is read-only and cannot mutate blocker records."
            )
        return True

    if blocker.task:
        return verify_task_access(current_user, blocker.task, action=action)

    return True

def verify_sop_access(current_user, sop, action: str = "view") -> bool:
    """
    Enforces SOP scoping:
    - Admin / COE: Full access.
    - Viewer / Leadership: Read-only.
    - Department Head & Team Member: sop.department_id == current_user.department_id.
    """
    from app.core.rbac import ADMIN_COE, VIEWER

    if current_user.role == ADMIN_COE:
        return True

    if current_user.role == VIEWER:
        if action != "view":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Role 'Viewer / Leadership' is read-only and cannot mutate SOP records."
            )
        return True

    if sop.department_id and current_user.department_id and sop.department_id != current_user.department_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied. You cannot access SOPs belonging to Department ID {sop.department_id}."
        )

    return True
