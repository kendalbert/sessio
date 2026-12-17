from sqlmodel import Session

from app.models import Room, _Counter
from tests.utils.user import create_random_user


def test_room_code_wraps_and_recreates_counter(db: Session) -> None:
    user = create_random_user(db)
    counter = db.get(_Counter, "rooms")
    assert counter
    original_value = counter.value

    counter.value = 9999
    db.add(counter)
    db.commit()

    room = Room(host_user_id=user.id)
    db.add(room)
    db.commit()
    db.refresh(room)
    assert room.code == "0000"
    assert db.get(_Counter, "rooms").value == 0

    counter = db.get(_Counter, "rooms")
    assert counter
    db.delete(counter)
    db.commit()

    room2 = Room(host_user_id=user.id)
    db.add(room2)
    db.commit()
    db.refresh(room2)
    assert room2.code == "0001"
    assert db.get(_Counter, "rooms").value == 1

    db.delete(room)
    db.delete(room2)
    db.commit()
    counter = db.get(_Counter, "rooms")
    assert counter
    counter.value = original_value
    db.add(counter)
    db.commit()
