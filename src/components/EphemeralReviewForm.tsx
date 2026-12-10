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
      className="p-4 rounded-xl border border-[#E3DED5] bg-[#F6F4EF]/60 mb-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#171C2B] font-display">
          {pick({
            id: 'Tulis Ulasan',
            en: 'Write a Review',
            zh: '撰写评价',
            ms: 'Tulis Ulasan',
          })}
        </span>

        {/* Interactive 1-5 Star Selector */}
        <div
          className="flex items-center gap-0.5"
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
                className="p-0.5 cursor-pointer transition-transform hover:scale-105"
              >
                <Star
                  className={`w-4 h-4 ${
                    isFilled ? 'text-[#171C2B] fill-[#171C2B]' : 'text-[#CFC8BA]'
                  }`}
                />
              </button>
            );
          })}
          <span className="ml-1.5 text-xs font-medium text-[#747782] tabular-nums">
            {rating}/5
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder={pick({
            id: 'Nama (opsional)',
            en: 'Name (optional)',
            zh: '昵称（选填）',
            ms: 'Nama (pilihan)',
          })}
          className="sm:col-span-4 px-3 py-2 text-xs text-[#171C2B] placeholder:text-[#747782]/75 bg-white border border-[#E3DED5] rounded-xl focus:outline-none focus:border-[#171C2B] transition-colors"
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
            id: 'Bagikan pengalaman Anda menggunakan produk ini...',
            en: 'Share your experience with this product...',
            zh: '分享您的使用体验...',
            ms: 'Kongsi pengalaman anda menggunakan produk ini...',
          })}
          className="sm:col-span-8 px-3 py-2 text-xs text-[#171C2B] placeholder:text-[#747782]/75 bg-white border border-[#E3DED5] rounded-xl focus:outline-none focus:border-[#171C2B] transition-colors resize-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs min-h-[16px]">
          {error ? (
            <span className="text-[#C94B50] font-medium">{error}</span>
          ) : justSubmitted ? (
            <span className="text-[#4D896A] font-medium">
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
          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs font-medium transition-colors duration-150 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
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
