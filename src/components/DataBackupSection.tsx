import { ChangeEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FastForward,
  FileJson,
  HardDrive,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import { UserProgress } from '../types';
import { playTapSound } from '../utils/audio';
import {
  STORAGE_KEY,
  exportProgressJson,
  getDateKey,
  getLevelInfo,
  parseImportPayload,
} from '../utils/storage';

interface DataBackupSectionProps {
  progress: UserProgress;
  onImportProgress: (imported: UserProgress) => void;
  onApplyKatakanaPreset: (includeDakutenYoon: boolean) => void;
  onOpenResetConfirm: () => void;
}

const DEVTOOLS_COPY_SNIPPET = `copy(localStorage.getItem('${STORAGE_KEY}'))`;

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function summarizeProgress(p: UserProgress) {
  const rowKeys = Object.keys(p.masteredRows || {}).filter((k) => p.masteredRows[k]);
  const hiraRows = rowKeys.filter((k) => k.startsWith('hiragana:')).length;
  const kataRows = rowKeys.filter((k) => k.startsWith('katakana:')).length;
  return {
    level: getLevelInfo(p.xp).level,
    xp: p.xp,
    dayStreak: p.dayStreak || 0,
    hiraRows,
    kataRows,
    vocabCount: (p.masteredVocab || []).length,
    grammarCount: (p.masteredGrammar || []).length,
    recordsCount: Object.keys(p.testRecords || {}).length,
    sessionsCount: (p.sessionHistory || []).length,
  };
}

export function DataBackupSection({
  progress,
  onImportProgress,
  onApplyKatakanaPreset,
  onOpenResetConfirm,
}: DataBackupSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [pendingImport, setPendingImport] = useState<{
    progress: UserProgress;
    format: 'backup' | 'raw';
    sourceLabel: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedBackup, setCopiedBackup] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [showLegacyGuide, setShowLegacyGuide] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<'basic' | 'all' | null>(null);

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    setErrorMsg(null);
  };

  const handleDownloadBackup = () => {
    playTapSound(progress.soundEnabled);
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kanakita-backup-${getDateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    flashStatus('File backup berhasil diunduh.');
  };

  const handleCopyBackup = async () => {
    playTapSound(progress.soundEnabled);
    const json = exportProgressJson(progress);
    const ok = await copyTextSafe(json);
    if (ok) {
      setCopiedBackup(true);
      flashStatus('Kode backup disalin ke clipboard.');
      window.setTimeout(() => setCopiedBackup(false), 2200);
    } else {
      setErrorMsg('Gagal menyalin otomatis. Gunakan tombol Unduh file backup.');
    }
  };

  const handleCopyCommand = async () => {
    playTapSound(progress.soundEnabled);
    const ok = await copyTextSafe(DEVTOOLS_COPY_SNIPPET);
    if (ok) {
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    }
  };

  const validateRawText = (raw: string, sourceLabel: string) => {
    const res = parseImportPayload(raw);
    if (res.ok) {
      setPendingImport({ progress: res.progress, format: res.format, sourceLabel });
      setPendingPreset(null);
      setErrorMsg(null);
      setStatusMsg(null);
    } else {
      setPendingImport(null);
      setErrorMsg(res.error);
      setStatusMsg(null);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      validateRawText(content, `File: ${file.name}`);
    };
    reader.onerror = () => {
      setErrorMsg('File tidak bisa dibaca. Coba pilih ulang atau tempel isinya.');
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    playTapSound(progress.soundEnabled);
    onImportProgress(pendingImport.progress);
    setPendingImport(null);
    setPasteText('');
    flashStatus('Data progres berhasil dipulihkan ke perangkat ini.');
  };

  const handleConfirmPreset = () => {
    if (!pendingPreset) return;
    playTapSound(progress.soundEnabled);
    onApplyKatakanaPreset(pendingPreset === 'all');
    setPendingPreset(null);
    flashStatus(
      pendingPreset === 'all'
        ? 'Semua Hiragana ditandai selesai. Belajar sekarang dimulai di Katakana.'
        : 'Hiragana Dasar ditandai selesai. Belajar sekarang dimulai di Katakana.'
    );
  };

  const previewStats = pendingImport ? summarizeProgress(pendingImport.progress) : null;

  return (
    <section className="mt-5 rounded-[24px] border border-[#EAE5DA] bg-white p-4 sm:mt-6 sm:rounded-[28px] sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#1D231F] sm:text-lg">
            <HardDrive className="h-4 w-4 text-[#0B733E]" />
            Backup &amp; Pindah Data
          </h2>
          <p className="mt-0.5 text-xs text-[#7A827C]">
            Ekspor atau impor progres saat pindah perangkat atau platform (Netlify, GitHub Pages, dll.).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playTapSound(progress.soundEnabled);
            onOpenResetConfirm();
          }}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#C9372C] transition-colors hover:bg-[#FDECE9]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Reset progres
        </button>
      </div>

      {/* Inline status / error alerts */}
      {statusMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#BFE3CE] bg-[#E8F5ED] px-3.5 py-2.5 text-xs font-semibold text-[#0B6335]">
          <Check className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F5D6D2] bg-[#FFF4F2] px-3.5 py-2.5 text-xs font-semibold text-[#A5281F]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Export + Import grid */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Export panel */}
        <div className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F5ED] text-[#0B733E]">
              <Download className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#1D231F]">Ekspor Data</h3>
              <p className="text-[11px] text-[#7A827C]">Simpan cadangan progres saat ini</p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="btn-primary-tactile inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B733E] px-3.5 py-2.5 text-xs font-bold text-white"
            >
              <FileJson className="h-3.5 w-3.5" />
              Unduh .json
            </button>
            <button
              type="button"
              onClick={handleCopyBackup}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DCD5C7] bg-white px-3.5 py-2.5 text-xs font-bold text-[#1D231F] transition-colors hover:border-[#0B733E] hover:text-[#0B733E]"
            >
              {copiedBackup ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0B733E]" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Salin kode
                </>
              )}
            </button>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-[#7A827C]">
            Berisi XP, streak, penguasaan huruf, kotoba &amp; bunpō N5, riwayat sesi, dan seluruh rekor tes.
          </p>
        </div>

        {/* Import panel */}
        <div className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F3] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3DC] text-[#A66200]">
                <Upload className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#1D231F]">Impor Data</h3>
                <p className="text-[11px] text-[#7A827C]">Dari file backup atau data lama</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                playTapSound(progress.soundEnabled);
                fileInputRef.current?.click();
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DCD5C7] bg-white px-3 py-1.5 text-xs font-bold text-[#1D231F] transition-colors hover:border-[#0B733E] hover:text-[#0B733E]"
            >
              <Upload className="h-3.5 w-3.5" />
              Pilih file
            </button>
          </div>

          <textarea
            value={pasteText}
            onChange={(e) => {
              setPasteText(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            rows={3}
            placeholder='Tempel isi file .json atau data mentah localStorage ("kanakita_progress_v1") di sini...'
            className="mt-3 w-full resize-y rounded-xl border border-[#DFD8CA] bg-white px-3 py-2 font-mono text-[11px] text-[#1D231F] placeholder:font-sans placeholder:text-[#9AA19B] focus:border-[#0B733E] focus:outline-none focus:ring-2 focus:ring-[#0B733E]/15"
          />

          <button
            type="button"
            disabled={!pasteText.trim()}
            onClick={() => {
              playTapSound(progress.soundEnabled);
              validateRawText(pasteText, 'Teks yang ditempel');
            }}
            className="mt-2 w-full rounded-xl bg-[#1D231F] px-3.5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Periksa &amp; pratinjau data
          </button>
        </div>
      </div>

      {/* Import preview confirmation */}
      {pendingImport && previewStats && (
        <div className="mt-4 rounded-2xl border-2 border-[#0B733E]/30 bg-[#F2FAF5] p-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-extrabold text-[#1D231F]">
              Konfirmasi Impor Data
            </p>
            <span className="text-[11px] font-semibold text-[#0B6335]">
              {pendingImport.sourceLabel} ·{' '}
              {pendingImport.format === 'raw' ? 'Data deploy lama' : 'File backup KanaKita'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-4">
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-[10px] text-[#7A827C]">XP / Level</p>
              <p className="font-extrabold text-[#1D231F]">
                {previewStats.xp.toLocaleString('id-ID')} XP (Lv.{previewStats.level})
              </p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-[10px] text-[#7A827C]">Hiragana &amp; Katakana</p>
              <p className="font-extrabold text-[#1D231F]">
                {previewStats.hiraRows} &amp; {previewStats.kataRows} baris
              </p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-[10px] text-[#7A827C]">Materi N5</p>
              <p className="font-extrabold text-[#1D231F]">
                {previewStats.vocabCount} kata · {previewStats.grammarCount} pola
              </p>
            </div>
            <div className="rounded-xl bg-white px-3 py-2">
              <p className="text-[10px] text-[#7A827C]">Rekor / Sesi</p>
              <p className="font-extrabold text-[#1D231F]">
                {previewStats.recordsCount} rekor · {previewStats.sessionsCount} sesi
              </p>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-[#5D665F]">
            Menerapkan data ini akan mengganti progres lokal saat ini di browser ini.
          </p>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="flex-1 rounded-xl border border-[#D4CEC2] bg-white py-2 text-xs font-bold text-[#5D665F] hover:bg-[#FAF8F3]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              className="btn-primary-tactile flex-1 rounded-xl bg-[#0B733E] py-2 text-xs font-bold text-white"
            >
              Terapkan data ini
            </button>
          </div>
        </div>
      )}

      {/* Quick shortcut for users stuck on old deploy (e.g. mobile without DevTools) */}
      <div className="mt-4 rounded-2xl border border-[#EAE5DA] bg-[#FAF8F3] p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#3730A3]">
              <FastForward className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#1D231F]">
                Sudah sampai Katakana?
              </h3>
              <p className="text-[11px] text-[#5D665F]">
                Kalau data lama tidak bisa diekspor (misalnya di HP atau deploy lama habis kuota), tandai Hiragana selesai agar langsung lanjut di Katakana.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              playTapSound(progress.soundEnabled);
              setPendingImport(null);
              setPendingPreset('basic');
            }}
            className="flex-1 rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-xs font-bold text-[#1D231F] transition-colors hover:border-[#0B733E] hover:text-[#0B733E]"
          >
            Tandai Hiragana Dasar selesai
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSound(progress.soundEnabled);
              setPendingImport(null);
              setPendingPreset('all');
            }}
            className="flex-1 rounded-xl border border-[#DCD5C7] bg-white px-3 py-2 text-xs font-bold text-[#1D231F] transition-colors hover:border-[#0B733E] hover:text-[#0B733E]"
          >
            Tandai semua Hiragana selesai
          </button>
        </div>

        {pendingPreset && (
          <div className="mt-3 rounded-xl border border-[#C7D2FE] bg-white p-3">
            <p className="text-xs font-bold text-[#1D231F]">
              {pendingPreset === 'all'
                ? 'Tandai semua baris Hiragana (Dasar, Dakuten, Yōon) selesai dan pindah ke Katakana?'
                : 'Tandai 10 baris Hiragana Dasar selesai dan pindah ke Katakana?'}
            </p>
            <p className="mt-1 text-[11px] text-[#7A827C]">
              Progres Katakana, N5, dan riwayat tes yang sudah ada tetap aman dan tidak dihapus.
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setPendingPreset(null)}
                className="flex-1 rounded-lg border border-[#E2DDD2] bg-white py-1.5 text-xs font-bold text-[#5D665F] hover:bg-[#FAF8F3]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPreset}
                className="btn-primary-tactile flex-1 rounded-lg bg-[#0B733E] py-1.5 text-xs font-bold text-white"
              >
                Ya, lanjut ke Katakana
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible guide to extract raw localStorage from an older deploy without Export button */}
      <div className="mt-3 rounded-2xl border border-[#EAE5DA] bg-white">
        <button
          type="button"
          onClick={() => {
            playTapSound(progress.soundEnabled);
            setShowLegacyGuide((v) => !v);
          }}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-bold text-[#5D665F] hover:text-[#1D231F]"
        >
          <span className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-[#0B733E]" />
            Cara ambil data dari deploy lama (tanpa tombol Ekspor)
          </span>
          {showLegacyGuide ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>

        {showLegacyGuide && (
          <div className="border-t border-[#EFECE3] px-4 pb-4 pt-3 text-xs leading-relaxed text-[#5D665F]">
            <ol className="list-decimal space-y-1.5 pl-4">
              <li>Buka link KanaKita lama (misalnya Netlify) di browser laptop/PC.</li>
              <li>
                Tekan <kbd className="rounded bg-[#F3F0E8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1D231F]">F12</kbd> lalu buka tab <strong className="text-[#1D231F]">Console</strong>.
              </li>
              <li>Jalankan perintah di bawah untuk menyalin seluruh progres lama ke clipboard:</li>
            </ol>

            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-3 py-2">
              <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-[#1D231F]">
                {DEVTOOLS_COPY_SNIPPET}
              </code>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B733E] shadow-xs ring-1 ring-[#E2DDD2] hover:bg-[#E8F5ED]"
              >
                {copiedCmd ? (
                  <>
                    <Check className="h-3 w-3" />
                    Disalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Salin
                  </>
                )}
              </button>
            </div>

            <p className="mt-2.5 text-[11px] text-[#7A827C]">
              Setelah tersalin, tempel hasilnya ke kotak <strong className="text-[#1D231F]">Impor Data</strong> di atas lalu tekan <strong className="text-[#1D231F]">Periksa &amp; pratinjau data</strong>. Semua XP, penguasaan huruf, dan rekor lama akan langsung ikut pindah.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
