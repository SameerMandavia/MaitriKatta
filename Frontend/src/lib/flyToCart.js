import { motionOff } from './motion.js';

const SIZE = 74;

/** A ring that spreads from the cart button. It is looked up again, because a new count replaces it. */
const land = () =>
  document.querySelector('[data-cart]')?.animate(
    [{ boxShadow: '0 0 0 0 rgb(255 255 255 / 0.85)' }, { scale: 1.14, offset: 0.35 }, { boxShadow: '0 0 0 1.1rem rgb(255 255 255 / 0)' }],
    { duration: 600, easing: 'ease-out' },
  );

/** Sends a copy of the dish photo into the cart button. Purely decorative. */
export function flyToCart(image) {
  const cart = document.querySelector('[data-cart]');
  if (!image?.animate || !cart || motionOff()) return;
  const centre = (element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [left + width / 2 - SIZE / 2, top + height / 2 - SIZE / 2];
  };
  const [x0, y0] = centre(image);
  const [x1, y1] = centre(cart);

  const plate = new Image(SIZE, SIZE);
  plate.src = image.currentSrc || image.src;
  plate.alt = '';
  plate.style.cssText = `position:fixed;left:0;top:0;z-index:60;width:${SIZE}px;height:${SIZE}px;border-radius:50%;object-fit:cover;pointer-events:none`;
  document.body.append(plate);
  plate.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(1.6)` },
      { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 20}px) rotate(180deg)`, offset: 0.55 },
      { transform: `translate(${x1}px, ${y1}px) scale(0.25) rotate(360deg)` },
    ],
    { duration: 750, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
  ).onfinish = () => {
    plate.remove();
    land();
  };
}
