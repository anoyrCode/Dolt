import { useCallback, useRef, useState } from "react";
import type { View } from "react-native";

// Where a view's top edge sits on screen, re-measured whenever it lays out
// (rotation, a split-view resize, the modal settling).
export function useWindowTop() {
  const ref = useRef<View>(null);
  const [top, setTop] = useState(0);
  const onLayout = useCallback(() => {
    ref.current?.measureInWindow?.((_x, y) => setTop(y));
  }, []);
  return { ref, top, onLayout };
}
