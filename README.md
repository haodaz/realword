# Rehearsal Line

**A phone number you call to rehearse the calls that matter.** A job interview, ordering in a language you're learning, chatting with a new neighbour: you call, a character picks up and stays in role, and you practise out loud on a real phone call before the real one.

Built for people who are not confident speakers, or who speak the language as a second language.

- **Characters that stay in role.** Each practice scene is a character with a goal: a hiring manager running a phone screen, a café host taking a booking in Spanish, a chatty neighbour.
- **Talk over them, like a real call.** Interrupt mid-sentence and the character stops, remembers only what you actually heard, and responds to you.
- **"Coach" in your ear.** Say *"coach"* mid-call: the scene pauses, a coach gives one tip and a sample line, then the scene picks up where it left off.
- **"Slower, please."** The character switches to shorter sentences and simpler words for the rest of the call.
- **Feedback after you hang up.** One line you said well, one to say differently, and three phrases to practise.

## How it works

```
Caller ──phone──▶ Twilio number ──POST /twiml──▶ this server
                       │                              │
                       │   ConversationRelay          │
                       │   (speech-to-text,           │
                       │    text-to-speech,     ◀──WebSocket /relay──▶ Claude (streaming)
                       │    interruptions)            │
                                                      └─▶ after the call: feedback + cost log
```

[Twilio ConversationRelay](https://www.twilio.com/docs/voice/conversationrelay) handles the voice side: it turns the caller's speech into text, speaks our text back with a natural voice, and tells us when the caller interrupts. This server keeps the conversation, streams the character's reply from Claude token by token (so speech starts before the reply is finished), and handles coach mode, pace changes, interruptions and a per-call time limit.

## Scenes

A scene is one Markdown file in [`scenes/`](scenes/): a short header and a character brief.

```markdown
---
id: interview
title: Phone interview
character: Dana Brooks, hiring manager at Northwind Labs
language: en-US
greeting: Hi, this is Dana Brooks from Northwind Labs...
feedbackLanguage: English
---
You are Dana Brooks... (who they are, what they want from the call, how the call goes)
```

Optional header fields: `voice` and `ttsProvider` ([ConversationRelay voices](https://www.twilio.com/docs/voice/conversationrelay/voice-configuration)). Point a Twilio number at `/twiml?scene=<id>` to pick the scene.

## Run it

Requires Node 20+.

```bash
npm install
cp .env.example .env.local   # fill in what you have
```

**Try it in the terminal, free** (no phone, no Twilio, canned replies if no Anthropic key):

```bash
SKIP_TWILIO_SIGNATURE=1 npm run dev
npm run simulate -- --scene interview     # in a second terminal; type what you'd say, /cut to interrupt
```

**Take a real call:**

1. Start a tunnel to port 8080 (for example `ngrok http 8080`) and put its host name in `PUBLIC_HOST`.
2. Set `ANTHROPIC_API_KEY` and `TWILIO_AUTH_TOKEN` in `.env.local`, then `npm run dev`.
3. In the Twilio Console, open your phone number, and under *A call comes in* set a webhook: `https://<PUBLIC_HOST>/twiml` (HTTP POST). Add `?scene=spanish-cafe` to pick another scene.
4. Call the number.

ConversationRelay needs an upgraded (non-trial) Twilio account.

## Usage and cost log

Every call writes `data/calls/<CallSid>.json` (transcript, feedback, token usage) and one line to `data/usage.jsonl` with minutes, tokens and an estimated cost (Twilio list prices plus model prices in `src/config.ts`). The estimate is a guide; your Twilio and Anthropic consoles have the real bill.

## License

MIT
