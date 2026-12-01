"""
Create a platform admin, or reset an admin's password.
Admins have no public sign-up; this script is the only way in.

Run from the backend folder (the one containing `app/`):

    python -m scripts.create_admin --email admin@example.com --name "Asha Rao"
    python -m scripts.create_admin --email admin@example.com --reset-password

The password is asked for interactively, so it never lands in shell history.
"""

import argparse
import getpass
import sys

from sqlalchemy import select

from app.database import SessionLocal  # adjust if your session factory has another name
from app.models.audit_log import AdminAuditLog
from app.models.user import User, UserRole
from app.security import hash_password

MIN_ADMIN_PASSWORD_LENGTH = 12


def _ask_password() -> str:
    while True:
        password = getpass.getpass("Password: ")
        if len(password) < MIN_ADMIN_PASSWORD_LENGTH:
            print(f"Use at least {MIN_ADMIN_PASSWORD_LENGTH} characters.")
            continue
        if len(password.encode()) > 72:
            print("bcrypt only uses the first 72 bytes; pick a shorter password.")
            continue
        if password != getpass.getpass("Repeat password: "):
            print("Passwords don't match.")
            continue
        return password


def main() -> int:
    parser = argparse.ArgumentParser(description="Create or reset a platform admin.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", help="Required when creating a new admin.")
    parser.add_argument(
        "--reset-password",
        action="store_true",
        help="Set a new password for an existing admin.",
    )
    args = parser.parse_args()

    email = args.email.strip().lower()

    with SessionLocal() as db:
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()

        if args.reset_password:
            if user is None or user.role != UserRole.ADMIN.value:
                print(f"No admin with email {email}.", file=sys.stderr)
                return 1
            user.hashed_password = hash_password(_ask_password())
            user.is_active = True
            action = "admin.password_reset_cli"
        else:
            if user is not None:
                print(
                    f"{email} already exists (role: {user.role}). "
                    "Use --reset-password for an existing admin.",
                    file=sys.stderr,
                )
                return 1
            if not args.name:
                print("--name is required when creating an admin.", file=sys.stderr)
                return 1

            user = User(
                name=args.name.strip(),
                email=email,
                role=UserRole.ADMIN.value,
                is_verified=True,
                is_active=True,
                hashed_password=hash_password(_ask_password()),
            )
            db.add(user)
            db.flush()
            action = "admin.created_cli"

        db.add(
            AdminAuditLog(
                actor_id=None,  # done from the server shell, not by a logged-in admin
                action=action,
                target_type="user",
                target_id=user.id,
                details={"email": email},
            )
        )
        db.commit()

    print(f"Done: {email} can now log in as Platform admin.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())