from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db, require_roles
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.db.models.user import User, UserRole
from app.schemas.auth import (
    TokenResponse,
    UserLogin,
    UserOut,
    UserRegister,
    UserRoleUpdate,
)
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])


def _authenticate_user(db: Session, email: str, password: str) -> User:
    normalized = email.strip().lower()
    user = db.query(User).filter(User.email == normalized).first()
    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )
    return user


@router.post(
    "/register",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new viewer user",
)
def register_user(
    payload: UserRegister,
    db: Session = Depends(get_db),
) -> User:
    """Create a new SENTRY user with least-privilege 'viewer' role."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=UserRole.VIEWER.value,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    record_audit_log(
        db,
        user_id=user.id,
        actor_email=user.email,
        action="USER_REGISTERED",
        target=user.email,
        outcome="Success",
        details={"role": user.role},
    )
    return user


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Authenticate via JSON credentials and issue JWT",
)
def login_json(
    payload: UserLogin,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Verify email/password JSON payload and issue a signed Bearer JWT."""
    user = _authenticate_user(db, payload.email, payload.password)
    token = create_access_token(subject=user.email, role=user.role)
    record_audit_log(
        db,
        user_id=user.id,
        actor_email=user.email,
        action="USER_LOGIN",
        target=user.email,
        outcome="Success",
    )
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post(
    "/token",
    response_model=TokenResponse,
    summary="OAuth2 form login for OpenAPI Swagger authorization",
)
def login_oauth_form(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Authenticate OAuth2 form username/password for Swagger UI Bearer auth."""
    user = _authenticate_user(db, form_data.username, form_data.password)
    token = create_access_token(subject=user.email, role=user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get(
    "/me",
    response_model=UserOut,
    summary="Get current authenticated user profile",
)
def read_current_user(current_user: User = Depends(get_current_user)) -> User:
    """Return profile and role of the currently authenticated user."""
    return current_user


@router.get(
    "/users",
    response_model=list[UserOut],
    summary="List all registered users (Admin only)",
)
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
) -> list[User]:
    """Return all SENTRY accounts ordered by ID (requires admin role)."""
    return db.query(User).order_by(User.id.asc()).all()


@router.patch(
    "/users/{user_id}/role",
    response_model=UserOut,
    summary="Update a user's RBAC role (Admin only)",
)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
) -> User:
    """Assign a new RBAC role to an existing user (requires admin role)."""
    target_user = db.query(User).filter(User.id == user_id).first()
    if target_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    previous_role = target_user.role
    target_user.role = payload.role.value
    db.add(target_user)
    db.commit()
    db.refresh(target_user)

    record_audit_log(
        db,
        user_id=admin_user.id,
        actor_email=admin_user.email,
        action="UPDATE_USER_ROLE",
        target=target_user.email,
        outcome="Success",
        details={"previous_role": previous_role, "new_role": target_user.role},
    )
    return target_user
