import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('stored_files')
export class StoredFile {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  storageKey: string;

  @Column({ type: 'bytea' })
  content: Buffer;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
