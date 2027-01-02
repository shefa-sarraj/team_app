"""A small in-memory rate limit for the sign-in routes.

It counts requests per client IP in a sliding window and answers 429 past the
limit, which slows down password guessing and mass sign-ups. The counts live
in the process, so on a serverless host each instance keeps its own: a speed
bump rather than a hard guarantee. A shared store such as Redis would make it
exact.
"""

import time
from collections import defaultdict, deque
from collections.abc import Callable

from fastapi import Request

from app.errors import ApiError


class RateLimiter:
    def __init__(self, clock: Callable[[], float] = time.monotonic) -> None:
        self._clock = clock
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def hit(self, key: str, limit: int, window: float) -> bool:
        """Records one request; False if the key is already over the limit."""
        now = self._clock()
        hits = self._hits[key]
        while hits and hits[0] <= now - window:
            hits.popleft()
        if len(hits) >= limit:
            return False
        hits.append(now)
        return True


def client_ip(request: Request) -> str:
    # Vercel (and most proxies) put the caller's address first in X-Forwarded-For.
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def rate_limit(name: str, limit: int, window: float = 60.0):
    """A dependency allowing `limit` requests per `window` seconds per IP."""

    def dependency(request: Request) -> None:
        limiter: RateLimiter = request.app.state.rate_limiter
        if not limiter.hit(f"{name}:{client_ip(request)}", limit, window):
            raise ApiError(429, "Too many attempts, please wait a minute and try again")

    return dependency
