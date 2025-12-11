import React from 'react';
import { useRoute } from '@react-navigation/native';
import LessonPlayer from '../components/LessonPlayer';
import SpinningSaucePan from '../components/SpinningSaucePan'; // SaucePan for sauce
import SpinningWaterDrop from '../components/SpinningWaterDrop'; // Water drop
import SpinningObj from '../components/SpinningObj'; // spoon OBJ test (default for items without models)
import SpinningModel from '../components/SpinningModel'; // Pot GLB with correct positioning
import SpinningKnife from '../components/SpinningKnife'; // Knife GLB model
import SpinningOnion from '../components/SpinningOnion'; // Onion GLB model
import SpinningTomato from '../components/SpinningTomato'; // Tomato GLB model
import SpinningCarrot from '../components/SpinningCarrot'; // Carrot block
import SpinningBroccoli from '../components/SpinningBroccoli'; // Broccoli stand-in
import SpinningReusableBottle from '../components/SpinningReusableBottle'; // Olive oil bottle
import SpinningGroundBeef from '../components/SpinningGroundBeef'; // Pink rice proxy
import SpinningRedWineBottle from '../components/SpinningRedWineBottle'; // Red wine bottle
import SpinningTomatoPaste from '../components/SpinningTomatoPaste'; // Tomato paste cylinder
import SpinningBeefStockBottle from '../components/SpinningBeefStockBottle'; // Brown bottle for stock
import SpinningSalt from '../components/SpinningSalt'; // Salt cylinder
import SpinningSpaghetti from '../components/SpinningSpaghetti'; // Spaghetti model

// Export lesson plan for use in dashboard
export const BOLOGNESE_PASTA_LESSON_PLAN = {
  id: 'bolognese-pasta',
  title: '🍝 Bolognese Pasta',
  subtitle: 'Master the art of making authentic Italian bolognese sauce with pasta',
  icon: 'https://media.istockphoto.com/id/527439685/photo/spaghetti-bolognese.jpg?s=612x612&w=0&k=20&c=LaPTAxoP3HbQ6qHIWWfTRNxYCFQYNUU6EWMCCXP0iYk=',
};

