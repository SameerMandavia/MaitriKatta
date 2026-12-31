const SIZE = 74;

/** Sends a copy of the dish photo into the cart button. Purely decorative. */
export function flyToCart(image) {
  const cart = document.querySelector('[data-cart]');
  if (!image?.animate || !cart || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
  ).onfinish = () => plate.remove();
}
