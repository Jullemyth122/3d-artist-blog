-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


INSERT INTO users (username,email,password_hash)
VALUES
('test1','test1@gmail.com','test1'),
('test2','test2@gmail.com','test2'),
('test3','test3@gmail.com','test3');


-- 3D Art Posts
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  thumbnail_url TEXT,         -- preview image
  scene_url TEXT,             -- the actual 3D file / embed link
  tags TEXT[],                -- e.g. ['abstract', 'neon', 'lowpoly']
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Interactions (this feeds the algorithm later)
CREATE TABLE interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  type VARCHAR(20) CHECK (type IN ('like', 'save', 'skip', 'view')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, post_id, type)  -- no duplicate interactions
);