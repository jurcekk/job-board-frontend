import ReactMarkdown, { type Components } from "react-markdown";

/**
 * Job descriptions are written by companies in Markdown. Raw HTML in them is dropped (skipHtml), and
 * react-markdown already removes javascript: links, so a description can't run scripts on the page.
 * Headings start at h3, because the page around it has its own h1 and h2.
 */
const COMPONENTS: Components = {
  h1: ({ children }) => <h3 className="mt-7 text-xl font-bold first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="mt-7 text-xl font-bold first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-6 text-lg font-bold first:mt-0">{children}</h4>,
  h4: ({ children }) => <h5 className="mt-5 font-bold first:mt-0">{children}</h5>,
  h5: ({ children }) => <h6 className="mt-5 font-bold first:mt-0">{children}</h6>,
  h6: ({ children }) => <h6 className="mt-5 font-bold first:mt-0">{children}</h6>,
  p: ({ children }) => <p className="mt-4 leading-relaxed first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 grid list-disc gap-1.5 pl-6 first:mt-0 marker:text-primary">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 grid list-decimal gap-1.5 pl-6 first:mt-0 marker:font-bold">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-relaxed">{children}</li>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-primary underline underline-offset-4">
      {children}
      {" "}<span className="sr-only">(opens in a new tab)</span>
    </a>
  ),
  blockquote: ({ children }) => <blockquote className="mt-4 border-l-4 border-marigold pl-4 italic">{children}</blockquote>,
  code: ({ children }) => <code className="rounded bg-muted px-1.5 py-0.5 text-[0.9em]">{children}</code>,
  hr: () => <hr className="my-6" />,
  img: () => null,
};

export function Markdown({ children }: { children: string }) {
  return (
    <div className="break-words">
      <ReactMarkdown skipHtml components={COMPONENTS}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
