/** The coloured top of an inner page. It continues the navigation bar. */
export default function PageHeader({ title, children }) {
  return (
    <header className="dish-colours">
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 lg:pt-10 lg:pb-12">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">{title}</h1>
        {children}
      </div>
    </header>
  );
}
