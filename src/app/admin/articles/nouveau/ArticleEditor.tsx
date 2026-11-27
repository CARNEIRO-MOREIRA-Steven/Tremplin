
"use client";

import type { ContentBlock } from "@/lib/articles";
import './articles.css'

interface ArticleEditorProps {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
}

type BlockType = ContentBlock["type"];

const blockLabels: Record<BlockType, string> = {
  paragraph: "Paragraphe",
  heading2: "Titre H2",
  heading3: "Titre H3",
  heading4: "Titre H4",
  list: "Liste",
};

function createBlock(type: BlockType): ContentBlock {
  if (type === "list") {
    return { type: "list", items: [""] };
  }

  return { type, text: "" };
}

export default function ArticleEditor({
  blocks,
  onChange,
}: ArticleEditorProps) {

  function updateBlock(index: number, updated: ContentBlock) {
    onChange(
      blocks.map((block, i) => i === index ? updated : block)
    );
  }

  function addBlock(type: BlockType) {
    onChange([...blocks, createBlock(type)]);
  }

  function removeBlock(index: number) {
    onChange(blocks.filter((_, i) => i !== index));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= blocks.length) return;

    const updated = [...blocks];

    [updated[index], updated[nextIndex]] = [
      updated[nextIndex],
      updated[index],
    ];

    onChange(updated);
  }

  function changeBlockType(index: number, type: BlockType) {
    updateBlock(index, createBlock(type));
  }

  function formatText(
    index: number,
    text: string,
    format: "bold" | "italic"
  ) {
    const marker = format === "bold" ? "**" : "*";
    const updatedText = `${marker}${text}${marker}`;

    const block = blocks[index];

    if (block.type === "list") return;

    updateBlock(index, {
      ...block,
      text: updatedText,
    });
  }

  function addLink(index: number) {
    const url = window.prompt("URL du lien (https://...)");

    if (!url || !/^https?:\/\//i.test(url)) return;

    const block = blocks[index];

    if (block.type === "list") return;

    const text = window.prompt("Texte du lien") || url;

    updateBlock(index, {
      ...block,
      text: `${block.text}${block.text ? " " : ""}[${text}](${url})`,
    });
  }

  return (
    <div className="article-editor">

      <div className="article-editor__blocks">

        {blocks.map((block, index) => (

          <article className="article-block" key={index}>

            <div className="article-block__header">

              <div className="article-block__identity">
                <span className="article-block__number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <strong>{blockLabels[block.type]}</strong>
              </div>

              <div className="article-block__actions">

                <button
                  type="button"
                  title="Monter"
                  disabled={index === 0}
                  onClick={() => moveBlock(index, -1)}
                >
                  ↑
                </button>

                <button
                  type="button"
                  title="Descendre"
                  disabled={index === blocks.length - 1}
                  onClick={() => moveBlock(index, 1)}
                >
                  ↓
                </button>

                <button
                  type="button"
                  title="Supprimer"
                  className="article-block__delete"
                  onClick={() => removeBlock(index)}
                >
                  ×
                </button>

              </div>

            </div>

            <div className="article-block__body">

              <select
                value={block.type}
                onChange={(e) =>
                  changeBlockType(index, e.target.value as BlockType)
                }
                aria-label="Type de bloc"
              >
                {Object.entries(blockLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              {block.type !== "list" ? (

                <>
                  <div className="article-format-toolbar">
                    <button
                      type="button"
                      onClick={() => formatText(index, "Texte", "bold")}
                      title="Insérer un exemple en gras"
                    >
                      <strong>B</strong>
                    </button>

                    <button
                      type="button"
                      onClick={() => formatText(index, "Texte", "italic")}
                      title="Insérer un exemple en italique"
                    >
                      <em>I</em>
                    </button>

                    <button
                      type="button"
                      onClick={() => addLink(index)}
                      title="Ajouter un lien"
                    >
                      Lien
                    </button>
                  </div>

                  <textarea
                    value={block.text}
                    rows={block.type === "paragraph" ? 5 : 2}
                    placeholder={
                      block.type === "paragraph"
                        ? "Rédigez votre paragraphe..."
                        : "Saisissez votre titre..."
                    }
                    onChange={(e) =>
                      updateBlock(index, {
                        ...block,
                        text: e.target.value,
                      })
                    }
                  />
                </>

              ) : (

                <div className="article-list-editor">

                  {block.items.map((item, itemIndex) => (

                    <div className="article-list-editor__item" key={itemIndex}>
                      <span>•</span>

                      <input
                        value={item}
                        placeholder="Élément de la liste..."
                        onChange={(e) => {
                          const items = [...block.items];
                          items[itemIndex] = e.target.value;

                          updateBlock(index, {
                            type: "list",
                            items,
                          });
                        }}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(index, {
                            type: "list",
                            items: block.items.filter(
                              (_, i) => i !== itemIndex
                            ),
                          })
                        }
                        title="Supprimer cet élément"
                      >
                        ×
                      </button>
                    </div>

                  ))}

                  <button
                    type="button"
                    className="article-add-list-item"
                    onClick={() =>
                      updateBlock(index, {
                        type: "list",
                        items: [...block.items, ""],
                      })
                    }
                  >
                    + Ajouter un élément
                  </button>

                </div>

              )}

            </div>

          </article>

        ))}

      </div>

      <div className="article-editor__add">

        <span>AJOUTER UN BLOC</span>

        <div className="article-editor__add-buttons">
          {(Object.entries(blockLabels) as [BlockType, string][]).map(
            ([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => addBlock(type)}
              >
                + {label}
              </button>
            )
          )}
        </div>

      </div>

    </div>
  );
}
