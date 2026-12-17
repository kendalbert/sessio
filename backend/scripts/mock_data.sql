-- Mock data for local development.
-- Seeded automatically by app/initial_data.py.
BEGIN;

INSERT INTO avatars (id, name, description, price, texture_url) VALUES
  ('00000000-0000-0000-0000-0000000003e8', 'Avatar 1', 'Mock avatar 1', 0, 'example.com'),
  ('00000000-0000-0000-0000-0000000003e9', 'Avatar 2', 'Mock avatar 2', 100, 'example.com'),
  ('00000000-0000-0000-0000-0000000003ea', 'Avatar 3', 'Mock avatar 3', 200, 'example.com'),
  ('00000000-0000-0000-0000-0000000003eb', 'Avatar 4', 'Mock avatar 4', 300, 'example.com'),
  ('00000000-0000-0000-0000-0000000003ec', 'Avatar 5', 'Mock avatar 5', 400, 'example.com')
ON CONFLICT DO NOTHING;

INSERT INTO environments (id, name, description) VALUES
  (0, 'Disability 1', 'Mock disability environment 1'),
  (1, 'Disability 2', 'Mock disability environment 2'),
  (2, 'Disability 3', 'Mock disability environment 3'),
  (3, 'Disability 4', 'Mock disability environment 4'),
  (4, 'Disability 5', 'Mock disability environment 5'),
  (101, 'Environment 1', 'Mock non-disability environment 1'),
  (102, 'Environment 2', 'Mock non-disability environment 2'),
  (103, 'Environment 3', 'Mock non-disability environment 3'),
  (104, 'Environment 4', 'Mock non-disability environment 4'),
  (105, 'Environment 5', 'Mock non-disability environment 5')
ON CONFLICT DO NOTHING;

INSERT INTO bodyparts (disability_id, name, description) VALUES
  (0, 'Body Part 1', 'Mock body part for disability 1'),
  (1, 'Body Part 2', 'Mock body part for disability 2'),
  (2, 'Body Part 3', 'Mock body part for disability 3'),
  (3, 'Body Part 4', 'Mock body part for disability 4'),
  (4, 'Body Part 5', 'Mock body part for disability 5')
ON CONFLICT DO NOTHING;

INSERT INTO movements (id, animation, name, description) VALUES
  ('00000000-0000-0000-0000-000000000bb8', '{}'::json, 'Movement 1', 'Mock movement 1'),
  ('00000000-0000-0000-0000-000000000bb9', '{}'::json, 'Movement 2', 'Mock movement 2'),
  ('00000000-0000-0000-0000-000000000bba', '{}'::json, 'Movement 3', 'Mock movement 3'),
  ('00000000-0000-0000-0000-000000000bbb', '{}'::json, 'Movement 4', 'Mock movement 4'),
  ('00000000-0000-0000-0000-000000000bbc', '{}'::json, 'Movement 5', 'Mock movement 5')
ON CONFLICT DO NOTHING;

-- Synthetic movement rows for algorithm and UI integration tests only.
-- No clinical validation or animation contract has been provided.
INSERT INTO movements (id, animation, name, description, duration_seconds, posture, intensity, goal, is_validated) VALUES
  ('00000000-0000-0000-0000-000000000c80', '{}'::json, 'Demo movement A', 'Test only; not a physical exercise instruction.', 30, 'seated', 'low', 'mobility', false),
  ('00000000-0000-0000-0000-000000000c81', '{}'::json, 'Demo movement B', 'Test only; not a physical exercise instruction.', 45, 'standing', 'low', 'mobility', false),
  ('00000000-0000-0000-0000-000000000c82', '{}'::json, 'Demo movement C', 'Test only; not a physical exercise instruction.', 15, 'seated', 'low', 'relaxation', false)
ON CONFLICT DO NOTHING;

INSERT INTO feedback (id, name, description) VALUES
  ('00000000-0000-0000-0000-000000000fa0', 'Feedback 1', 'Mock feedback 1'),
  ('00000000-0000-0000-0000-000000000fa1', 'Feedback 2', 'Mock feedback 2'),
  ('00000000-0000-0000-0000-000000000fa2', 'Feedback 3', 'Mock feedback 3'),
  ('00000000-0000-0000-0000-000000000fa3', 'Feedback 4', 'Mock feedback 4'),
  ('00000000-0000-0000-0000-000000000fa4', 'Feedback 5', 'Mock feedback 5')
