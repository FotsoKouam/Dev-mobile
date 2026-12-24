import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddConversationFolder1794400000000 implements MigrationInterface {
  name = 'AddConversationFolder1794400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "conversations" ADD COLUMN "folder_id" uuid
    `);

    // Suppression d'un dossier : ses conversations repassent « sans dossier », elles ne sont pas supprimées.
    await queryRunner.query(`
      ALTER TABLE "conversations"
        ADD CONSTRAINT "FK_conversations_folder_id" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_conversations_folder_id" ON "conversations" ("folder_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_conversations_folder_id"`);
    await queryRunner.query(
      `ALTER TABLE "conversations" DROP CONSTRAINT IF EXISTS "FK_conversations_folder_id"`,
    );
    await queryRunner.query(`ALTER TABLE "conversations" DROP COLUMN IF EXISTS "folder_id"`);
  }
}
