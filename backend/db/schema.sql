-- Leads (enquiries) submitted from the specialty websites. MySQL 8 / MariaDB 10.5+.
-- Safe to run more than once (IF NOT EXISTS).
--   mysql -u <db user> -p <db name> < db/schema.sql
--
-- created_at is stored in UTC: the API sets each connection's time_zone to '+00:00'.

CREATE TABLE IF NOT EXISTS leads (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  doctor_name           VARCHAR(120) NOT NULL,
  email                 VARCHAR(254) NOT NULL,
  mobile_number         VARCHAR(25)  NOT NULL,
  country               VARCHAR(80)  NOT NULL,
  course_programme      VARCHAR(200) NOT NULL,
  highest_qualification VARCHAR(80)  NOT NULL,
  -- Which website the lead came from, so one backend can serve several sites.
  site                  VARCHAR(50)  NOT NULL DEFAULT 'gastroenterologynow',
  ip_address            VARCHAR(45)  NULL,  -- 45 fits an IPv6 address
  created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Campaign leads only (NULL for ordinary enquiries). Existing databases get these two columns
  -- from db/migrations/001_add_promo_code_and_campaign.sql.
  promo_code            VARCHAR(32)  NULL,
  campaign              VARCHAR(64)  NULL,
  UNIQUE KEY leads_promo_code_uq (promo_code),
  INDEX leads_site_created_at_idx (site, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
