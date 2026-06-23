import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up large JSON body limit for Base64 image transfers
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Ensure the local uploads directory exists
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  console.log(`Created directory for local avatar uploads at: ${UPLOADS_DIR}`);
}

// Serve uploads directory under /uploads route
app.use("/uploads", express.static(UPLOADS_DIR));

// Helper: fallback high-fidelity motivational wisdom database (Vietnamese + English)
const LOCAL_QUOTES = [
  { text: "Bất kể vạn vật thế gian chuyển dời, kỷ luật bản thân chính là chìa khóa duy nhất khai phóng tiềm năng.", author: "LifePlanner Coach" },
  { text: "Không có kế hoạch là chuẩn bị cho sự thất bại. Viết lên giấy một kế hoạch nhỏ là mở lối cho một tương lai phi thường.", author: "Benjamin Franklin" },
  { text: "Hãy kiên định với mục tiêu dài hạn nhưng luôn linh hoạt, uyển chuyển với chiến thuật thực thi hàng ngày.", author: "Tony Robbins" },
  { text: "Người làm chủ thời gian là người làm chủ sinh mệnh. Từng giây phút đi tới đều chứa đựng sức mạnh kiến tạo số phận.", author: "Triết lý cổ xưa" },
  { text: "Điều vĩ đại không bao giờ khởi đầu từ vùng an toàn. Hãy mở LifePlanner lên và bắt đầu kế hoạch nhỏ đầu tiên hôm nay.", author: "LifePlanner Assistant" },
  { text: "Kỷ luật không phải là sự giới hạn rào cản. Kỷ luật chính là sự tự do tuyệt đối để chạm tới vinh quang rực rỡ nhất.", author: "Jim Rohn" },
  { text: "Đừng ước cuộc sống dễ dàng hơn, hãy ước bản thân bạn kiên cường hơn và sở hữu trí tuệ sáng rõ hơn.", author: "Jim Rohn" },
  { text: "Hành trình vạn dặm bắt đầu từ những bước đi kỷ luật đầu tiên. Tập trung tuyệt đối vào nhiệm vụ trước mắt.", author: "Lão Tử" },
  { text: "Thất bại thực sự duy nhất là sự từ bỏ giữa đường. Quá hạn kế hoạch không có nghĩa là chấm dứt, đó là cơ hội sửa sai.", author: "LifePlanner Coach" },
  { text: "The secret of getting ahead is getting started. Chop large tasks into manageable bites and act immediately.", author: "Mark Twain" },
  { text: "Your mind is for having ideas, not holding them. Map every spark into LifePlanner to clear your cognitive space.", author: "David Allen" }
];

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    console.log("Gemini API AI Client successfully initialized server-side.");
  } catch (err) {
    console.error("Failed to initialize server-side Gemini client:", err);
  }
} else {
  console.log("No GEMINI_API_KEY found. Server will default to local productivity wisdom database.");
}

// 1. API: Get daily quotes or wisdom (dynamic fallback / Gemini powered)
app.get("/api/quotes", async (req, res) => {
  const lang = req.query.lang === "en" ? "en" : "vi";

  if (ai) {
    try {
      const prompt = `Generate exactly 3 inspiring, elite productivity/life planning motivational quotes in ${lang === "en" ? "English" : "Vietnamese"}. 
      Return them as a valid raw JSON array of objects with fields "text" and "author". 
      Keep the JSON compact. No markdown code blocks, do not include any backticks or "json" specifiers. For example: [{"text":"Quote...","author":"Author"}]`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const rawText = response.text || "";
      const parsed = JSON.parse(rawText.trim());
      if (Array.isArray(parsed) && parsed.length > 0) {
        return res.json(parsed);
      }
    } catch (err) {
      console.warn("Gemini quote generation failed, falling back to local database:", err);
    }
  }

  // Fallback wisdom
  // select 3 random quotes
  const shuffled = [...LOCAL_QUOTES].sort(() => 0.5 - Math.random());
  return res.json(shuffled.slice(0, 3));
});

// 2. API: Custom AI Advisor/Mentor report based on tasks
app.post("/api/ai-advice", async (req, res) => {
  const { lang, tasksInfo, userProfile } = req.body;
  const preferredLang = lang === "en" ? "English" : "Vietnamese";

  const defaultMsg = lang === "en"
    ? "Stay disciplined and focused. Review your agenda today, set concrete schedules, and execute with absolute clarity. Consistency is the key to compounding success!"
    : "Hãy kỷ luật và kiên định. Thường xuyên rà soát lịch trình hoạt động, chia tách phần việc nhỏ để hành động dứt điểm. Sự nhất quán liên tục chính là đòn bẩy vĩ đại của thành công!";

  if (!ai) {
    return res.json({ advice: defaultMsg });
  }

  try {
    const prompt = `You are the elite AI executive coach on LifePlanner. 
    Analyze this user scenario and write a powerful, concise mentoring advice paragraph (max 3-4 sentences) in ${preferredLang}:
    - User's name: ${userProfile?.fullName || "Planner"}
    - Profile status: ${JSON.stringify(tasksInfo)}
    Give direct actionable strategies to avoid procrastination, handle overdue items, and maintain consecutive streaks. Make it incredibly inspiring and elite!`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    return res.json({ advice: response.text || defaultMsg });
  } catch (err) {
    console.error("AI mentoring advice failure:", err);
    return res.json({ advice: defaultMsg });
  }
});

// 3. API: Avatar file upload from cloud image repository / frontend base64 converter
app.post("/api/upload-avatar", (req, res) => {
  const { avatarBase64, userId } = req.body;

  if (!avatarBase64 || !userId) {
    return res.status(400).json({ error: "Missing avatarBase64 or userId payload" });
  }

  try {
    // Expected format: data:image/png;base64,iVBORw0KGgo...
    const matches = avatarBase64.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return res.status(400).json({ error: "Invalid Base64 format" });
    }

    const type = matches[1]; // e.g. image/png
    const buffer = Buffer.from(matches[2], "base64");
    const extension = type.split("/")[1] || "png";
    const filename = `avatar_${userId}_${Date.now()}.${extension}`;
    const filePath = path.join(UPLOADS_DIR, filename);

    // Save the file to local server directory
    fs.writeFileSync(filePath, buffer);

    const servedUrl = `/uploads/${filename}`;
    console.log(`Success saving custom user avatar for ${userId}: ${servedUrl}`);
    return res.json({ url: servedUrl });
  } catch (err: any) {
    console.error("Failed storing custom base64 avatar on disk:", err);
    return res.status(500).json({ error: `Server write error: ${err?.message}` });
  }
});

// Configure Vite middleware in development or serve static in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware integrated successfully.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static build file-service mounted on wildcard routes.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LifePlanner backend running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
