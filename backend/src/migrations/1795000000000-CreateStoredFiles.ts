import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateStoredFiles1795000000000 implements MigrationInterface {
  name = 'CreateStoredFiles1795000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "stored_files" (
        "storage_key" character varying(255) NOT NULL,
        "content" bytea NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_stored_files_storage_key" PRIMARY KEY ("storage_key")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "stored_files"`);
  }
}
