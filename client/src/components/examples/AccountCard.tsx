import AccountCard from '../AccountCard';

export default function AccountCardExample() {
  return (
    <div className="space-y-3">
      <AccountCard 
        accountName="The Grand Hotel Restaurant"
        accountType="Fine Dining"
        createdAt="Nov 15, 2024"
        updatedAt="Nov 24, 2025"
        onClick={() => console.log('Account clicked')}
      />
      <AccountCard 
        accountName="Urban Cocktail Lounge"
        accountType="Bar & Lounge"
        createdAt="Oct 20, 2024"
        updatedAt="Nov 20, 2025"
        onClick={() => console.log('Account clicked')}
      />
    </div>
  );
}
