# Rehearsal Line

**A phone number you call to rehearse the calls that matter.** A job interview, ordering in a language you're learning, chatting with a new neighbour: you call, a character picks up and stays in role, and you practise out loud on a real phone call before the real one.

Built for people who are not confident speakers, or who speak the language as a second language.

- **Characters that stay in role.** Each practice scene is a character with a goal: a hiring manager running a phone screen, a café host taking a booking in Spanish, a chatty neighbour.
- **Talk over them, like a real call.** Interrupt mid-sentence and the character stops, remembers only what you actually heard, and responds to you.
- **"Coach" in your ear.** Say *"coach"* mid-call: the scene pauses, a coach gives one tip and a sample line, then the scene picks up where it left off.
- **"Slower, please."** The character switches to shorter sentences and simpler words for the rest of the call.
- **Feedback after you hang up.** One line you said well, one to say differently, and three phrases to practise, written in your own language.
- **Any language, and switch mid-call.** Practise in English, Japanese, Spanish, French, Korean, Chinese or German. Say "can we switch to English?" (or pick from the menu) and the character, the voice and the speech recognition all change.
- **Tell it what you need, or pick it yourself.** A planner agent chats with you (in your language), asks one or two questions and sets up the practice as an editable card. Or open the scene library and fill in the card yourself.
- **Video call or phone call.** In the browser the practice is a video call: the character's portrait talks and blinks, captions run live, and your own camera shows in a corner (it stays in your browser). Or call the phone number and enter the practice's 4-digit code for a voice-only call.
- **Knowledge, not just words.** Name a real company or role and the planner researches it first (web search), then gives you pre-call notes (what they do, what they value, likely questions, terms) that the interviewer uses too.
- **Work talk.** Twelve workplace calls with a playbook of how a skilled person thinks: a developer's stand-up, a nurse's SBAR handoff, negotiating a price, a startup pitch, a sales discovery call, calming an upset customer, telling your boss a launch is late, explaining data to a non-expert, a teacher calling a parent, giving difficult feedback, defending a design, explaining an offer to a home buyer, fixing a supplier problem.
- **Hear a pro first.** In demo mode the AI plays the skilled professional and you play the other side; ask "why did you say it that way?" any time and it steps out to explain its thinking, then you try it yourself.
- **Feedback on head and heart.** Besides the lines and phrases, feedback looks at how you organised what you said and how you treated the other person.
- **Made to come back to.** A cast of characters, a daily practice streak and a small celebration after each call.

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

## The web app

Open `http://localhost:8080`. The interface is in English or Chinese (switch at the bottom of the sidebar).

- **Home**: tell the planner about your call in any language, or start from a suggestion. Recent practices and saved practices (with their phone codes) sit below.
- **Conversation**: the planner asks what it needs, then opens a practice card in a panel inside the conversation. Edit anything, then *Start in browser* or *Practise by phone*.
- **Practice room**: live transcript, microphone (browser speech recognition and speech synthesis; Chrome or Safari), typing, *Cut in*, *Coach*, *Slower*, a language switch, *Hang up*. Feedback appears when you hang up.
- **Scenes**: the scene library, for picking a practice yourself.

The browser practice runs through the same conversation engine as the phone line; only the voice layer differs (browser speech instead of ConversationRelay).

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

Optional sections after the brief: `## Demo` (who the AI plays in demo mode and what they say) and `## Playbook` (how a skilled person thinks about this call; shown to the user, used by the character and by the feedback). Optional header fields: `group`, `blurb`, `setup` (what the planner should find out), `demoRole` / `demoGreeting`, `title_zh` / `blurb_zh` (Chinese interface), `voice` and `ttsProvider` ([ConversationRelay voices](https://www.twilio.com/docs/voice/conversationrelay/voice-configuration)). Point a Twilio number at `/twiml?scene=<id>` to pick the scene.

## Run it

Requires Node 20+.

```bash
npm install
cp .env.example .env.local   # fill in what you have
```

**Try it in the terminal, free** (no phone, no Twilio, canned replies if no Anthropic key):

```bash
npm run dev                                 # then open http://localhost:8080
SKIP_TWILIO_SIGNATURE=1 npm run dev         # (to use the phone simulator below)
npm run simulate -- --scene interview       # fake phone call in a second terminal; /cut to interrupt
npm run simulate -- --web --plan <planId>   # a saved practice, browser channel, prints the feedback
```

**Take a real call:**

1. Start a tunnel to port 8080 (for example `ngrok http 8080`) and put its host name in `PUBLIC_HOST`.
2. Set `ANTHROPIC_API_KEY` and `TWILIO_AUTH_TOKEN` in `.env.local`, then `npm run dev`.
3. In the Twilio Console, open your phone number, and under *A call comes in* set a webhook: `https://<PUBLIC_HOST>/twiml` (HTTP POST). Callers enter a practice code from the web app, or press * for a quick job interview. `/twiml?scene=<id>` skips the code.
4. Call the number.

ConversationRelay needs an upgraded (non-trial) Twilio account.

## Usage and cost log

Every call writes `data/calls/<CallSid>.json` (transcript, feedback, token usage) and one line to `data/usage.jsonl` with minutes, tokens and an estimated cost (Twilio list prices plus model prices in `src/config.ts`). The estimate is a guide; your Twilio and Anthropic consoles have the real bill.

## Illustrations

All artwork is one soft-clay (claymation) style, drawn with Gemini by `scripts/draw.ts` (needs `GEMINI_API_KEY`) on plain white, then cut out to transparent PNGs by `scripts/cutout.ts`, so every asset can sit on any colour: a portrait per character with talking and blinking frames for the video call, a cover per scene, and a few decorations. White originals are kept in `art-raw/` (git-ignored) for redrawing frames. Without artwork the app falls back to coloured initials.

```bash
npx tsx scripts/draw.ts --list   # image models available to your key
npx tsx scripts/draw.ts          # draw what's missing into public/img/
```

## License

MIT
