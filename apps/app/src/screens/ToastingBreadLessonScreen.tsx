import React from 'react';
import { useRoute } from '@react-navigation/native';
import LessonPlayer from '../components/LessonPlayer';
import SpinningCube from '../components/SpinningCube'; // placeholder for toaster, bread, etc.
import SpinningKnife from '../components/SpinningKnife'; // Knife GLB model
import SpinningModel from '../components/SpinningModel'; // placeholder for plate or toast model
import SpinningToaster from '../components/SpinningToaster'; // Toaster OBJ model
import SpinningToast from '../components/SpinningToast'; // Toast GLB model
import SpinningButter from '../components/SpinningButter'; // Butter (built-in geometry)

// Export lesson plan for use in dashboard
export const TOASTING_BREAD_LESSON_PLAN = {
  id: 'toasting-bread',
  title: '🍞 Toasting Bread',
  subtitle: 'Learn how to make golden, crispy toast — perfectly every time.',
  icon: 'https://media.istockphoto.com/id/1438150867/photo/slices-of-toasted-bread.jpg?s=612x612&w=0&k=20&c=pEBA47uo3AJPHrAvVjc1tM7KVJXJCe2wTgigNd-WX3k=',
};

export default function ToastingBreadLessonScreen() {
  const route = useRoute<any>();
  const reset = !!route.params?.reset;
  const videoHeightsFixed = [390, 390, 390];

  const lessonPlan = {
    ...TOASTING_BREAD_LESSON_PLAN,
    steps: [
      {
        text: 'Gather your tools and ingredients.',
        tools: [
          { label: 'Toaster', component: <SpinningToaster /> },
          { label: 'Bread', component: <SpinningToast /> },
          { label: 'Butter Knife', component: <SpinningKnife /> },
          { label: 'Butter', component: <SpinningButter /> },
        ],
      },
      {
        text: 'Place the bread slices in the toaster and set to medium heat.',
        videos: [
          require('../../assets/BreadToaster_390.mp4'),
          require('../../assets/ToastBread_390.mp4'),
        ],
        videoHeights: [390, 390],
        videoAspectRatios: [0.5, 0.5],
        reminders: [
          'Ensure the bread fits fully in the toaster slots',
          'Set toaster to a medium setting for even browning',
        ],
      },
      {
        text: 'Wait for the toast to pop up, then spread butter evenly.',
        videos: [
          require('../../assets/RemoveToast_390.mp4'),
          require('../../assets/ButterToast_390.mp4'),
        ],
        videoHeights: [390, 390],
        reminders: [
          'Be careful — toast is hot!',
          'Spread butter while toast is warm for easy melting',
        ],
      },
      {
        text: 'Cut in half if desired and serve warm.',
        videos: [require('../../assets/ToastCut_390.mp4')],
        videoHeights: [390],
        reminders: [
          'Use a bread knife for clean cuts',
          'Serve immediately for best texture',
        ],
      },
      {
        text: 'Congratulations! You have completed the toasting bread lesson.',
      },
    ],
    quiz: {
      question: 'True or False: Toast continues to brown after leaving the toaster.',
      options: ['True', 'False'],
      correct: 'True',
      explanation: 'Residual heat keeps cooking the toast briefly after it pops up.',
    },
    links: {
      video: 'https://www.youtube.com/watch?v=oqXy4n7y7Es',
      learn: 'https://www.thekitchn.com/how-to-make-toast-guide-22948876',
    },
    badgeImage: require('../../assets/ToastingBreadLessonPlan.png'),
    onSousChef: () => console.log('Chat with SousChef!'),
    onComplete: () => {}, // Removed alert - completion tracked in database
  };

  return <LessonPlayer lesson={lessonPlan} resetOnMount={reset} />;
}
