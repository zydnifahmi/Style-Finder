export interface ClothingItem {
  category: string;
  probableBrand: string;
  estimatedPrice: string;
  colorAndMaterial: string;
  stylingTips: string;
  shoppingKeywords: string;
}

export interface StylingAnalysis {
  styleAesthetic: string;
  aestheticDetails: string;
  overallRating: string;
  items: ClothingItem[];
}

export interface PresetOutfit {
  id: string;
  title: string;
  sourceName: string;
  description: string;
  imageUrl: string;
  sampleAnalysis: StylingAnalysis;
}

export interface ArchivedLook {
  id: string;
  title: string;
  timestamp: string;
  imageUrl: string;
  analysis: StylingAnalysis;
}

