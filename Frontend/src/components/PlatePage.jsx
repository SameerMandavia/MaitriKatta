/** A page with little to say: words on the left and a big plate on the table. */
export default function PlatePage({ title, text, imageUrl = '/images/empty-plate.svg', className = 'min-h-[70dvh]', children }) {
  return (
    <div className={`band relative grid items-center overflow-hidden ${className}`}>
      <div className="mx-auto grid w-full max-w-7xl items-center gap-x-10 gap-y-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_26rem]">
        <div>
          <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">{title}</h1>
          <p className="mt-4 mb-8 max-w-xl text-xl font-bold">{text}</p>
          <div className="flex flex-wrap gap-3">{children}</div>
        </div>
        <img src={imageUrl} alt="" width="800" height="800" className="plate plate-in w-64 justify-self-center bg-white max-lg:row-start-1 sm:w-80 lg:w-full" />
      </div>
    </div>
  );
}
