from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.core import rbac
from app.models.models import Task, Project, Blocker, SOP, User, Department
from app.schemas.schemas import GlobalSearchResponse, GlobalSearchResultItem

router = APIRouter(prefix="/search", tags=["Global Unified Search"])

@router.get("", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query("", min_length=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Searches across Tasks, Projects, Blockers, SOPs, Users, and Departments.
    Strictly scoped to user's department for Department Head & Team Member.
    """
    term = f"%{q.strip()}%"
    results = []
    dept_id = current_user.department_id if current_user.role not in [rbac.ADMIN_COE, rbac.VIEWER] else None

    # 1. Tasks
    task_query = db.query(Task).filter(
        (Task.title.ilike(term)) | (Task.task_code.ilike(term)) | (Task.description.ilike(term))
    )
    if dept_id:
        task_query = task_query.filter(Task.department_id == dept_id)
    tasks = task_query.limit(8).all()
    for t in tasks:
        results.append(GlobalSearchResultItem(
            id=t.id,
            type="task",
            title=f"{t.task_code}: {t.title}",
            subtitle=f"Status: {t.status} | Priority: {t.priority}",
            badge=t.priority,
            url=f"/app/tasks"
        ))

    # 2. Projects
    project_query = db.query(Project).filter(
        (Project.name.ilike(term)) | (Project.key.ilike(term)) | (Project.description.ilike(term))
    )
    if dept_id:
        project_query = project_query.filter(Project.department_id == dept_id)
    projects = project_query.limit(5).all()
    for p in projects:
        results.append(GlobalSearchResultItem(
            id=p.id,
            type="project",
            title=f"{p.key}: {p.name}",
            subtitle=f"Status: {p.status} | Progress: {p.progress}%",
            badge=p.status,
            url=f"/app/projects"
        ))

    # 3. Blockers
    blocker_query = db.query(Blocker).filter(
        (Blocker.title.ilike(term)) | (Blocker.description.ilike(term)) | (Blocker.root_cause.ilike(term))
    )
    if dept_id:
        blocker_query = blocker_query.join(Blocker.task).filter(Task.department_id == dept_id)
    blockers = blocker_query.limit(5).all()
    for b in blockers:
        results.append(GlobalSearchResultItem(
            id=b.id,
            type="blocker",
            title=b.title,
            subtitle=f"Severity: {b.severity} | Status: {b.status}",
            badge=b.severity,
            url=f"/app/blockers"
        ))

    # 4. SOPs
    sop_query = db.query(SOP).filter(
        (SOP.title.ilike(term)) | (SOP.category.ilike(term)) | (SOP.content.ilike(term))
    )
    if dept_id:
        sop_query = sop_query.filter(SOP.department_id == dept_id)
    sops = sop_query.limit(5).all()
    for s in sops:
        results.append(GlobalSearchResultItem(
            id=s.id,
            type="sop",
            title=f"{s.title} (v{s.version})",
            subtitle=f"Category: {s.category}",
            badge="SOP",
            url=f"/app/sops"
        ))

    # 5. Users
    user_query = db.query(User).filter(
        (User.full_name.ilike(term)) | (User.email.ilike(term)) | (User.employee_code.ilike(term))
    )
    if dept_id:
        user_query = user_query.filter(User.department_id == dept_id)
    users = user_query.limit(5).all()
    for u in users:
        results.append(GlobalSearchResultItem(
            id=u.id,
            type="user",
            title=f"{u.full_name} ({u.employee_code})",
            subtitle=f"Role: {u.role} | {u.title or 'Staff'}",
            badge=u.role,
            url=f"/app/team"
        ))

    # 6. Departments
    dept_query = db.query(Department).filter(
        (Department.name.ilike(term)) | (Department.code.ilike(term))
    )
    if dept_id:
        dept_query = dept_query.filter(Department.id == dept_id)
    depts = dept_query.limit(4).all()
    for d in depts:
        results.append(GlobalSearchResultItem(
            id=d.id,
            type="department",
            title=f"{d.name} ({d.code})",
            subtitle=d.description or "Enterprise Department",
            badge="Dept",
            url=f"/app/departments"
        ))

    return GlobalSearchResponse(
        query=q,
        total_results=len(results),
        results=results
    )
