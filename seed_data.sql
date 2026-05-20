-- Seed script for AlgorithmEngine
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Clear existing data
TRUNCATE TABLE interactions CASCADE;
TRUNCATE TABLE follows CASCADE;
TRUNCATE TABLE posts CASCADE;
TRUNCATE TABLE users CASCADE;

-- 1. Create 100 Users
-- Password is 'password123' (hashed using bcrypt via PostgreSQL pgcrypto)
INSERT INTO users (id, username, email, password_hash, avatar_url, created_at)
SELECT 
  gen_random_uuid(),
  'user_' || i,
  'user_' || i || '@example.com',
  crypt('password123', gen_salt('bf', 10)),
  'https://images.unsplash.com/photo-' || 
    case (i % 5)
      when 0 then '1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
      when 1 then '1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80'
      when 2 then '1527983359383-4758693f760c?auto=format&fit=crop&w=150&h=150&q=80'
      when 3 then '1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&h=150&q=80'
      else '1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&q=80'
    end,
  NOW() - (random() * interval '30 days')
FROM generate_series(1, 100) i;

-- 2. Create 1000 Posts distributed across the 100 users
WITH user_ids AS (
  SELECT id, row_number() OVER () as rn FROM users
)
INSERT INTO posts (id, user_id, title, description, thumbnail_url, scene_url, tags, created_at)
SELECT 
  gen_random_uuid(),
  (SELECT id FROM user_ids WHERE rn = ((i % 100) + 1)),
  case (i % 10)
    when 0 then 'Cyberpunk City Alley ' || i
    when 1 then 'Lowpoly Space Cruiser ' || i
    when 2 then 'Procedural Dungeon Generator ' || i
    when 3 then 'VR Sci-fi Lab Console ' || i
    when 4 then 'Stylized Celtic Sword ' || i
    when 5 then 'Futuristic Mech Warrior ' || i
    when 6 then 'Abstract Glass Sculpture ' || i
    when 7 then 'Retro Arcade Cabinet ' || i
    when 8 then 'Cozy Fantasy Tavern ' || i
    else 'Algorithmic Terrain Generator ' || i
  end,
  'A high-fidelity project showcasing ' || 
  case (i % 5)
    when 0 then 'isometric details and volumetric lighting.'
    when 1 then 'optimized vertex count and custom shaders.'
    when 2 then 'procedural generation and seed parameters.'
    when 3 then 'highly responsive web interactions and PBR materials.'
    else 'hand-painted textures and stylized geometry.'
  end,
  'https://images.unsplash.com/photo-' || 
  case (i % 8)
    when 0 then '1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&h=400&q=80'
    when 1 then '1607604276583-eef5d076aa5f?auto=format&fit=crop&w=600&h=400&q=80'
    when 2 then '1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=600&h=400&q=80'
    when 3 then '1508739773434-c26b3d09e071?auto=format&fit=crop&w=600&h=400&q=80'
    when 4 then '1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=600&h=400&q=80'
    when 5 then '1618005198143-e52834644026?auto=format&fit=crop&w=600&h=400&q=80'
    when 6 then '1541701494587-cb58502866ab?auto=format&fit=crop&w=600&h=400&q=80'
    else '1550745165-9bc0b252726f?auto=format&fit=crop&w=600&h=400&q=80'
  end,
  'https://sketchfab.com/models/44223f03b87946cfba0cb95dfa658252/embed',
  case (i % 5)
    when 0 then ARRAY['3d', 'cyberpunk', 'blender']
    when 1 then ARRAY['lowpoly', 'space', 'retro']
    when 2 then ARRAY['procedural', 'unity', 'terrain']
    when 3 then ARRAY['sci-fi', 'vr', 'game']
    else ARRAY['stylized', 'fantasy', 'art']
  end,
  NOW() - (random() * interval '30 days')
FROM generate_series(1, 1000) i;

-- 3. Create 5000+ Engagements (Interactions)
WITH user_ids AS (
  SELECT id, row_number() OVER () as rn FROM users
),
post_ids AS (
  SELECT id, row_number() OVER () as rn FROM posts
)
INSERT INTO interactions (user_id, post_id, type, created_at)
SELECT 
  (SELECT id FROM user_ids WHERE rn = (((i * 17) % 100) + 1)),
  (SELECT id FROM post_ids WHERE rn = (((i * 31) % 1000) + 1)),
  case ((i * 7) % 4)
    when 0 then 'like'
    when 1 then 'save'
    when 2 then 'view'
    else 'skip'
  end,
  NOW() - (random() * interval '15 days')
FROM generate_series(1, 6000) i
ON CONFLICT DO NOTHING;

-- 4. Create 500 Follow connections
WITH user_ids AS (
  SELECT id, row_number() OVER () as rn FROM users
)
INSERT INTO follows (follower_id, following_id, created_at)
SELECT 
  (SELECT id FROM user_ids WHERE rn = (((i * 13) % 100) + 1)),
  (SELECT id FROM user_ids WHERE rn = (((i * 37) % 100) + 1)),
  NOW() - (random() * interval '20 days')
FROM generate_series(1, 800) i
ON CONFLICT DO NOTHING;

-- Clean up any self-following connections
DELETE FROM follows WHERE follower_id = following_id;
