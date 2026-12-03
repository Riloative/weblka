import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Settings for the test run. The database is a throwaway one supplied by CI or the developer.
process.env.PAYLOAD_SECRET = "test-secret-test-secret-test-secret-test";
process.env.CMS_DATABASE_URL = process.env.CMS_TEST_DATABASE_URL ?? "";
process.env.CMS_MEDIA_DIR = mkdtempSync(join(tmpdir(), "cms-media-"));
process.env.CMS_DOCUMENTS_DIR = mkdtempSync(join(tmpdir(), "cms-docs-"));
