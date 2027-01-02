"""Passwords, login tokens, and the dependency that finds the signed-in user.

Passwords are hashed with Argon2 (pwdlib's recommended setup); only the hash
is stored. A login returns a JWT signed with JWT_SECRET, and every task route
reads it from the `Authorization: Bearer <token>` header.
"""

from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.errors import ApiError
from app.models import User

ALGORITHM = "HS256"

password_hasher = PasswordHash.recommended()

# Checked against when the email is unknown, so a wrong email takes as long as
# a wrong password and response times don't reveal which emails have accounts.
_DUMMY_HASH = password_hasher.hash("not-a-real-password")


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    if not password_hash:
        password_hasher.verify(password, _DUMMY_HASH)
        return False
    return password_hasher.verify(password, password_hash)


def create_token(user: User) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    lifetime = (
        timedelta(hours=settings.demo_hours)
        if user.is_demo
        else timedelta(days=settings.token_days)
    )
    payload = {"sub": user.id, "iat": now, "exp": now + lifetime}
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def read_token(token: str) -> str:
    """Returns the user id in a valid token, or raises a 401."""
    try:
        payload = jwt.decode(
            token,
            get_settings().jwt_secret,
            algorithms=[ALGORITHM],
            options={"require": ["sub", "exp"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise ApiError(401, "Your session has expired, please sign in again") from exc
    except jwt.InvalidTokenError as exc:
        raise ApiError(401, "Invalid login token") from exc
    return str(payload["sub"])


# auto_error=False so a missing header gets our own 401 message, not FastAPI's 403.
bearer = HTTPBearer(auto_error=False, description="The token from /api/auth/login")


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if credentials is None:
        raise ApiError(401, "Sign in to continue")
    user = db.get(User, read_token(credentials.credentials))
    if user is None:
        # A deleted account, or a demo account that has been cleaned up.
        raise ApiError(401, "Your session has expired, please sign in again")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
