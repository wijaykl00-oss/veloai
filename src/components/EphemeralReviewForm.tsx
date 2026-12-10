import React, { useState } from 'react';
import { Star, Send } from 'lucide-react';
import { Review } from '../types';
import { Language } from '../i18n/translations';

interface EphemeralReviewFormProps {
  language: Language;
  onSubmitReview: (review: Review) => void;
}

/**
 * Modular, ephemeral-only review/comment input form.
 * Produces an in-memory Review object without writing to any DB, API, cookie, or Web Storage.
 */
export const EphemeralReviewForm: React.FC<EphemeralReviewFormProps> = ({
  language,
  onSubmitReview,
}) => {
  const [name, setName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setError(
        pick({
          id: 'Isi komentar terlebih dahulu sebelum mengirim.',
          en: 'Please write a comment before submitting.',
          zh: '提交前请先填写评价内容。',
          ms: 'Sila tulis ulasan terlebih dahulu sebelum menghantar.',
        })
      );
      return;
    }

    const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
    const newReview: Review = {
      id: `ephemeral-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userName: name.trim() || 'Kamu',
      userCity: '',
      avatar: '',
      rating: clampedRating,
      date: pick({
        id: 'Baru saja',
        en: 'Just now',
        zh: '刚刚',
        ms: 'Baru sebentar tadi',
      }),
      comment: trimmedComment,
      isVerified: false,
      isDemo: false,
    };

    onSubmitReview(newReview);
    setComment('');
    setRating(5);
    setHoverRating(0);
    setError(null);
    setJustSubmitted(true);
    setTimeout(() => setJustSubmitted(false), 2200);
  };

  const activeStars = hoverRating || rating;

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3.5 rounded-xl border-2 border-[#090D16] bg-white shadow-[2px_2px_0px_#090D16] mb-3.5 space-y-2.5 font-space"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-[#090D16]">
          {pick({
            id: 'Tulis Ulasan',
            en: 'Write a Review',
            zh: '撰写评价',
            ms: 'Tulis Ulasan',
          })}
        </span>

        {/* Interactive 1-5 Star Selector */}
        <div
          className="flex items-center gap-1"
          role="radiogroup"
          aria-label={pick({
            id: 'Rating bintang',
            en: 'Star rating',
            zh: '星级评分',
            ms: 'Penarafan bintang',
          })}
          onMouseLeave={() => setHoverRating(0)}
        >
          {[1, 2, 3, 4, 5].map((starValue) => {
            const isFilled = starValue <= activeStars;
            return (
              <button
                key={starValue}
                type="button"
                onClick={() => setRating(starValue)}
                onMouseEnter={() => setHoverRating(starValue)}
                aria-label={`${starValue} / 5`}
                aria-checked={rating === starValue}
                role="radio"
                className="p-0.5 cursor-pointer transition-transform hover:scale-110 active:scale-95"
              >
                <Star
                  className={`w-4 h-4 ${
                    isFilled ? 'text-amber-400 fill-amber-400' : 'text-neutral-300'
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-1 text-[10px] font-black text-neutral-700">
            {rating}/5
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder={pick({
            id: 'Nama (opsional, default: Kamu)',
            en: 'Name (optional, default: Kamu)',
            zh: '昵称（选填，默认 Kamu）',
            ms: 'Nama (pilihan, lalai: Kamu)',
          })}
          className="sm:col-span-4 px-2.5 py-2 text-xs font-bold text-[#090D16] placeholder-neutral-400 bg-[#FDFBF7] border-2 border-[#090D16] rounded-lg focus:outline-hidden focus:bg-white"
        />

        <textarea
          rows={2}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            if (error) setError(null);
          }}
          maxLength={400}
          placeholder={pick({
            id: 'Tulis pengalaman atau komentar kamu di sini...',
            en: 'Share your thoughts or comment here...',
            zh: '在这里分享您的使用体验或评论...',
            ms: 'Tulis pengalaman atau komen anda di sini...',
          })}
          className="sm:col-span-8 px-2.5 py-1.5 text-xs font-medium text-[#090D16] placeholder-neutral-400 bg-[#FDFBF7] border-2 border-[#090D16] rounded-lg focus:outline-hidden focus:bg-white resize-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[10px] font-bold min-h-[14px]">
          {error ? (
            <span className="text-[#DC2626]">{error}</span>
          ) : justSubmitted ? (
            <span className="text-emerald-700">
              {pick({
                id: 'Ulasan ditampilkan di halaman ini.',
                en: 'Review added to this page view.',
                zh: '评论已显示在当前页面。',
                ms: 'Ulasan dipaparkan pada halaman ini.',
              })}
            </span>
          ) : null}
        </div>

        <button
          type="submit"
          className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#b91c1c] text-white text-[11px] font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[2px_2px_0px_#090D16] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0px_#090D16] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
        >
          <Send className="w-3 h-3" />
          <span>
            {pick({
              id: 'Kirim Ulasan',
              en: 'Submit Review',
              zh: '提交评价',
              ms: 'Hantar Ulasan',
            })}
          </span>
        </button>
      </div>
    </form>
  );
};
