import { renderMarkdownFile } from "@/lib/markdown";

export default function PrivacyPolicyPage() {
  const html = renderMarkdownFile("privacy-policy.md");

  return (
    <main className="legal-page">
      <div className="legal-document">
        <div className="legal-document__accent" aria-hidden="true" />
        <div className="legal-document__body">
          <p className="legal-document__eyebrow">Avyra / Privacy</p>
          <article className="markdown-article" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    </main>
  );
}
