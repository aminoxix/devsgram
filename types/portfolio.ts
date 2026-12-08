export type PortfolioBlockType = "TEXT" | "IMAGE" | "PROJECT_LINK" | "EMBED";

// Shape depends on `type` (TEXT: {text}; IMAGE: {imageUrl, caption?};
// PROJECT_LINK: {label, url}; EMBED: {url}) -- kept loose here the same way
// the backend's `content` column is, validated per-type at the point of use.
export type PortfolioBlockContent = Record<string, unknown>;

export interface PortfolioBlock {
  id: string;
  type: PortfolioBlockType;
  content: PortfolioBlockContent;
  order: number;
}

export interface Portfolio {
  id: string;
  title: string;
  blocks: PortfolioBlock[];
}
