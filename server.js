import express from "express";
import multer from "multer";
import cors from "cors";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
// ✅ pdf-parse is CommonJS, so import via require in ESM projects
const pdfParse = require("pdf-parse");

const app = express();
app.use(cors());

const upload = multer({ storage: multer.memoryStorage() });

// Optional: quick health check
app.get("/health", (req, res) => res.json({ ok: true }));

function extractSkillsFromText(text) {
  const skillKeywords = [
    "Java", "Python", "JavaScript", "TypeScript", "React", "Node", "SQL",
    "HTML", "CSS", "Git", "Docker", "AWS"
  ];
  const lower = (text || "").toLowerCase();
  return [...new Set(skillKeywords.filter((s) => lower.includes(s.toLowerCase())))];
}

app.post("/api/parse-resume", upload.single("resume"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    // ✅ ensure PDF only
    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "Only PDF files are supported" });
    }

    // ✅ this must be a function now
    const pdf = await pdfParse(req.file.buffer);
    const text = pdf.text || "";

    const skills = extractSkillsFromText(text);

    return res.json({
      ok: true,
      pages: pdf.numpages,
      extracted: { skills },
      textPreview: text.slice(0, 500),
    });
  } catch (e) {
    console.error("PDF PARSE ERROR:", e);
    return res.status(500).json({
      error: "Failed to parse PDF",
      details: e?.message || String(e),
    });
  }
});

app.listen(5000, () => {
  console.log("Backend running on http://localhost:5000");
});
