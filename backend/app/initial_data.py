import logging
from pathlib import Path

from app.core.config import settings
from app.core.db import engine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).resolve().parent / "data"
CONFIG_DATA_PATH = DATA_DIR / "config_data.sql"
MOCK_DATA_PATH = DATA_DIR / "mock_data.sql"


def init() -> None:
    with engine.begin() as connection:
        raw_connection = connection.connection.driver_connection
        assert raw_connection is not None
        with raw_connection.cursor() as cursor:
            cursor.execute(CONFIG_DATA_PATH.read_text())
            if settings.FASTAPI_ENV == "development":
                cursor.execute(MOCK_DATA_PATH.read_text())


def main() -> None:
    logger.info("Creating initial data")
    init()
    logger.info("Initial data created")


if __name__ == "__main__":
    main()
