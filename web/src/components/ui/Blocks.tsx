'use client';
import { BlocksRenderer, type BlocksContent } from '@strapi/blocks-react-renderer';

export default function Blocks({ content }: { content?: BlocksContent | null }) {
  if (!content || !Array.isArray(content)) return null;
  return (
    <div className="prose-jr">
      <BlocksRenderer content={content} />
    </div>
  );
}
