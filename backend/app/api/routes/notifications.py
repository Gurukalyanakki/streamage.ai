from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.schemas.schemas import NotificationRead
from app.models.models import User, Notification

notif_router = APIRouter()

@notif_router.get("/notifications", response_model=List[NotificationRead])
def get_my_notifications(
    unread_only: bool = False,
    category: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Notification).filter(Notification.user_id == current_user.id)
    if unread_only:
        query = query.filter(Notification.is_read == False)
    if category and category.lower() != 'all':
        query = query.filter(Notification.category.ilike(category))
    return query.order_by(Notification.created_at.desc()).all()

@notif_router.post("/notifications/mark-read")
@notif_router.patch("/notifications/read-all")
def mark_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.query(Notification).filter(Notification.user_id == current_user.id).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read"}

@notif_router.patch("/notifications/{notification_id}/read", response_model=NotificationRead)
def mark_single_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif
