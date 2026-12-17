
from fastapi import APIRouter, Depends
from sqlmodel import Field, SQLModel

from app.api.deps import SessionDep, get_current_user
from app.models import Feedback

router = APIRouter(prefix="/feedback", tags=["feedback"])


class FeedbackCreate(SQLModel):
    name: str = Field(min_length=1, max_length=30)
    description: str | None = Field(
        default=None,
        max_length=200,
    )


@router.post(
    "/",
    response_model=Feedback,
    status_code=201,
    dependencies=[Depends(get_current_user)],
)
def create_feedback(
    session: SessionDep,
    feedback_in: FeedbackCreate,
) -> Feedback:

    feedback = Feedback.model_validate(feedback_in)

    session.add(feedback)
    session.commit()
    session.refresh(feedback)

    return feedback
