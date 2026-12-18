CREATE TABLE reward_coupon (
 id TEXT PRIMARY KEY, merchant TEXT NOT NULL, member TEXT NOT NULL, reward TEXT NOT NULL,
 cycle INTEGER NOT NULL, issued INTEGER NOT NULL, delivered INTEGER, proof TEXT, expires INTEGER, operation TEXT,
 UNIQUE(merchant,member,reward,cycle),
 FOREIGN KEY(merchant,member) REFERENCES ticket(merchant,id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE push_device (
 merchant TEXT NOT NULL, member TEXT NOT NULL, subscription TEXT NOT NULL, consent_at INTEGER NOT NULL,
 PRIMARY KEY(merchant,member),
 FOREIGN KEY(merchant,member) REFERENCES ticket(merchant,id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE push_job (
 merchant TEXT NOT NULL, member TEXT NOT NULL, event TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
 created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'queued', next_try INTEGER NOT NULL DEFAULT 0,
 attempts INTEGER NOT NULL DEFAULT 0, lease TEXT,
 PRIMARY KEY(merchant,member,event),
 FOREIGN KEY(merchant,member) REFERENCES push_device(merchant,member) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX push_job_due ON push_job(status,next_try,created);
--> statement-breakpoint
CREATE TABLE reminder_run (day TEXT PRIMARY KEY, updated INTEGER NOT NULL, queued INTEGER NOT NULL);
