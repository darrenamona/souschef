import React from 'react';
import { View, Text, Dimensions, StyleSheet, Platform } from 'react-native';
import Carousel from 'react-native-snap-carousel';
import { WebView } from 'react-native-webview';
import type { WebViewProps } from 'react-native-webview';
import { WebView as RNWebView } from 'react-native-webview';

const { width } = Dimensions.get('window');

interface VideoCarouselProps {
  videos: Array<{ title: string; videoId: string }>;
}

export default function VideoCarousel({ videos }: VideoCarouselProps) {
  const renderItem = ({ item }: { item: { title: string; videoId: string } }) => {
    const videoUrl = `https://www.youtube.com/embed/${item.videoId}`;

    return (
      <View style={styles.slide}>
        {Platform.OS === 'web' ? (
          <iframe
            width="100%"
            height="200"
            src={videoUrl}
            style={styles.iframe as any}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={item.title}
          />
        ) : (
            <RNWebView
            style={styles.video}
            javaScriptEnabled
            domStorageEnabled
            source={{ uri: videoUrl }}
            />

        )}
        <Text style={styles.caption}>{item.title}</Text>
      </View>
    );
  };

  return (
    <Carousel
      data={videos}
      renderItem={renderItem}
      sliderWidth={width}
      itemWidth={width * 0.9}
      layout="default"
      inactiveSlideScale={0.95}
      inactiveSlideOpacity={0.8}
    />
  );
}

const styles = StyleSheet.create({
  slide: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  iframe: {
    borderRadius: 8,
  },
  caption: {
    marginTop: 10,
    fontSize: 14,
    textAlign: 'center',
    color: '#333',
  },
});
