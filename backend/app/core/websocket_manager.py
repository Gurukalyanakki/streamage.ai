import asyncio
import json
from typing import Dict, Set, Optional, List, Any
from dataclasses import dataclass, field
from datetime import datetime, timezone
from fastapi import WebSocket

def utc_now_iso():
    return datetime.now(timezone.utc).isoformat()

@dataclass
class ConnectionMeta:
    websocket: WebSocket
    user_id: int
    user_name: str
    user_role: str
    department_id: Optional[int]
    channel: str
    project_id: Optional[int] = None
    connected_at: str = field(default_factory=utc_now_iso)

class WebSocketManager:
    """
    Centralized in-memory WebSocket manager with channel-based connection pooling,
    presence tracking, and department/role authorization verification.
    """
    def __init__(self):
        # project_id -> Set of WebSockets
        self.project_rooms: Dict[int, Set[WebSocket]] = {}
        # user_id -> Set of WebSockets (for /ws/my-work and /ws/notifications)
        self.user_rooms: Dict[int, Set[WebSocket]] = {}
        # General notification listeners: user_id -> Set of WebSockets
        self.notification_rooms: Dict[int, Set[WebSocket]] = {}
        # websocket -> ConnectionMeta
        self.connections: Dict[WebSocket, ConnectionMeta] = {}
        self._lock = asyncio.Lock()

    async def connect(
        self,
        websocket: WebSocket,
        user_id: int,
        user_name: str,
        user_role: str,
        department_id: Optional[int],
        channel: str,
        project_id: Optional[int] = None
    ):
        await websocket.accept()
        meta = ConnectionMeta(
            websocket=websocket,
            user_id=user_id,
            user_name=user_name,
            user_role=user_role,
            department_id=department_id,
            channel=channel,
            project_id=project_id
        )

        async with self._lock:
            self.connections[websocket] = meta

            if channel == "project" and project_id is not None:
                if project_id not in self.project_rooms:
                    self.project_rooms[project_id] = set()
                self.project_rooms[project_id].add(websocket)

            elif channel == "my_work":
                if user_id not in self.user_rooms:
                    self.user_rooms[user_id] = set()
                self.user_rooms[user_id].add(websocket)

            elif channel == "notifications":
                if user_id not in self.notification_rooms:
                    self.notification_rooms[user_id] = set()
                self.notification_rooms[user_id].add(websocket)

    async def disconnect(self, websocket: WebSocket) -> Optional[ConnectionMeta]:
        meta = None
        async with self._lock:
            if websocket in self.connections:
                meta = self.connections.pop(websocket)

                if meta.channel == "project" and meta.project_id is not None:
                    if meta.project_id in self.project_rooms:
                        self.project_rooms[meta.project_id].discard(websocket)
                        if not self.project_rooms[meta.project_id]:
                            del self.project_rooms[meta.project_id]

                elif meta.channel == "my_work":
                    if meta.user_id in self.user_rooms:
                        self.user_rooms[meta.user_id].discard(websocket)
                        if not self.user_rooms[meta.user_id]:
                            del self.user_rooms[meta.user_id]

                elif meta.channel == "notifications":
                    if meta.user_id in self.notification_rooms:
                        self.notification_rooms[meta.user_id].discard(websocket)
                        if not self.notification_rooms[meta.user_id]:
                            del self.notification_rooms[meta.user_id]

        return meta

    def get_project_presence(self, project_id: int) -> List[Dict[str, Any]]:
        """Returns unique active users connected to the project room."""
        sockets = self.project_rooms.get(project_id, set())
        seen_users = {}
        for ws in sockets:
            meta = self.connections.get(ws)
            if meta and meta.user_id not in seen_users:
                seen_users[meta.user_id] = {
                    "user_id": meta.user_id,
                    "name": meta.user_name,
                    "role": meta.user_role,
                    "department_id": meta.department_id,
                    "status": "online"
                }
        return list(seen_users.values())

    async def broadcast_to_project(
        self,
        project_id: int,
        event: Dict[str, Any],
        department_id: Optional[int] = None
    ):
        """
        Broadcasts event to all active connections in the project room.
        Performs server-side authorization check before sending to each connection.
        """
        sockets = list(self.project_rooms.get(project_id, set()))
        if not sockets:
            return

        dead_sockets = []
        payload_str = json.dumps(event)

        for ws in sockets:
            meta = self.connections.get(ws)
            if not meta:
                dead_sockets.append(ws)
                continue

            # Authorization Filter: If department specified, non-Admins must belong to department
            if department_id is not None:
                if meta.user_role not in ["Admin / COE", "Viewer / Leadership"]:
                    if meta.department_id != department_id:
                        # Skip delivering cross-department event
                        continue

            try:
                await ws.send_text(payload_str)
            except Exception:
                dead_sockets.append(ws)

        if dead_sockets:
            for ws in dead_sockets:
                await self.disconnect(ws)

    async def broadcast_to_user(self, user_id: int, event: Dict[str, Any]):
        """Delivers event directly to all connections of a specific user."""
        target_sockets = set()
        if user_id in self.user_rooms:
            target_sockets.update(self.user_rooms[user_id])
        if user_id in self.notification_rooms:
            target_sockets.update(self.notification_rooms[user_id])

        if not target_sockets:
            return

        dead_sockets = []
        payload_str = json.dumps(event)

        for ws in list(target_sockets):
            try:
                await ws.send_text(payload_str)
            except Exception:
                dead_sockets.append(ws)

        if dead_sockets:
            for ws in dead_sockets:
                await self.disconnect(ws)

    async def broadcast_to_department(self, department_id: int, event: Dict[str, Any]):
        """Delivers event to all connected users belonging to the department or Admins."""
        payload_str = json.dumps(event)
        dead_sockets = []

        for ws, meta in list(self.connections.items()):
            if meta.user_role in ["Admin / COE", "Viewer / Leadership"] or meta.department_id == department_id:
                try:
                    await ws.send_text(payload_str)
                except Exception:
                    dead_sockets.append(ws)

        if dead_sockets:
            for ws in dead_sockets:
                await self.disconnect(ws)

# Global Singleton Instance
ws_manager = WebSocketManager()
