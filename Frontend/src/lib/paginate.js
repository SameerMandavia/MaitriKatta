/** One page of a list that is loaded as a whole, in the shape of a page from the server. A page past the end becomes the last one. */
export function paginate(all, page, size) {
  const totalPages = Math.ceil(all.length / size);
  const at = Math.max(0, Math.min(page, totalPages - 1));
  return { items: all.slice(at * size, (at + 1) * size), page: at, size, totalItems: all.length, totalPages };
}

/** The page numbers to show, from 0: the ends and those around `page`. `null` stands for the ones left out. */
export function pageNumbers(page, totalPages) {
  const near = (n) => totalPages <= 5 || n === 0 || n === totalPages - 1 || Math.abs(n - page) <= 1;
  const numbers = [];
  for (let n = 0; n < totalPages; n += 1) {
    if (near(n)) numbers.push(n);
    else if (numbers.at(-1) !== null) numbers.push(null);
  }
  return numbers;
}
