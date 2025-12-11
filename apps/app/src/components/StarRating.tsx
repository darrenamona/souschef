// src/components/StarRating.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';

type Props = {
  maxStars?: number;
  onRatingChange?: (rating: number) => void;
};

export default function StarRating({ maxStars = 5, onRatingChange }: Props) {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      // Check if Font Awesome is already loaded
      const existingLink = document.querySelector('link[href*="font-awesome"]');
      if (!existingLink) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
        document.head.appendChild(link);
      }
    }
  }, []);

  const handleClick = (starIndex: number, isLeftHalf: boolean) => {
    const newRating = isLeftHalf ? starIndex + 0.5 : starIndex + 1;
    setRating(newRating);
    onRatingChange?.(newRating);
  };

  const handleHover = (starIndex: number, isLeftHalf: boolean) => {
    if (Platform.OS === 'web') {
      const newHoverRating = isLeftHalf ? starIndex + 0.5 : starIndex + 1;
      setHoverRating(newHoverRating);
    }
  };

  const handleMouseLeave = () => {
    if (Platform.OS === 'web') {
      setHoverRating(0);
    }
  };

  const displayRating = hoverRating > 0 ? hoverRating : rating;

  const renderStar = (index: number) => {
    const isFilledByHover = hoverRating >= index + 1;
    const isHalfFilledByHover = hoverRating >= index + 0.5 && hoverRating < index + 1;

    const isFilledByRating = rating >= index + 1;
    const isHalfFilledByRating = rating >= index + 0.5 && rating < index + 1;

    // Determine if this star should be filled
    const isFilled = isFilledByHover || isFilledByRating;
    const isHalfFilled = isHalfFilledByHover || isHalfFilledByRating;

    // Check if we're hovering below the locked rating
    // In this case, stars between hover and rating should be dimmed
    const shouldBeDimmed = hoverRating > 0 &&
                           hoverRating < rating &&
                           (index + 1 > hoverRating) &&
                           (isFilledByRating || isHalfFilledByRating);

    // Web-specific inline styles for Font Awesome icons
    const webStarStyle = {
      fontSize: '64px',
      color: '#d1d5db',
      lineHeight: '64px',
      userSelect: 'none' as const,
      transition: 'color 0.15s ease-out, text-shadow 0.15s ease-out',
    };

    const webStarFilledStyle = {
      ...webStarStyle,
      color: '#fbbf24',
      textShadow: '0 0 8px #fbbf24',
    };

    const webStarDimmedStyle = {
      ...webStarStyle,
      color: '#d97706',
      textShadow: '0 0 6px #d97706',
    };

    return (
      <View key={index} style={styles.starContainer}>
        {/* Left half of star */}
        <Pressable
          onPress={() => handleClick(index, true)}
          onHoverIn={() => handleHover(index, true)}
          style={styles.starHalf}
        >
          <View style={styles.starHalfMask}>
            {Platform.OS === 'web' ? (
              // @ts-ignore - web-only element
              <i className="fa-solid fa-star" style={(isFilled || isHalfFilled) ? (shouldBeDimmed ? webStarDimmedStyle : webStarFilledStyle) : webStarStyle} />
            ) : (
              <Text style={[styles.star, (isFilled || isHalfFilled) && styles.starFilled]}>★</Text>
            )}
          </View>
        </Pressable>

        {/* Right half of star */}
        <Pressable
          onPress={() => handleClick(index, false)}
          onHoverIn={() => handleHover(index, false)}
          style={styles.starHalf}
        >
          <View style={[styles.starHalfMask, styles.starHalfRight]}>
            {Platform.OS === 'web' ? (
              // @ts-ignore - web-only element
              <i className="fa-solid fa-star" style={isFilled ? (shouldBeDimmed ? webStarDimmedStyle : webStarFilledStyle) : webStarStyle} />
            ) : (
              <Text style={[styles.star, isFilled && styles.starFilled]}>★</Text>
            )}
          </View>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Rate this lesson</Text>
      <Text style={styles.subtitle}>Your feedback helps us improve</Text>
      <View
        style={styles.starsContainer}
        // @ts-ignore - onMouseLeave is web-only
        onMouseLeave={handleMouseLeave}
      >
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
    userSelect: 'none',
  } as any,
  starFilled: {
    color: '#fbbf24',
    textShadowColor: '#fbbf24',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
    ...(Platform.OS === 'web' ? { textShadow: '0 0 8px #fbbf24' } : {}),
  } as any,
  ratingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
});
