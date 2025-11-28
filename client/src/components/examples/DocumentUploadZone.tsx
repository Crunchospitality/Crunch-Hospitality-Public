import { useState } from 'react';
import DocumentUploadZone from '../DocumentUploadZone';

export default function DocumentUploadZoneExample() {
  const [foodMenu, setFoodMenu] = useState<File[]>([]);
  const [cocktailMenu, setCocktailMenu] = useState<File[]>([]);

  return (
    <div className="space-y-4">
      <DocumentUploadZone 
        title="Food Menu"
        description="Upload the client's current food menu (up to 10 pages)"
        files={foodMenu}
        onFilesChange={setFoodMenu}
      />
      <DocumentUploadZone 
        title="Cocktail Menu"
        description="Upload the client's cocktail or beverage menu (up to 10 pages)"
        files={cocktailMenu}
        onFilesChange={setCocktailMenu}
      />
    </div>
  );
}
