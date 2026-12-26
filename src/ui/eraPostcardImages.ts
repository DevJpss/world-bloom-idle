import era00 from '../assets/art/postcards/era-00.webp';
import era01 from '../assets/art/postcards/era-01.webp';
import era02 from '../assets/art/postcards/era-02.webp';
import era03 from '../assets/art/postcards/era-03.webp';
import era04 from '../assets/art/postcards/era-04.webp';
import era05 from '../assets/art/postcards/era-05.webp';
import era06 from '../assets/art/postcards/era-06.webp';
import era07 from '../assets/art/postcards/era-07.webp';
import era08 from '../assets/art/postcards/era-08.webp';
import era09 from '../assets/art/postcards/era-09.webp';

/** Postais 3D das eras 0..9 (renderizados no Blender por scripts/art/blender_postcards.py). */
export const ERA_POSTCARD_IMAGES: readonly string[] = [
  era00, era01, era02, era03, era04, era05, era06, era07, era08, era09,
];

export function getPostcardImage(stage: number): string | undefined {
  return ERA_POSTCARD_IMAGES[stage];
}
