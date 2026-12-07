import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNav } from '../state/nav';
import { pushBack } from '../ui/common';

export function TeamScreen() {
  const go = useNav((s) => s.go);
  useEffect(() => pushBack(() => go({ name: 'home' })), [go]);
  return (
    <div className="home screen-enter">
      <button className="icon-btn" onClick={() => go({ name: 'home' })} aria-label="Retour">
        <ArrowLeft size={24} />
      </button>
      <h2 className="display">Mon équipe</h2>
    </div>
  );
}
