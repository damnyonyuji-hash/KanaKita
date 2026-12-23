import { ArrowRight, CheckCircle2, Lock, Play } from 'lucide-react';
import {
  UPCOMING_STAGES,
  getKanaByRow,
  getLessonsByScriptAndGroup,
} from '../data/kana';
import { ALL_VOCAB_N5, VOCAB_CATEGORIES } from '../data/vocabN5';
import { ALL_GRAMMAR_N5, GRAMMAR_CATEGORIES } from '../data/grammarN5';
import { KanaGroup, KanaScript, LessonDef, UserProgress } from '../types';
import { getRowAccuracy } from '../utils/storage';

interface LearningPathViewProps {
  progress: UserProgress;
  onStartLesson: (lesson: LessonDef) => void;
  onOpenTestOut: () => void;
  onOpenVocab: () => void;
  onOpenGrammar: () => void;
}

interface StageSectionDef {
  number: number;
  title: string;
  subtitle: string;
  script: KanaScript;
  group: KanaGroup;
}

const ACTIVE_STAGES: StageSectionDef[] = [
  {
    number: 1,
    title: 'Hiragana Dasar',
    subtitle: '46 huruf utama untuk membaca kata asli bahasa Jepang',
    script: 'hiragana',
    group: 'basic',
  },
  {
    number: 2,
    title: 'Hiragana Lanjutan',
    subtitle: 'Bunyi dakuten (゛), handakuten (゜), dan gabungan yōon',
    script: 'hiragana',
    group: 'dakuten',
  },
  {
    number: 3,
    title: 'Katakana Dasar',
    subtitle: '46 huruf bersudut tajam untuk kata serapan asing',
    script: 'katakana',
    group: 'basic',
  },
  {
    number: 4,
    title: 'Katakana Lanjutan',
    subtitle: 'Dakuten & gabungan katakana untuk istilah modern',
    script: 'katakana',
    group: 'dakuten',
  },
];

