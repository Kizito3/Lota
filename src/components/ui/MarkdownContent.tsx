import Image from "next/image";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/library/utils";

// Markdown is rendered into the site's own components. Raw HTML in the text is ignored and
// unsafe link types (javascript:) are dropped by react-markdown, so authors cannot inject markup.
// The page's own title is the h1, so `#` and `##` in a post both become h2.
const h2 = "mt-14 font-display text-3xl leading-tight sm:text-4xl";
const h3 = "mt-10 font-display text-2xl leading-tight sm:text-3xl";
const h4 = "mt-8 text-lg font-medium";

const components: Components = {
  h1: ({ children }) => <h2 className={h2}>{children}</h2>,
  h2: ({ children }) => <h2 className={h2}>{children}</h2>,
  h3: ({ children }) => <h3 className={h3}>{children}</h3>,
  h4: ({ children }) => <h4 className={h4}>{children}</h4>,
  h5: ({ children }) => <h4 className={h4}>{children}</h4>,
  h6: ({ children }) => <h4 className={h4}>{children}</h4>,
  p: ({ children }) => <p className="mt-5">{children}</p>,
  a: ({ href, children }) => {
    const className = "font-medium text-primary underline underline-offset-4 hover:text-primary/80";
    if (!href) return <span>{children}</span>;
    if (href.startsWith("/") || href.startsWith("#")) {
      return (
        <Link href={href} className={className}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  },
  ul: ({ children }) => <ul className="mt-5 list-disc space-y-2 pl-6 marker:text-muted-foreground">{children}</ul>,
  ol: ({ children }) => <ol className="mt-5 list-decimal space-y-2 pl-6 marker:text-muted-foreground">{children}</ol>,
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mt-8 border-l-4 border-primary/40 pl-5 font-display text-xl italic text-foreground/80">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-12 border-border" />,
  pre: ({ children }) => (
    <pre className="mt-6 overflow-x-auto rounded-2xl border bg-secondary p-5 text-sm leading-6 [&>code]:bg-transparent [&>code]:p-0">
      {children}
    </pre>
  ),
  code: ({ children, className }) => (
    <code className={cn("rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.9em]", className)}>{children}</code>
  ),
  table: ({ children }) => (
    <div className="mt-8 overflow-x-auto rounded-2xl border">
      <table className="w-full min-w-[28rem] border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-secondary/60">{children}</thead>,
  tr: ({ children }) => <tr className="border-b last:border-b-0">{children}</tr>,
  th: ({ children }) => <th className="px-4 py-3 font-medium">{children}</th>,
  td: ({ children }) => <td className="px-4 py-3 align-top">{children}</td>,
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      // Authors paste any image address, so it cannot be limited to hosts listed in next.config.
      <Image src={src} alt={alt ?? ""} width={1200} height={675} unoptimized className="mt-8 h-auto w-full rounded-2xl border" />
    ) : null,
};

interface Props {
  children: string;
  className?: string;
}

/** Renders markdown (GitHub style: tables, task lists, strikethrough) in the site's own styles. */
const MarkdownContent = ({ children, className }: Props) => {
  return (
    <div className={cn("text-base leading-8 text-foreground/90 [&>*:first-child]:mt-0", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownContent;
