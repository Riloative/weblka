import * as migration_20261203_104812_initial from './20261203_104812_initial';
import * as migration_20261208_143135_videos from './20261208_143135_videos';
import * as migration_20261209_085146_files_import from './20261209_085146_files_import';

export const migrations = [
  {
    up: migration_20261203_104812_initial.up,
    down: migration_20261203_104812_initial.down,
    name: '20261203_104812_initial',
  },
  {
    up: migration_20261208_143135_videos.up,
    down: migration_20261208_143135_videos.down,
    name: '20261208_143135_videos',
  },
  {
    up: migration_20261209_085146_files_import.up,
    down: migration_20261209_085146_files_import.down,
    name: '20261209_085146_files_import'
  },
];
