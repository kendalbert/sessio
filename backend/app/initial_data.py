import logging
from pathlib import Path

from sqlmodel import Session

from app.core.config import settings
from app.core.db import engine, init_db

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

MOCK_DATA_PATH = Path(__file__).resolve().parent.parent / "scripts" / "mock_data.sql"


def init() -> None:
    with Session(engine) as session:
        init_db(session)
    if settings.FASTAPI_ENV == "development":
        with engine.begin() as connection:
            connection.exec_driver_sql(MOCK_DATA_PATH.read_text())


def main() -> None:
    logger.info("Creating initial data")
    init()
    logger.info("Initial data created")


if __name__ == "__main__":
    main()
