import { Star } from 'lucide-react';

const ALL = [1, 2, 3, 4, 5];
const WORDS = ['', 'Not good', 'Could be better', 'Fine', 'Good', 'Loved it'];

export function Stars({ rating, className = 'size-5' }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex gap-0.5">
      {ALL.map((star) => <Star key={star} aria-hidden="true" className={className} fill={star <= rating ? 'currentColor' : 'none'} />)}
    </span>
  );
}

/** Five stars to choose from. They are radio buttons, so arrow keys work too. `rating` is 0 until one is chosen. */
export function StarPicker({ rating, onChange, error }) {
  return (
    <fieldset aria-describedby="star-word">
      <legend className="sr-only">Your rating</legend>
      <div className="-ml-1.5 flex flex-wrap items-center gap-y-1">
        {ALL.map((star) => (
          <label key={star} className="cursor-pointer rounded-full p-1.5 transition-transform duration-300 ease-bounce hover:scale-115 has-focus-visible:outline-3">
            <input type="radio" name="rating" value={star} checked={rating === star} onChange={() => onChange(star)} className="sr-only" />
            <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}</span>
            <Star
              key={star <= rating ? 'on' : 'off'} // restarts the bump when the star lights up
              aria-hidden="true"
              className={`size-11 sm:size-14 ${star <= rating ? 'bump' : ''}`}
              style={{ animationDelay: `${star * 45}ms` }}
              fill={star <= rating ? 'currentColor' : 'none'}
            />
          </label>
        ))}
        <span id="star-word" className="ml-2 font-display text-2xl font-extrabold">{WORDS[rating]}</span>
      </div>
      {error && <p role="alert" className="mt-1 font-semibold">{error}</p>}
    </fieldset>
  );
}
