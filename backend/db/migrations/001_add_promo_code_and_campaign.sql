-- Promo codes for campaign leads (e.g. the Christmas offer). MySQL 8 / MariaDB 10.5+.
-- Run once per database, BEFORE deploying the server.js that uses these columns:
--   mysql -h 127.0.0.1 -u <db user> -p <db name> < db/migrations/001_add_promo_code_and_campaign.sql
--
-- Only adds nullable columns: existing rows get NULL and nothing is rewritten or removed.
-- Running it twice is harmless: it stops with "Duplicate column name 'promo_code'".
-- The unique key stops two leads ever sharing a code (any number of NULLs is allowed).
--
-- Undo: ALTER TABLE leads DROP INDEX leads_promo_code_uq, DROP COLUMN promo_code, DROP COLUMN campaign;

ALTER TABLE leads
  ADD COLUMN promo_code VARCHAR(32) NULL,
  ADD COLUMN campaign   VARCHAR(64) NULL,
  ADD UNIQUE KEY leads_promo_code_uq (promo_code);
