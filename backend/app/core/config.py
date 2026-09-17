import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Streamage.ai"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Security & Auth
    SECRET_KEY: str = os.getenv("SECRET_KEY", "streamage-super-secret-key-coe-ops-2026-secure-jwt-token-hash")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database (SQLite default for instant local execution, configurable to PostgreSQL)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./streamage.db")
    
    # AI Integration
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    
    class Config:
        case_sensitive = True

settings = Settings()
