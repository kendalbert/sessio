from pathlib import Path

from fastapi import APIRouter, HTTPException
from sqlmodel import SQLModel

router = APIRouter(prefix="/policies", tags=["policies"])
POLICIES_DIR = Path(__file__).resolve().parents[2] / "policies"


class PoliciesPublic(SQLModel):
    terms: str
    privacy: str


@router.get("", response_model=PoliciesPublic)
def read_policies() -> PoliciesPublic:
    try:
        terms = (POLICIES_DIR / "terms.md").read_text(encoding="utf-8")
        privacy = (POLICIES_DIR / "privacy.md").read_text(encoding="utf-8")
    except OSError:
        raise HTTPException(503, "Approved policies are not configured")
    if not terms.strip() or not privacy.strip():
        raise HTTPException(503, "Approved policies are not configured")
    return PoliciesPublic(terms=terms, privacy=privacy)
