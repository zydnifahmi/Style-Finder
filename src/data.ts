import { PresetOutfit } from "./types";

export const PRESET_OUTFITS: PresetOutfit[] = [
  {
    id: "parisian-chic",
    title: "Minimalist Parisian Chic",
    sourceName: "Parisian Elegance",
    description: "An elegant, sophisticated city look featuring structured outerwear and clean neutral tones.",
    imageUrl: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=600",
    sampleAnalysis: {
      styleAesthetic: "Minimalist Parisian Chic",
      overallRating: "9.6 / 10 • S-Tier Elegance",
      aestheticDetails: "A masterclass in quiet confidence. The look coordinates rich, warm earth tones with a sharp black base to maximize visual focus on the structured lapels. Simple layering maintains functional warmth while portraying effortless metropolitan grace.",
      items: [
        {
          category: "Tailored Beige Trench Coat",
          probableBrand: "Burberry (Equivalent: Sandro or Massimo Dutti)",
          estimatedPrice: "$350 - $1,800",
          colorAndMaterial: "Camels-hair beige structured cotton-gabardine",
          stylingTips: "Wear unbuttoned to show layer depth; pop the collar slightly for casual weather styling.",
          shoppingKeywords: "double breasted oversized beige trench coat wool blend"
        },
        {
          category: "Fine-knit Mockneck Sweater",
          probableBrand: "Loro Piana (Equivalent: Uniqlo Cashmere)",
          estimatedPrice: "$90 - $450",
          colorAndMaterial: "Cream premium rib-knit merino wool cashmere",
          stylingTips: "Tuck neatly into high-waisted bottoms to elongate the leg line.",
          shoppingKeywords: "womens cream rib knit mock neck merino wool sweater"
        },
        {
          category: "Slim Fit Anchor Trousers",
          probableBrand: "Theory",
          estimatedPrice: "$180 - $320",
          colorAndMaterial: "Matte black crepe tailoring wool stretch",
          stylingTips: "Pair with black leather chelsea boots or simple loafers to create a seamless low-half color block.",
          shoppingKeywords: "womens high waisted black tailored slim trousers"
        }
      ]
    }
  },
  {
    id: "retro-streetwear",
    title: "90s Retro Streetwear",
    sourceName: "Retro Block Style",
    description: "Vibrant colorblocking, relaxed proportions, and skate culture footwear reminiscent of early 90s streetwear.",
    imageUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600",
    sampleAnalysis: {
      styleAesthetic: "90s Vintage Streetwear",
      overallRating: "9.0 / 10 • Retro Heavyweight",
      aestheticDetails: "An energetic outfit leveraging block color theory. Neon-adjacent colorblocking with high-contrast pastel garments brings a casual, nostalgic flair. The relaxed drapes complement structural skate sneakers for a comfortable, movement-ready posture.",
      items: [
        {
          category: "Colorblock Windbreaker Jacket",
          probableBrand: "Vintage Nike (Equivalent: Tommy Hilfiger Jeans)",
          estimatedPrice: "$85 - $160",
          colorAndMaterial: "Teal blue and lemon yellow technical lightweight nylon",
          stylingTips: "Leave half-zipped over a white graphic tee for vintage layering.",
          shoppingKeywords: "vintage colorblock windbreaker jacket yellow teal blue"
        },
        {
          category: "Relaced Fit Carpenter Denim",
          probableBrand: "Carhartt WIP (Equivalent: Levi's 550)",
          estimatedPrice: "$70 - $130",
          colorAndMaterial: "Heavy-wash distressed ozone-tinted indigo denim",
          stylingTips: "Roll or cuff twice at the bottom to frame the footwear silhouette.",
          shoppingKeywords: "90s loose fit light wash skater jeans carpenter pants"
        },
        {
          category: "Dunk Low Skate Sneakers",
          probableBrand: "Nike Air Force 1 or Dunk Low",
          estimatedPrice: "$115 - $150",
          colorAndMaterial: "Triple white premium grained panels with rubber cupsole",
          stylingTips: "Keep clean or embrace minor scuffs for an authentic skater aesthetic.",
          shoppingKeywords: "nike air force one low triple white sneakers"
        }
      ]
    }
  },
  {
    id: "quiet-luxury",
    title: "Quiet Luxury Casual",
    sourceName: "Off-duty Professional",
    description: "Monochrome coordination, relaxed tailoring, and expensive materials that convey subtle, premium styling.",
    imageUrl: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&q=80&w=600",
    sampleAnalysis: {
      styleAesthetic: "Quiet Luxury / Warm Minimalist",
      overallRating: "9.8 / 10 • Flawless Drape",
      aestheticDetails: "Sophistication built on texture variety. By utilizing soft sands, slates, and ivory shades, this outfit presents high comfort while preserving premium, sharp office boundaries.",
      items: [
        {
          category: "Unstructured Cashmere Blazer",
          probableBrand: "Brunello Cucinelli (Equivalent: COS Unstructured)",
          estimatedPrice: "$450 - $3,200",
          colorAndMaterial: "Mélange sandy beige ultra soft cashmere-silk blend",
          stylingTips: "Roll up sleeves to forearm with lightweight ruching for an off-duty attitude.",
          shoppingKeywords: "mens soft sand unstructured cashmere blazer"
        },
        {
          category: "Relaxed Linen Wide-Leg Trousers",
          probableBrand: "Lemaire (Equivalent: Massimo Dutti Linen)",
          estimatedPrice: "$150 - $480",
          colorAndMaterial: "Off-white combed biological flax linen",
          stylingTips: "Pair with matching leather slides or smart sandals for resort-vibe perfection.",
          shoppingKeywords: "relaxed off white wide leg linen trousers"
        }
      ]
    }
  }
];
