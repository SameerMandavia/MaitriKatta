import Markdown from 'react-markdown';

/** A Markdown element with our styling. `node` is react-markdown's own data and must not reach the page. */
const styled = (Tag, className) =>
  function MarkdownElement({ node, ...props }) {
    return <Tag className={className} {...props} />;
  };

const MARKDOWN = {
  h2: styled('h2', 'mt-10 mb-2 text-2xl font-bold text-maroon'),
  h3: styled('h3', 'mt-6 mb-1 text-xl font-bold'),
  p: styled('p', 'my-3'),
  ul: styled('ul', 'my-3 list-disc space-y-1 pl-6'),
  ol: styled('ol', 'my-3 list-decimal space-y-1 pl-6'),
  a: styled('a', 'font-semibold text-maroon underline underline-offset-4'),
  blockquote: styled('blockquote', 'my-6 rounded-xl bg-turmeric-soft px-5 py-1'),
};

/** react-markdown never renders raw HTML, so admin text cannot inject scripts. */
export default function PolicyText({ children }) {
  return <Markdown components={MARKDOWN}>{children}</Markdown>;
}
