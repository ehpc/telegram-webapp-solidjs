import { Bot, webhookCallback } from "grammy/web";

const bot = new Bot(BOT_TOKEN);

bot.command("start", (ctx) => {
  console.log("start");
  return ctx.reply("Welcome");
});

bot.command("help", (ctx) => {
  console.log("help");
  return ctx.reply("Send me a sticker");
});

bot.hears("hi", (ctx) => {
  console.log("hi");
  return ctx.reply("Hey there");
});

bot.command("webapp", (ctx) => {
  console.log("Opening webapp", WEBAPP_URL, "chat id:", ctx.chat.id);
  const jsonParams = JSON.stringify({ chatId: ctx.chat.id });
  const base64Params = btoa(jsonParams);
  const url = `${WEBAPP_URL}?startapp=${base64Params}`;
  console.log("URL:", url);
  return ctx.reply("Launch", { entities: [{ type: "text_link", offset: 0, length: 6, url }] });
});

const webhook = webhookCallback(bot, "cloudflare");
addEventListener("fetch", (event: FetchEvent) => {
  const url = new URL(event.request.url);
  if (event.request.method === "POST" && url.pathname.toLowerCase() === `/${SECRET_PATH}`.toLowerCase()) {
    webhook(event);
  } else {
    event.respondWith(Promise.resolve(new Response("Not Found", { status: 404 })));
  }
});
