import { LessonConfig } from '../components/LessonTemplate';

export const BOILING_PASTA_LESSON: LessonConfig = {
  id: 'boiling-pasta',
  name: 'Boiling Pasta',
  description: 'Master a staple: perfectly al dente, every time.',
  icon: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=800&auto=format&fit=crop',
  steps: [
    {
      id: 'step-1',
      title: 'Fill Pot with Water',
      description: 'Fill a large pot with water and add a generous pinch of salt.',
      action: 'filling pot with water and adding salt',
      ingredients: ['water', 'salt'],
      image: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=800&auto=format&fit=crop',
    },
    {
      id: 'step-2',
      title: 'Bring to Boil',
      description: 'Bring water to a rolling boil over high heat.',
      action: 'bringing water to rolling boil',
      ingredients: ['water'],
      duration: '5-10 minutes',
    },
    {
      id: 'step-3',
      title: 'Add Pasta',
      description: 'Add pasta and stir to prevent sticking.',
      action: 'adding pasta to boiling water',
      ingredients: ['pasta'],
    },
    {
      id: 'step-4',
      title: 'Cook Pasta',
      description: 'Cook according to package directions until al dente (taste to check).',
      action: 'cooking pasta until al dente',
      ingredients: ['pasta'],
      duration: '8-12 minutes',
      tips: ['Taste test for doneness', 'Stir occasionally'],
    },
    {
      id: 'step-5',
      title: 'Reserve Water',
      description: 'Reserve a cup of pasta water, then drain pasta through a colander.',
      action: 'reserving pasta water and draining',
      ingredients: ['pasta water'],
    },
    {
      id: 'step-6',
      title: 'Toss with Sauce',
      description: 'Toss pasta with sauce, adding reserved water as needed to loosen.',
      action: 'tossing pasta with sauce',
      ingredients: ['pasta', 'sauce', 'pasta water'],
    },
  ],
  quiz: {
    question: 'True or False: Adding salt to water makes it take longer to boil.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'Correct! Salt raises boiling point slightly, so it takes longer to boil.',
  },
  badge: {
    name: 'Boiling Water',
    description: 'You\'ve mastered the art of boiling water!',
  },
};

export const BOILING_WATER_LESSON: LessonConfig = {
  id: 'boiling-water-basics',
  name: 'Boiling Water Basics',
  description: 'Learn the fundamentals of boiling water for cooking',
  steps: [
    {
      id: 'step-1',
      title: 'Choose the Right Pot',
      description: 'Select a pot that\'s large enough for your needs. A 2-quart pot works well for most tasks.',
      action: 'selecting appropriate cookware',
      tips: ['Use a pot with a tight-fitting lid', 'Stainless steel or enameled cast iron work best'],
    },
    {
      id: 'step-2',
      title: 'Add Water',
      description: 'Fill the pot with cold water. Use enough water to cover your ingredients plus 1-2 inches.',
      action: 'adding water to pot',
      ingredients: ['Water'],
      tips: ['Cold water boils faster than hot water', 'Don\'t overfill the pot'],
    },
    {
      id: 'step-3',
      title: 'Heat the Water',
      description: 'Place the pot on the stove over high heat. Cover with a lid to speed up the process.',
      action: 'heating water to boiling point',
      duration: '5-10 minutes',
      tips: ['Keep the lid on until water boils', 'Watch for steam escaping'],
    },
    {
      id: 'step-4',
      title: 'Recognize Boiling',
      description: 'Water is boiling when you see large bubbles rising rapidly to the surface.',
      action: 'identifying boiling water',
      tips: ['Large, rolling bubbles indicate a full boil', 'Small bubbles are just simmering'],
    },
  ],
  quiz: {
    question: 'What type of water boils faster?',
    options: ['Hot water', 'Cold water', 'Room temperature water', 'It doesn\'t matter'],
    correctAnswer: 'Cold water',
    explanation: 'Cold water actually boils faster because it has more dissolved oxygen, which helps heat transfer.',
  },
  badge: {
    name: 'Water Master',
    description: 'You\'ve mastered the basics of boiling water!',
  },
};

