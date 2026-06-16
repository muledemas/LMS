CREATE TABLE IF NOT EXISTS public_holidays (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  date       DATE        NOT NULL,
  name       TEXT        NOT NULL,
  locale     TEXT        NOT NULL,
  country    TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (date, locale)
);

CREATE INDEX IF NOT EXISTS idx_public_holidays_locale ON public_holidays (locale);
CREATE INDEX IF NOT EXISTS idx_public_holidays_date   ON public_holidays (date);

-- down: DROP TABLE IF EXISTS public_holidays;
