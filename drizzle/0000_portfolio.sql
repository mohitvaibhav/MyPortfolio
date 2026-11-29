CREATE TABLE owner_identity (id INTEGER PRIMARY KEY CHECK(id=1), subject TEXT UNIQUE NOT NULL);
--> statement-breakpoint
CREATE TABLE sections (id TEXT PRIMARY KEY, kind TEXT NOT NULL, position INTEGER NOT NULL, draft TEXT NOT NULL CHECK(json_valid(draft)), live TEXT CHECK(live IS NULL OR json_valid(live)), revision INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
CREATE TABLE entries (id TEXT PRIMARY KEY, section_id TEXT NOT NULL REFERENCES sections(id) ON DELETE CASCADE, position INTEGER NOT NULL, draft TEXT NOT NULL CHECK(json_valid(draft)), live TEXT CHECK(live IS NULL OR json_valid(live)), revision INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
CREATE INDEX entries_by_section ON entries(section_id,position);
--> statement-breakpoint
CREATE TABLE media (id TEXT PRIMARY KEY, object_key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL CHECK(size>=0), folder TEXT NOT NULL DEFAULT '', created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE entry_media (entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE, media_id TEXT NOT NULL REFERENCES media(id) ON DELETE RESTRICT, stage TEXT NOT NULL CHECK(stage IN ('draft','live')), PRIMARY KEY(entry_id,media_id,stage));
--> statement-breakpoint
CREATE INDEX entry_media_files ON entry_media(media_id,stage);
--> statement-breakpoint
CREATE TABLE messages (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL, reviewed INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE metrics (day TEXT NOT NULL, event TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,event));
--> statement-breakpoint
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, bucket INTEGER NOT NULL, hits INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
--> statement-breakpoint
CREATE VIEW published_sections AS SELECT id,kind,position,live AS content FROM sections WHERE live IS NOT NULL;
--> statement-breakpoint
CREATE VIEW published_entries AS SELECT e.id,e.section_id,e.position,e.live AS content FROM entries e JOIN published_sections s ON s.id=e.section_id WHERE e.live IS NOT NULL AND (s.kind<>'resume' OR e.id=(SELECT r.id FROM entries r WHERE r.section_id=s.id AND r.live IS NOT NULL ORDER BY r.position,r.id LIMIT 1));
--> statement-breakpoint
CREATE VIEW public_media AS SELECT DISTINCT m.* FROM media m JOIN entry_media a ON a.media_id=m.id AND a.stage='live' JOIN published_entries e ON e.id=a.entry_id;
