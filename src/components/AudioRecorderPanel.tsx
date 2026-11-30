import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Volume2, Sparkles, BookOpen, RefreshCw, AlertCircle } from "lucide-react";
import { soundEngine } from "../utils/soundEngine";

interface CueCardItem {
  title: string;
  prompt: string;
  toneClass: string;
}

interface AudioRecorderPanelProps {
  topicDisplay: string;
  transcript: string;
  audioUrl: string | null;
  durationSeconds: number;
  cueCards: CueCardItem[];
  onTranscriptReady: (text: string, audioUrl: string, duration: number) => void;
  onResetRecording: () => void;
  onAssessClick: () => void;
  assessButtonLabel?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Gagal membaca berkas audio."));
        return;
      }
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Gagal membaca rekaman audio."));
    reader.readAsDataURL(blob);
  });
}

function pickSupportedMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const m of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) {
      return m;
    }
  }
  return "";
}

export const AudioRecorderPanel: React.FC<AudioRecorderPanelProps> = ({
  topicDisplay,
  transcript,
  audioUrl,
  durationSeconds,
  cueCards,
  onTranscriptReady,
  onResetRecording,
  onAssessClick,
  assessButtonLabel = "Periksa Presentasiku",
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [livePreview, setLivePreview] = useState("");
  const [timer, setTimer] = useState(durationSeconds);
  const [statusMsg, setStatusMsg] = useState(
    "Tekan tombol merah, lalu berbicaralah dengan suara yang jelas!"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCueCards, setShowCueCards] = useState(true);
  const [levels, setLevels] = useState<number[]>(() => Array(18).fill(12));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const lastBlobRef = useRef<Blob | null>(null);
  const lastAudioUrlRef = useRef<string | null>(audioUrl);
  const timerRef = useRef<number | null>(null);
  const durationValRef = useRef<number>(durationSeconds);
  const finalSpeechRef = useRef<string>("");
  const interimSpeechRef = useRef<string>("");
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const isRecordingRef = useRef(false);

  useEffect(() => {
    setTimer(durationSeconds);
    durationValRef.current = durationSeconds;
  }, [durationSeconds]);

  useEffect(() => {
    return () => {
      cleanupAudioVisuals();
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const cleanupAudioVisuals = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setLevels(Array(18).fill(12));
  };

  const transcribeRecordedBlob = async (blob: Blob, objectUrl: string, recordedSecs: number) => {
    setIsTranscribing(true);
    setErrorMsg(null);
    setStatusMsg("Owi sedang mendengarkan rekamanmu dan menuliskan transkripnya...");

    try {
      const audioBase64 = await blobToBase64(blob);
      const mimeType = blob.type || "audio/webm";

      const resp = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64, mimeType }),
      });

      const data = await resp.json();

      if (!resp.ok) {
        const fallbackLive = finalSpeechRef.current.trim();
        if (fallbackLive) {
          onTranscriptReady(fallbackLive, objectUrl, recordedSecs);
          setStatusMsg("Transkrip sementara dari mikrofon siap diperiksa.");
          setErrorMsg(
            data?.error ||
              "Transkripsi server sedang terkendala, memakai catatan suara langsung sebagai cadangan."
          );
        } else {
          setErrorMsg(data?.error || "Gagal mentranskripsi audio.");
          setStatusMsg("Rekaman tersimpan, tetapi transkrip belum berhasil dibuat.");
        }
        return;
      }

      const serverText = typeof data.transcript === "string" ? data.transcript.trim() : "";
      const fallbackLive = finalSpeechRef.current.trim();
      const chosenText = serverText || fallbackLive;

      if (!chosenText) {
        setErrorMsg(
          "Owi belum mendengar suara dengan jelas pada rekaman ini. Coba dekatkan mikrofon dan bicara sedikit lebih lantang ya!"
        );
        setStatusMsg("Rekaman selesai, tetapi tidak terdengar suara ucapan.");
        onTranscriptReady("", objectUrl, recordedSecs);
        return;
      }

      onTranscriptReady(chosenText, objectUrl, recordedSecs);
      setStatusMsg("Hore! Suaramu berhasil direkam dan ditranskripsi. Dengarkan ulang lalu periksa!");
    } catch {
      const fallbackLive = finalSpeechRef.current.trim();
      if (fallbackLive) {
        onTranscriptReady(fallbackLive, objectUrl, recordedSecs);
        setErrorMsg(
          "Koneksi ke server transkripsi terputus. Memakai catatan suara langsung sebagai cadangan."
        );
      } else {
        setErrorMsg("Tidak dapat terhubung ke layanan transkripsi. Coba klik 'Transkripsi Ulang'.");
      }
    } finally {
      setIsTranscribing(false);
    }
  };

  const startRecording = async () => {
    if (isRecordingRef.current || isTranscribing) return;
    setErrorMsg(null);
    setLivePreview("");
    finalSpeechRef.current = "";
    interimSpeechRef.current = "";
    chunksRef.current = [];
    onResetRecording();

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErrorMsg(
        "Mikrofon belum diizinkan. Klik ikon gembok di bilah alamat browser lalu pilih Izinkan Mikrofon."
      );
      setStatusMsg("Mikrofon tidak dapat diakses.");
      return;
    }

    soundEngine.playStartRec();
    streamRef.current = stream;

    // Live sound wave analyzer
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const actx = new AudioCtx();
      audioCtxRef.current = actx;
      const source = actx.createMediaStreamSource(stream);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);

      const updateBars = () => {
        if (!isRecordingRef.current) return;
        analyser.getByteFrequencyData(dataArr);
        const bars: number[] = [];
        for (let i = 0; i < 18; i++) {
          const val = dataArr[i % dataArr.length] ?? 0;
          const pct = Math.max(14, Math.min(100, Math.round((val / 255) * 100) + 12));
          bars.push(pct);
        }
        setLevels(bars);
        rafRef.current = requestAnimationFrame(updateBars);
      };
      isRecordingRef.current = true;
      rafRef.current = requestAnimationFrame(updateBars);
    } catch {
      isRecordingRef.current = true;
    }

    // Optional live browser SpeechRecognition preview
    const SR =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
    if (SR) {
      try {
        const rec = new SR();
        rec.lang = "id-ID";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (e: SpeechRecognitionEventLike) => {
          let interim = "";
          let fin = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal) fin += t + " ";
            else interim += t;
          }
          if (fin) finalSpeechRef.current += fin;
          interimSpeechRef.current = interim;
          setLivePreview((finalSpeechRef.current + " " + interimSpeechRef.current).trim());
        };
        rec.onerror = () => {
          // Server Gemini transcription handles final transcription reliably
        };
        rec.onend = () => {
          if (isRecordingRef.current) {
            try {
              rec.start();
            } catch {
              // ignore
            }
          }
        };
        rec.start();
        recognitionRef.current = rec;
      } catch {
        recognitionRef.current = null;
      }
    }

    const preferredMime = pickSupportedMimeType();
    const mr = preferredMime
      ? new MediaRecorder(stream, { mimeType: preferredMime })
      : new MediaRecorder(stream);

    mediaRecorderRef.current = mr;
    mr.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mr.onstop = () => {
      const mime = mr.mimeType || preferredMime || "audio/webm";
      const blob = new Blob(chunksRef.current, { type: mime });
      lastBlobRef.current = blob;
      const objUrl = URL.createObjectURL(blob);
      lastAudioUrlRef.current = objUrl;
      transcribeRecordedBlob(blob, objUrl, durationValRef.current);
    };

    mr.start(250);
    setIsRecording(true);
    setTimer(0);
    durationValRef.current = 0;
    setStatusMsg("Sedang merekam... Owi sedang mendengarkan suaramu!");

    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      durationValRef.current += 1;
      setTimer(durationValRef.current);
    }, 1000);
  };

  const stopRecording = () => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);
    soundEngine.playStopRec();

    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    cleanupAudioVisuals();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const handleRetryTranscribe = () => {
    if (lastBlobRef.current && lastAudioUrlRef.current && !isTranscribing) {
      soundEngine.playPop();
      transcribeRecordedBlob(
        lastBlobRef.current,
        lastAudioUrlRef.current,
        durationValRef.current
      );
    }
  };

  const handleResetAll = () => {
    soundEngine.playPop();
    setLivePreview("");
    setErrorMsg(null);
    setTimer(0);
    durationValRef.current = 0;
    lastBlobRef.current = null;
    lastAudioUrlRef.current = null;
    setStatusMsg("Tekan tombol merah, lalu berbicaralah dengan suara yang jelas!");
    onResetRecording();
  };

  const formatTimer = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, "0");
    const s = String(secs % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const displayedTranscript = isRecording
    ? livePreview
    : transcript || livePreview;

  const canAssess = !isRecording && !isTranscribing && transcript.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Toggleable Cue Cards so SD kids have friendly visual support while speaking */}
      {cueCards.length > 0 && (
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              <span>Kartu Bantu Saat Berbicara · Topik: {topicDisplay}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                setShowCueCards((v) => !v);
              }}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showCueCards ? "Sembunyikan Kartu" : "Tampilkan Kartu Bantu"}
            </button>
          </div>

          {showCueCards && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cueCards.map((c, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 text-sm ${c.toneClass}`}
                >
                  <div className="font-bold text-slate-900">{c.title}</div>
                  <div className="mt-0.5 text-slate-700 leading-snug">{c.prompt}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Stage Microphone Control Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-700">
            <span
              className={`inline-block h-3 w-3 rounded-full ${
                isRecording
                  ? "bg-rose-500 animate-pulse"
                  : isTranscribing
                  ? "bg-amber-500 animate-pulse"
                  : transcript
                  ? "bg-emerald-500"
                  : "bg-slate-300"
              }`}
            />
            <span>{statusMsg}</span>
          </div>
          <div className="font-mono text-xl font-bold text-indigo-700 tabular-nums">
            {formatTimer(timer)}
          </div>
        </div>

        {/* Live Voice Waveform Bars */}
        <div
          className="my-5 flex h-20 items-center justify-center gap-1.5 rounded-2xl bg-slate-50 px-4 border border-slate-100"
          aria-hidden="true"
        >
          {levels.map((h, i) => (
            <div
              key={i}
              className={`w-2 rounded-full transition-all duration-100 ${
                isRecording
                  ? i % 3 === 0
                    ? "bg-rose-500"
                    : i % 3 === 1
                    ? "bg-amber-400"
                    : "bg-indigo-500"
                  : isTranscribing
                  ? "bg-amber-300 animate-pulse"
                  : "bg-slate-200"
              }`}
              style={{ height: `${isRecording ? h : isTranscribing ? 36 + ((i % 4) * 12) : 14}%` }}
            />
          ))}
        </div>

        {/* Primary Recording Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={isTranscribing}
              className="inline-flex items-center gap-2.5 rounded-xl bg-rose-600 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-rose-700 active:translate-y-0.5 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="h-5 w-5" />
              <span>{transcript ? "Rekam Ulang Sekarang" : "Mulai Berbicara"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2.5 rounded-xl bg-slate-900 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-slate-800 active:translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Berhenti Berbicara</span>
            </button>
          )}

          {audioUrl && !isRecording && (
            <button
              type="button"
              onClick={handleResetAll}
              disabled={isTranscribing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Hapus & Ulangi</span>
            </button>
          )}

          {lastBlobRef.current && !isRecording && !isTranscribing && (
            <button
              type="button"
              onClick={handleRetryTranscribe}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Transkripsi Ulang Audio</span>
            </button>
          )}
        </div>

        {/* Error Alert if Mic or Transcription has issue */}
        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Audio Playback */}
        {audioUrl && !isRecording && (
          <div className="mt-4 rounded-xl bg-amber-50/70 border border-amber-200 p-3.5">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-amber-900">
              <Volume2 className="h-4 w-4 text-amber-600" />
              <span>Dengarkan Rekaman Suaramu</span>
            </div>
            <audio src={audioUrl} controls className="w-full h-10" />
          </div>
        )}

        {/* Read-only Transcript Output */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-bold text-slate-600">
              Hasil Transkrip Suaramu (otomatis dari rekaman audio · hanya dibaca)
            </label>
            {transcript && !isRecording && !isTranscribing && (
              <span className="text-xs font-semibold text-emerald-700">
                {transcript.trim().split(/\s+/).filter(Boolean).length} kata tercatat
              </span>
            )}
          </div>
          <div
            className={`min-h-[110px] max-h-56 overflow-y-auto rounded-xl border p-4 text-base leading-relaxed ${
              isTranscribing
                ? "border-amber-300 bg-amber-50/50 text-amber-900"
                : displayedTranscript
                ? "border-slate-200 bg-slate-50 text-slate-900"
                : "border-dashed border-slate-300 bg-slate-50/60 text-slate-400"
            }`}
          >
            {isTranscribing
              ? "Sedang mengubah rekaman suara menjadi teks... tunggu sebentar ya!"
              : displayedTranscript || "Kata-katamu akan muncul di sini setelah kamu berbicara..."}
          </div>
        </div>

        {/* Assess CTA */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            {canAssess
              ? "Sudah siap? Klik tombol di kanan agar Owi memeriksa 5 kriteriamu!"
              : "Rekam suaramu terlebih dahulu sampai hasil transkrip muncul."}
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onAssessClick();
            }}
            disabled={!canAssess}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-bold text-white shadow-sm hover:bg-indigo-700 active:translate-y-0.5 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-5 w-5" />
            <span>{assessButtonLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
