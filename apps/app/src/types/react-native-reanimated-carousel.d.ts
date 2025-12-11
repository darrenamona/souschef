declare module 'react-native-reanimated-carousel' {
  import { Component } from 'react';
  import { ViewStyle } from 'react-native';

  export interface CarouselProps<T> {
    data: T[];
    renderItem: (info: { item: T; index: number }) => React.ReactElement;
    width: number;
    height: number;
    loop?: boolean;
    scrollAnimationDuration?: number;
    mode?: 'parallax' | 'horizontal-stack' | 'vertical-stack' | 'default';
    modeConfig?: {
      parallaxScrollingScale?: number;
      parallaxScrollingOffset?: number;
      [key: string]: any;
    };
    style?: ViewStyle;
    panGestureHandlerProps?: {
      activeOffsetX?: number[];
      [key: string]: any;
    };
    [key: string]: any;
  }

  export default class Carousel<T = any> extends Component<CarouselProps<T>> {}
}
