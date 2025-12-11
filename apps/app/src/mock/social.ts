export type MockUser = {
  id: string;
  username: string;
  fullName: string;
  bio?: string;
  avatarUrl?: string;
  followers: number;
  following: number;
  dishes: number;
  lessons: string[];
};

export type MockPost = { id: string; userId: string; image: string; caption?: string };
export type MockMessage = { id: string; senderId: string; recipientId: string; content: string; createdAt: number };

// In-memory mock store (persists during session)
const users: MockUser[] = [
  { id: 'u_me', username: 'me', fullName: 'You', bio: 'Aspiring home chef', followers: 12, following: 18, dishes: 7, lessons: ['Boiling Basics'] },
  { id: 'u_alex', username: 'alex', fullName: 'Alex Haas', bio: 'Sauce enthusiast', followers: 233, following: 145, dishes: 54, lessons: ['Knife Skills', 'Sauces 101'] },
  { id: 'u_ryan', username: 'rdlekuch1', fullName: 'Ryan', bio: 'Pasta pro', followers: 512, following: 201, dishes: 88, lessons: ['Boiling Basics', 'Seasoning Secrets'] },
  { id: 'u_sam', username: 'sam_cooks', fullName: 'Sam', bio: 'Baking weekend warrior', followers: 97, following: 80, dishes: 22, lessons: ['Baking 101'] },
];

const posts: MockPost[] = [
  { id: 'p1', userId: 'u_ryan', image: 'https://images.unsplash.com/photo-1526312426976-593c2b99977a?q=80&w=1200&auto=format&fit=crop', caption: 'Al dente perfection' },
  { id: 'p2', userId: 'u_alex', image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1200&auto=format&fit=crop' },
  { id: 'p3', userId: 'u_sam', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=1200&auto=format&fit=crop' },
];

let messages: MockMessage[] = [
  { id: 'm1', senderId: 'u_me', recipientId: 'u_ryan', content: 'Hey! Loved your pasta post.', createdAt: Date.now() - 1000 * 60 * 60 },
  { id: 'm2', senderId: 'u_ryan', recipientId: 'u_me', content: 'Thanks! Any tips for sauce?', createdAt: Date.now() - 1000 * 60 * 50 },
];

export function currentUserId(): string { return 'u_me'; }

export function searchUsers(query: string): MockUser[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return users.filter(u => u.username.toLowerCase().includes(q)).slice(0, 10);
}

export function getUserById(id: string): MockUser | undefined { return users.find(u => u.id === id); }
export function getUserByUsername(username: string): MockUser | undefined { return users.find(u => u.username.toLowerCase() === username.toLowerCase()); }
export function getUserPosts(userId: string): MockPost[] { return posts.filter(p => p.userId === userId); }
export function getUserLessons(userId: string): string[] { return getUserById(userId)?.lessons || []; }

export function getRecentChats(forUserId: string): MockUser[] {
  const partners = new Set<string>();
  messages.forEach(m => { if (m.senderId === forUserId) partners.add(m.recipientId); if (m.recipientId === forUserId) partners.add(m.senderId); });
  return Array.from(partners).map(id => getUserById(id)!).filter(Boolean);
}

export function getConversation(a: string, b: string): MockMessage[] {
  return messages
    .filter(m => (m.senderId === a && m.recipientId === b) || (m.senderId === b && m.recipientId === a))
    .sort((x, y) => x.createdAt - y.createdAt);
}

export function sendMessage(from: string, to: string, content: string): MockMessage {
  const m: MockMessage = { id: 'm' + (messages.length + 1), senderId: from, recipientId: to, content, createdAt: Date.now() };
  messages = [...messages, m];
  return m;
}

