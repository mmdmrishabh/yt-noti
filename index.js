const axios = require("axios");
const fs = require("fs");
const dotenv = require("dotenv");

dotenv.config();

const DATA_FILE = "./data.json";

// ---------- HELPERS ----------
const readData = () => {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(
      DATA_FILE,
      JSON.stringify({ subscribers: 0, views: 0 }, null, 2)
    );
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
};

const saveData = (data) => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// ---------- YOUTUBE ----------
const getYouTubeStats = async () => {
  const url = "https://www.googleapis.com/youtube/v3/channels";

  const res = await axios.get(url, {
    params: {
      part: "statistics",
      id: process.env.YOUTUBE_CHANNEL_ID,
      key: process.env.YOUTUBE_API_KEY,
    },
  });

  if (!res.data.items || res.data.items.length === 0) {
    throw new Error("No channel found. Check CHANNEL ID.");
  }

  const stats = res.data.items[0].statistics;

  return {
    subscribers: Number(stats.subscriberCount),
    views: Number(stats.viewCount),
  };
};

// ---------- SLACK ----------
const sendSlackMessage = async (text) => {
  const res = await axios.post(
    "https://slack.com/api/chat.postMessage",
    {
      channel: process.env.SLACK_CHANNEL_ID,
      text,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!res.data.ok) {
    throw new Error(`Slack error: ${res.data.error}`);
  }
};

// ---------- MAIN ----------
const run = async () => {
  try {
    console.log("▶ Fetching YouTube stats...");

    const current = await getYouTubeStats();

    const message =
      `@channel \n` +
      `📊 *YouTube Live Stats*\n` +
      `👥 Subscribers: *${current.subscribers}*\n` +
      `👀 Views: *${current.views}*\n` +
      `⏱ Updated just now`;

    await sendSlackMessage(message);
    saveData(current);

    console.log("✅ Slack live stats sent");
  } catch (err) {
    if (err.response) {
      console.error("❌ API Error:", err.response.data);
    } else {
      console.error("❌ Error:", err.message);
    }
  }
};

run();
