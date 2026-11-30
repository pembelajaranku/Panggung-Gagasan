import React, { useState } from "react";
import { Lightbulb, Volume2, ArrowRight, CheckSquare, Square, Sparkles } from "lucide-react";
import type { LampKey, LampResult } from "../types";
import { soundEngine } from "../utils/soundEngine";

interface ScaffoldingCoachProps {
  lamps: LampResult[];
  topicDisplay: string;
  pinnedKeys: LampKey[];
  onTogglePin: (key: LampKey) => void;
  onStartRepair: () => void;
}

export const ScaffoldingCoach: React.FC<ScaffoldingCoachProps> = ({
  lamps,
  topicDisplay,
  pinnedKeys,
  onTogglePin,
  onStartRepair,
}) => {
  const unmet = lamps.filter((l) => l.status !== "ok");
  const [activeIdx, setActiveIdx] = useState(0);

  if (unmet.length === 0) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
        <div className="inline-flex items-center gap-2 text-lg font-bold text-emerald-900">
          <Sparkles className="h-5 w-5 text-emerald-600" />
          <span>Semua 5 Kriteria Sudah Terpenuhi dengan Sangat Baik!</span>
        </div>
        <p className="mt-1 text-sm text-emerald-800">
          Kamu bisa langsung lanjut ke halaman Refleksi atau mencoba topik baru lainnya.
        </p>
      </div>
    );
  }

  const safeIdx = Math.min(activeIdx, unmet.length - 1);
  const current = unmet[safeIdx];
  const isPinned = pinnedKeys.includes(current.key);

  return (
    <div className="rounded-3xl border-2 border-amber-200 bg-amber-50/70 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-amber-950 font-display">
            <Lightbulb className="h-5 w-5 text-amber-600" />
            <span>Bengkel Kalimat Owi — Panduan Langkah demi Langkah</span>
          </div>
          <p className="mt-0.5 text-sm text-amber-900">
            Ada {unmet.length} bagian yang bisa kita perbaiki bersama untuk topik{" "}
            <strong>{topicDisplay}</strong>. Pilih satu per satu ya!
          </p>
        </div>
      </div>

      {/* Step Selector Tabs for Unmet Criteria */}
      <div className="flex flex-wrap gap-2">
        {unmet.map((item, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                soundEngine.playPop();
                setActiveIdx(idx);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-white text-slate-700 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              <span>
                {item.status === "half" ? "◎ Hampir:" : "✕ Perbaiki:"} {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Detailed Scaffolding Card */}
      <div className="rounded-2xl border border-amber-200 bg-white p-5 space-y-4">
        {/* Diagnosis */}
        <div className="rounded-xl bg-rose-50/80 border border-rose-200 p-3.5">
          <div className="text-xs font-bold text-rose-800">Apa yang perlu diperbaiki?</div>
          <p className="mt-1 text-sm font-semibold text-slate-900">{current.detail}</p>
        </div>

        {/* Non-standard word replacements if any */}
        {current.kataPerbaikan.length > 0 && (
          <div className="rounded-xl bg-orange-50 border border-orange-200 p-4">
            <div className="text-xs font-bold text-orange-900 mb-2">
              Daftar Kata yang Perlu Diganti:
            </div>
            <div className="flex flex-wrap gap-2">
              {current.kataPerbaikan.map((pair, i) => (
                <div
                  key={i}
                  className="inline-flex items-center gap-2 rounded-lg bg-white border border-orange-200 px-3 py-1.5 text-sm"
                >
                  <span className="font-bold text-rose-600 line-through">{pair.wrong}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-bold text-emerald-700">{pair.correct}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3 Concrete Steps */}
        <div>
          <div className="text-xs font-bold text-slate-500 mb-2">
            Ikuti 3 Langkah Mudah Ini:
          </div>
          <ul className="space-y-2">
            {current.scaffoldingSteps.map((step, i) => (
              <li
                key={i}
                className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-800"
              >
                {step}
              </li>
            ))}
          </ul>
        </div>

        {/* Concrete Topic Example with Audio Read-Aloud */}
        <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-bold text-indigo-900">
              Contoh Kalimat Bagus untuk Topik “{topicDisplay}”:
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                soundEngine.speakIndonesian(current.contohKalimat);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Dengarkan Contoh</span>
            </button>
          </div>
          <p className="text-sm sm:text-base font-semibold text-indigo-950 leading-relaxed">
            “{current.contohKalimat}”
          </p>
        </div>

        {/* Pin to Repair Screen Cue Card + Go to Repair */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onTogglePin(current.key);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isPinned
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isPinned ? (
              <CheckSquare className="h-4 w-4 text-emerald-600" />
            ) : (
              <Square className="h-4 w-4 text-slate-400" />
            )}
            <span>
              {isPinned
                ? "Tersimpan di Kartu Latihan"
                : "Simpan Contoh ke Kartu Latihan"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onStartRepair();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Latihan & Rekam Perbaikan Sekarang</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
