import Section from './Section.jsx';

export default function Story() {
  return (
    <Section
      id="story"
      title="What is a katta?"
      className="overflow-hidden bg-rose text-[#5a0c26]"
      intro={
        <div className="space-y-4">
          <p>
            In Marathi, a <span lang="mr">कट्टा</span> (katta) is the low wall or stone step where friends stop to sit
            and talk. Nobody plans it. Someone brings tea, someone brings samosas, and an hour goes by.
          </p>
          <p>
            <span lang="mr">मैत्री</span> (maitri) means friendship. We named our kitchen after both, and we cook the
            food we would want to share there.
          </p>
        </div>
      }
    >
      <img
        src="/images/story-chai.jpg"
        alt="Two cups of milky chai on a woven mat"
        width="800"
        height="800"
        loading="lazy"
        className="plate tilt mx-auto w-full max-w-lg"
      />
    </Section>
  );
}
