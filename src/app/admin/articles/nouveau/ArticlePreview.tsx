
"use client";

import type { ContentBlock } from "@/lib/articles";
import type { ArticleFormData } from "./CreateArticleForm";
import React from "react";

interface Props {
  form: ArticleFormData;
  blocks: ContentBlock[];
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(
    /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g
  ).filter(Boolean);

  return parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);

    if (link) {
      return (
        <a key={index} href={link[2]}>
          {link[1]}
        </a>
      );
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

export default function ArticlePreview({ form, blocks }: Props) {
  return (
    <div className="article-preview">

      <div className="article-preview__header">
        <span>APERÇU EN DIRECT</span>
        <span className="article-preview__indicator" />
      </div>

      <div className="article-preview__content">

        {(form.image || form.imageMobile) && (
          <div className="article-preview__image">
            <picture>
              {form.imageMobile && (
                <source
                  media="(max-width: 768px)"
                  srcSet={form.imageMobile}
                />
              )}

              <img
                src={form.image || form.imageMobile}
                alt={form.title || "Image de couverture"}
              />
            </picture>
          </div>
        )}

        <div className="article-preview__meta">
          {form.category && <span>{form.category}</span>}
          {form.readingTime && <span>{form.readingTime}</span>}
        </div>

        <h1>
          {form.title || "Titre de votre article"}
        </h1>

        {form.subtitle && (
          <h2>{form.subtitle}</h2>
        )}

        {form.excerpt && (
          <p className="article-preview__excerpt">
            {form.excerpt}
          </p>
        )}

        <div className="article-preview__body">

          {blocks.map((block, index) => {
            switch (block.type) {
              case "heading2":
                return <h2 key={index}>{renderInline(block.text)}</h2>;

              case "heading3":
                return <h3 key={index}>{renderInline(block.text)}</h3>;

              case "heading4":
                return <h4 key={index}>{renderInline(block.text)}</h4>;

              case "list":
                return (
                  <ul key={index}>
                    {block.items.map((item, i) => (
                      <li key={i}>{renderInline(item)}</li>
                    ))}
                  </ul>
                );

              case "paragraph":
                return (
                  <p key={index}>{renderInline(block.text)}</p>
                );
            }
          })}

        </div>

      </div>
    </div>
  );
}
