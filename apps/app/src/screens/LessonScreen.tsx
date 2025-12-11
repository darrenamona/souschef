import React from 'react';
import { useRoute, useNavigation } from '@react-navigation/native';
import LessonTemplate from '../components/LessonTemplate';
import { BOILING_WATER_LESSON } from '../data/lessons';

export default function LessonScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  
  // Get lesson from route params or use default
  const lessonConfig = route.params?.lesson || BOILING_WATER_LESSON;

  const handleComplete = () => {
    navigation.navigate('Dashboard');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <LessonTemplate
      config={lessonConfig}
      onComplete={handleComplete}
      onBack={handleBack}
    />
  );
}
