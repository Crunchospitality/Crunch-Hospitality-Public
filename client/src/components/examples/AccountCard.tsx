import AccountCard from '../AccountCard';

export default function AccountCardExample() {
  return (
    <div className="space-y-3">
      <AccountCard 
        accountName="The Grand Hotel Restaurant"
        accountType="Fine Dining"
        lastVisit="2 days ago"
        onClick={() => console.log('Account clicked')}
      />
      <AccountCard 
        accountName="Urban Cocktail Lounge"
        accountType="Bar & Lounge"
        lastVisit="1 week ago"
        onClick={() => console.log('Account clicked')}
      />
    </div>
  );
}
