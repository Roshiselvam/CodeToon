-- LEGACY: not used. Auth is Supabase Auth.
CREATE TABLE IF NOT EXISTS users (

    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,

    email VARCHAR(255) NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP

);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
ON users (LOWER(email));

-- ==========================================
-- 1. USER PROFILES
-- ==========================================

CREATE TABLE IF NOT EXISTS user_profiles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    profile_image TEXT,
    bio TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 2. PROGRAMMING LANGUAGES
-- ==========================================

CREATE TABLE IF NOT EXISTS programming_languages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    language_name VARCHAR(100) NOT NULL,
    language_slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Insert supported languages

INSERT INTO programming_languages
(language_name, language_slug, description)
VALUES
('Python', 'python', 'Python programming language'),
('JavaScript', 'javascript', 'JavaScript programming language'),
('C++', 'cpp', 'C++ programming language'),
('Java', 'java', 'Java programming language')
ON CONFLICT (language_slug) DO NOTHING;


-- ==========================================
-- 3. CODE EXPLANATIONS
-- ==========================================

CREATE TABLE IF NOT EXISTS code_explanations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    language_id BIGINT NOT NULL
        REFERENCES programming_languages(id),

    code TEXT NOT NULL,

    explanation TEXT,

    explanation_language VARCHAR(20)
        DEFAULT 'english',

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 4. LEARNING PROGRESS
-- ==========================================

CREATE TABLE IF NOT EXISTS learning_progress (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    language_id BIGINT NOT NULL
        REFERENCES programming_languages(id),

    completed_topics INTEGER DEFAULT 0,

    total_explanations INTEGER DEFAULT 0,

    last_activity TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (user_id, language_id)
);


-- ==========================================
-- 5. INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_code_explanations_user
ON code_explanations(user_id);

CREATE INDEX IF NOT EXISTS idx_learning_progress_user
ON learning_progress(user_id);
