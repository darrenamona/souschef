import React from 'react';
import { View, Text, StyleSheet, Linking, Platform } from 'react-native';

interface VideoListProps {
  videos: Array<{ title: string; videoId: string }>;
}

export default function VideoList({ videos }: VideoListProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.header}>🎥 Helpful Videos</Text>

      {videos.map((video, index) => {
        const safeId = video.videoId || '';
        const videoUrl = `https://www.youtube.com/embed/${safeId}`;
        const watchUrl = `https://www.youtube.com/watch?v=${safeId}`;

        return (
          <View key={index} style={styles.videoCard}>
            <Text style={styles.videoTitle}>{video.title}</Text>

            {Platform.OS === 'web' ? (
              <View style={styles.videoWrapper}>
                <iframe
                  src={`${videoUrl}?autoplay=0&modestbranding=1&rel=0`}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    borderRadius: 8,
                  }}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  title={video.title}
                />
              </View>
            ) : (
              <Text
                style={styles.link}
                onPress={() => Linking.openURL(watchUrl)}
              >
                🔗 Watch on YouTube
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    alignItems: 'center',
  },
  header: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    color: '#ef4444',
    textAlign: 'center',
  },
  videoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    alignItems: 'center',
    width: '90%',
    maxWidth: 600,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
    color: '#333',
  },
  videoWrapper: {
    width: '100%',
    aspectRatio: 16 / 9,
    maxWidth: 500,
    borderRadius: 8,
    overflow: 'hidden',
  },
  link: {
    textAlign: 'center',
    color: '#2563eb',
    fontWeight: '600',
    textDecorationLine: 'underline',
    fontSize: 16,
    marginTop: 8,
  },
});
