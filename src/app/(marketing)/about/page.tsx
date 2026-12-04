import { renderMarkdownFile } from "@/lib/markdown";

export default function AboutPage() {
  const html = renderMarkdownFile("about.md");

  return (
    <main className="legal-page">
      <div className="legal-document">
        <div className="legal-document__accent" aria-hidden="true" />
        <div className="legal-document__body">
          <p className="legal-document__eyebrow">Avyra / About</p>
          <article className="markdown-article" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </main>
  );
}
