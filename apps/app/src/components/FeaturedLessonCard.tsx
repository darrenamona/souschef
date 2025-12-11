import React, { useState } from 'react';
import { View, Text, Pressable, Image, StyleSheet, Platform } from 'react-native';
import { BRAND } from '../lib/layout';

export interface FeaturedLesson {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  completedCount?: number;
  isCompleted?: boolean;
}

interface FeaturedLessonCardProps {
  lesson: FeaturedLesson;
  onStartLesson: (lesson: FeaturedLesson) => void;
}

export const FeaturedLessonCard: React.FC<FeaturedLessonCardProps> = ({ lesson, onStartLesson }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const cardRef = React.useRef<any>(null);

  const isExpanded = isHovered || isFocused;

  // Use native mouse events for more reliable hover detection on web
  React.useEffect(() => {
    if (Platform.OS !== 'web' || !cardRef.current) return;

    const element = cardRef.current;

    const handleMouseEnter = () => setIsHovered(true);
    const handleMouseLeave = () => setIsHovered(false);

    element.addEventListener('mouseenter', handleMouseEnter);
    element.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      element.removeEventListener('mouseenter', handleMouseEnter);
      element.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  // Format completion count (e.g., 1234 -> 1.2K, 1234567 -> 1.2M)
  const formatCount = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  return (
    <Pressable
      ref={cardRef}
      onPress={() => onStartLesson(lesson)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={styles.card}
    >
      {/* Main image */}
      <Image
        source={{ uri: lesson.imageUrl }}
        style={[styles.image, isExpanded && styles.imageExpanded]}
        resizeMode="cover"
      />

      {/* Backdrop blur overlay - only visible when NOT expanded */}
      {!isExpanded && <View style={styles.backdrop} />}

      {/* Content section - positioned absolutely at bottom when not expanded */}
      <View
        style={[styles.section, !isExpanded && styles.sectionCollapsed]}
        pointerEvents="box-none"
      >
        <Text
          style={[styles.title, isExpanded && styles.titleExpanded]}
          pointerEvents="none"
        >
          {lesson.title}
        </Text>
        <Text
          style={[styles.description, isExpanded && styles.descriptionExpanded]}
          pointerEvents="none"
        >
          {lesson.description}
        </Text>
        <View
          style={[styles.buttonContainer, isExpanded && styles.buttonContainerExpanded]}
          pointerEvents={isExpanded ? 'auto' : 'none'}
        >
          {lesson.completedCount !== undefined && (
            <View style={[styles.completionTag, isExpanded && styles.completionTagExpanded]}>
              <Text style={styles.completionIcon}>✓</Text>
              <Text style={styles.completionText}>{formatCount(lesson.completedCount)}</Text>
            </View>
          )}
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onStartLesson(lesson);
            }}
            style={({ pressed }) => [
              styles.button,
              lesson.isCompleted && styles.buttonCompleted,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.buttonText}>
              {lesson.isCompleted ? 'Replay Lesson' : 'Start Lesson'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 28, // 32 * 0.875
    padding: 7,       // 8 * 0.875
    width: 280,       // 320 * 0.875
    height: 420,      // 480 * 0.875
    overflow: 'hidden',
    position: 'relative',
    fontFamily: Platform.select({
      ios: 'System',
      android: 'Roboto',
      default: 'Lato, Montserrat, Helvetica, Arial, sans-serif',
    }),
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 3.5px 16px rgba(0,0,0,0.06)' } as any) // Scaled shadow
      : { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 7 }),
  },
  backdrop: {
    position: 'absolute',
    width: 'calc(100% - 14px)' as any, // 16 * 0.875
    height: '40%',
    bottom: 7,   // 8 * 0.875
    left: 7,     // 8 * 0.875
    right: 7,    // 8 * 0.875
    borderRadius: 21, // 24 * 0.875
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(14px)',        // 16 * 0.875
          WebkitBackdropFilter: 'blur(14px)',
          maskImage: 'linear-gradient(transparent, rgba(0,0,0,1) 60%)',
          WebkitMaskImage: 'linear-gradient(transparent, rgba(0,0,0,1) 60%)',
        } as any)
      : { backgroundColor: 'rgba(0,0,0,0.4)' }),
  },
  image: {
    width: '100%',
    aspectRatio: 2 / 3,
    borderRadius: 21, // 24 * 0.875
    backgroundColor: '#eee',
    ...(Platform.OS === 'web' ? { transition: 'aspect-ratio 0.25s, object-position 0.25s' } as any : {}),
    ...(Platform.OS === 'web' ? { objectPosition: '50% 5%' } as any : {}),
  },
  imageExpanded: {
    aspectRatio: 1 / 1,
    ...(Platform.OS === 'web' ? { objectPosition: '50% 10%' } as any : {}),
  },
  section: {
    position: 'absolute',
    left: 14,    // 16 * 0.875
    right: 14,   // 16 * 0.875
    bottom: 10.5,   // 12 * 0.875
    display: 'flex',
    flexDirection: 'column',
    ...(Platform.OS === 'web' ? { transition: 'bottom 0.25s ease, left 0.25s ease, right 0.25s ease' } as any : {}),
  },
  sectionCollapsed: {
    bottom: -17.5, // -20 * 0.875 - Adjust this value to move title up/down when not hovering (higher = further up)
    left: 26.25,  // 30 * 0.875 - Adjust this value to move title left/right when not hovering (higher = further right)
    right: 17.5,   // 20 * 0.875 - Keep same as left to center, or adjust for asymmetric positioning
  },
  title: {
    fontSize: 19.25, // 22 * 0.875
    fontWeight: '900',
    color: '#fff',
    marginBottom: 0,
    opacity: 1,
    lineHeight: 22.75, // 26 * 0.875
    // Prevent text wrapping changes during animation
    ...(Platform.OS === 'web' ? {
      transition: 'color 0.25s ease',
      textShadow: '0 1.75px 7px rgba(0,0,0,0.3)', // Scaled shadow
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    } as any : { numberOfLines: 1 }),
  },
  titleExpanded: {
    opacity: 1,
    color: '#000',
    marginBottom: 7, // 8 * 0.875
    ...(Platform.OS === 'web' ? {
      textShadow: 'none',
      whiteSpace: 'normal',
      overflow: 'visible',
    } as any : {}),
  },
  description: {
    fontSize: 12.25, // 14 * 0.875
    lineHeight: 15.75, // 18 * 0.875
    color: '#666',
    opacity: 0,
    margin: 0,
    maxHeight: 0,
    overflow: 'hidden',
    transform: [{ translateY: 87.5 }], // 100 * 0.875
    ...(Platform.OS === 'web' ? { transition: 'margin-bottom 0.25s, opacity 1s 0.2s, transform 0.25s 0.2s, max-height 0.3s' } as any : {}),
  },
  descriptionExpanded: {
    opacity: 1,
    marginBottom: 7, // 8 * 0.875
    maxHeight: 87.5,   // 100 * 0.875
    transform: [{ translateY: 0 }],
  },
  buttonContainer: {
    flex: 1,
    alignItems: 'flex-end',
    display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
    opacity: 0,
    marginTop: 7, // 8 * 0.875
    transform: [{ translateY: 87.5 }], // 100 * 0.875
    // Fade out quickly when unhover (0.2s), fade in slower when hover (0.5s delayed)
    ...(Platform.OS === 'web' ? { transition: 'transform 0.2s, opacity 0.2s' } as any : {}),
  },
  buttonContainerExpanded: {
    opacity: 1,
    transform: [{ translateY: 0 }],
    // Fade in with delay when hovering to let other animations settle
    ...(Platform.OS === 'web' ? { transition: 'transform 0.25s 0.2s, opacity 0.5s 0.2s' } as any : {}),
  },
  completionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5.25,         // 6 * 0.875
    paddingVertical: 7,   // 8 * 0.875
    paddingHorizontal: 10.5, // 12 * 0.875
    borderRadius: 17.5,     // 20 * 0.875
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignSelf: 'center',
    opacity: 0,
    // Fade out quickly when unhover (0.2s), fade in with delay when hover (0.5s)
    ...(Platform.OS === 'web' ? { transition: 'opacity 0.2s' } as any : {}),
  },
  completionTagExpanded: {
    opacity: 1,
    ...(Platform.OS === 'web' ? { transition: 'opacity 0.5s 0.25s' } as any : {}),
  },
  completionIcon: {
    fontSize: 12.25, // 14 * 0.875
    color: '#000',
  },
  completionText: {
    fontSize: 12.25, // 14 * 0.875
    fontWeight: '700',
    color: '#000',
  },
  button: {
    borderRadius: 14,      // 16 * 0.875
    fontSize: 12.25,        // 14 * 0.875
    paddingVertical: 8.75,  // 10 * 0.875
    paddingHorizontal: 17.5, // 20 * 0.875
    backgroundColor: BRAND,
    ...(Platform.OS === 'web' ? { transition: 'background-color 0.33s' } as any : {}),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    color: '#000',
    ...(Platform.OS === 'web'
      ? { cursor: 'pointer' } as any
      : {}),
  },
  buttonCompleted: {
    backgroundColor: '#16a34a', // Green for completed/replay
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12.25, // 14 * 0.875
  },
});