export const BOLOGNESE_PASTA_LESSON: LessonConfig = {
  id: 'bolognese-pasta',
  name: 'Classic Bolognese Pasta',
  description: 'Master the art of making authentic Italian bolognese sauce with pasta',
  icon: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=800&auto=format&fit=crop',
  steps: [
    {
      id: 'step-1',
      title: 'Prepare the Base',
      description: 'Finely dice 1 onion, 2 carrots, and 2 celery stalks. This is your soffritto - the flavor foundation.',
      action: 'preparing soffritto vegetables',
      ingredients: ['onion', 'carrots', 'celery'],
      duration: '10 minutes',
      tips: ['Cut vegetables into small, even pieces', 'This creates the flavor base for the sauce'],
    },
    {
      id: 'step-2',
      title: 'Brown the Meat',
      description: 'Heat olive oil in a large pot over medium-high heat. Add 1 lb ground beef and cook until browned, breaking it up with a spoon.',
      action: 'browning ground beef',
      ingredients: ['ground beef', 'olive oil'],
      duration: '8-10 minutes',
      tips: ['Don\'t stir too much - let it get a good sear', 'Break up large chunks as it cooks'],
    },
    {
      id: 'step-3',
      title: 'Add the Soffritto',
      description: 'Add the diced vegetables to the pot with the meat. Cook until softened, about 5-7 minutes.',
      action: 'cooking soffritto with meat',
      ingredients: ['onion', 'carrots', 'celery'],
      duration: '5-7 minutes',
      tips: ['Stir occasionally to prevent sticking', 'Vegetables should be translucent when done'],
    },
    {
      id: 'step-4',
      title: 'Add Wine and Reduce',
      description: 'Pour in 1 cup of red wine and let it simmer until reduced by half, about 5 minutes.',
      action: 'adding wine and reducing',
      ingredients: ['red wine'],
      duration: '5 minutes',
      tips: ['Use a good quality wine you\'d drink', 'The alcohol will cook off, leaving flavor'],
    },
    {
      id: 'step-5',
      title: 'Add Tomatoes and Simmer',
      description: 'Add 1 can crushed tomatoes, 2 tbsp tomato paste, and 1 cup beef stock. Bring to a boil, then reduce heat and simmer for 2-3 hours.',
      action: 'adding tomatoes and simmering sauce',
      ingredients: ['crushed tomatoes', 'tomato paste', 'beef stock'],
      duration: '2-3 hours',
      tips: ['Stir occasionally', 'Add more stock if it gets too thick', 'Low and slow is key'],
    },
    {
      id: 'step-6',
      title: 'Cook the Pasta',
      description: 'Bring a large pot of salted water to boil. Add 1 lb pasta and cook until al dente, about 8-10 minutes.',
      action: 'cooking pasta to al dente',
      ingredients: ['pasta', 'water', 'salt'],
      duration: '8-10 minutes',
      tips: ['Salt the water generously', 'Reserve some pasta water for the sauce'],
    },
    {
      id: 'step-7',
      title: 'Combine and Serve',
      description: 'Drain pasta, reserving 1 cup of pasta water. Toss pasta with bolognese sauce, adding pasta water as needed to create a silky texture.',
      action: 'combining pasta with bolognese sauce',
      ingredients: ['pasta', 'bolognese sauce', 'pasta water'],
      duration: '2-3 minutes',
      tips: ['The starchy pasta water helps bind the sauce', 'Serve immediately with grated parmesan'],
    },
  ],
  quiz: {
    question: 'What is the traditional meat used in authentic bolognese sauce?',
    options: ['Ground beef only', 'Ground pork only', 'Ground beef and pork', 'Ground turkey'],
    correctAnswer: 'Ground beef and pork',
    explanation: 'Authentic bolognese traditionally uses a combination of ground beef and pork for the best flavor and texture.',
  },
  badge: {
    name: 'Pasta Master',
    description: 'You\'ve mastered the art of authentic Italian bolognese!',
  },
};

export const SCRAMBLED_EGGS_LESSON: LessonConfig = {
  id: 'scrambled-eggs',
  name: 'Perfect Scrambled Eggs',
  description: 'Learn to make creamy, restaurant-quality scrambled eggs',
  steps: [
    {
      id: 'step-1',
      title: 'Prepare Ingredients',
      description: 'Crack eggs into a bowl and add a pinch of salt. Beat lightly with a fork.',
      action: 'preparing eggs and seasoning',
      ingredients: ['eggs', 'salt'],
    },
    {
      id: 'step-2',
      title: 'Heat Pan',
      description: 'Heat a non-stick pan over medium-low heat. Add butter and let it melt.',
      action: 'heating pan and melting butter',
      ingredients: ['butter'],
      duration: '2-3 minutes',
    },
    {
      id: 'step-3',
      title: 'Add Eggs',
      description: 'Pour beaten eggs into the pan. Let them sit for 30 seconds without stirring.',
      action: 'adding eggs to pan',
      ingredients: ['eggs'],
    },
    {
      id: 'step-4',
      title: 'Gentle Stirring',
      description: 'Using a rubber spatula, gently push the eggs from the edges toward the center.',
      action: 'gently stirring eggs',
      duration: '3-4 minutes',
      tips: ['Keep heat low', 'Stir slowly and gently'],
    },
    {
      id: 'step-5',
      title: 'Finish Cooking',
      description: 'Continue stirring until eggs are just set but still creamy. Remove from heat.',
      action: 'finishing scrambled eggs',
      tips: ['Eggs continue cooking off heat', 'Better to undercook than overcook'],
    },
  ],
  quiz: {
    question: 'What heat setting is best for scrambled eggs?',
    options: ['High heat', 'Medium-high heat', 'Medium-low heat', 'Low heat'],
    correctAnswer: 'Medium-low heat',
    explanation: 'Medium-low heat allows for gentle, even cooking and prevents the eggs from becoming rubbery.',
  },
  badge: {
    name: 'Egg Master',
    description: 'You\'ve mastered the art of scrambled eggs!',
  },
};

// Export all lessons for easy access
export const ALL_LESSONS = [
  BOILING_PASTA_LESSON,
  BOILING_WATER_LESSON,
  BOLOGNESE_PASTA_LESSON,
  SCRAMBLED_EGGS_LESSON,
];

// Helper function to get lesson by ID
export const getLessonById = (id: string): LessonConfig | undefined => {
  return ALL_LESSONS.find(lesson => lesson.id === id);
};
