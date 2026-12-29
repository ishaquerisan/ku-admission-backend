import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';

@Table({ tableName: 'reservation_categories', underscored: true, timestamps: true })
export class ReservationCategory extends Model<ReservationCategory> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ type: DataType.STRING(40), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(150), allowNull: false })
  name: string;

  @Column({ field: 'rank_list_name', type: DataType.STRING(150), allowNull: true })
  rankListName: string | null;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'parent_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  parentId: number | null;

  @Default(0)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @Default('SOCIAL')
  @Column({ field: 'category_type', type: DataType.STRING(30), allowNull: false })
  categoryType: string;

  @Default('REGULAR')
  @Column({ field: 'seat_type_default', type: DataType.STRING(20), allowNull: false })
  seatTypeDefault: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationCategory, 'parentId')
  parent: ReservationCategory | null;

  @HasMany(() => ReservationCategory, 'parentId')
  subcategories: ReservationCategory[];
}
