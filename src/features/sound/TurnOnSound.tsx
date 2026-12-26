// Browsers block sound until the first click. This button appears while sound is blocked (spec section 15).
import { Button } from '../../ui/components/Button';
import { useSound } from './SoundContext';

export function TurnOnSound() {
  const sound = useSound();
  if (sound.unlocked) return null;
  return <Button size="small" onClick={() => void sound.unlock()}>Turn on sound</Button>;
}
