import { describe, expect, it } from "vitest";
import { youtubeId } from "../src/collections/Videos";

describe("YouTube address", () => {
  it("finds the video id in the addresses people paste", () => {
    for (const input of [
      "dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/watch?feature=shared&v=dQw4w9WgXcQ&t=42s",
      "https://youtu.be/dQw4w9WgXcQ?si=abcdef",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube.com/live/dQw4w9WgXcQ",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "youtube.com/watch?v=dQw4w9WgXcQ",
      "  https://youtu.be/dQw4w9WgXcQ  ",
    ])
      expect(youtubeId(input), input).toBe("dQw4w9WgXcQ");
  });

  it("refuses everything else", () => {
    for (const input of [
      "",
      "priesaika",
      "https://vimeo.com/123456789",
      "https://www.youtube.com/",
      "https://www.youtube.com/@lka",
      "https://www.youtube.com/playlist?list=PL1234567890",
      "https://www.youtube.com/watch?v=short",
      "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
      "https://evil.example/watch?v=dQw4w9WgXcQ",
      "javascript:alert(1)",
    ])
      expect(youtubeId(input), input).toBeNull();
  });
});
