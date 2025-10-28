import DocumentUploadZone from '../DocumentUploadZone';

export default function DocumentUploadZoneExample() {
  return (
    <div className="space-y-4">
      <DocumentUploadZone 
        title="Food Menu"
        description="Upload the client's current food menu"
        onUpload={(files) => console.log('Files uploaded:', files)}
      />
      <DocumentUploadZone 
        title="Cocktail Menu"
        description="Upload the client's cocktail or beverage menu"
        onUpload={(files) => console.log('Files uploaded:', files)}
      />
    </div>
  );
}
