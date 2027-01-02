import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAnswerTrace1795300000000 implements MigrationInterface {
  name = 'AddAnswerTrace1795300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "messages"
        ADD COLUMN "model" character varying(100),
        ADD COLUMN "generation" jsonb
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "generation", DROP COLUMN "model"`);
  }
}
