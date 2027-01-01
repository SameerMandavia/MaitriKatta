/** The coloured top of an inner page. It continues the navigation bar. `aside` goes next to the title. `titleRef` lets a page move the focus there. */
export default function PageHeader({ title, className = 'pb-7 lg:pb-9', aside, titleRef, children }) {
  return (
    <header className="band">
      <div className={`relative z-10 mx-auto max-w-7xl px-4 pt-3 sm:px-6 lg:pt-6 ${className}`}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <h1 ref={titleRef} tabIndex={titleRef && -1} className="outline-none text-[min(2.5rem,15vw)] wrap-break-word leading-none font-extrabold tracking-tight sm:text-6xl">{title}</h1>
          {aside}
        </div>
        {children}
      </div>
    </header>
  );
}
