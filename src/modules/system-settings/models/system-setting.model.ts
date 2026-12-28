import {
  AutoIncrement,
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';

export enum SettingValueType {
  STRING = 'STRING',
  NUMBER = 'NUMBER',
  BOOLEAN = 'BOOLEAN',
  JSON = 'JSON',
}

@Table({
  tableName: 'system_settings',
  underscored: true,
  timestamps: true,
})
export class SystemSetting extends Model<SystemSetting> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Column({ type: DataType.STRING(100), allowNull: false })
  key: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  value: string | null;

  @Default(SettingValueType.STRING)
  @Column({
    field: 'value_type',
    type: DataType.ENUM(...Object.values(SettingValueType)),
    allowNull: false,
  })
  valueType: SettingValueType;

  @Column({ type: DataType.STRING(500), allowNull: true })
  description: string | null;

  @Default(false)
  @Column({ field: 'is_sensitive', type: DataType.BOOLEAN, allowNull: false })
  isSensitive: boolean;

  @Default(false)
  @Column({ field: 'is_public', type: DataType.BOOLEAN, allowNull: false })
  isPublic: boolean;

  @Column({ field: 'updated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  updatedBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;
}
