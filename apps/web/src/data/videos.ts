import list from "../content/videos.json";
import { cmsVideos } from "./cms-content";

/**
 * The video list of Videoteka. Videos are on YouTube. The page holds links only; nothing from YouTube loads until
 * the visitor clicks a video, which then plays in YouTube's privacy-enhanced player (src/scripts/videos.ts).
 *
 * Editors keep the list in the CMS (collection "Vaizdo įrašai"). Until at least one video is published there, the
 * list adapted from the previous site (src/content/videos.json) is shown, so the page is never empty; once the
 * CMS has published videos, only those are shown. Authors' names are left out of the old list, like other named
 * people (docs/migration.md).
 */
export interface Video {
  /** The YouTube video id: 11 letters, digits, "-" or "_". */
  id: string;
  year: number;
  lt: string;
  /** English title. Without it the English page shows the Lithuanian title, marked as Lithuanian. */
  en?: string;
}

/** The list kept in the repository: the previous site's videos. Also what tools/cms-import.mjs loads. */
export const REPO_VIDEOS: Video[] = list;

export const VIDEOS: Video[] = cmsVideos.length > 0 ? cmsVideos : REPO_VIDEOS;

export const videoUrl = (v: Pick<Video, "id">): string => `https://www.youtube.com/watch?v=${v.id}`;

/** Videos grouped by year, newest year first; the order inside a year is the order of the file. */
export function videosByYear(videos: Video[] = VIDEOS): { year: number; videos: Video[] }[] {
  const years = [...new Set(videos.map((v) => v.year))].sort((a, b) => b - a);
  return years.map((year) => ({ year, videos: videos.filter((v) => v.year === year) }));
}

/** Every problem in the list, as readable messages. Run by a unit test. */
export function videoProblems(videos: Video[] = REPO_VIDEOS): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const v of videos) {
    if (!/^[\w-]{11}$/.test(v.id)) problems.push(`"${v.id}" is not a YouTube video id`);
    if (seen.has(v.id)) problems.push(`${v.id} is listed twice`);
    seen.add(v.id);
    if (!Number.isInteger(v.year) || v.year < 2000 || v.year > 2100) problems.push(`${v.id}: year ${v.year}`);
    if (!v.lt.trim()) problems.push(`${v.id}: no Lithuanian title`);
    if (v.en?.trim() === "") problems.push(`${v.id}: empty English title`);
  }
  return problems;
}