export function LearningPathView({
  progress,
  onStartLesson,
  onOpenTestOut,
  onOpenVocab,
  onOpenGrammar,
}: LearningPathViewProps) {
  const vocabMastered = (progress.masteredVocab || []).length;
  const vocabTotal = ALL_VOCAB_N5.length;
  const vocabPercent = Math.round((vocabMastered / Math.max(vocabTotal, 1)) * 100);

  const grammarMastered = (progress.masteredGrammar || []).length;
  const grammarTotal = ALL_GRAMMAR_N5.length;
  const grammarPercent = Math.round(
    (grammarMastered / Math.max(grammarTotal, 1)) * 100
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-3.5 pb-24 pt-5 sm:px-6 sm:pt-9 lg:px-8 lg:pb-24">
      <div className="flex flex-col gap-2 border-b border-[#EAE5DA] pb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:pb-5">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#1D231F] sm:text-3xl">
            Jalur Belajar Bertahap
          </h1>
          <p className="mt-1 text-xs text-[#5D665F] sm:text-sm">
            Mulai dari Hiragana dan Katakana berurutan, atau lompat ke baris mana saja sesuai kebutuhan.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTestOut}
          className="self-start text-xs font-semibold text-[#0B733E] underline decoration-[#0B733E]/50 underline-offset-4 hover:decoration-[#0B733E] sm:self-auto sm:text-sm"
        >
          Sudah paham? Ikut tes langsung
        </button>
      </div>

      <div className="mt-8 space-y-10">
        {ACTIVE_STAGES.map((stage) => {
          const lessons =
            stage.group === 'dakuten'
              ? [
                  ...getLessonsByScriptAndGroup(stage.script, 'dakuten'),
                  ...getLessonsByScriptAndGroup(stage.script, 'yoon'),
                ]
              : getLessonsByScriptAndGroup(stage.script, stage.group);

          const masteredCount = lessons.filter(
            (l) => progress.masteredRows[`${l.script}:${l.rowId}`]
          ).length;

          const percent = Math.round((masteredCount / Math.max(lessons.length, 1)) * 100);

          return (
            <section key={`${stage.script}-${stage.group}`}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#1D231F]">
                    Tahap {stage.number}. {stage.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5D665F]">{stage.subtitle}</p>
                </div>
                <span className="text-xs font-bold tabular-nums text-[#0B733E]">
                  {masteredCount}/{lessons.length} dikuasai · {percent}%
                </span>
              </div>

              {/* Clean progress bar */}
              <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[#ECE7DC]">
                <div
                  className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {lessons.map((lesson) => {
                  const chars = getKanaByRow(lesson.script, lesson.rowId);
                  const isMastered =
                    !!progress.masteredRows[`${lesson.script}:${lesson.rowId}`];
                  const isActive = progress.activeLessonId === lesson.id;
                  const acc = getRowAccuracy(
                    progress,
                    lesson.script,
                    chars.map((c) => c.char)
                  );

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => onStartLesson(lesson)}
                      className={`btn-tactile flex items-center justify-between gap-4 rounded-2xl border bg-white px-4 py-3.5 text-left transition-colors ${
                        isActive
                          ? 'border-[#0B733E] bg-[#F5FBF7]'
                          : isMastered
                          ? 'border-[#C6E6D4]'
                          : 'border-[#EAE5DA] hover:border-[#C7BFAF]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-[#1D231F]">
                            {lesson.order}. {lesson.title}
                          </span>
                          {isMastered && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B733E]" />
                          )}
                        </div>
                        <p className="font-jp mt-1 truncate text-base tracking-widest text-[#5D665F]">
                          {chars.map((c) => c.char).join(' ')}
                        </p>
                        {acc !== null && (
                          <p className="mt-1 text-[11px] font-medium tabular-nums text-[#7A827C]">
                            Akurasi {acc}%
                          </p>
                        )}
                      </div>

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          isMastered
                            ? 'bg-[#E8F5ED] text-[#0B733E]'
                            : isActive
                            ? 'bg-[#0B733E] text-white'
                            : 'bg-[#F4F1EA] text-[#5D665F]'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Active Stage 5: Kosakata Wajib JLPT N5 */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#1D231F]">
                Tahap 5. Kosakata Wajib JLPT N5
              </h2>
              <p className="mt-0.5 text-xs text-[#5D665F]">
                {vocabTotal} kosakata inti dalam {VOCAB_CATEGORIES.length} tema, lengkap dengan audio, contoh kalimat, flashcard &amp; kuis
              </p>
            </div>
            <span className="text-xs font-bold tabular-nums text-[#0B733E]">
              {vocabMastered}/{vocabTotal} hafal · {vocabPercent}%
            </span>
          </div>

          <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[#ECE7DC]">
            <div
              className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
              style={{ width: `${vocabPercent}%` }}
            />
          </div>

          <button
            type="button"
            onClick={onOpenVocab}
            className="btn-tactile flex w-full items-center justify-between gap-4 rounded-2xl border border-[#C6E6D4] bg-[#F5FBF7] px-5 py-4 text-left transition-colors hover:border-[#0B733E]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#1D231F]">
                Buka Modul Kosakata Wajib N5
              </p>
              <p className="mt-1 text-xs text-[#5D665F]">
                Salam, angka, waktu, orang, benda, makanan, tempat, kata kerja, kata sifat &amp; kata tanya
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B733E] text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </section>

        {/* Active Stage 6: Bunpō & Pola Kalimat JLPT N5 */}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#1D231F]">
                Tahap 6. Bunpō &amp; Pola Kalimat N5
              </h2>
              <p className="mt-0.5 text-xs text-[#5D665F]">
                {grammarTotal} partikel &amp; pola kalimat inti dalam {GRAMMAR_CATEGORIES.length} topik lengkap dengan contoh audio &amp; kuis
              </p>
            </div>
            <span className="text-xs font-bold tabular-nums text-[#0B733E]">
              {grammarMastered}/{grammarTotal} hafal · {grammarPercent}%
            </span>
          </div>

          <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-[#ECE7DC]">
            <div
              className="h-full rounded-full bg-[#0B733E] transition-all duration-300"
              style={{ width: `${grammarPercent}%` }}
            />
          </div>

          <button
            type="button"
            onClick={onOpenGrammar}
            className="btn-tactile flex w-full items-center justify-between gap-4 rounded-2xl border border-[#C6E6D4] bg-[#F5FBF7] px-5 py-4 text-left transition-colors hover:border-[#0B733E]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#1D231F]">
                Buka Modul Bunpō &amp; Pola Kalimat N5
              </p>
              <p className="mt-1 text-xs text-[#5D665F]">
                Partikel は, が, を, に, へ, で, と, bentuk -masu, -tai, -te kudasai, -te imasu &amp; izin
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B733E] text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </section>

        {/* Upcoming Japanese curriculum stages */}
        <section className="border-t border-[#EAE5DA] pt-8">
          <h2 className="text-lg font-extrabold text-[#1D231F]">
            Tahap Berikutnya
          </h2>
          <p className="mt-0.5 text-xs text-[#5D665F]">
            Setelah Hiragana dan Katakana mantap, perjalanan belajar berlanjut ke materi inti bahasa Jepang.
          </p>

          <div className="mt-4 divide-y divide-[#EAE5DA] overflow-hidden rounded-2xl border border-[#EAE5DA] bg-[#F7F4EE]">
            {UPCOMING_STAGES.map((stage) => (
              <div
                key={stage.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#5D665F]">
                    Tahap {stage.number}. {stage.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8C928B]">
                    {stage.subtitle} · {stage.itemCount}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#8C928B]">
                  <Lock className="h-3.5 w-3.5" />
                  Segera hadir
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
