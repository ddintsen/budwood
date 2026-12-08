// The keeper's five poses as scripts/keeper.mjs cut them: the picture of each and where its feet and lantern are.
import data from '../assets/keeper/poses.json';

const FILES = import.meta.glob('../assets/keeper/*.webp', { eager: true, query: '?url', import: 'default' });

export const KEEPER_POSES = data.poses;
export const KEEPER_UPRIGHT = data.upright;
export const KEEPER_DEEPEST = data.deepest;
export const keeperUrl = (name) => FILES[`../assets/keeper/${name}.webp`];
export const keeperFormUrl = (name) => FILES[`../assets/keeper/${name}-form.webp`];
