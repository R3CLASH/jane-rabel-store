/** Tiny helper: turn simple markdown-ish text into Strapi "blocks" JSON. */
export function toBlocks(src: string) {
  const out: any[] = [];
  let list: any = null;
  for (const raw of src.trim().split('\n')) {
    const line = raw.trim();
    if (!line) { list = null; continue; }
    if (line.startsWith('- ')) {
      if (!list) { list = { type: 'list', format: 'unordered', children: [] }; out.push(list); }
      list.children.push({ type: 'list-item', children: [{ type: 'text', text: line.slice(2) }] });
      continue;
    }
    list = null;
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) out.push({ type: 'heading', level: h[1].length, children: [{ type: 'text', text: h[2] }] });
    else out.push({ type: 'paragraph', children: [{ type: 'text', text: line }] });
  }
  return out;
}
