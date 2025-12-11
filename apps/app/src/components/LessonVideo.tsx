import React from 'react';
import { View, StyleSheet, LayoutChangeEvent } from 'react-native';
import { Video, ResizeMode } from 'expo-av';

type LessonVideoProps = {
  source: string | number;
  height?: number;
  aspectRatio?: number; // e.g., 1 for square
  fit?: ResizeMode; // contain | cover
  muted?: boolean; // default true
  innerScale?: number; // scales the video content inside the frame
};

export default function LessonVideo({ source, height = 220, aspectRatio, fit = ResizeMode.CONTAIN, muted = true, innerScale = 1 }: LessonVideoProps) {
  const video = React.useRef<Video>(null);
  const [dims, setDims] = React.useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== dims.w || height !== dims.h) setDims({ w: width, h: height });
  };

  return (
    <View onLayout={onLayout} style={[
      styles.container,
      aspectRatio ? { height: undefined as any, aspectRatio } : { height },
    ]}>
      <Video
        ref={video}
        source={typeof source === 'number' ? (source as any) : { uri: source as string }}
        style={[
          styles.video,
          innerScale !== 1 && dims.w && dims.h
            ? {
                transform: [
                  { translateX: (dims.w * (1 - innerScale)) / 2 },
                  { translateY: (dims.h * (1 - innerScale)) / 2 },
                  { scale: innerScale },
                ],
              }
            : null,
        ]}
        resizeMode={fit}
        shouldPlay
        isLooping={false}
        isMuted={muted}
        onPlaybackStatusUpdate={(status) => {
          if (status.didJustFinish) console.log('Video finished');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 350,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
