import type { Drill } from '../drills.ts'

export const drill: Drill = {
  id: 'file-storage',
  module: 'sd-cases',
  title: 'Design file storage',
  brief:
    'Design a file storage and sync service like Dropbox or Google Drive. Users upload files from desktop, mobile and web; changes sync to all their devices within seconds; files can be large, edited offline and shared by link. Uploads must resume after a dropped connection, unchanged data must not be uploaded twice, concurrent edits must never silently lose work, and nothing a user saved may ever be lost.',
  steps: [
    {
      title: 'Clarify requirements',
      minutes: 5,
      prompt: 'List the functional and non-functional requirements you would agree with the interviewer. What does "sync" mean here, and what happens when two devices edit the same file?',
      hints: [
        'Is this a file sync product or a real-time collaborative editor?',
        'What file sizes do you need to support, and over what kind of network?',
        'Which is worse here: a slow sync or a lost file?',
      ],
      model: `**Functional**
- Upload, download, rename, move and delete files and folders, from desktop, mobile and web.
- **Sync**: a change on one device appears on the user's other devices within seconds while they are online, and after reconnecting when they were offline.
- **Version history**: keep previous versions for 30 days; restore a deleted file.
- **Sharing**: share a folder with other users (view or edit), and create a **link** anyone can open, with optional expiry and password.
- Files up to **50 GB**; uploads **resume** after a dropped connection.

**Non-functional**
- **Durability above everything.** Losing a saved file is the worst failure. Aim for the "eleven nines" durability that object stores like S3 are designed for.
- **Never lose an edit silently.** If two devices change the same file, keep both: one wins, the other becomes a "conflicted copy".
- **Bandwidth efficiency**: don't upload bytes the server already has; when a large file changes a little, upload only the changed part.
- **Metadata is strongly consistent per user**: listing a folder right after saving shows the file. Propagation to other devices can be eventual (seconds).
- High availability for reads and downloads; uploads can retry.

**Out of scope**, said out loud: real-time co-editing inside documents (that is operational transforms or CRDTs, a different problem), full-text search inside files, previews and thumbnails (a pipeline we can bolt on).`,
    },
    {
      title: 'Estimate the scale',
      minutes: 5,
      prompt: 'Assume 500 million registered users, 100 million daily active users, each changing about 2 files a day with an average size of 2 MB, and an average of 2 GB stored per user. Estimate commits per second, upload bandwidth, total storage, the number of chunks and the metadata size.',
      hints: [
        'A day is 86,400 seconds.',
        'Pick a chunk size first; everything about dedup and resume depends on it.',
        'Replication or erasure coding multiplies raw storage.',
      ],
      model: `- **File commits:** 100M × 2 = 200M a day; 200M / 86,400 ≈ **2,300 per second**. Plan for ~3× at peak: **~7,000/s**.
- **Upload bandwidth (before dedup):** 200M × 2 MB = **400 TB a day**; 400 TB / 86,400 s ≈ **4.6 GB/s ≈ 37 Gbit/s** on average. Delta sync and dedup cut this a lot; that is why they are core features, not extras.
- **Logical storage:** 500M × 2 GB = **1 EB**. Assume dedup saves ~30% (the same installers, photos and attachments everywhere): 1 EB × 0.7 = **700 PB** of unique data.
- **Raw storage:** 3× replication would need 2.1 EB. **Erasure coding** at 1.5× (e.g. 6 data + 3 parity fragments) needs 700 PB × 1.5 ≈ **1 EB** and still survives 3 lost fragments. At this size, erasure coding is the difference between affordable and not.
- **Chunks:** with **4 MB chunks**, 700 PB / 4 MB = **175 billion chunks**. A chunk index entry (32-byte SHA-256 hash, location, size, refcount) of ~100 bytes gives 175B × 100 B = **17.5 TB**: a sharded key-value store, not one machine.
- **File metadata:** say 1,000 files per user: 500M × 1,000 = **500 billion file rows**; at ~300 bytes each, **150 TB**. Sharded by user or namespace.
- **Sync connections:** assume 100M devices connected at peak. At ~100k idle connections per server, that is 100M / 100k = **1,000 notification servers**.
- **Delta sync payoff:** a 1 GB file is 1 GB / 4 MB = 250 chunks. Editing one region re-uploads 4 MB instead of 1 GB: 250× less.

Takeaway to say out loud: *metadata is a large but ordinary sharded database; the blob store is exabyte-scale and cost-driven; the hard parts are chunking, dedup and correct sync, not QPS*.`,
    },
    {
      title: 'Define the API',
      minutes: 4,
      prompt: 'Write the endpoints a desktop client uses to upload a file in chunks, commit it, learn about changes made on other devices, and create a share link. How does a client avoid uploading chunks the server already has?',
      hints: [
        'Separate the bytes from the metadata: two different services, two different scaling problems.',
        'How does the server know the client edited the latest version and not a stale one?',
        'Clients need to ask "what changed since I last looked?" cheaply.',
      ],
      model: `\`\`\`http
POST /v1/chunks/check          { "hashes": ["9f2c…", "a71b…", "03de…"] }
→ 200 { "missing": ["a71b…"] }

PUT  /v1/chunks/{sha256}       (body: the chunk bytes, at most 4 MB)
→ 201                          # or the server returns a pre-signed URL to the blob store

POST /v1/files/commit
{ "nsId": 812, "path": "/reports/q3.xlsx", "baseVersion": 7,
  "size": 18874368, "blocklist": ["9f2c…", "a71b…", "03de…"] }
→ 200 { "fileId": "f_55e…", "version": 8 }
→ 409 { "currentVersion": 8 }     # someone else committed first: conflict
→ 412 { "missing": ["a71b…"] }    # a chunk in the blocklist was never uploaded

GET  /v1/ns/{nsId}/changes?cursor=c_1042         → { "entries": [...], "cursor": "c_1057", "hasMore": false }
GET  /v1/ns/{nsId}/changes/wait?cursor=c_1057    → long poll: returns { "changed": true } or times out after ~60 s

POST /v1/shares                { "fileId": "f_55e…", "access": "view", "expiresAt": "2027-01-31" }
→ 201 { "url": "https://files.example/s/Qm8xT2bLr9…" }
GET  /s/{token}                → file metadata and a short-lived download URL
\`\`\`

- **Content addressing:** a chunk's name is its SHA-256 hash. The client hashes locally and calls \`chunks/check\`; it uploads only the missing ones. Re-uploading an existing chunk is a harmless no-op, so retries are safe.
- **Commit is the only metadata write**, and it carries \`baseVersion\`. The server accepts it only if the file is still at that version (optimistic concurrency). That is how we detect conflicting edits.
- **Resumable uploads for free:** a dropped connection loses at most the chunk in flight. The client re-runs \`check\` and continues.
- The **cursor** is an opaque position in a per-namespace change journal, so "what changed since c_1042?" is a range read.`,
    },
    {
      title: 'Design the data model',
      minutes: 4,
      prompt: 'What do you store for files, versions, chunks, the change journal and share links? Where does each live, and what is the shard key?',
      hints: [
        'Which data is mutable and transactional, and which is immutable bytes?',
        'One commit must update several rows together. Where do those rows need to live?',
        'How do you know when a chunk is no longer used by any file?',
      ],
      model: `\`\`\`sql
-- metadata: sharded relational DB (MySQL/Postgres), shard key = ns_id
namespaces(ns_id primary key, owner_user_id, quota_bytes, used_bytes)   -- a user's root or a shared folder
files(ns_id, path, file_id, latest_version, is_deleted, primary key (ns_id, path))
file_versions(ns_id, file_id, version, size, blocklist, device_id, created_at,
              primary key (ns_id, file_id, version))                     -- blocklist = ordered chunk hashes
journal(ns_id, seq, file_id, version, op, primary key (ns_id, seq))      -- the change log clients sync from
members(ns_id, user_id, role)                                            -- who can see a shared folder

-- chunk index: sharded key-value store, key = hash
chunks(hash primary key, size, location, refcount, created_at)

-- share links: key-value or relational, key = token
shares(token primary key, ns_id, file_id, access, expires_at, password_hash, created_by, revoked_at)
\`\`\`

- **Namespace** is the unit of sharding and consistency: a user's home folder is one namespace, and each shared folder is its own namespace mounted into several users' trees. All rows touched by a commit share an \`ns_id\`, so **one commit is one local transaction**: new version row, files row update, journal append and quota update together.
- The **journal** gives every namespace a gap-free sequence number. A client's cursor is just "the last seq I applied" per namespace.
- **Blobs** (the chunk bytes) live in an object store, never in the database. They are immutable and named by hash, so they can be cached anywhere forever.
- **refcount** on chunks tracks how many versions use each chunk, so garbage collection knows what is safe to delete.
- **Share tokens** are 128 random bits (about 22 base62 characters): unguessable, and not derived from the file id.`,
    },
    {
      title: 'Chunking, dedup and upload',
      minutes: 7,
      prompt: 'Walk through uploading a new 1 GB file and then a small edit to it. How do you split files into chunks, how far do you deduplicate, and how do you make the commit atomic?',
      hints: [
        'Fixed-size chunks: what happens when a user inserts one byte at the start of the file?',
        'Deduplicating across all users saves the most. What does it reveal?',
        'What if the client commits a blocklist before all chunks have arrived?',
      ],
      model: `**Chunking**

| Approach | How | Good | Bad |
|---|---|---|---|
| **Fixed-size** (e.g. 4 MB) | Cut every 4 MB | Simple, fast, predictable | Insert 1 byte at the start and every chunk boundary shifts, so every chunk "changes" |
| **Content-defined** | A rolling hash (Rabin fingerprint) over a sliding window; cut wherever the hash matches a pattern, with min/max sizes | An insert changes only the chunks around it | More CPU on the client; variable chunk sizes |

Say: fixed 4 MB chunks are a fine default and what Dropbox has described using; content-defined chunking is the upgrade for files edited in the middle.

**Upload of a new 1 GB file**
1. Client splits into 1 GB / 4 MB = 250 chunks and hashes each with SHA-256.
2. \`POST /chunks/check\` with 250 hashes. Suppose 0 exist.
3. Client uploads chunks **in parallel** (say 4–8 at a time) straight to the blob store through pre-signed URLs, so file bytes never pass through the metadata servers.
4. \`POST /files/commit\` with the blocklist and \`baseVersion: 0\`.

**A small edit**: the client re-chunks, finds 249 hashes unchanged and 1 new. It uploads one 4 MB chunk and commits a new blocklist. 4 MB instead of 1 GB.

**How far to deduplicate**
- **Within one user's namespaces:** always. Safe and cheap.
- **Across all users:** saves the most storage, but if the client can ask "do you have chunk X?" about anyone's data, an attacker can test whether a specific document exists on the service (a known dedup side channel). So the \`check\` call only answers for chunks **this user** already owns. Cross-user dedup, if used, happens **server-side after upload**: it saves storage, not bandwidth, and reveals nothing.

**Atomic commit**
- The commit handler runs one transaction on the namespace's shard:
  1. Check \`files.latest_version == baseVersion\`, else **409**.
  2. Check every hash in the blocklist exists in the chunk index (and belongs to the user), else **412**.
  3. Insert the \`file_versions\` row, update \`files\`, append to \`journal\`, adjust \`used_bytes\` and check quota.
  4. Increment \`refcount\` for each chunk. The chunk index is a different store, so this is done through an outbox row in the same transaction and applied asynchronously and idempotently.
- After the commit, publish "namespace 812 changed to seq 1057" to the notification service.

Chunks uploaded but never committed (a crashed client) have refcount 0 and are collected later.`,
    },
    {
      title: 'Draw the high-level design',
      minutes: 8,
      prompt: 'Sketch the components and walk through two paths: a laptop saving a file, and the user\'s phone learning about it and downloading it.',
      hints: [
        'Which component holds millions of open connections, and what does it send?',
        'Do file bytes go through your application servers?',
        'How does the phone avoid downloading chunks it already has?',
      ],
      model: `\`\`\`text
  desktop / mobile / web clients
     │  (local chunk cache + cursor per namespace)
     │
     ├──── chunk upload/download ───▶ blob service ──▶ object store (erasure-coded, multi-AZ)
     │       (pre-signed URLs, CDN for downloads)            ▲
     │                                                       │ chunk index (sharded KV: hash → location, refcount)
     │
     ├──── metadata API ───▶ metadata service (stateless) ──▶ metadata DB (sharded by ns_id,
     │       commit, list, changes                              leader + sync standby per shard)
     │                                │
     │                                └──▶ outbox ─▶ Kafka ─▶ refcount updater, search indexer,
     │                                                         thumbnail workers, audit log
     │                                └──▶ "ns 812 @ seq 1057"
     │                                         ▼
     └──── long poll / websocket ◀── notification service (~1,000 servers, holds connections,
                                                           sends "something changed", never file data)

  share links: GET /s/{token} ─▶ share service ─▶ permission + expiry check ─▶ short-lived signed URL
\`\`\`

- **Laptop saves a file:** the desktop client watches the file system, notices the change, chunks and hashes it, asks which chunks are missing, uploads them to the blob service, then commits to the metadata service. The commit is one transaction on the namespace's shard. On success the metadata service publishes a change notice.
- **Phone learns and downloads:** the phone holds a long-poll (or websocket) to a notification server, subscribed to its namespaces. It receives "ns 812 changed", calls \`GET /changes?cursor=…\`, gets the new version's blocklist, compares with its local chunk cache, and downloads only missing chunks through the CDN. On mobile it may download metadata only and fetch bytes when the user opens the file.
- **Separation of concerns:** bytes (huge, immutable, cheap per GB) and metadata (small, mutable, transactional) scale independently. Notifications carry no data, so a lost or duplicate notice is harmless: the client always reconciles from its cursor.
- Metadata and notification servers are stateless apart from open connections; state lives in the sharded DB, the chunk index and the object store.`,
    },
    {
      title: 'Deep dives',
      minutes: 8,
      prompt: 'Pick the areas most likely to break in production: conflicting edits, offline devices and sync correctness, sharing links and shared folders, durability and garbage collection.',
      hints: [
        'Two devices edit the same file offline and both come online. What does each one see?',
        'A shared folder has 2,000 members. Who gets notified, and how?',
        'When is it safe to delete a chunk whose refcount reached zero?',
      ],
      model: `- **Conflicts:** laptop and phone both edit \`q3.xlsx\` at version 7 while offline. The laptop commits first and gets version 8. The phone commits with \`baseVersion: 7\` and gets **409**. The phone client then commits its version under a new name, \`q3 (Phone's conflicted copy 2026-12-19).xlsx\`, and downloads version 8 as \`q3.xlsx\`. Nothing is lost and nothing is merged automatically: binary files can't be merged safely. Last-write-wins is the wrong answer here; it silently discards someone's work.
- **Sync correctness:** the journal is the source of truth. A client applies entries in \`seq\` order and only advances its cursor after applying them, so a crash replays a few entries (idempotent: "file X is at version 8, blocklist B"). A device offline for a month pulls pages of changes from its cursor. If the cursor is older than journal retention, the client does a full listing and reconciles by comparing versions.
- **Shared folders:** a shared folder is its own namespace, so a commit inside it is still one shard transaction. Notifications fan out to every member's connected devices: the notification service looks up subscribers of that namespace and pushes "changed". 2,000 members × ~2 devices = 4,000 small messages, which is fine. For huge public folders, members' clients poll on a slower interval instead.
- **Share links:** 128-bit random token, looked up on every open; check \`revoked_at\` and \`expires_at\`, then hand out a **short-lived signed download URL** (say 5 minutes) so revoking a link takes effect quickly even with a CDN in front. Rate-limit per token and per IP, and support passwords for sensitive links. Never put the file id or user id in the token.
- **Durability:** chunks are erasure-coded across availability zones (6+3 tolerates losing any 3 fragments) and, for important tiers, copied to a second region. Each chunk's hash is verified on write and on read, and a background scrubber re-reads data and repairs silent corruption. Metadata shards run a leader with a synchronous standby in another zone, plus point-in-time backups; a lost metadata row makes a perfectly intact chunk useless.
- **Garbage collection:** deleting a version (after the 30-day history) decrements chunk refcounts. A chunk at zero is **not deleted immediately**: a client may be committing a blocklist that refers to it right now. Mark it with a timestamp, and delete only after a grace period (say 7 days) if it is still at zero. Periodically run a mark-and-sweep check that compares the chunk index with all live blocklists, because refcounts drift after bugs.
- **Hot and cold tiers:** most files are rarely read after a month. Move cold chunks to cheaper storage; keep metadata hot so listings stay fast.`,
    },
    {
      title: 'Trade-offs and wrap-up',
      minutes: 4,
      prompt: 'Summarise your design in four sentences, then name the main trade-offs and what you would change at 10× the users.',
      hints: [
        'What did you give up by not merging conflicting edits?',
        'Where is the biggest cost, and what drives it?',
      ],
      model: `**Summary:** clients split files into 4 MB content-addressed chunks, upload only the chunks the server lacks straight to an erasure-coded object store, then commit a blocklist to a metadata service. Metadata is sharded by namespace, so each commit is one local transaction that checks the base version, writes the new version and appends to a per-namespace journal. A notification service holds long-lived connections and tells devices "something changed"; devices pull the journal from their cursor and fetch only missing chunks. Share links are random tokens that resolve to short-lived signed download URLs.

**Trade-offs:**
- **Conflicted copies instead of merging**: users occasionally see two files, but no edit is ever lost.
- **Per-user dedup on the client path**: we give up some bandwidth savings to avoid revealing other users' files; cross-user dedup happens only server-side.
- **Erasure coding over plain replication**: half the raw storage of 3× copies, paid for with more CPU and slower repair and reads of cold data.
- **Notify-then-pull** costs an extra round trip per change, in exchange for notifications that can be lost or duplicated safely.
- **Fixed-size chunks** are simple but re-upload more after inserts than content-defined chunking would.

**At 10×:** storage cost dominates, so push tiering harder (cold data to cheaper media, maybe a custom storage layer, as Dropbox did with Magic Pocket), add content-defined chunking to cut upload volume, split the biggest namespaces (huge shared folders) onto dedicated shards, and run metadata in several regions with each namespace homed in the region nearest its owner.`,
    },
  ],
  rubric: [
    'Clarified sync vs real-time co-editing, file size limits, and that durability is the top priority',
    'Estimated commits per second, upload bandwidth and total storage, with the arithmetic shown',
    'Chose a chunk size and used it to size the chunk index and explain resume and delta sync',
    'Separated metadata (transactional, sharded) from blobs (immutable, object store)',
    'Named chunks by content hash and checked for missing chunks before uploading',
    'Addressed the dedup side channel or scoped dedup sensibly',
    'Made the commit one atomic transaction with an optimistic version check',
    'Kept file bytes off the metadata servers (pre-signed URLs, CDN for downloads)',
    'Designed sync as notify-then-pull from a per-namespace journal and cursor',
    'Handled concurrent edits without silently losing either version (conflicted copy)',
    'Designed share links with unguessable tokens, expiry, revocation and short-lived download URLs',
    'Covered durability (erasure coding, checksums, scrubbing) and safe garbage collection of chunks',
  ],
}
