import DocumentCard from '../DocumentCard';

export default function DocumentCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <DocumentCard 
        title="Premium Spirits Catalog 2025"
        category="Product Catalog"
        lastUpdated="1 week ago"
        onView={() => console.log('View document')}
        onDownload={() => console.log('Download document')}
      />
      <DocumentCard 
        title="Whisky Pairing Guide"
        category="Sales Materials"
        lastUpdated="3 days ago"
        onView={() => console.log('View document')}
        onDownload={() => console.log('Download document')}
      />
    </div>
  );
}
