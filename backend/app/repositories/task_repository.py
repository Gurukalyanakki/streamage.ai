from typing import Optional, List
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_
from app.models.models import Task, Project, Blocker, Notification, SOP

class TaskRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, task_id: int) -> Optional[Task]:
        return self.db.query(Task).options(
            joinedload(Task.department),
            joinedload(Task.project),
            joinedload(Task.assignee),
            joinedload(Task.reporter),
            joinedload(Task.blockers)
        ).filter(Task.id == task_id).first()

    def get_by_code(self, code: str) -> Optional[Task]:
        return self.db.query(Task).filter(Task.task_code == code).first()

    def get_all(
        self,
        search: Optional[str] = None,
        status: Optional[str] = None,
        priority: Optional[str] = None,
        department_id: Optional[int] = None,
        project_id: Optional[int] = None,
        assignee_id: Optional[int] = None,
        tag: Optional[str] = None,
        has_blocker: Optional[bool] = None,
        skip: int = 0,
        limit: int = 200
    ) -> List[Task]:
        query = self.db.query(Task).options(
            joinedload(Task.department),
            joinedload(Task.project),
            joinedload(Task.assignee),
            joinedload(Task.reporter)
        )

        if search:
            search_fmt = f"%{search}%"
            query = query.filter(
                or_(
                    Task.title.ilike(search_fmt),
                    Task.description.ilike(search_fmt),
                    Task.task_code.ilike(search_fmt)
                )
            )

        if status:
            query = query.filter(Task.status == status)

        if priority:
            query = query.filter(Task.priority == priority)

        if department_id:
            query = query.filter(Task.department_id == department_id)

        if project_id:
            query = query.filter(Task.project_id == project_id)

        if assignee_id:
            query = query.filter(Task.assignee_id == assignee_id)

        if has_blocker is not None:
            if has_blocker:
                query = query.filter(Task.blockers.any())
            else:
                query = query.filter(~Task.blockers.any())

        return query.order_by(Task.ai_priority_score.desc(), Task.created_at.desc()).offset(skip).limit(limit).all()

    def create(self, task: Task) -> Task:
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        return task

    def update(self, task: Task) -> Task:
        self.db.commit()
        self.db.refresh(task)
        return task

    def delete(self, task: Task) -> None:
        self.db.delete(task)
        self.db.commit()


class ProjectRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, project_id: int) -> Optional[Project]:
        return self.db.query(Project).options(
            joinedload(Project.department),
            joinedload(Project.owner)
        ).filter(Project.id == project_id).first()

    def get_all(self, department_id: Optional[int] = None) -> List[Project]:
        query = self.db.query(Project).options(
            joinedload(Project.department),
            joinedload(Project.owner)
        )
        if department_id:
            query = query.filter(Project.department_id == department_id)
        return query.all()

    def create(self, project: Project) -> Project:
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return project

    def update(self, project: Project) -> Project:
        self.db.commit()
        self.db.refresh(project)
        return project


class BlockerRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, blocker_id: int) -> Optional[Blocker]:
        return self.db.query(Blocker).options(
            joinedload(Blocker.task).joinedload(Task.department),
            joinedload(Blocker.task).joinedload(Task.assignee),
            joinedload(Blocker.reporter),
            joinedload(Blocker.owner)
        ).filter(Blocker.id == blocker_id).first()

    def get_all(
        self,
        status: Optional[str] = None,
        task_id: Optional[int] = None,
        severity: Optional[str] = None,
        department_id: Optional[int] = None
    ) -> List[Blocker]:
        query = self.db.query(Blocker).options(
            joinedload(Blocker.task).joinedload(Task.department),
            joinedload(Blocker.task).joinedload(Task.assignee),
            joinedload(Blocker.reporter),
            joinedload(Blocker.owner)
        )
        if status:
            if status.upper() == "OPEN":
                query = query.filter(Blocker.status.in_(["OPEN", "Active", "Investigating"]))
            elif status.upper() == "IN_PROGRESS":
                query = query.filter(Blocker.status.in_(["IN_PROGRESS", "Investigating", "Mitigated"]))
            elif status.upper() == "RESOLVED":
                query = query.filter(Blocker.status.in_(["RESOLVED", "Resolved"]))
            else:
                query = query.filter(Blocker.status.ilike(status))
        if severity:
            query = query.filter(Blocker.severity.ilike(severity))
        if task_id:
            query = query.filter(Blocker.task_id == task_id)
        if department_id:
            query = query.join(Blocker.task).filter(Task.department_id == department_id)
        return query.order_by(Blocker.created_at.desc()).all()

    def create(self, blocker: Blocker) -> Blocker:
        self.db.add(blocker)
        self.db.commit()
        self.db.refresh(blocker)
        return blocker

    def update(self, blocker: Blocker) -> Blocker:
        self.db.commit()
        self.db.refresh(blocker)
        return blocker


class NotificationRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_user_notifications(self, user_id: int, unread_only: bool = False) -> List[Notification]:
        query = self.db.query(Notification).filter(Notification.user_id == user_id)
        if unread_only:
            query = query.filter(Notification.is_read == False)
        return query.order_by(Notification.created_at.desc()).all()

    def create(self, notification: Notification) -> Notification:
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def mark_all_read(self, user_id: int) -> None:
        self.db.query(Notification).filter(Notification.user_id == user_id).update({"is_read": True})
        self.db.commit()


class SOPRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, sop_id: int) -> Optional[SOP]:
        return self.db.query(SOP).options(joinedload(SOP.department)).filter(SOP.id == sop_id).first()

    def get_all(self, department_id: Optional[int] = None) -> List[SOP]:
        query = self.db.query(SOP).options(joinedload(SOP.department))
        if department_id:
            query = query.filter(SOP.department_id == department_id)
        return query.all()

    def create(self, sop: SOP) -> SOP:
        self.db.add(sop)
        self.db.commit()
        self.db.refresh(sop)
        return sop

    def update(self, sop: SOP) -> SOP:
        self.db.commit()
        self.db.refresh(sop)
        return sop
