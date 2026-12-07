// Phone number setup with the Twilio API (uses TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN from .env.local).
//   npx tsx scripts/phone.ts status                 # numbers you own and where they point (free)
//   npx tsx scripts/phone.ts buy 646                # buy a US local number in that area code ($1.15/month)
//   npx tsx scripts/phone.ts point <host>           # send incoming calls to https://<host>/twiml
// "buy" spends money; only run it when the account owner agreed.
import { config as loadEnv } from "dotenv";
import twilio from "twilio";

loadEnv({ path: new URL("../.env.local", import.meta.url).pathname, quiet: true });
const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token } = process.env;
if (!sid || !token) { console.error("Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env.local"); process.exit(1); }
const client = twilio(sid, token);
const [cmd, arg] = process.argv.slice(2);

if (cmd === "status") {
  for (const n of await client.incomingPhoneNumbers.list()) console.log(n.phoneNumber, "→", n.voiceUrl || "(no voice URL)");
} else if (cmd === "buy") {
  const areas = arg ? [Number(arg)] : [646, 347, 929, 332, 718];
  let found: { phoneNumber: string } | undefined;
  for (const areaCode of areas) {
    [found] = await client.availablePhoneNumbers("US").local.list({ areaCode, voiceEnabled: true, limit: 1 });
    if (found) break;
  }
  if (!found && !arg) [found] = await client.availablePhoneNumbers("US").local.list({ voiceEnabled: true, limit: 1 });
  if (!found) { console.error("No number available in those area codes"); process.exit(1); }
  const bought = await client.incomingPhoneNumbers.create({ phoneNumber: found.phoneNumber, friendlyName: "Rehearsal Line" });
  console.log("bought", bought.phoneNumber);
} else if (cmd === "point") {
  const host = (arg || process.env.PUBLIC_HOST || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!host) { console.error("Give the public host"); process.exit(1); }
  for (const n of await client.incomingPhoneNumbers.list()) {
    await client.incomingPhoneNumbers(n.sid).update({ voiceUrl: `https://${host}/twiml`, voiceMethod: "POST" });
    console.log(n.phoneNumber, "→", `https://${host}/twiml`);
  }
} else {
  console.log("usage: status | buy [areaCode] | point <host>");
}
