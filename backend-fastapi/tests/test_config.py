from app.config import to_sqlalchemy_url


def test_a_prisma_url_becomes_a_psycopg_url():
    url = "postgresql://user:pw@host:5432/db?sslmode=require&schema=public&connection_limit=5"
    assert to_sqlalchemy_url(url) == "postgresql+psycopg://user:pw@host:5432/db?sslmode=require"


def test_the_short_postgres_scheme_is_accepted():
    assert to_sqlalchemy_url("postgres://u@h/db") == "postgresql+psycopg://u@h/db"


def test_other_urls_are_left_alone():
    assert to_sqlalchemy_url("sqlite://") == "sqlite://"
