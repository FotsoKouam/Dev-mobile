import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChunkFullTextIndex1794500000000 implements MigrationInterface {
  name = 'AddChunkFullTextIndex1794500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_chunks_content_fts" ON "chunks" USING GIN (to_tsvector('simple', "content"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_chunks_content_fts"`);
  }
}
