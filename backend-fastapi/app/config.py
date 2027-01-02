"""Settings, read from the environment or a .env file.

DATABASE_URL may be written the way Prisma expects it (postgresql://...),
so the same value works for both backends. It is converted to the
SQLAlchemy + psycopg form here, and Prisma-only query parameters are dropped.
"""

from functools import lru_cache
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Query parameters Prisma understands but libpq (psycopg) rejects.
PRISMA_ONLY_PARAMS = {"schema", "connection_limit", "pool_timeout", "pgbouncer"}

# Local frontends that are always allowed, as in the Express backend.
LOCAL_ORIGINS = ["http://localhost:5173", "http://localhost:5174"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    client_origin: str = ""

    # Signs the login tokens: a long random value, at least 32 characters.
    # Make one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret: str = Field(min_length=32)
    token_days: int = 7
    # Demo accounts, and their tasks, are deleted this long after they are made.
    demo_hours: int = 24

    @property
    def sqlalchemy_url(self) -> str:
        return to_sqlalchemy_url(self.database_url)

    @property
    def allowed_origins(self) -> list[str]:
        origins = list(LOCAL_ORIGINS)
        if self.client_origin and self.client_origin not in origins:
            origins.append(self.client_origin)
        return origins


def to_sqlalchemy_url(url: str) -> str:
    parts = urlsplit(url)
    if parts.scheme not in ("postgres", "postgresql"):
        return url
    scheme = "postgresql+psycopg"
    query = urlencode(
        [(key, value) for key, value in parse_qsl(parts.query) if key not in PRISMA_ONLY_PARAMS]
    )
    return urlunsplit((scheme, parts.netloc, parts.path, query, parts.fragment))


@lru_cache
def get_settings() -> Settings:
    return Settings()
