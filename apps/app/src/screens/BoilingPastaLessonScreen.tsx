import React from 'react';
import { useRoute } from '@react-navigation/native';
import LessonPlayer from '../components/LessonPlayer';
import SpinningWaterDrop from '../components/SpinningWaterDrop'; // water drop glb
import SpinningPot from '../components/SpinningPot'; // Pot.obj + Pot.mtl
import SpinningObj from '../components/SpinningObj'; // spoon OBJ test
import SpinningModel from '../components/SpinningModel'; // generic model viewer
import LessonVideo from '../components/LessonVideo';
import ToolGrid from '../components/ToolGrid';

// Export lesson plan for use in dashboard
export const BOILING_PASTA_LESSON_PLAN = {
  id: 'boiling-pasta',
  title: '🍝 Boiling Pasta',
  subtitle: 'Master a staple: perfectly al dente, every single time.',
  icon: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=800&auto=format&fit=crop',
};

export default function BoilingPastaLessonScreen() {
  const route = useRoute<any>();
  const reset = !!route.params?.reset;
  // Use explicit frame heights per video; match first clip's ~390 height
  const videoHeightsFixed = [390, 390, 390];
  const lessonPlan = {
    ...BOILING_PASTA_LESSON_PLAN,
    steps: [
      { text: 'Gather your tools and prepare the pot.', tools: [
        { label: 'Pot', component: <SpinningModel /> },
        { label: 'Water', component: <SpinningWaterDrop /> },
        { label: 'Spoon', component: <SpinningObj /> },
      ] },
      {
        text: 'Fill ¾ of the pot with water, add salt, and bring to a boil.',
        videos: [
          require('../../assets/PastaFilling.mp4'),
          require('../../assets/PastaSalt_390.mp4'),
          require('../../assets/PastaBoiling_390.mp4'),
        ],
        videoHeights : videoHeightsFixed,
        videoAspectRatios: [0.65, 0.05, 0.25],
        reminders: [
          'Fill to 3/4 with water',
          'Add a generous pinch of salt',
          'Cover until rolling boil',
        ],
      },
      {
        text: 'Drop in the pasta carefully and stir.',
        videos: [
          require('../../assets/PastaDrop_390.mp4'),
          require('../../assets/PastaStir_390.mp4'),
        ],
        videoHeights: [390, 390],
        timerSeconds: 600,
        reminders: [
          'Make sure to add the pasta (read the cook time on the package)',
          'Stir the pasta frequently',
        ],
      },
      { text: 'Cook until al dente, then drain and serve.' },
    ],
    quiz: {
      question: 'True or False: Adding salt to water makes it take longer to boil.',
      options: ['True', 'False'],
      correct: 'True',
      explanation: 'Salt raises the boiling point slightly, so it takes longer.',
    },
    links: {
      video: 'https://www.youtube.com/watch?v=kieGBkOdyMU',
      learn: 'https://housing.utexas.edu/about-us/tips-boiling-water',
    },
    badgeImage: require('../../assets/BoilingPastaLessonBadge.png'),
    onSousChef: () => console.log('Chat with SousChef!'),
    onComplete: () => {}, // Removed alert - completion tracked in database
  };

  return <LessonPlayer lesson={lessonPlan} resetOnMount={reset} />;
}

