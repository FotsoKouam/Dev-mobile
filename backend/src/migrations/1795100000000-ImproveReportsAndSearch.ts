import { MigrationInterface, QueryRunner } from 'typeorm';
import { KEYWORD_DOCUMENT } from '../search/keywords.js';

export class ImproveReportsAndSearch1795100000000 implements MigrationInterface {
  name = 'ImproveReportsAndSearch1795100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "answer_reports" ADD COLUMN "status" character varying(20) NOT NULL DEFAULT 'open'`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_answer_reports_created_at"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_answer_reports_status_created_at" ON "answer_reports" ("status", "created_at")`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_chunks_content_fts"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_chunks_keywords" ON "chunks" USING GIN ((${KEYWORD_DOCUMENT('content')}))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_chunks_keywords"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_chunks_content_fts" ON "chunks" USING GIN (to_tsvector('simple', "content"))`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_answer_reports_status_created_at"`);
    await queryRunner.query(`CREATE INDEX "IDX_answer_reports_created_at" ON "answer_reports" ("created_at")`);
    await queryRunner.query(`ALTER TABLE "answer_reports" DROP COLUMN "status"`);
  }
}
