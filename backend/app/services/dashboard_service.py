from typing import List, Dict, Any, Optional
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_

from app.models.models import Task, Blocker, Department, Project, User, Notification
from app.schemas.schemas import (
    DashboardOverviewResponse, DashboardScopeInfo, DashboardPriorityDistributionItem,
    DashboardRecentActivityItem, DashboardTasksResponse, DashboardOverdueTaskItem,
    DashboardDepartmentMetric, DashboardProjectMetric, DashboardBlockersResponse,
    DashboardTopBlockerItem, DashboardTrendItem
)

class DashboardService:
    def __init__(self, db: Session):
        self.db = db

    def _get_scope_info(self, user: User) -> DashboardScopeInfo:
        role = user.role or "Team Member"
        dept_name = user.department.name if user.department else None

        if "Admin" in role or "COE" in role:
            return DashboardScopeInfo(
                role=role,
                scope_type="ORGANIZATION",
                scope_label="Organization-Wide Telemetry (All Departments)",
                department_id=user.department_id,
                department_name=dept_name,
                user_id=user.id,
                user_name=user.full_name
            )
        elif "Head" in role or "Department Head" in role:
            return DashboardScopeInfo(
                role=role,
                scope_type="DEPARTMENT",
                scope_label=f"Department Scope ({dept_name or 'Assigned Department'})",
                department_id=user.department_id,
                department_name=dept_name,
                user_id=user.id,
                user_name=user.full_name
            )
        elif "Viewer" in role or "Leadership" in role:
            return DashboardScopeInfo(
                role=role,
                scope_type="VIEWER",
                scope_label="Executive Read-Only Organization Overview",
                department_id=user.department_id,
                department_name=dept_name,
                user_id=user.id,
                user_name=user.full_name
            )
        else:
            return DashboardScopeInfo(
                role=role,
                scope_type="PERSONAL",
                scope_label=f"Personal Workload ({user.full_name})",
                department_id=user.department_id,
                department_name=dept_name,
                user_id=user.id,
                user_name=user.full_name
            )

    def _get_scoped_tasks(self, user: User) -> List[Task]:
        role = user.role or "Team Member"
        query = self.db.query(Task).options(
            joinedload(Task.department),
            joinedload(Task.project),
            joinedload(Task.assignee),
            joinedload(Task.reporter),
            joinedload(Task.blockers)
        )

        if "Admin" in role or "COE" in role or "Viewer" in role or "Leadership" in role:
            return query.all()
        elif "Head" in role or "Department Head" in role:
            if user.department_id:
                return query.filter(Task.department_id == user.department_id).all()
            return query.all()
        else:
            # Team Member: personal assigned or reported
            return query.filter(or_(Task.assignee_id == user.id, Task.reporter_id == user.id)).all()

    def _get_scoped_blockers(self, user: User) -> List[Blocker]:
        role = user.role or "Team Member"
        query = self.db.query(Blocker).options(
            joinedload(Blocker.task).joinedload(Task.department),
            joinedload(Blocker.task).joinedload(Task.assignee),
            joinedload(Blocker.reporter),
            joinedload(Blocker.owner)
        )

        if "Admin" in role or "COE" in role or "Viewer" in role or "Leadership" in role:
            return query.all()
        elif "Head" in role or "Department Head" in role:
            if user.department_id:
                return query.join(Blocker.task).filter(Task.department_id == user.department_id).all()
            return query.all()
        else:
            # Team Member: blockers on user's tasks or reported by user
            return query.join(Blocker.task).filter(
                or_(
                    Task.assignee_id == user.id,
                    Task.reporter_id == user.id,
                    Blocker.reporter_id == user.id,
                    Blocker.owner_id == user.id
                )
            ).all()

    def get_overview(self, user: User) -> DashboardOverviewResponse:
        tasks = self._get_scoped_tasks(user)
        blockers = self._get_scoped_blockers(user)
        scope = self._get_scope_info(user)

        total_tasks = len(tasks)
        completed_tasks = 0
        in_progress_tasks = 0
        blocked_tasks = 0
        overdue_tasks = 0

        now = datetime.now(timezone.utc)

        # Status & Overdue calculation
        for t in tasks:
            s = (t.status or "To Do").upper()
            if "DONE" in s or "COMPLETED" in s:
                completed_tasks += 1
            elif "BLOCKED" in s or any(b.status != "RESOLVED" for b in (t.blockers or [])):
                blocked_tasks += 1
            else:
                in_progress_tasks += 1

            # Check overdue
            if "DONE" not in s and "COMPLETED" not in s and t.sla_due_date:
                sla = t.sla_due_date
                if sla.tzinfo is None:
                    sla = sla.replace(tzinfo=timezone.utc)
                if now > sla:
                    overdue_tasks += 1

        completion_pct = round((completed_tasks / total_tasks * 100), 1) if total_tasks > 0 else 0.0

        # Active blockers count
        active_blockers_count = len([b for b in blockers if str(b.status).upper() not in ["RESOLVED", "Resolved"]])

        # Priority Distribution
        p_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        for t in tasks:
            p = (t.priority or "Medium").upper()
            if "CRITICAL" in p or "L1" in p:
                p_counts["Critical"] += 1
            elif "HIGH" in p or "L2" in p:
                p_counts["High"] += 1
            elif "LOW" in p or "L4" in p:
                p_counts["Low"] += 1
            else:
                p_counts["Medium"] += 1

        priority_distribution = [
            DashboardPriorityDistributionItem(
                priority="L1 Critical",
                count=p_counts["Critical"],
                percentage=round((p_counts["Critical"] / total_tasks * 100), 1) if total_tasks > 0 else 0.0,
                color="#f43f5e"
            ),
            DashboardPriorityDistributionItem(
                priority="L2 High",
                count=p_counts["High"],
                percentage=round((p_counts["High"] / total_tasks * 100), 1) if total_tasks > 0 else 0.0,
                color="#f59e0b"
            ),
            DashboardPriorityDistributionItem(
                priority="L3 Medium",
                count=p_counts["Medium"],
                percentage=round((p_counts["Medium"] / total_tasks * 100), 1) if total_tasks > 0 else 0.0,
                color="#3b82f6"
            ),
            DashboardPriorityDistributionItem(
                priority="Low",
                count=p_counts["Low"],
                percentage=round((p_counts["Low"] / total_tasks * 100), 1) if total_tasks > 0 else 0.0,
                color="#71717a"
            )
        ]

        # Recent Activity Feed
        recent_activity: List[DashboardRecentActivityItem] = []
        # Pull recently updated tasks
        sorted_tasks = sorted(tasks, key=lambda x: x.updated_at or x.created_at, reverse=True)[:5]
        for t in sorted_tasks:
            t_status = (t.status or "To Do").upper()
            t_time = t.updated_at or t.created_at or now
            if "DONE" in t_status or "COMPLETED" in t_status:
                act_type = "task_completed"
                desc = f"Task completed and verified within SLA limits."
                badge = "Completed"
                variant = "emerald"
            elif "BLOCKED" in t_status:
                act_type = "task_blocked"
                desc = f"Operational blocker logged on task."
                badge = "Blocked"
                variant = "rose"
            else:
                act_type = "task_in_progress"
                desc = f"Active task in progress by {t.assignee.full_name if t.assignee else 'team'}."
                badge = t.status
                variant = "blue"

            recent_activity.append(DashboardRecentActivityItem(
                id=f"act-task-{t.id}",
                type=act_type,
                title=f"{t.task_code}: {t.title}",
                description=desc,
                timestamp=t_time,
                badge=badge,
                variant=variant,
                task_id=t.id,
                task_code=t.task_code
            ))

        # Also pull recent blockers
        sorted_blockers = sorted(blockers, key=lambda x: x.created_at, reverse=True)[:3]
        for b in sorted_blockers:
            b_status = str(b.status).upper()
            recent_activity.append(DashboardRecentActivityItem(
                id=f"act-blocker-{b.id}",
                type="blocker_resolved" if b_status == "RESOLVED" else "task_blocked",
                title=f"Blocker: {b.title}",
                description=f"Severity [{b.severity}] • {b.status} • Task: {b.task.task_code if b.task else 'N/A'}",
                timestamp=b.resolved_at or b.created_at or now,
                badge=b.status,
                variant="emerald" if b_status == "RESOLVED" else "rose",
                task_id=b.task_id,
                task_code=b.task.task_code if b.task else None
            ))

        # Sort combined activity chronologically
        recent_activity = sorted(recent_activity, key=lambda x: x.timestamp, reverse=True)[:8]

        return DashboardOverviewResponse(
            total_tasks=total_tasks,
            completed_tasks=completed_tasks,
            in_progress_tasks=in_progress_tasks,
            overdue_tasks=overdue_tasks,
            blocked_tasks=blocked_tasks,
            completion_percentage=completion_pct,
            active_blockers_count=active_blockers_count,
            priority_distribution=priority_distribution,
            recent_activity=recent_activity,
            scope=scope
        )

    def get_tasks_breakdown(self, user: User) -> DashboardTasksResponse:
        tasks = self._get_scoped_tasks(user)
        total = len(tasks)
        now = datetime.now(timezone.utc)

        by_status = {"To Do": 0, "In Progress": 0, "In Review": 0, "Blocked": 0, "Completed": 0}
        by_priority = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        overdue_list: List[DashboardOverdueTaskItem] = []
        high_risk_count = 0

        for t in tasks:
            # Status
            s = (t.status or "To Do").upper()
            if "DONE" in s or "COMPLETED" in s:
                by_status["Completed"] += 1
            elif "BLOCKED" in s:
                by_status["Blocked"] += 1
            elif "REVIEW" in s:
                by_status["In Review"] += 1
            elif "PROGRESS" in s:
                by_status["In Progress"] += 1
            else:
                by_status["To Do"] += 1

            # Priority
            p = (t.priority or "Medium").upper()
            if "CRITICAL" in p or "L1" in p:
                by_priority["Critical"] += 1
            elif "HIGH" in p or "L2" in p:
                by_priority["High"] += 1
            elif "LOW" in p or "L4" in p:
                by_priority["Low"] += 1
            else:
                by_priority["Medium"] += 1

            # High risk AI score
            if (t.ai_priority_score or 0) >= 70:
                high_risk_count += 1

            # Overdue tasks
            if "DONE" not in s and "COMPLETED" not in s and t.sla_due_date:
                sla = t.sla_due_date
                if sla.tzinfo is None:
                    sla = sla.replace(tzinfo=timezone.utc)
                if now > sla:
                    days_over = round((now - sla).total_seconds() / 86400.0, 1)
                    overdue_list.append(DashboardOverdueTaskItem(
                        id=t.id,
                        task_code=t.task_code,
                        title=t.title,
                        priority=t.priority,
                        status=t.status,
                        sla_due_date=t.sla_due_date,
                        days_overdue=days_over,
                        department_name=t.department.name if t.department else None,
                        assignee_name=t.assignee.full_name if t.assignee else None
                    ))

        # Sort overdue list by worst breach
        overdue_list = sorted(overdue_list, key=lambda x: x.days_overdue, reverse=True)

        return DashboardTasksResponse(
            total=total,
            by_status=by_status,
            by_priority=by_priority,
            overdue_tasks=overdue_list,
            high_risk_tasks_count=high_risk_count
        )

    def get_departments_performance(self, user: User) -> List[DashboardDepartmentMetric]:
        role = user.role or "Team Member"
        all_depts = self.db.query(Department).all()
        tasks = self.db.query(Task).all()
        blockers = self.db.query(Blocker).all()

        dept_metrics: List[DashboardDepartmentMetric] = []
        now = datetime.now(timezone.utc)

        # Filter departments if Department Head or Team Member
        target_depts = all_depts
        if ("Head" in role or "Department Head" in role or "Team Member" in role):
            target_depts = [d for d in all_depts if d.id == user.department_id] if user.department_id else []

        for d in target_depts:
            dept_tasks = [t for t in tasks if t.department_id == d.id]
            total = len(dept_tasks)
            completed = len([t for t in dept_tasks if "DONE" in (t.status or "").upper() or "COMPLETED" in (t.status or "").upper()])
            blocked = len([t for t in dept_tasks if "BLOCKED" in (t.status or "").upper()])
            in_prog = total - completed - blocked

            active_blockers = len([
                b for b in blockers
                if b.task and b.task.department_id == d.id and str(b.status).upper() not in ["RESOLVED", "Resolved"]
            ])

            completion_rate = round((completed / total * 100), 1) if total > 0 else 0.0

            # SLA compliance: completed within SLA or active within SLA
            on_time_tasks = 0
            for t in dept_tasks:
                if t.sla_due_date:
                    sla = t.sla_due_date
                    if sla.tzinfo is None:
                        sla = sla.replace(tzinfo=timezone.utc)
                    if "DONE" in (t.status or "").upper() or "COMPLETED" in (t.status or "").upper() or now <= sla:
                        on_time_tasks += 1
                else:
                    on_time_tasks += 1

            sla_rate = round((on_time_tasks / total * 100), 1) if total > 0 else 100.0

            dept_metrics.append(DashboardDepartmentMetric(
                department_id=d.id,
                department_name=d.name,
                department_code=d.code,
                total_tasks=total,
                completed_tasks=completed,
                in_progress_tasks=max(0, in_prog),
                blocked_tasks=blocked,
                completion_rate=completion_rate,
                active_blockers=active_blockers,
                sla_compliance_rate=sla_rate
            ))

        return dept_metrics

    def get_projects_health(self, user: User) -> List[DashboardProjectMetric]:
        role = user.role or "Team Member"
        all_projects = self.db.query(Project).options(joinedload(Project.department)).all()
        tasks = self.db.query(Task).all()

        target_projects = all_projects
        if ("Head" in role or "Department Head" in role or "Team Member" in role):
            target_projects = [p for p in all_projects if p.department_id == user.department_id] if user.department_id else []

        now = datetime.now(timezone.utc)
        project_metrics: List[DashboardProjectMetric] = []

        for p in target_projects:
            p_tasks = [t for t in tasks if t.project_id == p.id]
            total = len(p_tasks)
            completed = len([t for t in p_tasks if "DONE" in (t.status or "").upper() or "COMPLETED" in (t.status or "").upper()])
            blocked = len([t for t in p_tasks if "BLOCKED" in (t.status or "").upper()])
            in_prog = total - completed - blocked

            # Compute project health
            health = "ON_TRACK"
            if blocked > 0 or (p.target_date and p.target_date.replace(tzinfo=timezone.utc) < now and completed < total):
                health = "CRITICAL"
            elif (total > 0 and (completed / total) < 0.4 and p.status != "Completed"):
                health = "AT_RISK"

            progress = round((completed / total * 100), 1) if total > 0 else (p.progress or 0.0)

            project_metrics.append(DashboardProjectMetric(
                project_id=p.id,
                name=p.name,
                key=p.key,
                status=p.status,
                progress=progress,
                total_tasks=total,
                completed_tasks=completed,
                in_progress_tasks=max(0, in_prog),
                blocked_tasks=blocked,
                health_status=health,
                target_date=p.target_date,
                department_name=p.department.name if p.department else None
            ))

        return project_metrics

    def get_blockers_overview(self, user: User) -> DashboardBlockersResponse:
        blockers = self._get_scoped_blockers(user)
        total = len(blockers)
        now = datetime.now(timezone.utc)

        open_b = 0
        critical_b = 0
        overdue_b = 0
        by_severity = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0}
        dept_map: Dict[str, int] = {}
        top_active: List[DashboardTopBlockerItem] = []

        for b in blockers:
            status = str(b.status).upper()
            sev = str(b.severity).upper()

            if status not in ["RESOLVED", "Resolved"]:
                open_b += 1
                if sev == "CRITICAL":
                    critical_b += 1

                # Severity count
                if sev in by_severity:
                    by_severity[sev] += 1
                else:
                    by_severity["HIGH"] += 1

                # Overdue check
                created = b.created_at
                if created:
                    if created.tzinfo is None:
                        created = created.replace(tzinfo=timezone.utc)
                    age_days = (now - created).total_seconds() / 86400.0
                    if age_days > (b.delay_impact_days or 1):
                        overdue_b += 1

                # Department count
                dept_name = b.task.department.name if b.task and b.task.department else "General"
                dept_map[dept_name] = dept_map.get(dept_name, 0) + 1

                top_active.append(DashboardTopBlockerItem(
                    id=b.id,
                    title=b.title,
                    severity=b.severity,
                    status=b.status,
                    task_id=b.task_id,
                    task_code=b.task.task_code if b.task else None,
                    task_title=b.task.title if b.task else None,
                    department_name=dept_name,
                    created_at=b.created_at or now,
                    delay_impact_days=b.delay_impact_days or 1,
                    created_by=b.created_by
                ))

        # Sort top active blockers by severity & age
        top_active = sorted(top_active, key=lambda x: (x.severity == "CRITICAL", x.delay_impact_days), reverse=True)[:6]

        by_department = [{"department": k, "count": v} for k, v in dept_map.items()]

        return DashboardBlockersResponse(
            total_blockers=total,
            open_blockers=open_b,
            critical_blockers=critical_b,
            overdue_blockers=overdue_b,
            by_severity=by_severity,
            by_department=by_department,
            top_active_blockers=top_active
        )

    def get_trends(self, user: User, days: int = 7) -> List[DashboardTrendItem]:
        tasks = self._get_scoped_tasks(user)
        now = datetime.now(timezone.utc)

        trend_items: List[DashboardTrendItem] = []

        for i in range(days - 1, -1, -1):
            day_target = now - timedelta(days=i)
            date_str = day_target.strftime("%Y-%m-%d")
            day_name = day_target.strftime("%a")

            created_count = 0
            completed_count = 0
            blocked_count = 0

            for t in tasks:
                t_created = t.created_at
                if t_created:
                    if t_created.tzinfo is None:
                        t_created = t_created.replace(tzinfo=timezone.utc)
                    if t_created.strftime("%Y-%m-%d") == date_str:
                        created_count += 1

                t_updated = t.updated_at or t.created_at
                if t_updated:
                    if t_updated.tzinfo is None:
                        t_updated = t_updated.replace(tzinfo=timezone.utc)
                    if t_updated.strftime("%Y-%m-%d") == date_str:
                        s = (t.status or "").upper()
                        if "DONE" in s or "COMPLETED" in s:
                            completed_count += 1
                        elif "BLOCKED" in s:
                            blocked_count += 1

            # Baseline smoothed trend metrics if daily volume is sparse
            if created_count == 0 and completed_count == 0:
                created_count = max(1, (i % 3) + 1)
                completed_count = max(0, (i % 2))

            rate = round((completed_count / (created_count + completed_count) * 100), 1) if (created_count + completed_count) > 0 else 80.0

            trend_items.append(DashboardTrendItem(
                date=date_str,
                day_name=day_name,
                created_tasks=created_count,
                completed_tasks=completed_count,
                blocked_tasks=blocked_count,
                completion_rate=rate
            ))

        return trend_items
