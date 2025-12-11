import React from 'react';
import { useRoute } from '@react-navigation/native';
import LessonPlayer from '../components/LessonPlayer';
import SpinningCube from '../components/SpinningCube'; // placeholder for rice, etc.
import SpinningObj from '../components/SpinningObj';   // placeholder for measuring cup and spoon
import SpinningModel from '../components/SpinningModel'; // Pot GLB with correct positioning
import SpinningRice from '../components/SpinningRice'; // Rice GLB model
import SpinningMeasuringCup from '../components/SpinningMeasuringCup'; // MeasuringCup GLB model

// Export lesson plan for use in dashboard
export const COOKING_RICE_LESSON_PLAN = {
  id: 'cooking-rice',
  title: '🍚 Cooking Rice',
  subtitle: 'Master fluffy, perfectly cooked rice every time.',
  icon: 'https://media.istockphoto.com/id/1281781733/photo/earthenware-pot-rice.jpg?s=612x612&w=0&k=20&c=ZFjpYGyBfLJ6mwBHBXJUcuKSsOjQ_l9a8i-i8XYTWag=',
};

export default function CookingRiceLessonScreen() {
  const route = useRoute<any>();
  const reset = !!route.params?.reset;
  const videoHeightsFixed = [390, 390, 390];

  const lessonPlan = {
    ...COOKING_RICE_LESSON_PLAN,
    steps: [
      {
        text: 'Gather your tools and ingredients.',
        tools: [
          { label: 'Pot', component: <SpinningModel /> },
          { label: 'Rice', component: <SpinningRice /> },
          { label: 'Measuring Cup', component: <SpinningMeasuringCup /> },
          { label: 'Spoon', component: <SpinningObj /> },
        ],
      },
      {
        text: 'Rinse the rice in cold water until it runs clear.',
        videos: [
          require('../../assets/WashRice_390.mp4'),
        ],
        videoHeights: [390],
        reminders: [
          'Use a fine mesh strainer or swirl by hand in a bowl',
          'Rinse 2–3 times to remove excess starch',
        ],
      },
      {
        text: 'Add rice and water (1:2 ratio) to the pot and bring to a boil.',
        videos: [
          require('../../assets/WaterRice_390.mp4'),
          require('../../assets/BoilRice_390.mp4'),
        ],
        videoHeights: [390, 390],
        reminders: [
          'Use 1 cup of rice to 2 cups of water',
          'Do not stir once boiling starts',
        ],
      },
      {
        text: 'Reduce heat to low, cover, and simmer for 15 minutes.',
        videos: [require('../../assets/RiceLid_390.mp4')],
        videoHeights: [390],
        reminders: [
          'Keep the lid closed to trap steam',
          'Avoid lifting the lid during cooking',
        ],
        timerSeconds: 900, // 15 minutes
      },
      {
        text: 'Remove from heat and let sit for 5 minutes before fluffing with a fork.',
        videos: [
          require('../../assets/RiceCooked_390.mp4'),
          require('../../assets/FluffRice_390.mp4'),
        ],
        videoHeights: [390, 390],
        reminders: [
          'Resting allows moisture to redistribute evenly',
          'Fluff gently to separate grains',
        ],
      },
      {
        text: 'Congratulations! You have completed the cooking rice lesson.',
      },
    ],
    quiz: {
      question: 'What is the typical rice-to-water ratio for cooking white rice?',
      options: ['1:1', '1:2', '1:3'],
      correct: '1:2',
      explanation: 'Using twice as much water as rice ensures even cooking and proper absorption.',
    },
    links: {
      video: 'https://www.youtube.com/watch?v=4bypX-vjA7Y',
      learn: 'https://www.seriouseats.com/how-to-cook-rice-on-the-stove',
    },
    badgeImage: require('../../assets/PreparingRiceLessonPlan.png'),
    onSousChef: () => console.log('Chat with SousChef!'),
    onComplete: () => {}, // Removed alert - completion tracked in database
  };

  return <LessonPlayer lesson={lessonPlan} resetOnMount={reset} />;
}
