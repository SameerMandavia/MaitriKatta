/** The coloured top of an inner page. It continues the navigation bar. `aside` goes next to the title. `titleRef` lets a page move the focus there. */
export default function PageHeader({ title, className = 'pb-10 lg:pb-12', aside, titleRef, children }) {
  return (
    <header className="dish-colours">
      <div className={`mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:pt-10 ${className}`}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <h1 ref={titleRef} tabIndex={titleRef && -1} className="outline-none text-[min(3rem,19vw)] wrap-break-word leading-none font-extrabold tracking-tight sm:text-7xl">{title}</h1>
          {aside}
        </div>
        {children}
      </div>
    </header>
  );
}
