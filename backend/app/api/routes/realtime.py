import json
import logging
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, Depends, status, HTTPException
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.core.websocket_manager import ws_manager
from app.core.security import verify_project_access
from app.models.models import User, Project
from app.services.realtime_service import RealtimeService

logger = logging.getLogger("streamage.realtime")
router = APIRouter(tags=["Real-time Live Channels"])

def authenticate_ws_token(token: Optional[str], db: Session) -> Optional[User]:
    """Decodes JWT token and returns authenticated active user or None."""
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        if not user_id:
            return None
        user = db.query(User).filter(User.id == int(user_id), User.is_active == True).first()
        return user
    except (JWTError, Exception) as e:
        logger.warning(f"WebSocket auth failed: {e}")
        return None

@router.websocket("/ws/projects/{project_id}")
async def websocket_project_channel(
    websocket: WebSocket,
    project_id: int,
    token: Optional[str] = Query(None)
):
    """
    Authenticated real-time WebSocket channel for a specific project.
    Strictly verifies user identity and department scope before allowing connection.
    """
    db: Session = SessionLocal()
    try:
        user = authenticate_ws_token(token, db)
        if not user:
            await websocket.close(code=4001, reason="Authentication failed")
            return

        # 1. Project existence check
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            await websocket.close(code=4004, reason="Project not found")
            return

        # 2. Server-side RBAC & Department Scoping check
        try:
            verify_project_access(user, project, action="view")
        except HTTPException as he:
            logger.warning(f"Unauthorized WS access by user {user.id} ({user.role}) to Project {project_id}: {he.detail}")
            # Reject with 4003 Forbidden
            await websocket.close(code=4003, reason="Access denied: Department or Role mismatch")
            return

        # 3. Register connection
        await ws_manager.connect(
            websocket=websocket,
            user_id=user.id,
            user_name=user.full_name,
            user_role=user.role,
            department_id=user.department_id,
            channel="project",
            project_id=project_id
        )

        # 4. Send initial handshake and active presence
        initial_presence = ws_manager.get_project_presence(project_id)
        await websocket.send_text(json.dumps({
            "type": "CONNECTION_ESTABLISHED",
            "channel": "project",
            "project_id": project_id,
            "user": {
                "id": user.id,
                "name": user.full_name,
                "role": user.role,
                "department_id": user.department_id
            },
            "presence": initial_presence
        }))

        # 5. Broadcast USER_ONLINE to project room
        RealtimeService.emit_presence_event(
            project_id=project_id,
            user=user,
            is_online=True,
            department_id=project.department_id
        )

        # 6. Listen for heartbeat ping/pong messages
        while True:
            data_text = await websocket.receive_text()
            try:
                msg = json.loads(data_text)
                if msg.get("type") == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG", "timestamp": msg.get("timestamp")}))
            except Exception:
                pass

    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
        if user and project:
            RealtimeService.emit_presence_event(
                project_id=project_id,
                user=user,
                is_online=False,
                department_id=project.department_id
            )
    except Exception as e:
        logger.error(f"Error in project WS channel {project_id}: {e}")
        await ws_manager.disconnect(websocket)
    finally:
        db.close()

@router.websocket("/ws/my-work")
async def websocket_my_work_channel(
    websocket: WebSocket,
    token: Optional[str] = Query(None)
):
    """
    Authenticated real-time stream for personal work, task updates, assignments, and blockers.
    """
    db: Session = SessionLocal()
    try:
        user = authenticate_ws_token(token, db)
        if not user:
            await websocket.close(code=4001, reason="Authentication failed")
            return

        await ws_manager.connect(
            websocket=websocket,
            user_id=user.id,
            user_name=user.full_name,
            user_role=user.role,
            department_id=user.department_id,
            channel="my_work"
        )

        await websocket.send_text(json.dumps({
            "type": "CONNECTION_ESTABLISHED",
            "channel": "my_work",
            "user_id": user.id
        }))

        while True:
            data_text = await websocket.receive_text()
            try:
                msg = json.loads(data_text)
                if msg.get("type") == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG", "timestamp": msg.get("timestamp")}))
            except Exception:
                pass

    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"Error in my_work WS channel: {e}")
        await ws_manager.disconnect(websocket)
    finally:
        db.close()

@router.websocket("/ws/notifications")
async def websocket_notifications_channel(
    websocket: WebSocket,
    token: Optional[str] = Query(None)
):
    """
    Authenticated real-time stream for user in-app notifications.
    """
    db: Session = SessionLocal()
    try:
        user = authenticate_ws_token(token, db)
        if not user:
            await websocket.close(code=4001, reason="Authentication failed")
            return

        await ws_manager.connect(
            websocket=websocket,
            user_id=user.id,
            user_name=user.full_name,
            user_role=user.role,
            department_id=user.department_id,
            channel="notifications"
        )

        await websocket.send_text(json.dumps({
            "type": "CONNECTION_ESTABLISHED",
            "channel": "notifications",
            "user_id": user.id
        }))

        while True:
            data_text = await websocket.receive_text()
            try:
                msg = json.loads(data_text)
                if msg.get("type") == "PING":
                    await websocket.send_text(json.dumps({"type": "PONG", "timestamp": msg.get("timestamp")}))
            except Exception:
                pass

    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"Error in notifications WS channel: {e}")
        await ws_manager.disconnect(websocket)
    finally:
        db.close()
