import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDocumentSoftDelete1794600000000 implements MigrationInterface {
  name = 'AddDocumentSoftDelete1794600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" ADD COLUMN "deleted_at" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`ALTER TABLE "documents" ADD COLUMN "deleted_by_id" uuid`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN IF EXISTS "deleted_by_id"`);
    await queryRunner.query(`ALTER TABLE "documents" DROP COLUMN IF EXISTS "deleted_at"`);
  }
}
