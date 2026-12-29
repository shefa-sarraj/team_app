"""Create the Task table

The same table, enum types and defaults as the two Prisma migrations in
backend/prisma/migrations, so either backend can run on a database the other
one created. On a database Prisma already set up, run `alembic stamp head`
instead of `alembic upgrade head`.

Revision ID: 0001
Revises:
Create Date: 2026-12-29
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

priority = postgresql.ENUM("low", "medium", "high", name="Priority", create_type=False)
status = postgresql.ENUM("todo", "in-progress", "done", name="Status", create_type=False)


def upgrade() -> None:
    bind = op.get_bind()
    priority.create(bind, checkfirst=True)
    status.create(bind, checkfirst=True)

    op.create_table(
        "Task",
        sa.Column("id", sa.Text(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("assignee", sa.Text(), nullable=False),
        sa.Column("priority", priority, nullable=False, server_default="medium"),
        sa.Column("dueDate", sa.Text(), nullable=False, server_default=""),
        sa.Column("status", status, nullable=False, server_default="todo"),
        sa.Column(
            "createdAt",
            postgresql.TIMESTAMP(precision=3),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column("updatedAt", postgresql.TIMESTAMP(precision=3), nullable=False),
        sa.Column("progress", sa.Integer(), nullable=False, server_default="0"),
        sa.PrimaryKeyConstraint("id", name="Task_pkey"),
    )


def downgrade() -> None:
    op.drop_table("Task")
    bind = op.get_bind()
    status.drop(bind, checkfirst=True)
    priority.drop(bind, checkfirst=True)
