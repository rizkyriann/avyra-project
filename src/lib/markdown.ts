import fs from "node:fs";
import path from "node:path";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";

let processor: ReturnType<typeof createProcessor>;

function createProcessor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeStringify);
}

export function renderMarkdownFile(filename: string): string {
  if (!processor) processor = createProcessor();
  const filePath = path.join(process.cwd(), "content", filename);
  const content = fs.readFileSync(filePath, "utf-8");
  const result = processor.processSync(content);
  return String(result);
}
