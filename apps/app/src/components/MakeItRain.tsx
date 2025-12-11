import React, { useRef } from 'react';
import { View, Button, Platform } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';

// 👇 Lazy-load only on web so native bundle stays clean
let confetti: any;
if (Platform.OS === 'web') {
  // @ts-ignore
  confetti = require('canvas-confetti').default;
}

export default function MakeItRain() {
  const confettiRef = useRef<any>(null);

  const makeItRain = () => {
    if (Platform.OS === 'web') {
      // --- identical to your original JS code ---
      // const colors = ['#bb0000', '#ffffff'];
      const colorsNew = [
        '#F68AC9', // pink
        '#59C4F8', // sky blue
        '#B28BFF', // lavender
        '#A6E68C', // mint green
        '#FFE380', // pastel yellow
        '#FFB47B', // peach orange
        '#E3C2A2', // tan
        ];
      const end = Date.now() + 2 * 1000;

    const randomInRange = (min: number, max: number) =>
        Math.random() * (max - min) + min;

      (function frame() {
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: colorsNew.sort(() => Math.random() - 0.5),
        });
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: colorsNew.sort(() => Math.random() - 0.5),
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
      // --------------------------------------------
    } else {
      // Native (iOS / Android)
      confettiRef.current?.start();
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Button title="Make It Rain 🎉" onPress={makeItRain} />

      {Platform.OS !== 'web' && (
        <ConfettiCannon
          ref={confettiRef}
          count={150}
          origin={{ x: 0, y: 0 }}
          fadeOut={true}
          explosionSpeed={350}
          fallSpeed={2500}
        />
      )}
    </View>
  );
}