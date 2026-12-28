import { marked } from "marked";
import DOMPurify from "dompurify";
import "../styles/markdown.css";

export function Markdown({ text }: { text: string }) {
  const html = DOMPurify.sanitize(marked.parse(text) as string);
  return <div className="news-md" dangerouslySetInnerHTML={{ __html: html }} />;
}
