export interface OnboardingSlide {
  id: number;
  title: string;
  description: string;
  image: any; // Image source
}

export const ONBOARDING_DATA: OnboardingSlide[] = [
  {
    id: 1,
    title: 'Welcome to Committee+',
    description: 'Manage your events and committees with ease. Streamline your organization\'s workflow with our powerful tools.',
    image: require('../assets/images/onboard1.png'),
  },
  {
    id: 2,
    title: 'Event Planning Made Simple',
    description: 'Create, organize, and track events effortlessly. From small meetings to large conferences, we\'ve got you covered.',
    image: require('../assets/images/onboard2.png'),
  },
  {
    id: 3,
    title: 'Team Collaboration',
    description: 'Work together seamlessly with your committee members. Assign tasks, share updates, and stay connected.',
    image: require('../assets/images/onboard3.png'),
  },
  {
    id: 4,
    title: 'Get Started Today',
    description: 'Join thousands of organizations already using Committee+ to streamline their event management.',
    image: require('../assets/images/onboard4.png'),
  },
];
