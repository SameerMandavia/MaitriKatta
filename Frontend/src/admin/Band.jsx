import { useDishColours } from '../hooks/useDishColours.js';

const WIDTH = 'mx-auto max-w-[100rem] px-4 sm:px-6';

/** The coloured top of a dashboard page. The navigation takes the same colours. */
export function Band({ theme, children }) {
  useDishColours(theme);
  return (
    <div className="dish-colours overflow-hidden">
      <div className={`${WIDTH} pt-5 pb-9`}>{children}</div>
    </div>
  );
}

export const Body = ({ children }) => <div className={`${WIDTH} py-8 print:p-0`}>{children}</div>;
