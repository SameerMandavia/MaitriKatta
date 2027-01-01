import { Check } from 'lucide-react';
import Photo from './Photo.jsx';

const PLATES = [
  ['/images/dishes/paneer-butter-masala.jpg', 'top-10 left-[14%] size-72 xl:size-96'],
  ['/images/dishes/mango-lassi.jpg', 'top-64 left-[4%] size-32 xl:top-80 xl:size-44'],
  ['/images/dishes/garlic-naan.jpg', 'top-60 right-[6%] size-40 xl:top-76 xl:size-52'],
];

/**
 * Logging in and what belongs to it. On phones the form is a white card that lies over the edge of the coloured top. On
 * computers the form is on the left, and the colour on the right with `reasons`, a title and what there is to gain.
 */
export default function AuthPage({ title, intro, reasons: [reasonsTitle, ...reasons], below, children }) {
  const column = 'mx-auto max-w-xl lg:mr-8 lg:ml-[max(1.5rem,calc(50vw-38.5rem))] lg:max-w-lg';
  return (
    <div className="text-coal lg:grid lg:grid-cols-2">
      <div className="min-w-0">
        <div className="relative overflow-hidden max-lg:band">
          <div className={`${column} px-4 pt-3 pb-20 max-lg:min-h-48 max-lg:pr-36 sm:px-0 lg:pt-12 lg:pb-6`}>
            <h1 className="text-[min(2.5rem,12vw)] leading-none font-extrabold tracking-tight sm:text-5xl">{title}</h1>
            {intro && <p className="mt-3 text-xl leading-snug max-lg:font-bold">{intro}</p>}
          </div>
          <Photo url={PLATES[0][0]} sizes="10rem" loading="lazy" className="plate plate-in absolute -right-10 bottom-4 size-36 bg-white lg:hidden" />
        </div>
        <div className="px-4 sm:px-0">
          <div className={`${column} relative -mt-14 rounded-[2rem] border border-coal/15 bg-white p-5 shadow-soft sm:p-8 lg:mt-0 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:pb-16 lg:shadow-none`}>
            {children}
            {below && <div className="mt-6 border-t border-coal/15 pt-4 text-lg">{below}</div>}
          </div>
        </div>
      </div>
      <div className="band relative flex min-h-176 flex-col justify-end overflow-hidden rounded-bl-[3rem] p-10 max-lg:hidden xl:min-h-200 xl:p-14">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 w-full max-w-2xl">
          {PLATES.map(([url, place]) => <Photo key={url} url={url} sizes="24rem" loading="lazy" className={`plate plate-in absolute bg-white ${place}`} />)}
        </div>
        <h2 className="text-3xl leading-none font-extrabold">{reasonsTitle}</h2>
        <ul className="mt-4 grid gap-2 text-xl font-bold">
          {reasons.map((reason) => <li key={reason} className="flex items-center gap-3"><Check aria-hidden="true" className="size-6 shrink-0" /> {reason}</li>)}
        </ul>
      </div>
    </div>
  );
}

export const WITH_AN_ACCOUNT = ['With an account you can', 'Follow your order step by step', 'Order again with one tap', 'Keep your addresses for next time'];
