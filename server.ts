import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/aac",
  "audio/flac",
  "video/webm",
]);

function createGeminiClient(apiVersion?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isModelNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return (
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("not found") ||
    msg.includes("not supported for generateContent")
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body ?? {};

      if (typeof audioBase64 !== "string" || audioBase64.trim().length < 16) {
        res.status(400).json({
          error: "Data audio kosong atau tidak valid. Silakan rekam ulang suaramu.",
        });
        return;
      }

      if (audioBase64.length > 22 * 1024 * 1024) {
        res.status(413).json({
          error: "Ukuran rekaman terlalu besar. Coba rekam maksimal 3 menit ya.",
        });
        return;
      }

      const rawMime =
        typeof mimeType === "string" ? mimeType.split(";")[0].trim().toLowerCase() : "audio/webm";
      const normalizedMime = rawMime === "video/webm" ? "audio/webm" : rawMime;

      if (!ALLOWED_AUDIO_MIMES.has(rawMime)) {
        res.status(400).json({
          error: `Format audio tidak didukung (${normalizedMime}).`,
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Layanan transkripsi audio belum terhubung karena GEMINI_API_KEY belum tersedia di server.",
        });
        return;
      }

      const promptParts = [
        {
          inlineData: {
            mimeType: normalizedMime,
            data: audioBase64,
          },
        },
        {
          text: "Transkripsikan rekaman suara siswa sekolah dasar berbahasa Indonesia ini secara persis kata demi kata (verbatim). Jangan memperbaiki atau mengubah kata tidak baku seperti 'gak', 'nggak', 'udah', 'kayak', 'bikin', 'kalo' menjadi kata baku agar penilaian bahasa tetap akurat. Tulis hanya hasil transkripsinya dalam satu paragraf rapi tanpa tanda kutip dan tanpa komentar tambahan. Jika tidak ada suara manusia yang jelas atau hanya suara hening, balas persis dengan: [HENING]",
        },
      ];

      const candidates: Array<{ model: string; apiVersion: string }> = [
        { model: "gemini-3.5-transcribe", apiVersion: "v1beta" },
        { model: "gemini-4-hydrogen", apiVersion: "v1beta" },
        { model: "gemini-4-hydrogen", apiVersion: "v1" },
        { model: "gemini-3.1-flash-lite", apiVersion: "v1beta" },
      ];

      let responseText = "";
      let lastError: unknown = null;

      for (const candidate of candidates) {
        const ai = createGeminiClient(candidate.apiVersion);
        if (!ai) break;
        try {
          const response = await ai.models.generateContent({
            model: candidate.model,
            contents: { parts: promptParts },
          });
          responseText = (response.text ?? "").trim();
          lastError = null;
          break;
        } catch (err: unknown) {
          lastError = err;
          if (!isModelNotFoundError(err)) {
            throw err;
          }
        }
      }

      if (lastError) {
        throw lastError;
      }

      const cleaned =
        responseText === "[HENING]" || /^\[?(hening|silence|no speech)\]?$/i.test(responseText)
          ? ""
          : responseText.replace(/^["“]|["”]$/g, "").trim();

      res.json({ transcript: cleaned });
    } catch (err: unknown) {
      console.error("Transcription error:", err);
      const message =
        err instanceof Error ? err.message : "Gagal mentranskripsi rekaman audio.";
      res.status(500).json({
        error: "Owi mengalami kendala saat mentranskripsi audio. Coba lagi sebentar ya.",
        detail: message,
      });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  const distPath = path.resolve(__dirname, "dist");

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Misiku: Panggung Gagasan berjalan di http://localhost:${PORT}`);
  });
}

startServer();
