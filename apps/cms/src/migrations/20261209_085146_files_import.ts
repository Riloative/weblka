import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "cms"."news_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "cms"."_news_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "cms"."events_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "cms"."_events_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "cms"."documents" ADD COLUMN "page" varchar;
  ALTER TABLE "cms"."documents" ADD COLUMN "listed" boolean DEFAULT false;
  ALTER TABLE "cms"."documents_locales" ADD COLUMN "group" varchar;
  ALTER TABLE "cms"."news_rels" ADD CONSTRAINT "news_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."news"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."news_rels" ADD CONSTRAINT "news_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "cms"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."_news_v_rels" ADD CONSTRAINT "_news_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."_news_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."_news_v_rels" ADD CONSTRAINT "_news_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "cms"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."events_rels" ADD CONSTRAINT "events_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."events_rels" ADD CONSTRAINT "events_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "cms"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."_events_v_rels" ADD CONSTRAINT "_events_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "cms"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cms"."_events_v_rels" ADD CONSTRAINT "_events_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "cms"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "news_rels_order_idx" ON "cms"."news_rels" USING btree ("order");
  CREATE INDEX "news_rels_parent_idx" ON "cms"."news_rels" USING btree ("parent_id");
  CREATE INDEX "news_rels_path_idx" ON "cms"."news_rels" USING btree ("path");
  CREATE INDEX "news_rels_media_id_idx" ON "cms"."news_rels" USING btree ("media_id");
  CREATE INDEX "_news_v_rels_order_idx" ON "cms"."_news_v_rels" USING btree ("order");
  CREATE INDEX "_news_v_rels_parent_idx" ON "cms"."_news_v_rels" USING btree ("parent_id");
  CREATE INDEX "_news_v_rels_path_idx" ON "cms"."_news_v_rels" USING btree ("path");
  CREATE INDEX "_news_v_rels_media_id_idx" ON "cms"."_news_v_rels" USING btree ("media_id");
  CREATE INDEX "events_rels_order_idx" ON "cms"."events_rels" USING btree ("order");
  CREATE INDEX "events_rels_parent_idx" ON "cms"."events_rels" USING btree ("parent_id");
  CREATE INDEX "events_rels_path_idx" ON "cms"."events_rels" USING btree ("path");
  CREATE INDEX "events_rels_media_id_idx" ON "cms"."events_rels" USING btree ("media_id");
  CREATE INDEX "_events_v_rels_order_idx" ON "cms"."_events_v_rels" USING btree ("order");
  CREATE INDEX "_events_v_rels_parent_idx" ON "cms"."_events_v_rels" USING btree ("parent_id");
  CREATE INDEX "_events_v_rels_path_idx" ON "cms"."_events_v_rels" USING btree ("path");
  CREATE INDEX "_events_v_rels_media_id_idx" ON "cms"."_events_v_rels" USING btree ("media_id");
  CREATE INDEX "documents_page_idx" ON "cms"."documents" USING btree ("page");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cms"."news_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."_news_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."events_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "cms"."_events_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "cms"."news_rels" CASCADE;
  DROP TABLE "cms"."_news_v_rels" CASCADE;
  DROP TABLE "cms"."events_rels" CASCADE;
  DROP TABLE "cms"."_events_v_rels" CASCADE;
  DROP INDEX "cms"."documents_page_idx";
  ALTER TABLE "cms"."documents" DROP COLUMN "page";
  ALTER TABLE "cms"."documents" DROP COLUMN "listed";
  ALTER TABLE "cms"."documents_locales" DROP COLUMN "group";`)
}
