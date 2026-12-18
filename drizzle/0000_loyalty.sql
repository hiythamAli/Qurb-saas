CREATE TABLE merchant (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL UNIQUE,
  settings TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE ticket (
  merchant TEXT NOT NULL REFERENCES merchant(id),
  token TEXT NOT NULL,
  id TEXT NOT NULL,
  profile TEXT NOT NULL,
  PRIMARY KEY (merchant, token),
  UNIQUE (merchant, id)
);
--> statement-breakpoint
CREATE TABLE sms_delivery (
  merchant TEXT NOT NULL,
  member TEXT NOT NULL,
  campaign TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (merchant, member, campaign, day)
);
