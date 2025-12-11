import React, { useState, useRef } from 'react';
import { View, StyleSheet, Platform, Pressable, Text, ScrollView, Animated } from 'react-native';
import { FeaturedLessonCard, FeaturedLesson } from './FeaturedLessonCard';

interface FeaturedLessonsProps {
  lessons: FeaturedLesson[];
  onStartLesson: (lesson: FeaturedLesson) => void;
}

export const FeaturedLessons: React.FC<FeaturedLessonsProps> = ({ lessons, onStartLesson }) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Card width + gap
  const cardWidth = 280;
  const gap = 16;
  const totalCardWidth = cardWidth + gap;

  const handleScroll = (event: any) => {
    const scrollX = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollX / totalCardWidth);
    setCurrentIndex(index);
    setCanScrollLeft(scrollX > 10);

    const maxScrollX = (lessons.length - 1) * totalCardWidth;
    setCanScrollRight(scrollX < maxScrollX - 10);
  };

  const scrollToIndex = (index: number) => {
    if (scrollViewRef.current) {
      const offset = index * totalCardWidth;
      scrollViewRef.current.scrollTo({ x: offset, animated: true });
    }
  };

  const handleScrollLeft = () => {
    if (canScrollLeft) {
      scrollToIndex(Math.max(0, currentIndex - 1));
    }
  };

  const handleScrollRight = () => {
    if (canScrollRight) {
      scrollToIndex(Math.min(lessons.length - 1, currentIndex + 1));
    }
  };

  const ArrowButton = ({ direction, onPress, visible }: { direction: 'left' | 'right'; onPress: () => void; visible: boolean }) => {
    if (!visible) return null;

    return (
      <Pressable
        onPress={onPress}
        style={({ hovered, pressed }) => [
          styles.arrowButtonWrapper,
          direction === 'left' ? styles.arrowButtonLeft : styles.arrowButtonRight,
        ]}
      >
        {({ hovered, pressed }) => (
          <View
            style={[
              styles.arrowButton,
              hovered && Platform.OS === 'web' && styles.arrowButtonHover,
              pressed && styles.arrowButtonPressed,
            ]}
          >
            <Text style={styles.arrowIcon}>{direction === 'left' ? '←' : '→'}</Text>
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.scrollViewWrapper}>
        {/* Left edge fade */}
        {canScrollLeft && <View style={[styles.edgeFade, styles.edgeFadeLeft]} pointerEvents="none" />}

        <ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEnabled={true}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={styles.scrollContent}
          style={styles.scrollView}
          decelerationRate="fast"
          snapToInterval={totalCardWidth}
          snapToAlignment="start"
        >
          {lessons.map((lesson, index) => (
            <View key={lesson.id} style={[styles.cardWrapper, index === 0 && styles.firstCard]}>
              <FeaturedLessonCard lesson={lesson} onStartLesson={onStartLesson} />
            </View>
          ))}
        </ScrollView>

        {/* Right edge fade */}
        {canScrollRight && <View style={[styles.edgeFade, styles.edgeFadeRight]} pointerEvents="none" />}

        {/* Arrow buttons overlay */}
        <ArrowButton direction="left" onPress={handleScrollLeft} visible={canScrollLeft} />
        <ArrowButton direction="right" onPress={handleScrollRight} visible={canScrollRight} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    position: 'relative',
  },
  scrollViewWrapper: {
    position: 'relative',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: 16,
    paddingRight: 16,
    paddingLeft: 4,
  },
  cardWrapper: {
    marginLeft: 16,
  },
  firstCard: {
    marginLeft: 0,
  },
  edgeFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 120,
    zIndex: 10,
    pointerEvents: 'none',
  },
  edgeFadeLeft: {
    left: 0,
    ...(Platform.OS === 'web'
      ? {
          background: 'linear-gradient(to right, rgba(255,255,255,0.95), transparent)',
        } as any
      : {
          backgroundColor: 'transparent',
        }),
  },
  edgeFadeRight: {
    right: 0,
    ...(Platform.OS === 'web'
      ? {
          background: 'linear-gradient(to left, rgba(255,255,255,0.95), transparent)',
        } as any
      : {
          backgroundColor: 'transparent',
        }),
  },
  arrowButtonWrapper: {
    position: 'absolute',
    top: '50%',
    marginTop: -40, // Half of wrapper height to center
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...(Platform.OS === 'web'
      ? {
          cursor: 'pointer',
        } as any
      : {}),
  },
  arrowButtonLeft: {
    left: 0,
  },
  arrowButtonRight: {
    right: 0,
  },
  arrowButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(128, 128, 128, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...(Platform.OS === 'web'
      ? {
          transition: 'all 0.2s ease',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        } as any
      : {
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }),
  },
  arrowButtonHover: {
    backgroundColor: 'rgba(100, 100, 100, 0.95)',
    transform: [{ scale: 1.08 }],
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0 6px 20px rgba(0, 0, 0, 0.35)',
        } as any
      : {}),
  },
  arrowButtonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  arrowIcon: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginTop: -3,
    ...(Platform.OS === 'web'
      ? {
          userSelect: 'none',
        } as any
      : {}),
  },
});