ON CONFLICT DO NOTHING;

INSERT INTO badges (id, name, description, image_url) VALUES
  ('00000000-0000-0000-0000-0000000007d0', 'Badge 1', 'Mock badge 1', 'example.com'),
  ('00000000-0000-0000-0000-0000000007d1', 'Badge 2', 'Mock badge 2', 'example.com'),
  ('00000000-0000-0000-0000-0000000007d2', 'Badge 3', 'Mock badge 3', 'example.com'),
  ('00000000-0000-0000-0000-0000000007d3', 'Badge 4', 'Mock badge 4', 'example.com'),
  ('00000000-0000-0000-0000-0000000007d4', 'Badge 5', 'Mock badge 5', 'example.com')
ON CONFLICT DO NOTHING;

INSERT INTO "user" (email, is_active, is_superuser, full_name, id, hashed_password, current_avatar_id, action_points, created_at) VALUES
  ('mock1@example.com', true, false, 'Mock User 1', '00000000-0000-0000-0000-000000001388', '$argon2id$v=19$m=65536,t=3,p=4$pLB6VaeLjo6bTlkjG2Eisw$ABtsRCtirUZdxhtpApHHoLQmlnjU4DcqVXVOdBziN3I', '00000000-0000-0000-0000-0000000003e8', 0, '2026-01-01T12:00:00+00:00'),
  ('mock2@example.com', true, false, 'Mock User 2', '00000000-0000-0000-0000-000000001389', '$argon2id$v=19$m=65536,t=3,p=4$pLB6VaeLjo6bTlkjG2Eisw$ABtsRCtirUZdxhtpApHHoLQmlnjU4DcqVXVOdBziN3I', '00000000-0000-0000-0000-0000000003e9', 10, '2026-01-02T12:00:00+00:00'),
  ('mock3@example.com', true, false, 'Mock User 3', '00000000-0000-0000-0000-00000000138a', '$argon2id$v=19$m=65536,t=3,p=4$pLB6VaeLjo6bTlkjG2Eisw$ABtsRCtirUZdxhtpApHHoLQmlnjU4DcqVXVOdBziN3I', '00000000-0000-0000-0000-0000000003ea', 20, '2026-01-03T12:00:00+00:00'),
  ('mock4@example.com', true, false, 'Mock User 4', '00000000-0000-0000-0000-00000000138b', '$argon2id$v=19$m=65536,t=3,p=4$pLB6VaeLjo6bTlkjG2Eisw$ABtsRCtirUZdxhtpApHHoLQmlnjU4DcqVXVOdBziN3I', '00000000-0000-0000-0000-0000000003eb', 30, '2026-01-04T12:00:00+00:00'),
  ('mock5@example.com', true, false, 'Mock User 5', '00000000-0000-0000-0000-00000000138c', '$argon2id$v=19$m=65536,t=3,p=4$pLB6VaeLjo6bTlkjG2Eisw$ABtsRCtirUZdxhtpApHHoLQmlnjU4DcqVXVOdBziN3I', '00000000-0000-0000-0000-0000000003ec', 40, '2026-01-05T12:00:00+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO statistics (user_id, active_breaks_count, completed_exercises_count, average_usage_min, created_rooms_count, average_break_duration_min, physical_activity_hours, total_activity_seconds, total_break_seconds, total_usage_seconds, usage_sessions_count) VALUES
  ('00000000-0000-0000-0000-000000001388', 5, 10, 30, 1, 5, 0, 300, 1500, 1800, 1),
  ('00000000-0000-0000-0000-000000001389', 6, 11, 31, 1, 6, 0, 330, 2160, 1860, 1),
  ('00000000-0000-0000-0000-00000000138a', 7, 12, 32, 1, 7, 0, 360, 2940, 1920, 1),
  ('00000000-0000-0000-0000-00000000138b', 8, 13, 33, 1, 8, 0, 390, 3840, 1980, 1),
  ('00000000-0000-0000-0000-00000000138c', 9, 14, 34, 1, 9, 0, 420, 4860, 2040, 1)
ON CONFLICT DO NOTHING;

INSERT INTO movement_environments (movement_id, environment_id) VALUES
  ('00000000-0000-0000-0000-000000000bb8', 0),
  ('00000000-0000-0000-0000-000000000bb8', 101),
  ('00000000-0000-0000-0000-000000000bb9', 1),
  ('00000000-0000-0000-0000-000000000bb9', 102),
  ('00000000-0000-0000-0000-000000000bba', 2),
  ('00000000-0000-0000-0000-000000000bba', 103),
  ('00000000-0000-0000-0000-000000000bbb', 3),
  ('00000000-0000-0000-0000-000000000bbb', 104),
  ('00000000-0000-0000-0000-000000000bbc', 4),
  ('00000000-0000-0000-0000-000000000bbc', 105)
ON CONFLICT DO NOTHING;

INSERT INTO user_disabilities (user_id, disability_id) VALUES
  ('00000000-0000-0000-0000-000000001388', 0),
  ('00000000-0000-0000-0000-000000001389', 1),
  ('00000000-0000-0000-0000-00000000138a', 2),
  ('00000000-0000-0000-0000-00000000138b', 3),
  ('00000000-0000-0000-0000-00000000138c', 4)
ON CONFLICT DO NOTHING;

INSERT INTO unlocked_badges (user_id, badge_id) VALUES
  ('00000000-0000-0000-0000-000000001388', '00000000-0000-0000-0000-0000000007d0'),
  ('00000000-0000-0000-0000-000000001388', '00000000-0000-0000-0000-0000000007d1'),
  ('00000000-0000-0000-0000-000000001389', '00000000-0000-0000-0000-0000000007d1'),
  ('00000000-0000-0000-0000-000000001389', '00000000-0000-0000-0000-0000000007d2'),
  ('00000000-0000-0000-0000-00000000138a', '00000000-0000-0000-0000-0000000007d2'),
  ('00000000-0000-0000-0000-00000000138a', '00000000-0000-0000-0000-0000000007d3'),
  ('00000000-0000-0000-0000-00000000138b', '00000000-0000-0000-0000-0000000007d3'),
  ('00000000-0000-0000-0000-00000000138b', '00000000-0000-0000-0000-0000000007d4'),
  ('00000000-0000-0000-0000-00000000138c', '00000000-0000-0000-0000-0000000007d4'),
  ('00000000-0000-0000-0000-00000000138c', '00000000-0000-0000-0000-0000000007d0')
ON CONFLICT DO NOTHING;

INSERT INTO unlocked_avatars (user_id, avatar_id) VALUES
  ('00000000-0000-0000-0000-000000001388', '00000000-0000-0000-0000-0000000003e8'),
  ('00000000-0000-0000-0000-000000001388', '00000000-0000-0000-0000-0000000003e9'),
  ('00000000-0000-0000-0000-000000001389', '00000000-0000-0000-0000-0000000003e9'),
  ('00000000-0000-0000-0000-000000001389', '00000000-0000-0000-0000-0000000003ea'),
  ('00000000-0000-0000-0000-00000000138a', '00000000-0000-0000-0000-0000000003ea'),
  ('00000000-0000-0000-0000-00000000138a', '00000000-0000-0000-0000-0000000003eb'),
  ('00000000-0000-0000-0000-00000000138b', '00000000-0000-0000-0000-0000000003eb'),
  ('00000000-0000-0000-0000-00000000138b', '00000000-0000-0000-0000-0000000003ec'),
  ('00000000-0000-0000-0000-00000000138c', '00000000-0000-0000-0000-0000000003ec'),
  ('00000000-0000-0000-0000-00000000138c', '00000000-0000-0000-0000-0000000003e8')
ON CONFLICT DO NOTHING;

INSERT INTO item (title, description, id, created_at, owner_id) VALUES
  ('Mock Item 1', 'Mock item 1', '00000000-0000-0000-0000-000000001b58', '2026-01-01T12:00:00+00:00', '00000000-0000-0000-0000-000000001388'),
  ('Mock Item 2', 'Mock item 2', '00000000-0000-0000-0000-000000001b59', '2026-01-02T12:00:00+00:00', '00000000-0000-0000-0000-000000001389'),
  ('Mock Item 3', 'Mock item 3', '00000000-0000-0000-0000-000000001b5a', '2026-01-03T12:00:00+00:00', '00000000-0000-0000-0000-00000000138a'),
  ('Mock Item 4', 'Mock item 4', '00000000-0000-0000-0000-000000001b5b', '2026-01-04T12:00:00+00:00', '00000000-0000-0000-0000-00000000138b'),
  ('Mock Item 5', 'Mock item 5', '00000000-0000-0000-0000-000000001b5c', '2026-01-05T12:00:00+00:00', '00000000-0000-0000-0000-00000000138c')
ON CONFLICT DO NOTHING;

INSERT INTO room (id, host_user_id, created_at, session_duration_min, participant_count, code, is_open, closed_at) VALUES
  ('00000000-0000-0000-0000-000000001770', '00000000-0000-0000-0000-000000001388', '2026-01-01T12:00:00+00:00', 15, 0, '0001', false, '2026-01-01T17:00:00+00:00'),
  ('00000000-0000-0000-0000-000000001771', '00000000-0000-0000-0000-000000001389', '2026-01-01T13:00:00+00:00', 20, 0, '0002', false, '2026-01-01T17:00:00+00:00'),
  ('00000000-0000-0000-0000-000000001772', '00000000-0000-0000-0000-00000000138a', '2026-01-01T14:00:00+00:00', 25, 0, '0003', false, '2026-01-01T17:00:00+00:00'),
  ('00000000-0000-0000-0000-000000001773', '00000000-0000-0000-0000-00000000138b', '2026-01-01T15:00:00+00:00', 30, 0, '0004', false, '2026-01-01T17:00:00+00:00'),
  ('00000000-0000-0000-0000-000000001774', '00000000-0000-0000-0000-00000000138c', '2026-01-01T16:00:00+00:00', 35, 0, '0005', false, '2026-01-01T17:00:00+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO room_participants (room_id, user_id, joined_at, left_at) VALUES
  ('00000000-0000-0000-0000-000000001770', '00000000-0000-0000-0000-000000001388', '2026-01-01T12:00:00+00:00', '2026-01-01T12:15:00+00:00'),
  ('00000000-0000-0000-0000-000000001770', '00000000-0000-0000-0000-000000001389', '2026-01-01T12:01:00+00:00', '2026-01-01T12:15:00+00:00'),
  ('00000000-0000-0000-0000-000000001771', '00000000-0000-0000-0000-000000001389', '2026-01-01T13:00:00+00:00', '2026-01-01T13:35:00+00:00'),
  ('00000000-0000-0000-0000-000000001771', '00000000-0000-0000-0000-00000000138a', '2026-01-01T13:01:00+00:00', '2026-01-01T13:20:00+00:00'),
  ('00000000-0000-0000-0000-000000001772', '00000000-0000-0000-0000-00000000138a', '2026-01-01T14:00:00+00:00', '2026-01-01T14:35:00+00:00'),
  ('00000000-0000-0000-0000-000000001772', '00000000-0000-0000-0000-00000000138b', '2026-01-01T14:01:00+00:00', '2026-01-01T14:25:00+00:00'),
  ('00000000-0000-0000-0000-000000001773', '00000000-0000-0000-0000-00000000138b', '2026-01-01T15:00:00+00:00', '2026-01-01T15:35:00+00:00'),
  ('00000000-0000-0000-0000-000000001773', '00000000-0000-0000-0000-00000000138c', '2026-01-01T15:01:00+00:00', '2026-01-01T15:30:00+00:00'),
  ('00000000-0000-0000-0000-000000001774', '00000000-0000-0000-0000-00000000138c', '2026-01-01T16:00:00+00:00', '2026-01-01T16:35:00+00:00'),
  ('00000000-0000-0000-0000-000000001774', '00000000-0000-0000-0000-000000001388', '2026-01-01T16:01:00+00:00', '2026-01-01T16:35:00+00:00')
ON CONFLICT DO NOTHING;

INSERT INTO _counters (name, value) VALUES ('rooms', 5)
ON CONFLICT (name) DO UPDATE SET value = GREATEST(_counters.value, EXCLUDED.value);

SELECT setval(pg_get_serial_sequence('environments', 'id'), GREATEST((SELECT COALESCE(MAX(id), 0) FROM environments), 105), true);

COMMIT;
