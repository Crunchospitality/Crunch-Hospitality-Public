import PitchCard from '../PitchCard';

export default function PitchCardExample() {
  return (
    <div className="space-y-4">
      <PitchCard 
        productName="Highland Reserve Single Malt"
        category="Premium Whisky"
        keyPoints={[
          "Aged 12 years in sherry casks for rich, complex flavor",
          "Perfect for their upscale clientele seeking premium spirits",
          "Higher margin potential with current menu price points"
        ]}
        pairingSuggestions={[
          "Pairs excellently with their signature beef wellington",
          "Ideal digestif for the tasting menu experience",
          "Can elevate their cocktail program with whisky sours"
        ]}
        insights={["Menu Gap", "High Margin"]}
      />
    </div>
  );
}
