import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';

export { Ionicons };
export type IconName = ComponentProps<typeof Ionicons>['name'];
