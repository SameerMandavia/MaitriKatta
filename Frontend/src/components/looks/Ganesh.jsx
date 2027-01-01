import { Air, Ground } from './parts.jsx';
import { temple } from './skylines.js';
import { Falling, Garlands, Lights } from './things.jsx';

/** Strings of marigolds and falling petals over the temples. */
export default function Ganesh() {
  return (
    <>
      <Ground colours={['#f58a4c', '#ffae74', '#ffd6b0']} shape={temple} />
      <Air>
        <Lights colour="#ffcf6b" />
        <Falling count={16} slowest={16} styleOf={(i) => ({ backgroundColor: ['#ffb31a', '#ff8a2a', '#ffe27a', '#ff5f6a'][i % 4] })} className="h-2 w-2.5 rounded-[100%_0] lg:h-2.5 lg:w-3.5" />
        <Garlands />
      </Air>
    </>
  );
}
