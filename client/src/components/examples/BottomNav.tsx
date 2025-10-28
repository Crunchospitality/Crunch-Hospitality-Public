import BottomNav from '../BottomNav';
import { Router, Route } from 'wouter';

export default function BottomNavExample() {
  return (
    <Router>
      <div className="h-32">
        <BottomNav />
      </div>
    </Router>
  );
}
