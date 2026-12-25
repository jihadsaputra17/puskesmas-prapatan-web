-- Add optional author fields to health_news
-- Safe to rerun.

ALTER TABLE health_news
  ADD COLUMN IF NOT EXISTS author_name VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS author_role VARCHAR(120) NOT NULL DEFAULT '';
