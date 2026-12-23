import type { Drill } from '../drills.ts'

export const drill: Drill = {
  id: 'chat',
  module: 'sd-cases',
  title: 'Design a chat app',
  brief:
    'Design a chat service like WhatsApp or Slack: users send messages in one-to-one and group conversations, see them arrive in real time on every device, get delivery and read receipts, catch up after being offline, see who is online, and share photos and files.',
  steps: [
    {
      title: 'Clarify requirements',
      minutes: 5,
      prompt: 'List the functional and non-functional requirements you would agree with the interviewer. How big can a group get, and how long do we keep messages?',
      hints: [
        'A 5-person family group and a 50,000-member Slack channel are different problems.',
        'WhatsApp keeps messages on the phone; Slack keeps them on the server forever. Which are we?',
        'Which guarantees does a user notice: ordering, no loss, or no duplicates?',
      ],
      model: `**Functional**
- **1:1 and group** conversations. Groups up to **500 members**; large public channels (Slack-style, up to ~50k) as a stretch.
- Real-time delivery to every **online device** of every member; **offline** members get the messages when they reconnect, plus a **push notification**.
- **Receipts**: sent (server has it), delivered (reached the device), read.
- **Presence**: online, or last seen.
- **Media**: photos, video, files.
- **History** synced across a user's devices; we keep messages server-side (Slack-style), so a new phone can load old chats.

**Non-functional**
- **Low latency**: a message reaches an online recipient in under ~200 ms within a region.
- **No loss** once the server has acknowledged a message, and **no duplicates** shown to the user.
- **Ordering per conversation**: everyone in a conversation sees the same order. There's no need for a global order across conversations.
- **High availability**; we prefer accepting messages over perfect consistency of presence or receipts.

**Out of scope**, said out loud: voice and video calls, search, bots, message editing (mention they fit the same model as a new event).`,
    },
    {
      title: 'Estimate the scale',
      minutes: 5,
      prompt: 'Assume 500 million daily active users, each sending 40 messages a day. Estimate messages per second, deliveries per second, storage per day and per year, concurrent connections and the number of gateway servers, and media volume.',
      hints: [
        'A day is 86,400 seconds.',
        'One message to a group becomes many deliveries.',
        'How many open WebSockets can one server hold? State your assumption.',
      ],
      model: `- **Messages:** 500M × 40 = **20 billion a day**. 20B / 86,400 s ≈ **230,000 per second**; peak ~2× ≈ **460k/s**.
- **Deliveries:** most chats are 1:1, but groups pull the average up. Assume **3 recipients per message**: 230k × 3 ≈ **700k deliveries per second**.
- **Text storage:** ~200 bytes per message with metadata. 20B × 200 B = **4 TB a day**, 4 TB × 365 ≈ **1.5 PB a year**, about **4.4 PB** with 3 replicas. Retention policy is a real cost decision, and it's why WhatsApp deletes from the server once a message is delivered.
- **Connections:** assume 20% of DAU online at peak: **100M open connections**. At a conservative **100k connections per server** (tens of KB of memory each, so a few GB per box), that's 100M / 100k = **1,000 gateway servers**.
- **Media:** if 5% of messages carry media averaging 200 KB: 20B × 5% = 1B files; 1B × 200 KB = **200 TB a day**. Media dwarfs text, so it must go to object storage and a CDN, never through the chat servers.

Takeaway to say out loud: *this is a write-heavy system with millions of long-lived connections; the hard parts are routing to the right connection and ordering, not compute*.`,
    },
    {
      title: 'Define the API',
      minutes: 4,
      prompt: 'Define how clients send and receive messages, acknowledge them, load history and upload media. Which parts run over a WebSocket and which over plain HTTP?',
      hints: [
        'How does a client retry a send without creating a duplicate?',
        'Who assigns the order of a message: the client or the server?',
        'Should a 20 MB video travel over the WebSocket?',
      ],
      model: `**WebSocket frames** (one long-lived connection per device):
\`\`\`http
# client → server
{ "type": "send", "clientMsgId": "c-7f1…", "conversationId": "cv_9", "body": "hi", "mediaKey": null }
{ "type": "ack", "conversationId": "cv_9", "seq": 1042 }          # delivered up to 1042
{ "type": "read", "conversationId": "cv_9", "seq": 1042 }         # read up to 1042
{ "type": "heartbeat" }

# server → client
{ "type": "sent", "clientMsgId": "c-7f1…", "messageId": "m_88…", "seq": 1043, "ts": "…" }
{ "type": "message", "conversationId": "cv_9", "seq": 1043, "sender": 42, "body": "hi" }
{ "type": "receipt", "conversationId": "cv_9", "userId": 7, "kind": "read", "seq": 1043 }
\`\`\`

**HTTP** for everything that isn't real time:
\`\`\`http
GET  /v1/sync?cursor=…                                 → new messages in all my conversations since my cursor
GET  /v1/conversations/{id}/messages?beforeSeq=1000&limit=50
POST /v1/conversations                                  { "members": [7, 42], "title": "…" }
POST /v1/media/uploads                                  → 201 { "mediaKey": "…", "uploadUrl": "<presigned S3 URL>" }
\`\`\`

- **WebSocket** because the server must push to the client the moment a message arrives. Polling 100M clients would waste most requests; long polling works, but a socket is cheaper per message.
- \`clientMsgId\` makes sends **idempotent**: a client that lost the "sent" frame resends with the same id and the server returns the original \`seq\`.
- The **server assigns \`seq\`**. Client clocks are wrong and two clients can't agree on an order.
- Media goes **directly to object storage** with a presigned URL; the message carries only the key.`,
    },
    {
      title: 'Design the data model',
      minutes: 4,
      prompt: 'Which database stores messages, what is the partition key and the sort key, and what else do you store? Consider what a partition looks like for a very busy group.',
      hints: [
        'The hot queries are "append a message" and "the latest 50 messages in conversation X".',
        'What happens to one partition after years of a busy group?',
        'Where do you keep "which conversations does user 42 belong to"?',
      ],
      model: `\`\`\`sql
-- Cassandra (or ScyllaDB / DynamoDB): messages, partitioned by conversation
messages(
  conversation_id  text,
  bucket           int,        -- e.g. seq / 10000, caps partition size
  seq              bigint,     -- per-conversation order, assigned by the server
  message_id       text,
  sender_id        bigint,
  client_msg_id    text,
  body             blob,       -- ciphertext if end-to-end encrypted
  media_key        text,
  created_at       timestamp,
  primary key ((conversation_id, bucket), seq)
) with clustering order by (seq desc);

conversation_members(conversation_id, user_id, role, last_read_seq, primary key ((conversation_id), user_id))
user_conversations(user_id, conversation_id, last_seq, muted, primary key ((user_id), conversation_id))
\`\`\`

- **Why wide-column:** the workload is huge, append-only writes (230k/s) and range reads of recent messages in one conversation. Cassandra makes writes cheap (append to a log, no read before write), spreads partitions across nodes by hash, and keeps rows sorted by \`seq\` inside a partition, so "latest 50" is one sequential read. We give up joins and multi-row transactions, which chat doesn't need.
- **Bucketing:** without it, a busy group's partition grows forever and lands on the same 3 replicas. Splitting by \`seq / 10000\` caps each partition at 10k messages; reading history walks back one bucket at a time.
- **Membership both ways:** \`conversation_members\` answers "who do I deliver to"; \`user_conversations\` answers "what's in my chat list". Writing both on join is a small, rare cost that saves a scatter query on every app open.
- **Relational DB (Postgres)** for users, profiles and settings: small, relational, rarely written.`,
    },
    {
      title: 'Real-time delivery',
      minutes: 7,
      prompt: 'Trace a message from Alice\'s phone to Bob\'s phone when Bob is online, then when he is offline. How do you find which server holds Bob\'s connection, and how do you keep messages in order?',
      hints: [
        'Gateways hold sockets; something has to map user to gateway.',
        'One writer per conversation makes ordering easy. How do you get one?',
        'What does Bob\'s phone send when it reconnects?',
      ],
      model: `**Connection registry**
- Each device opens a WebSocket to a **gateway** through a layer 4 load balancer. The gateway writes \`conn:{userId} → {deviceId: gatewayId}\` to Redis with a TTL that heartbeats refresh. A crashed gateway's entries expire within a minute.
- Gateways are **thin**: auth, holding sockets, forwarding frames. No business logic, so they can be drained and restarted easily.

**Send path (Bob online)**
1. Alice's gateway forwards the send to the **chat service**.
2. The chat service checks \`clientMsgId\` for a duplicate, assigns the next \`seq\` for the conversation, writes the row to Cassandra, and replies **"sent"** to Alice (one tick). Persist first, acknowledge second: once Alice sees a tick, the message survives any crash.
3. It publishes the message to **Kafka, partitioned by \`conversation_id\`**. All messages for one conversation go to one partition, so a single consumer sees them in order.
4. A **delivery worker** looks up the members, then each member's devices in the registry, and sends the frame to the right gateways (direct RPC, or a per-gateway Redis pub/sub channel).
5. Bob's device receives it and replies \`ack seq=1043\`; the worker emits a **"delivered"** receipt back to Alice (two ticks). Read receipts follow the same path when Bob opens the chat.

**Ordering**
- \`seq\` comes from one place per conversation: an atomic counter (Redis \`INCR seq:{conversationId}\`, or the Kafka partition owner). Clients sort by \`seq\` and never by their own clock.
- A client that sees \`seq\` 1041 then 1043 knows it's missing 1042 and fetches it, so gaps repair themselves.

**Offline (Bob not connected)**
- No registry entry → the worker hands off to the **push service** (APNs for iOS, FCM for Android): "New message from Alice". The message itself waits in Cassandra.
- On reconnect, Bob's app calls \`/sync\` with its last cursor (or the last \`seq\` per conversation) and pulls everything newer in pages. The server never has to remember what it failed to push; the client's cursor is the source of truth.`,
    },
    {
      title: 'Draw the high-level design',
      minutes: 8,
      prompt: 'Sketch the components and walk through sending a text message to a group, then sending a photo.',
      hints: [
        'Which components hold state?',
        'Where do media bytes go, and where does the message about them go?',
      ],
      model: `\`\`\`text
 devices ══WebSocket══▶ L4 load balancer ══▶ gateways (1,000, hold sockets)
    │                                          │   ▲          │
    │ HTTPS (sync, history,                    │   │          ▼
    │        upload URLs)                      │   │   connection registry (Redis)
    ▼                                          ▼   │
 API servers ─────────────────────────▶ chat service ──▶ seq counters (Redis)
    │                                          │
    │                                          ├──▶ messages (Cassandra, by conversation)
    │                                          ▼
    │                                   Kafka (by conversation_id)
    │                                          │
    │                                          ▼
    │                                   delivery workers ──▶ gateways (online)
    │                                          │
    │                                          └──▶ push service ──▶ APNs / FCM (offline)
    │
    └── presigned URL ──▶ object storage (S3) ──▶ CDN ──▶ recipients download
\`\`\`

- **Group text:** Alice's gateway → chat service assigns seq, persists, acks "sent" → Kafka → a delivery worker reads the member list (cached) → for each member, find their devices in the registry → online devices get the frame through their gateway; offline members get one push each.
- **Photo:** the app asks for an upload URL, uploads the bytes **straight to S3**, then sends a normal message with \`mediaKey\` and a small blurred thumbnail. Recipients fetch the full image from the **CDN**. The chat path only ever carries a few hundred bytes.
- **State:** sockets live on gateways (lost on crash, clients reconnect); routing lives in Redis (rebuilt from heartbeats); messages live in Cassandra (the source of truth). Everything else is stateless.`,
    },
    {
      title: 'Deep dives',
      minutes: 8,
      prompt: 'Pick the areas most likely to break at scale: group fan-out, presence, gateway failure, multi-device sync, and end-to-end encryption. Explain your handling and what each choice costs.',
      hints: [
        'A 50,000-member channel posting 10 messages a second: what does that cost?',
        'Broadcasting every online/offline change to every contact gets expensive quickly.',
        'If the server can\'t read messages, what features stop working?',
      ],
      model: `**Group fan-out**

| Group size | Strategy | Cost |
|---|---|---|
| Small (≤ 500) | Push every message to every online member's devices; per-member receipts | Deliveries grow with members × messages, which is fine at this size |
| Large channel (thousands+) | Store once; push only to members **currently viewing** the channel; others get an unread badge and fetch on open | Lower write and network cost; no per-member read receipts; slight delay for idle members |

The message is always **stored once per conversation**, never copied into each member's inbox. The fan-out cost is only in delivery. A 50k-member channel at 10 messages/s would otherwise be 500k pushes/s from one conversation.

**Presence**
- Devices heartbeat every ~30 s; the gateway writes \`presence:{userId}\` with a 60 s TTL. No heartbeat → offline, no explicit logout needed.
- Don't broadcast every change to every contact. Clients **subscribe** to presence only for chats on screen, and changes are debounced (flapping on a bad network shouldn't send ten updates). Presence is allowed to be slightly stale; that's the trade.

**Gateway failure and deploys**
- A gateway dies → its 100k clients reconnect with backoff and jitter to others (otherwise 100k simultaneous reconnects hit one LB at once), re-register, and call \`/sync\`. Nothing is lost, because messages were persisted before "sent" was acknowledged.
- For deploys, drain gateways gradually: tell clients to reconnect elsewhere a few thousand at a time.

**Multi-device and offline sync**
- Every device keeps its own cursor. The server stores \`last_read_seq\` per member so reads on the laptop clear the badge on the phone.
- Duplicates: a resend with the same \`clientMsgId\` returns the existing \`seq\`; receivers drop any \`seq\` they already have. That turns at-least-once delivery into **effectively once** on screen.

**End-to-end encryption**
- With the Signal protocol, devices exchange keys and the server only stores and forwards **ciphertext**. Groups use **sender keys** so a sender encrypts once rather than once per member.
- What we give up: server-side search, content moderation, link previews generated by the server, and easy history on a new device (keys must be moved or backed up). Push notifications can't include message text unless the app decrypts it on the device.`,
    },
    {
      title: 'Trade-offs and wrap-up',
      minutes: 4,
      prompt: 'Summarise your design in four sentences, then name the main trade-offs and what you would change at 10× the users or for a global audience.',
      hints: [
        'What did you choose about ordering, and what does it not cover?',
        'Where is the first bottleneck now?',
      ],
      model: `**Summary:** devices keep a WebSocket to thin gateways, and a Redis registry maps each user's devices to their gateway. A chat service assigns a per-conversation sequence number, persists the message to Cassandra partitioned by conversation, acknowledges the sender, and publishes to Kafka partitioned by conversation for ordered delivery. Delivery workers push to online devices through their gateways and fall back to APNs/FCM for offline ones, and clients catch up by cursor through a sync API. Media goes straight to object storage and is served by a CDN.

**Trade-offs:**
- **Per-conversation ordering only**: cheap and enough for chat; no global order across conversations, which nobody needs.
- **Persist before ack** adds a database write to send latency, in exchange for never losing an acknowledged message.
- **Store once, fan out on delivery**: cheap storage and simple edits or deletes, but large channels need the "push to viewers only" special case.
- **Wide-column store**: huge write throughput and easy horizontal scaling, but no joins or transactions, so membership is stored twice.
- **Presence and receipts are eventually consistent**; messages are not.

**At 10× or globally:** run gateways and chat services in several regions with each conversation **homed** in one region (its seq counter and Kafka partition live there), and route cross-region sends to the home region. Tier storage: recent buckets on SSD, old buckets in cheaper storage. Raise per-gateway connection counts with tuning (epoll, smaller buffers) before adding more boxes.`,
    },
  ],
  rubric: [
    'Asked about group size, retention and multi-device before designing',
    'Estimated messages per second, deliveries per second, storage and connection count, with the arithmetic shown',
    'Chose WebSockets for server push and kept history, sync and uploads on HTTP',
    'Made sends idempotent with a client message id',
    'Assigned order with a server-side per-conversation sequence, not client clocks',
    'Chose a store partitioned by conversation and sorted by sequence, and capped partition size',
    'Described a connection registry mapping users to gateways, with expiry on failure',
    'Persisted the message before acknowledging "sent", and explained the sent / delivered / read receipts',
    'Handled offline users with push notifications plus cursor-based sync on reconnect',
    'Compared fan-out for small groups with large channels',
    'Kept media off the chat path (object storage, presigned upload, CDN)',
    'Covered presence cost and end-to-end encryption trade-offs, then closed with trade-offs and scaling',
  ],
}
