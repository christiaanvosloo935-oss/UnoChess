import { useEffect, useRef, useState } from 'react';
import type { Army } from '@isachess/engine';
import { ARMY_NAME } from './ArmyName';

/** Says so when Switch Sides turns the board around, so the flip never comes as a surprise. */
export function SideBanner({ army }: { army: Army }) {
  const previous = useRef<Army | null>(null);
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = army;
    if (before === null || before === army) return;
    setText(`Sides switched: you now play ${ARMY_NAME[army]}`);
    const timer = setTimeout(() => setText(null), 4000);
    return () => clearTimeout(timer);
  }, [army]);

  return text ? <div className="banner" role="status" data-testid="side-banner">{text}</div> : null;
}
