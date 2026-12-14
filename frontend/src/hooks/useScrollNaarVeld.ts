/** Onthoudt waar elk formulierveld staat, zodat het scherm naar een veld (bv. met een fout) kan scrollen. */
import { useRef } from 'react';
import type { LayoutChangeEvent, ScrollViewInstance } from 'react-native';

export function useScrollNaarVeld<Veld extends string>() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const posities = useRef<Partial<Record<Veld, number>>>({});

  /** Zet op de View rond een veld: onLayout={bijLayout('email')}. */
  function bijLayout(veld: Veld) {
    return (event: LayoutChangeEvent) => {
      posities.current[veld] = event.nativeEvent.layout.y;
    };
  }

  /** Scrolt zodat het veld (met label) bovenaan in beeld staat. */
  function scrollNaar(veld: Veld) {
    const y = posities.current[veld];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(y - 16, 0), animated: true });
  }

  return { scrollRef, bijLayout, scrollNaar };
}
