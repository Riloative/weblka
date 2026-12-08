import * as migration_20261203_104812_initial from './20261203_104812_initial';
import * as migration_20261208_143135_videos from './20261208_143135_videos';

export const migrations = [
  {
    up: migration_20261203_104812_initial.up,
    down: migration_20261203_104812_initial.down,
    name: '20261203_104812_initial',
  },
  {
    up: migration_20261208_143135_videos.up,
    down: migration_20261208_143135_videos.down,
    name: '20261208_143135_videos'
  },
];
