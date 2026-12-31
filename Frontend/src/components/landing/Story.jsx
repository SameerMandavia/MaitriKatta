import Photo from '../Photo.jsx';

export default function Story() {
  return (
    <section id="story" aria-labelledby="story-title" className="mt-14 overflow-hidden bg-turmeric text-maroon-deep lg:mt-20">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-x-16 gap-y-8 px-4 py-10 sm:px-6 md:flex-row lg:py-14">
        <Photo
          url="/images/story-chai.jpg"
          alt="Two cups of milky chai on a woven mat"
          sizes="(min-width: 64rem) 22rem, 16rem"
          loading="lazy"
          className="plate tilt size-64 shrink-0 lg:size-88"
        />
        <div className="max-w-2xl space-y-4 text-xl">
          <h2 id="story-title" className="text-4xl leading-none font-extrabold sm:text-5xl">What is a katta?</h2>
          <p>
            In Marathi, a <span lang="mr" className="font-katta-text">कट्टा</span> (katta) is the low wall or stone step where friends stop to sit
            and talk. Nobody plans it. Someone brings tea, someone brings samosas, and an hour goes by.
          </p>
          <p>
            <span lang="mr" className="font-katta-text">मैत्री</span> (maitri) means friendship. We named our kitchen after both, and we cook the
            food we would want to share there.
          </p>
        </div>
      </div>
    </section>
  );
}
