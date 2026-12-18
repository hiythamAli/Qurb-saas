CREATE TABLE subscription (
  merchant TEXT PRIMARY KEY REFERENCES merchant(id),
  active TEXT NOT NULL DEFAULT 'free',
  expires INTEGER NOT NULL DEFAULT 0,
  requested TEXT,
  requested_at INTEGER
);
--> statement-breakpoint
CREATE TABLE notice (
  merchant TEXT NOT NULL REFERENCES merchant(id),
  recipient TEXT NOT NULL,
  event TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(merchant,recipient,event)
);
--> statement-breakpoint
CREATE INDEX notice_inbox ON notice(merchant,recipient,created DESC);
--> statement-breakpoint
CREATE TABLE wa_connection (
  merchant TEXT PRIMARY KEY REFERENCES merchant(id),
  waba TEXT NOT NULL,
  sender TEXT NOT NULL,
  display TEXT NOT NULL,
  secret TEXT NOT NULL,
  templates TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE wa_delivery (
  merchant TEXT NOT NULL,
  member TEXT NOT NULL,
  campaign TEXT NOT NULL,
  status TEXT NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY(merchant,member,campaign)
);
--> statement-breakpoint
CREATE TABLE plan_checkout (
  merchant TEXT NOT NULL REFERENCES merchant(id),
  id TEXT PRIMARY KEY,
  plan TEXT NOT NULL,
  created INTEGER NOT NULL,
  session TEXT,
  state TEXT NOT NULL DEFAULT 'open',
  applied INTEGER
);
--> statement-breakpoint
CREATE UNIQUE INDEX one_open_checkout ON plan_checkout(merchant) WHERE state='open';
