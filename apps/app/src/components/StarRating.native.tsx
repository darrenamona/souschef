// src/components/StarRating.native.tsx
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

type Props = {
  maxStars?: number;
  onRatingChange?: (rating: number) => void;
};

export default function StarRating({ maxStars = 5, onRatingChange }: Props) {
  const [rating, setRating] = useState<number>(0);

  const handlePress = (starIndex: number, isLeftHalf: boolean) => {
    const newRating = isLeftHalf ? starIndex + 0.5 : starIndex + 1;
    setRating(newRating);
    onRatingChange?.(newRating);
  };

  const renderStar = (index: number) => {
    const isFilled = rating >= index + 1;
    const isHalfFilled = rating >= index + 0.5 && rating < index + 1;

    return (
      <View key={index} style={styles.starContainer}>
        {/* Left half of star */}
        <Pressable
          onPress={() => handlePress(index, true)}
          style={styles.starHalf}
        >
          <View style={styles.starHalfMask}>
            <Text style={[styles.star, (isFilled || isHalfFilled) && styles.starFilled]}>
              ★
            </Text>
          </View>
        </Pressable>

        {/* Right half of star */}
        <Pressable
          onPress={() => handlePress(index, false)}
          style={styles.starHalf}
        >
          <View style={[styles.starHalfMask, styles.starHalfRight]}>
            <Text style={[styles.star, isFilled && styles.starFilled]}>★</Text>
          </View>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Rate this lesson</Text>
      <Text style={styles.subtitle}>Your feedback helps us improve</Text>
      <View style={styles.starsContainer}>
        {Array.from({ length: maxStars }, (_, i) => renderStar(i))}
      </View>
      {rating > 0 && (
        <Text style={styles.ratingText}>
          {rating} {rating === 1 ? 'star' : 'stars'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 18,
  },
  starContainer: {
    flexDirection: 'row',
    position: 'relative',
  },
  starHalf: {
    width: 36,
    overflow: 'hidden',
  },
  starHalfMask: {
    width: 72,
    overflow: 'hidden',
  },
  starHalfRight: {
    marginLeft: -36,
  },
  star: {
    fontSize: 64,
    color: '#d1d5db',
    lineHeight: 64,
  },
  starFilled: {
    color: '#fbbf24',
    textShadowColor: '#fbbf24',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  ratingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
});
