import { useState } from 'react';
import DocumentUploadZone from '../DocumentUploadZone';

export default function DocumentUploadZoneExample() {
  const [cocktailMenu, setCocktailMenu] = useState<File[]>([]);
  const [wineList, setWineList] = useState<File[]>([]);
  const [foodMenu, setFoodMenu] = useState<File[]>([]);
  const [additionalDocs, setAdditionalDocs] = useState<File[]>([]);

  return (
    <div className="space-y-4">
      <DocumentUploadZone 
        title="Cocktail Menu"
        description="Upload the client's cocktail or beverage menu"
        files={cocktailMenu}
        onFilesChange={setCocktailMenu}
      />
      <DocumentUploadZone 
        title="Wine List"
        description="Upload the client's wine list or wine menu"
        files={wineList}
        onFilesChange={setWineList}
      />
      <DocumentUploadZone 
        title="Food Menu"
        description="Upload the client's current food menu"
        files={foodMenu}
        onFilesChange={setFoodMenu}
      />
      <DocumentUploadZone 
        title="Additional Documents (Optional)"
        description="e.g., Happy Hour Menus, Specials, etc."
        files={additionalDocs}
        onFilesChange={setAdditionalDocs}
      />
    </div>
  );
}
