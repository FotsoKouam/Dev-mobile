import { ViroAnimations } from '@reactvision/react-viro';

ViroAnimations.registerAnimations({
  appear: { properties: { scaleX: 1, scaleY: 1, scaleZ: 1 }, duration: 350, easing: 'EaseOut' },
  arrowDown: { properties: { positionY: '-=0.08' }, duration: 450, easing: 'EaseInEaseOut' },
  arrowUp: { properties: { positionY: '+=0.08' }, duration: 450, easing: 'EaseInEaseOut' },
  bounce: [['arrowDown', 'arrowUp']],
  grow: { properties: { scaleX: 1.05, scaleY: 1.05 }, duration: 650, easing: 'EaseInEaseOut' },
  shrink: { properties: { scaleX: 1, scaleY: 1 }, duration: 650, easing: 'EaseInEaseOut' },
  pulse: [['grow', 'shrink']],
  rippleOut: { properties: { scaleX: 2.1, scaleY: 2.1, opacity: 0 }, duration: 1000, easing: 'EaseOut' },
});
