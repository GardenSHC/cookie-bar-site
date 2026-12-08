// Sends an email alert for each new contact-form message saved by the website.
// A message is marked as sent only after the email goes out, so nothing is lost if sending fails.
const TO = "thecookiebarnj@gmail.com";
const FROM = { email: "website@thecookiebarnj.com", name: "The Cookie Bar website" };
const oneLine = (v, max) => String(v == null ? "" : v).replace(/[\r\n]+/g, " ").trim().slice(0, max);

export async function sendNew(env) {
  const { results } = await env.DB.prepare(
    "SELECT id, name, email, phone, message, created_at FROM messages WHERE notified_at IS NULL ORDER BY id LIMIT 10"
  ).all();
  let sent = 0;
  for (const m of results || []) {
    const email = {
      from: FROM,
      to: TO,
      subject: "New website message from " + oneLine(m.name, 80),
      text:
        "A new message came in through thecookiebarnj.com.\n\n" +
        "Name: " + oneLine(m.name, 120) + "\n" +
        "Email: " + oneLine(m.email, 254) + "\n" +
        "Phone: " + oneLine(m.phone, 40) + "\n" +
        "Sent: " + oneLine(m.created_at, 40) + " (UTC)\n\n" +
        "Message:\n" + String(m.message || "") + "\n\n" +
        "Reply to this email to answer " + oneLine(m.name, 80) + " directly.\n",
    };
    try {
      try {
        await env.EMAIL.send({ ...email, replyTo: oneLine(m.email, 254) });
      } catch (e) {
        await env.EMAIL.send(email); // try once more without the reply-to address
      }
    } catch (e) {
      console.log("Could not send message " + m.id + ": " + (e && e.message));
      break; // leave it unsent and try again on the next run
    }
    await env.DB.prepare("UPDATE messages SET notified_at = ?1 WHERE id = ?2").bind(new Date().toISOString(), m.id).run();
    sent++;
  }
  return sent;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendNew(env));
  },
  async fetch() {
    return new Response("Not found", { status: 404 });
  },
};
