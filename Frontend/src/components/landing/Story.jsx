import { useSite } from '../../context/SiteContext.jsx';
import Photo from '../Photo.jsx';

const HINDI_SCRIPT = /(\p{Script=Devanagari}[\p{Script=Devanagari}\s]*\p{Script=Devanagari}|\p{Script=Devanagari})/u;

/** Marathi words get their own letters, and are read out as Marathi. */
const marathi = (text) => text.split(HINDI_SCRIPT).map((piece, i) => (i % 2 ? <span key={i} lang="mr" className="font-katta-text">{piece}</span> : piece));

export default function Story() {
  const { settings } = useSite();
  if (!settings?.storyText) return null;
  return (
    <section id="story" aria-labelledby="story-title" className="mt-14 overflow-hidden bg-peach text-coal lg:mt-20">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-x-16 gap-y-8 px-4 py-10 sm:px-6 md:flex-row lg:py-14">
        <Photo
          url={settings.storyImageUrl ?? '/images/story-chai.jpg'}
          alt={settings.storyImageText}
          sizes="(min-width: 64rem) 22rem, 16rem"
          loading="lazy"
          className="plate tilt size-64 shrink-0 lg:size-88"
        />
        <div className="max-w-2xl min-w-0 space-y-4 text-xl">
          <h2 id="story-title" className="text-4xl leading-none font-extrabold wrap-break-word sm:text-5xl">{marathi(settings.storyTitle)}</h2>
          {settings.storyText.split(/\n\s*\n/).map((paragraph, i) => <p key={i} className="wrap-break-word whitespace-pre-line">{marathi(paragraph)}</p>)}
        </div>
      </div>
    </section>
  );
}
