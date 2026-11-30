import React, { useEffect, useState } from "react";
import { Music, Volume2, Star, CheckCircle2 } from "lucide-react";
import { APPRECIATION_TIERS } from "../data/curriculum";
import type { AssessmentResult } from "../types";
import { soundEngine } from "../utils/soundEngine";

interface AppreciationBannerProps {
  result: AssessmentResult;
  studentName: string;
}

const CONFETTI_COLORS = [
  "bg-amber-400",
  "bg-emerald-400",
  "bg-sky-400",
  "bg-rose-400",
  "bg-violet-400",
];

export const AppreciationBanner: React.FC<AppreciationBannerProps> = ({
  result,
  studentName,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const tier = APPRECIATION_TIERS[result.metCount] ?? APPRECIATION_TIERS[0];
  const metLamps = result.lamps.filter((l) => l.status === "ok");

  useEffect(() => {
    setImgFailed(false);
    const timer = window.setTimeout(() => {
      soundEngine.playAppreciationMelody(result.metCount);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [result]);

  const handlePlayAudioPraise = () => {
    soundEngine.playAppreciationMelody(result.metCount);
    const praiseText =
      result.metCount > 0
        ? `Hore ${studentName}! ${tier.title}! Kamu berhasil memenuhi ${result.metCount} dari 5 indikator! ${tier.cheerfulMessage}`
        : `Semangat ${studentName}! ${tier.cheerfulMessage}`;
    window.setTimeout(() => {
      soundEngine.speakIndonesian(praiseText);
    }, 750);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border-2 p-6 ${tier.bannerBg} shadow-sm`}
    >
      {/* Lightweight celebratory confetti for >= 1 met indicator */}
      {tier.hasConfetti && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className={`confetti-piece absolute top-0 h-2.5 w-2.5 rounded-sm ${
                CONFETTI_COLORS[i % CONFETTI_COLORS.length]
              }`}
              style={{
                left: `${6 + ((i * 7) % 88)}%`,
                animationDelay: `${(i % 5) * 0.35}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
        {/* Cheerful Illustration */}
        <div className="w-40 h-40 sm:w-44 sm:h-44 shrink-0 rounded-2xl bg-white/90 border border-white shadow-md overflow-hidden flex items-center justify-center">
          {tier.imagePath && !imgFailed ? (
            <img
              src={tier.imagePath}
              alt={tier.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover animate-float-slow"
            />
          ) : (
            /* Warm custom SVG illustration of Owi for Tier 0 or fallback */
            <svg
              viewBox="0 0 160 160"
              className="h-full w-full p-2 animate-float-slow"
              role="img"
              aria-label={tier.imageAlt}
            >
              <rect width="160" height="160" rx="24" fill="#FEF3C7" />
              <circle cx="80" cy="84" r="46" fill="#7C5AC2" />
              <ellipse cx="80" cy="96" rx="30" ry="30" fill="#EDE9FE" />
              <circle cx="64" cy="70" r="11" fill="#FFFFFF" />
              <circle cx="96" cy="70" r="11" fill="#FFFFFF" />
              <circle cx="65" cy="70" r="5" fill="#1E1B4B" />
              <circle cx="95" cy="70" r="5" fill="#1E1B4B" />
              <polygon points="75,78 85,78 80,87" fill="#F59E0B" />
              <path d="M35 84 Q24 98 40 108" stroke="#6D48B6" strokeWidth="10" strokeLinecap="round" fill="none" />
              <path d="M125 84 Q136 98 120 108" stroke="#6D48B6" strokeWidth="10" strokeLinecap="round" fill="none" />
              <circle cx="126" cy="50" r="14" fill="#FDE68A" />
              <path d="M126 38 L126 62 M114 50 L138 50" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
            </svg>
          )}
        </div>

        {/* Cheerful Appreciation Text & Audio Controls */}
        <div className="flex-1 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mb-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                className={`h-6 w-6 transition-transform ${
                  idx < tier.starsCount
                    ? "fill-amber-400 text-amber-500 scale-105"
                    : "fill-white/60 text-slate-300"
                }`}
              />
            ))}
            <span className="ml-2 text-sm font-bold text-slate-600 tabular-nums">
              {result.metCount} / 5 Indikator Penuh · Skor {result.total.toFixed(1).replace(".0", "")} / 5
            </span>
          </div>

          <h3 className={`text-2xl sm:text-3xl font-bold ${tier.accentColor}`}>
            {tier.title}
          </h3>
          <p className="mt-0.5 text-sm font-bold text-slate-700">
            {tier.subtitle}
          </p>
          <p className="mt-2.5 text-base leading-relaxed text-slate-800">
            {tier.cheerfulMessage}
          </p>

          {/* Celebrate exact indicators fulfilled */}
          {metLamps.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2">
              {metLamps.map((lamp) => (
                <span
                  key={lamp.key}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/90 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{lamp.label}</span>
                </span>
              ))}
            </div>
          )}

          {/* Cheerful Audio Replay Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <button
              type="button"
              onClick={() => soundEngine.playAppreciationMelody(result.metCount)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-800 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Music className="h-4 w-4 text-indigo-600" />
              <span>Putar Musik Apresiasi</span>
            </button>
            <button
              type="button"
              onClick={handlePlayAudioPraise}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-4 w-4" />
              <span>Dengar Pujian Owi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
