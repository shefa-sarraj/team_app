"""Add user accounts and give every task an owner

Creates the User table and a required Task.userId column that points at it.
Deleting a user deletes their tasks.

Tasks made before this migration have no owner, so they are deleted: on the
demo database they were sample data. Back up a database first if its tasks
matter. The Express backend (Prisma) doesn't know about accounts, so it can't
write to a database after this migration.

Revision ID: 0002
Revises: 0001
Create Date: 2027-01-02
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "User",
        sa.Column("id", sa.Text(), nullable=False),
        sa.Column("email", sa.Text(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("passwordHash", sa.Text(), nullable=False, server_default=""),
        sa.Column("isDemo", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "createdAt",
            postgresql.TIMESTAMP(precision=3),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.PrimaryKeyConstraint("id", name="User_pkey"),
        sa.UniqueConstraint("email", name="User_email_key"),
    )

    op.execute('DELETE FROM "Task"')
    op.add_column("Task", sa.Column("userId", sa.Text(), nullable=False))
    op.create_foreign_key(
        "Task_userId_fkey", "Task", "User", ["userId"], ["id"], ondelete="CASCADE"
    )
    op.create_index("ix_Task_userId", "Task", ["userId"])


def downgrade() -> None:
    op.drop_index("ix_Task_userId", table_name="Task")
    op.drop_constraint("Task_userId_fkey", "Task", type_="foreignkey")
    op.drop_column("Task", "userId")
    op.drop_table("User")