export default function BolognesePastaLessonScreen() {
  const route = useRoute<any>();
  const reset = !!route.params?.reset;
  const videoHeightsFixed = [390, 390];

  const lessonPlan = {
    ...BOLOGNESE_PASTA_LESSON_PLAN,
    steps: [
      // STEP 1: Gather ingredients and tools for the soffritto section
      {
        text: 'Gather everything you need for the soffritto (the flavor base):',
        tools: [
          { label: 'Pot', component: <SpinningSaucePan /> },
          { label: 'Knife', component: <SpinningKnife /> },
          { label: 'Onion', component: <SpinningOnion /> },
          { label: 'Carrots', component: <SpinningCarrot /> },
          { label: 'Celery', component: <SpinningBroccoli /> },
          { label: 'Olive Oil', component: <SpinningReusableBottle /> },
        ],
      },
      // STEP 2: Dice the vegetables and heat the oil
      {
        text: 'Dice the vegetables and prepare the pot.',
        reminders: [
          'Dice the onion into small, even pieces',
          'Dice the carrots into small, even pieces',
          'Dice the celery stalks into small, even pieces',
          'Heat 2 tablespoons of olive oil in a large pot over medium-high heat',
        ],
        videos: [
          require('../../assets/CuttingOnion_390.mp4'),
          require('../../assets/CutCarrot_390.mp4'),
          require('../../assets/CuttingCelery_390.mp4'),
          require('../../assets/OliveOil2TBSPBolognese_390.mp4'),
        ],
        videoHeights: [390, 390, 390, 390],
      },
      // STEP 3: Cook the vegetables (separate step with timer)
      {
        text: 'Add the diced vegetables to the pot and cook until softened, about 5-7 minutes, stirring occasionally.',
        timerSeconds: 420, // 7 minutes
        reminders: [
          'Add diced vegetables to the pot with heated oil',
          'Stir occasionally to prevent sticking',
          'Cook until vegetables are softened and translucent',
        ],
        videos: [
          require('../../assets/VegetablesDrop_390.mp4'),
          require('../../assets/StirBolognese_390.mp4'),
          require('../../assets/BologneseSauteed_390.mp4'),
        ],
        videoHeights: [390, 390, 390],
      },
      // STEP 4: Gather ingredients for meat and sauce section
      {
        text: 'Gather everything you need for the meat and sauce:',
        tools: [
          { label: 'Ground Beef', component: <SpinningGroundBeef /> },
          { label: 'Red Wine', component: <SpinningRedWineBottle /> },
          { label: 'Crushed Tomatoes', component: <SpinningTomato /> },
          { label: 'Tomato Paste', component: <SpinningTomatoPaste /> },
          { label: 'Beef Stock', component: <SpinningBeefStockBottle /> },
        ],
      },
      // STEP 5: Add and brown the meat
      {
        text: 'Add 1 lb ground beef to the pot with the vegetables. Cook until browned, breaking it up with a spoon, about 8-10 minutes.',
        timerSeconds: 600, // 10 minutes
        reminders: [
          'Add 1 lb ground beef to the pot',
          'Break up the meat with a spoon as it cooks',
          'Cook until fully browned with no pink remaining',
        ],
        videos: [
          require('../../assets/AddBeefToBologneseVegetables_390.mp4'),
          require('../../assets/BologneseBeef_390.mp4'),
        ],
        videoHeights: videoHeightsFixed,
      },
      // STEP 6: Add wine and reduce
      {
        text: 'Pour in 1 cup of red wine and let it simmer until reduced by half, about 5 minutes.',
        timerSeconds: 300, // 5 minutes
        reminders: [
          'Pour in 1 cup of red wine',
          'Let it simmer without covering',
          'Wait until liquid is reduced by half',
        ],
        videos: [
          require('../../assets/WineBolognese_390.mp4'),
          require('../../assets/BologneseReduce_390.mp4'),
        ],
        videoHeights: videoHeightsFixed,
      },
      // STEP 7: Add tomatoes and simmer
      {
        text: 'Add 1 can crushed tomatoes, 2 tbsp tomato paste, and 1 cup beef stock. Bring to a boil, then reduce heat and simmer for 2-3 hours, stirring occasionally.',
        timerSeconds: 7200, // 2 hours (user can adjust)
        reminders: [
          'Add 1 can crushed tomatoes',
          'Add 2 tbsp tomato paste',
          'Add 1 cup beef stock',
          'Bring to a boil',
          'Reduce heat to low and simmer',
          'Stir occasionally to prevent sticking',
        ],
        videos: [
          require('../../assets/TomatoBolognese_390.mp4'),
          require('../../assets/TomatoPasteIntoBologneseSauce_390.mp4'),
          require('../../assets/BeefBroth_390.mp4'),
          require('../../assets/LowerBolognese_390.mp4'),
        ],
        videoHeights: [390, 390, 390, 390],
      },
      // STEP 8: Gather pasta ingredients
      {
        text: 'Gather everything you need for the pasta:',
        tools: [
          { label: 'Pot', component: <SpinningModel /> },
          { label: 'Water', component: <SpinningWaterDrop /> },
          { label: 'Pasta', component: <SpinningSpaghetti /> },
          { label: 'Salt', component: <SpinningSalt /> },
          { label: 'Spoon', component: <SpinningObj /> },
        ],
      },
      // STEP 8: Prepare the pasta water
      {
        text: 'Prepare the pasta water.',
        reminders: [
          'Fill a large pot ¾ full with water and add salt',
          'Bring the water to a rolling boil over high heat',
          'Add 1 lb pasta to the boiling water and stir',
        ],
        videos: [
          require('../../assets/WaterPasta_390.mp4'), // Filling pot
          require('../../assets/RollBoil_390.mp4'), // Rolling boil
          require('../../assets/SpaghettiBoil_390.mp4'), // Adding pasta
        ],
        videoHeights: [390, 390, 390],
      },
      // STEP 10: Cook the pasta
      {
        text: 'Cook the pasta according to package directions until al dente, about 8-10 minutes, stirring occasionally.',
        timerSeconds: 600, // 10 minutes
        reminders: [
          'Check package for recommended cooking time',
          'Stir pasta occasionally to prevent sticking',
          'Taste pasta to check for al dente texture',
        ],
        videos: [
          require('../../assets/SpaghettiInstructions_390.mp4'),
          require('../../assets/AlDente_390.mov'),
        ],
        videoHeights: [390, 390],
      },
      // STEP 11: Combine and serve
      {
        text: 'Reserve 1 cup of pasta water, then drain the pasta. Combine the pasta with the bolognese sauce, adding reserved pasta water as needed to create a silky texture. Serve immediately with grated parmesan.',
        reminders: [
          'Reserve 1 cup of pasta water before draining',
          'Drain the pasta',
          'Combine pasta with bolognese sauce',
          'Add reserved pasta water as needed for silky texture',
          'Serve immediately with grated parmesan',
        ],
        videos: [
          require('../../assets/ScoupWater_390.mov'),
          require('../../assets/DrainPasta_390.mov'),
          require('../../assets/PlatingBolognese_390.mov'),
          require('../../assets/PlateBolognese_390.mov'),
          require('../../assets/ParmesanBolognese_390.mov'),
        ],
        videoHeights: [390, 390, 390, 390, 390],
      },
      // STEP 12: Finish
      {
        text: 'You\'ve completed the lesson! Enjoy your homemade bolognese pasta.',
      },
    ],
    quiz: {
      question: 'What is the traditional meat used in authentic bolognese sauce?',
      options: ['Ground beef only', 'Ground pork only', 'Ground beef and pork', 'Ground turkey'],
      correct: 'Ground beef and pork',
      explanation: 'Authentic bolognese traditionally uses a combination of ground beef and pork for the best flavor and texture.',
    },
    links: {
      video: 'https://www.youtube.com/results?search_query=authentic+bolognese+sauce',
      learn: 'https://en.wikipedia.org/wiki/Bolognese_sauce',
    },
    badgeImage: require('../../assets/BolognesePastaLessonPlan.png'),
    onSousChef: () => console.log('Chat with SousChef!'),
    onComplete: () => {}, // Removed alert - completion tracked in database
  };

  return <LessonPlayer lesson={lessonPlan} resetOnMount={reset} />;
}
