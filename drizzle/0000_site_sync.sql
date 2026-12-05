CREATE TABLE tracker_accounts (
  owner TEXT PRIMARY KEY NOT NULL,
  version TEXT NOT NULL,
  modified_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE tracker_companies (
  owner TEXT NOT NULL REFERENCES tracker_accounts(owner),
  id TEXT NOT NULL,
  company_key TEXT NOT NULL,
  position INTEGER NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (owner, id),
  UNIQUE (owner, company_key)
);
--> statement-breakpoint
CREATE INDEX tracker_companies_order ON tracker_companies (owner, position);
--> statement-breakpoint
CREATE TABLE tracker_browser_imports (
  owner TEXT NOT NULL REFERENCES tracker_accounts(owner),
  browser_id TEXT NOT NULL,
  PRIMARY KEY (owner, browser_id)
);
