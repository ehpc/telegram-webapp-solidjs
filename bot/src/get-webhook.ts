import dotenv from "dotenv";
import { Bot } from "grammy";

dotenv.config({
  path: "./.dev.vars",
});

const bot = new Bot(process.env.BOT_TOKEN as string);

(async () => {
  // get webhook info
  await bot.api.getWebhookInfo().then(console.log);
})();
