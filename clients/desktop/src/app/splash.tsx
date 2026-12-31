/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: splash.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useEffect, useEffectEvent, useState } from "react";
import { LogoAnimation } from "@/components/ui/logo-animation";

const PLAY_MS = 1400;
const FADE_MS = 600;

/** The opening animation over the app. A click or any key skips it; what still loads goes on behind it. */
export function Splash({ onEnd }: { onEnd: () => void }) {
  const [fading, setFading] = useState(false);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    const timer = setTimeout(() => (fading ? end() : setFading(true)), fading ? FADE_MS : PLAY_MS);
    return () => clearTimeout(timer);
  }, [fading]);
  useEffect(() => {
    const onKey = () => setFading(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: skips an animation that ends by itself.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the keys are heard on the window.
    <div className={fading ? "kit-splash is-out" : "kit-splash"} onClick={() => setFading(true)}>
      <LogoAnimation width={460} delay={250} alt="SlideFiller" />
    </div>
  );
}
