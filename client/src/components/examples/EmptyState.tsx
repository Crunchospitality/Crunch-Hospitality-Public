import EmptyState from '../EmptyState';
import { Upload } from 'lucide-react';

export default function EmptyStateExample() {
  return (
    <EmptyState 
      icon={Upload}
      title="No menus uploaded yet"
      description="Upload your first menu to get started with AI-powered pitch recommendations"
      actionLabel="Upload Menu"
      onAction={() => console.log('Action clicked')}
    />
  );
}
