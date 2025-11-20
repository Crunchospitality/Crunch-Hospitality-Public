import PourCostTable from '../PourCostTable';

export default function PourCostTableExample() {
  const mockItems = [
    {
      spiritName: "Highland Reserve Single Malt",
      wholesalePrice: 45.00,
      cocktailName: "Old Fashioned",
      cocktailPrice: 16.00,
      pourSize: 1.5,
      pourCost: 3.38,
      pourCostPercentage: 21.1,
      status: "optimal" as const
    },
    {
      spiritName: "Artisan Craft Gin",
      wholesalePrice: 32.00,
      cocktailName: "Gin & Tonic",
      cocktailPrice: 12.00,
      pourSize: 1.5,
      pourCost: 1.90,
      pourCostPercentage: 15.8,
      status: "low" as const
    }
  ];

  return <PourCostTable items={mockItems} />;
}
