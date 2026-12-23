export type MascotMood =
  | 'idle'
  | 'curious'
  | 'thinking'
  | 'happy'
  | 'dance'
  | 'sad'
  | 'wave'
  | 'beat'
  | 'run';

export type MascotCorner = 'bottom-right' | 'bottom-left';

export interface MascotTimerState {
  active: boolean;
  secondsLeft: number;
  totalSeconds: number;
}

export interface MascotState {
  mood: MascotMood;
  message: string | null;
  visible: boolean;
  corner: MascotCorner;
  timer: MascotTimerState;
}
