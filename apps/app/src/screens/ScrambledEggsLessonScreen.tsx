import React from 'react';
import { useRoute } from '@react-navigation/native';
import LessonPlayer from '../components/LessonPlayer';
import SpinningCube from '../components/SpinningCube';
import SpinningEgg from '../components/SpinningEgg';
import SpinningSpatula from '../components/SpinningSpatula';
import SpinningSaucePan from '../components/SpinningSaucePan';

// Export lesson plan for use in dashboard
export const SCRAMBLED_EGGS_LESSON_PLAN = {
  id: 'scrambled-eggs',
  title: '🥚 Scrambled Eggs',
  subtitle: 'Creamy, fluffy, and foolproof every time.',
  icon: 'https://media.istockphoto.com/id/1372280519/photo/eggs-being-boiled-in-boiling-water-in-a-pot.jpg?s=612x612&w=0&k=20&c=cvDccIbs2cYg2IDzQQWFpv8neL04-gIA2EmlaylHkPY=',
};

export default function ScrambledEggsLessonScreen() {
  const route = useRoute<any>();
  const reset = !!route.params?.reset;
  const videoHeightsFixed = [390, 390];

  const lessonPlan = {
    ...SCRAMBLED_EGGS_LESSON_PLAN,
    steps: [
      {
        text: 'Gather your tools and ingredients.',
        tools: [
          { label: 'Pan', component: <SpinningSaucePan /> },
          { label: 'Spatula', component: <SpinningSpatula /> },
          { label: 'Eggs', component: <SpinningEgg /> },
        ],
      },
      {
        text: 'Crack eggs gently to avoid shell fragments, then whisk until yolks and whites are fully combined.',
        videos: [
          require('../../assets/EggsCup_390.mp4'),
          require('../../assets/WhiskEggs_390.mp4'),
        ],
        videoHeights: videoHeightsFixed,
        videoAspectRatios: [0.5, 0.5],
        reminders: [
          'Crack eggs gently to avoid shell fragments',
          'Whisk until yolks and whites are fully combined',
          'Season with salt and pepper to taste',
        ],
      },
      {
        text: 'Heat butter in a pan on low heat and pour in the eggs.',
        videos: [
          require('../../assets/HeatPan_390.mp4'),
          require('../../assets/ButterPan_390.mp4'),
        ],
        videoHeights: [390, 390],
        reminders: [
          'Use low heat for creamy texture',
          'Add a small pat of butter before pouring in eggs',
        ],
      },
      {
        text: 'Gently stir and fold until just set. Remove from heat immediately.',
        videos: [
          require('../../assets/EggsPan_390.mp4'),
          require('../../assets/SpatulaEggs_390.mp4'),
          require('../../assets/FinishedEggs_390.mp4'),
        ],
        videoHeights: [390, 390, 390],
        reminders: [
          'Pour whisked eggs once butter is fully melted',
          'Keep stirring slowly with a spatula',
          'Remove from heat before fully solid -- residual heat finishes the cook',
        ],
      },
      { text: 'Season lightly with salt and pepper, then serve warm.' },
    ],
    quiz: {
      question: 'True or False: You should cook scrambled eggs on high heat for best results.',
      options: ['True', 'False'],
      correct: 'False',
      explanation: 'Low heat prevents overcooking and keeps the eggs creamy.',
    },
    links: {
      video: 'https://www.youtube.com/watch?v=PUP7U5vTMM0',
      learn: 'https://www.seriouseats.com/perfect-scrambled-eggs-recipe-5188949',
    },
    badgeImage: require('../../assets/ScrambledEggsLessonPlan.png'),
    onSousChef: () => console.log('Chat with SousChef!'),
    onComplete: () => {}, // Removed alert - completion tracked in database
  };

  return <LessonPlayer lesson={lessonPlan} resetOnMount={reset} />;
}




